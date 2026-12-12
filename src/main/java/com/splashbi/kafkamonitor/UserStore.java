package com.splashbi.kafkamonitor;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.AtomicMoveNotSupportedException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.nio.file.attribute.PosixFilePermissions;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.TreeMap;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Pattern;

import com.splashbi.kafkamonitor.MonitorConfig.Role;

final class UserStore {

    static final Pattern NAME = Pattern.compile("[A-Za-z0-9._@-]{1,64}");
    static final int MIN_PASSWORD = 8;
    static final int MAX_PASSWORD = 128;

    record Account(String name, Role role, String hash, boolean enabled, String source,
                   long createdAt, String createdBy, long updatedAt, String updatedBy, long lastLogin) {

        boolean fromConfig() {
            return "config".equals(source);
        }

        Account with(Role r, String h, boolean en, String by) {
            return new Account(name, r, h, en, source, createdAt, createdBy, System.currentTimeMillis(), by, lastLogin);
        }
    }

    private final Path file;
    private final Map<String, MonitorConfig.User> configUsers;
    private final Map<String, Account> ui = new TreeMap<>(String.CASE_INSENSITIVE_ORDER);
    private final Map<String, Long> configLastLogin = new ConcurrentHashMap<>();

    UserStore(Path file, Map<String, MonitorConfig.User> configUsers) throws IOException {
        this.file = file;
        this.configUsers = configUsers;
        load();
    }

    Path file() {
        return file;
    }

    synchronized boolean isEmpty() {
        return configUsers.isEmpty() && ui.isEmpty();
    }

    synchronized int size() {
        return configUsers.size() + ui.size();
    }

    synchronized Account find(String name) {
        if (name == null) return null;
        MonitorConfig.User c = configUsers.get(name);
        if (c != null) return fromConfig(c);
        return ui.get(name);
    }

    synchronized List<Account> list() {
        List<Account> out = new ArrayList<>();
        configUsers.values().forEach(c -> out.add(fromConfig(c)));
        ui.values().stream().filter(a -> !configUsers.containsKey(a.name())).forEach(out::add);
        out.sort((a, b) -> a.name().compareToIgnoreCase(b.name()));
        return out;
    }

    synchronized Account create(String name, Role role, String hash, String by) throws IOException {
        if (name == null || !NAME.matcher(name).matches()) {
            throw new IllegalArgumentException("Username must be 1-64 characters: letters, digits, dot, dash, underscore or @");
        }
        if (exists(name)) throw new IllegalStateException("User " + name + " already exists");
        if (isEmpty() && role != Role.ADMIN) {
            throw new IllegalArgumentException("The first user must be an ADMIN, otherwise nobody could manage users after sign-in turns on");
        }
        long now = System.currentTimeMillis();
        Account a = new Account(name, role, hash, true, "ui", now, by, now, by, 0);
        ui.put(name, a);
        save();
        return a;
    }

    synchronized Account update(String name, Role role, Boolean enabled, String by) throws IOException {
        Account a = editable(name);
        Role newRole = role != null ? role : a.role();
        boolean newEnabled = enabled != null ? enabled : a.enabled();
        if (isActiveAdmin(a) && !(newEnabled && newRole == Role.ADMIN) && enabledAdmins() <= 1) {
            throw new IllegalStateException("At least one enabled ADMIN must remain");
        }
        Account n = a.with(newRole, a.hash(), newEnabled, by);
        ui.put(a.name(), n);
        save();
        return n;
    }

    synchronized Account setPassword(String name, String hash, String by) throws IOException {
        Account a = editable(name);
        Account n = a.with(a.role(), hash, a.enabled(), by);
        ui.put(a.name(), n);
        save();
        return n;
    }

    synchronized Account delete(String name) throws IOException {
        Account a = editable(name);
        if (isActiveAdmin(a) && enabledAdmins() <= 1) {
            throw new IllegalStateException("At least one enabled ADMIN must remain");
        }
        ui.remove(a.name());
        save();
        return a;
    }

    synchronized void recordLogin(String name) {
        long now = System.currentTimeMillis();
        if (configUsers.containsKey(name)) {
            configLastLogin.put(name, now);
            return;
        }
        Account a = ui.get(name);
        if (a == null) return;
        ui.put(a.name(), new Account(a.name(), a.role(), a.hash(), a.enabled(), a.source(), a.createdAt(), a.createdBy(),
                a.updatedAt(), a.updatedBy(), now));
        try {
            save();
        } catch (IOException e) {
            System.err.println("[KafkaMonitor] Could not save " + file.toAbsolutePath() + ": " + e.getMessage());
        }
    }

