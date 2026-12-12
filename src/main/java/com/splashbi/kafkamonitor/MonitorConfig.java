package com.splashbi.kafkamonitor;

import java.io.IOException;
import java.io.Reader;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Properties;
import java.util.TreeMap;
import java.util.regex.Pattern;

final class MonitorConfig {

    enum Role {
        VIEWER, OPERATOR, ADMIN;

        boolean atLeast(Role other) {
            return ordinal() >= other.ordinal();
        }
    }

    record User(String name, Role role, String passwordHash) {
    }

    static final Pattern SECRET_KEY = Pattern.compile(
            "(?i).*(password|passwd|secret|token|credential|jaas\\.config|private\\.key|api\\.key|access\\.key).*");

    private static final List<String> PREFIXES = List.of("server.", "kafka.", "connect.", "auth.", "audit.",
            "history.", "alerts.", "metrics.", "poll.", "cluster.", "monitor.", "readonly", "browse.", "tail.", "users.", "logs.");
    private static final Map<String, String> LEGACY = Map.of(
            "monitor.port", "server.port",
            "monitor.bind", "server.bind",
            "monitor.readonly", "readonly",
            "monitor.poll.seconds", "poll.seconds",
            "kafka.bootstrap", "kafka.bootstrap.servers");

    final Path source;
    final String clusterName;
    final int port;
    final String bind;
    final boolean cookieSecure;
    final String basePath;
    final int pollSeconds;
    final boolean readOnly;
    final Properties kafkaProps;
    final List<String> connectUrls;
    final String connectUsername;
    final String connectPassword;
    final Boolean authSetting;
    final Map<String, User> users;
    final Path usersFile;
    final int sessionTimeoutMinutes;
    final Path auditFile;
    final int historyMinutes;
    final long lagThreshold;
    final Map<String, Long> groupLagThresholds;
    final int alertForPolls;
    final String webhookUrl;
    final boolean metricsEnabled;
    final int maxLiveTails;
    final int browseMaxScan;
    final Map<String, Path> logFiles;
    final List<Path> logDirs;
    final long logsMaxScanBytes;
    final Role logsRole;
    final boolean logsAuto;
    final int logsMaxSearches;

    private MonitorConfig(Properties p, Path source) {
        this.source = source;
        clusterName = str(p, "cluster.name", "Kafka");
        port = integer(p, "server.port", 9999);
        bind = str(p, "server.bind", "0.0.0.0");
        cookieSecure = bool(p, "server.cookie.secure", false);
        basePath = basePath(str(p, "server.base.path", ""));
        pollSeconds = Math.max(1, integer(p, "poll.seconds", 3));
        readOnly = bool(p, "readonly", false);

        kafkaProps = new Properties();
        for (String k : p.stringPropertyNames()) {
            if (k.startsWith("kafka.")) kafkaProps.setProperty(k.substring("kafka.".length()), p.getProperty(k).trim());
        }
        kafkaProps.putIfAbsent("bootstrap.servers", "localhost:9092,localhost:9094,localhost:9096");

        connectUrls = Arrays.stream(str(p, "connect.urls", "http://localhost:8083,http://localhost:8084").split(","))
                .map(String::trim).filter(s -> !s.isEmpty())
                .map(s -> s.endsWith("/") ? s.substring(0, s.length() - 1) : s)
                .toList();
        connectUsername = blankToNull(p.getProperty("connect.username"));
        connectPassword = blankToNull(p.getProperty("connect.password"));

        Map<String, User> u = new TreeMap<>();
        for (String k : p.stringPropertyNames()) {
            if (!k.startsWith("auth.user.")) continue;
            String name = k.substring("auth.user.".length()).trim();
            String v = p.getProperty(k).trim();
            int colon = v.indexOf(':');
            if (name.isEmpty() || colon < 0) {
                throw new IllegalStateException("Invalid user entry " + k + " (expected ROLE:pbkdf2$...)");
            }
            Role role = Role.valueOf(v.substring(0, colon).trim().toUpperCase(Locale.ROOT));
            String hash = v.substring(colon + 1).trim();
            if (!hash.startsWith("pbkdf2$")) {
                throw new IllegalStateException("User " + name + " needs a hashed password. Run: java -jar kafka-monitor.jar hash-password");
            }
            u.put(name, new User(name, role, hash));
        }
        users = Collections.unmodifiableMap(u);
        String authRaw = blankToNull(p.getProperty("auth.enabled"));
        authSetting = authRaw == null ? null : Boolean.parseBoolean(authRaw);
        usersFile = Path.of(str(p, "users.file", "kafka-monitor-users.json"));
        sessionTimeoutMinutes = Math.max(5, integer(p, "auth.session.timeout.minutes", 480));

        auditFile = Path.of(str(p, "audit.file", "kafka-monitor-audit.log"));
        historyMinutes = Math.max(5, integer(p, "history.minutes", 60));
        lagThreshold = lng(p, "alerts.lag.threshold", 1000);
        Map<String, Long> g = new LinkedHashMap<>();
        for (String k : p.stringPropertyNames()) {
            if (k.startsWith("alerts.lag.group.")) g.put(k.substring("alerts.lag.group.".length()), lng(p, k, lagThreshold));
        }
        groupLagThresholds = Collections.unmodifiableMap(g);
        alertForPolls = Math.max(1, integer(p, "alerts.for.polls", 2));
        webhookUrl = blankToNull(p.getProperty("alerts.webhook.url"));
        metricsEnabled = bool(p, "metrics.enabled", true);
        maxLiveTails = Math.max(1, integer(p, "tail.max.sessions", 10));
        browseMaxScan = Math.max(100, integer(p, "browse.max.scan", 20000));

        Map<String, Path> lf = new TreeMap<>();
        for (String k : p.stringPropertyNames()) {
            if (!k.startsWith("logs.file.")) continue;
            String name = k.substring("logs.file.".length()).trim();
            String v = blankToNull(p.getProperty(k));
            if (name.isEmpty() || v == null) continue;
            lf.put(name, Path.of(v));
        }
        logFiles = Collections.unmodifiableMap(lf);
        List<Path> ld = new ArrayList<>();
        for (String d : str(p, "logs.dirs", "").split(",")) {
            if (!d.isBlank()) ld.add(Path.of(d.trim()));
        }
        logDirs = Collections.unmodifiableList(ld);
        logsMaxScanBytes = Math.max(1, integer(p, "logs.max.scan.mb", 64)) * 1024L * 1024L;
        logsRole = Role.valueOf(str(p, "logs.role", "VIEWER").toUpperCase(Locale.ROOT));
        logsAuto = bool(p, "logs.auto", true);
        logsMaxSearches = Math.max(1, integer(p, "logs.max.searches", 2));
    }

    static MonitorConfig load() throws IOException {
        String explicit = System.getProperty("config", System.getenv("KAFKA_MONITOR_CONFIG"));
        Path file = Path.of(explicit != null ? explicit : "kafka-monitor.properties");
        Properties p = new Properties();
        Path source = null;
        if (Files.isRegularFile(file)) {
            try (Reader r = Files.newBufferedReader(file, StandardCharsets.UTF_8)) {
                p.load(r);
            }
            source = file.toAbsolutePath();
        } else if (explicit != null) {
            throw new IOException("Config file not found: " + file.toAbsolutePath());
        }
        for (Map.Entry<String, String> e : LEGACY.entrySet()) {
            if (p.containsKey(e.getKey())) {
                p.putIfAbsent(e.getValue(), p.getProperty(e.getKey()));
                p.remove(e.getKey());
            }
        }
        Properties sys = System.getProperties();
        for (String k : sys.stringPropertyNames()) {
            if (PREFIXES.stream().anyMatch(k::startsWith)) p.setProperty(LEGACY.getOrDefault(k, k), sys.getProperty(k));
        }
        return new MonitorConfig(p, source);
    }