    static void checkPassword(String password, String username) {
        if (password == null || password.length() < MIN_PASSWORD) {
            throw new IllegalArgumentException("Password must be at least " + MIN_PASSWORD + " characters");
        }
        if (password.length() > MAX_PASSWORD) throw new IllegalArgumentException("Password is too long");
        if (password.equalsIgnoreCase(username)) throw new IllegalArgumentException("Password must not be the same as the username");
    }

    static Role role(String s) {
        if (s == null) return null;
        try {
            return Role.valueOf(s.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Role must be VIEWER, OPERATOR or ADMIN");
        }
    }

    private boolean exists(String name) {
        return configUsers.keySet().stream().anyMatch(n -> n.equalsIgnoreCase(name)) || ui.containsKey(name);
    }

    private Account editable(String name) {
        if (name != null && configUsers.containsKey(name)) {
            throw new IllegalStateException("User " + name + " is defined in kafka-monitor.properties. Change it in that file and restart the monitor.");
        }
        Account a = name == null ? null : ui.get(name);
        if (a == null) throw new Http.ApiError(404, "User " + name + " not found");
        return a;
    }

    private boolean isActiveAdmin(Account a) {
        return a.enabled() && a.role() == Role.ADMIN;
    }

    private long enabledAdmins() {
        return list().stream().filter(this::isActiveAdmin).count();
    }

    private Account fromConfig(MonitorConfig.User c) {
        return new Account(c.name(), c.role(), c.passwordHash(), true, "config", 0, null, 0, null,
                configLastLogin.getOrDefault(c.name(), 0L));
    }

    private void load() throws IOException {
        if (!Files.isRegularFile(file)) return;
        JsonNode root;
        try {
            root = Json.MAPPER.readTree(Files.readString(file, StandardCharsets.UTF_8));
        } catch (IOException e) {
            throw new IllegalStateException("Cannot read users file " + file.toAbsolutePath() + ": " + e.getMessage());
        }
        JsonNode list = root == null ? null : root.get("users");
        if (list == null || !list.isArray()) return;
        for (JsonNode n : list) {
            String name = Json.text(n, "name");
            String hash = Json.text(n, "hash");
            if (name == null || hash == null || !hash.startsWith("pbkdf2$")) {
                throw new IllegalStateException("Invalid entry in users file " + file.toAbsolutePath() + ": " + n);
            }
            if (configUsers.containsKey(name)) {
                System.err.println("[KafkaMonitor] User " + name + " exists in both kafka-monitor.properties and "
                        + file.getFileName() + "; the properties entry is used.");
                continue;
            }
            ui.put(name, new Account(name, role(Json.text(n, "role")), hash, n.path("enabled").asBoolean(true), "ui",
                    n.path("createdAt").asLong(0), Json.text(n, "createdBy"), n.path("updatedAt").asLong(0),
                    Json.text(n, "updatedBy"), n.path("lastLogin").asLong(0)));
        }
    }

    private void save() throws IOException {
        ObjectNode root = Json.obj();
        root.put("version", 1);
        ArrayNode arr = root.putArray("users");
        for (Account a : ui.values()) {
            ObjectNode o = arr.addObject();
            o.put("name", a.name());
            o.put("role", a.role().name());
            o.put("hash", a.hash());
            o.put("enabled", a.enabled());
            o.put("createdAt", a.createdAt());
            o.put("createdBy", a.createdBy());
            o.put("updatedAt", a.updatedAt());
            o.put("updatedBy", a.updatedBy());
            o.put("lastLogin", a.lastLogin());
        }
        Path abs = file.toAbsolutePath();
        Path dir = abs.getParent();
        if (dir != null) Files.createDirectories(dir);
        Path tmp = Files.createTempFile(dir, ".kafka-monitor-users", ".tmp");
        try {
            restrict(tmp);
            Files.writeString(tmp, Json.MAPPER.writerWithDefaultPrettyPrinter().writeValueAsString(root), StandardCharsets.UTF_8);
            try {
                Files.move(tmp, abs, StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE);
            } catch (AtomicMoveNotSupportedException e) {
                Files.move(tmp, abs, StandardCopyOption.REPLACE_EXISTING);
            }
        } finally {
            Files.deleteIfExists(tmp);
        }
    }

    private static void restrict(Path p) {
        try {
            Files.setPosixFilePermissions(p, PosixFilePermissions.fromString("rw-------"));
        } catch (UnsupportedOperationException | IOException ignore) {
        }
    }
}