    String bootstrap() {
        return kafkaProps.getProperty("bootstrap.servers");
    }

    long lagThresholdFor(String group) {
        return groupLagThresholds.getOrDefault(group, lagThreshold);
    }

    Map<String, Object> describe() {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("configFile", source == null ? "(none - defaults and -D options)" : source.toString());
        m.put("cluster.name", clusterName);
        m.put("server", bind + ":" + port);
        m.put("server.base.path", basePath.isEmpty() ? "(none)" : basePath);
        m.put("poll.seconds", pollSeconds);
        m.put("readonly", readOnly);
        Map<String, String> kp = new TreeMap<>();
        kafkaProps.stringPropertyNames().forEach(k -> kp.put(k, SECRET_KEY.matcher(k).matches() ? "********" : kafkaProps.getProperty(k)));
        m.put("kafka", kp);
        m.put("connect.urls", connectUrls);
        m.put("connect.auth", connectUsername != null ? "basic (" + connectUsername + ")" : "none");
        m.put("auth.enabled", authSetting == null ? "auto (on when any user exists)" : authSetting);
        m.put("users", List.of());
        m.put("users.file", usersFile.toAbsolutePath().toString());
        m.put("auth.session.timeout.minutes", sessionTimeoutMinutes);
        m.put("audit.file", auditFile.toAbsolutePath().toString());
        m.put("history.minutes", historyMinutes);
        m.put("alerts.lag.threshold", lagThreshold);
        m.put("alerts.lag.group", groupLagThresholds);
        m.put("alerts.for.polls", alertForPolls);
        m.put("alerts.webhook", webhookUrl == null ? "not configured" : "configured");
        m.put("metrics.enabled", metricsEnabled);
        m.put("tail.max.sessions", maxLiveTails);
        m.put("browse.max.scan", browseMaxScan);
        Map<String, String> files = new TreeMap<>();
        logFiles.forEach((k, v) -> files.put(k, v.toAbsolutePath().toString()));
        m.put("logs.file", files);
        m.put("logs.dirs", logDirs.stream().map(d -> d.toAbsolutePath().toString()).toList());
        m.put("logs.max.scan.mb", logsMaxScanBytes / (1024 * 1024));
        m.put("logs.role", logsRole.name());
        m.put("logs.auto", logsAuto);
        m.put("logs.max.searches", logsMaxSearches);
        return m;
    }

    static String basePath(String raw) {
        String s = raw == null ? "" : raw.trim();
        while (s.endsWith("/")) s = s.substring(0, s.length() - 1);
        while (s.startsWith("/")) s = s.substring(1);
        if (s.isEmpty()) return "";
        if (s.contains("//") || s.contains("..") || !s.matches("[A-Za-z0-9._~/-]+")) {
            throw new IllegalStateException("Invalid server.base.path '" + raw + "' (expected something like /kafka)");
        }
        return "/" + s;
    }

    private static String str(Properties p, String k, String def) {
        String v = p.getProperty(k);
        return v == null || v.isBlank() ? def : v.trim();
    }

    private static int integer(Properties p, String k, int def) {
        try {
            return Integer.parseInt(str(p, k, String.valueOf(def)));
        } catch (NumberFormatException e) {
            throw new IllegalStateException("Invalid number for " + k + ": " + p.getProperty(k));
        }
    }

    private static long lng(Properties p, String k, long def) {
        try {
            return Long.parseLong(str(p, k, String.valueOf(def)));
        } catch (NumberFormatException e) {
            throw new IllegalStateException("Invalid number for " + k + ": " + p.getProperty(k));
        }
    }

    private static boolean bool(Properties p, String k, boolean def) {
        return Boolean.parseBoolean(str(p, k, String.valueOf(def)));
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
