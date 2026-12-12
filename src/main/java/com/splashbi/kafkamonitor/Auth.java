package com.splashbi.kafkamonitor;

import com.sun.net.httpserver.HttpExchange;

import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.ArrayDeque;
import java.util.Base64;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import com.splashbi.kafkamonitor.MonitorConfig.Role;

final class Auth {

    static final String COOKIE = "KM_SESSION";
    private static final int ITERATIONS = 210_000;
    private static final int MAX_FAILURES = 5;
    private static final long FAILURE_WINDOW_MS = 15 * 60_000L;
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final String DUMMY_HASH = hash("not-a-real-password".toCharArray());

    record Principal(String user, Role role, Role accountRole) {
        Principal(String user, Role role) {
            this(user, role, role);
        }
    }

    enum LoginStatus { OK, FAILED, BLOCKED }

    record LoginResult(LoginStatus status, String token, Principal principal) {
    }

    private static final class Session {
        volatile Principal principal;
        volatile long lastSeen;

        Session(Principal principal) {
            this.principal = principal;
            this.lastSeen = System.currentTimeMillis();
        }
    }

    private final MonitorConfig cfg;
    private final UserStore users;
    private final Map<String, Session> sessions = new ConcurrentHashMap<>();
    private final Map<String, Deque<Long>> failures = new ConcurrentHashMap<>();

    Auth(MonitorConfig cfg, UserStore users) {
        this.cfg = cfg;
        this.users = users;
    }

    boolean enabled() {
        return cfg.authSetting != null ? cfg.authSetting : !users.isEmpty();
    }

    Principal principal(HttpExchange ex) {
        if (!enabled()) return new Principal("anonymous", cfg.readOnly ? Role.VIEWER : Role.ADMIN);
        String token = cookie(ex, COOKIE);
        if (token == null) return null;
        Session s = sessions.get(token);
        if (s == null) return null;
        long now = System.currentTimeMillis();
        if (now - s.lastSeen > cfg.sessionTimeoutMinutes * 60_000L) {
            sessions.remove(token);
            return null;
        }
        s.lastSeen = now;
        return s.principal;
    }

    boolean stillValid(HttpExchange ex) {
        if (!enabled()) return true;
        String token = cookie(ex, COOKIE);
        Session s = token == null ? null : sessions.get(token);
        return s != null && System.currentTimeMillis() - s.lastSeen <= cfg.sessionTimeoutMinutes * 60_000L;
    }

    LoginResult login(String user, String password, String ip) {
        if (blocked(ip)) return new LoginResult(LoginStatus.BLOCKED, null, null);
        UserStore.Account a = users.find(user);
        boolean usable = a != null && a.enabled();
        boolean ok = verify(password == null ? new char[0] : password.toCharArray(), usable ? a.hash() : DUMMY_HASH) && usable;
        if (!ok) {
            failures.computeIfAbsent(ip, k -> new ArrayDeque<>()).addLast(System.currentTimeMillis());
            return new LoginResult(LoginStatus.FAILED, null, null);
        }
        failures.remove(ip);
        users.recordLogin(a.name());
        Principal p = principalFor(a);
        String token = token();
        sessions.put(token, new Session(p));
        return new LoginResult(LoginStatus.OK, token, p);
    }

    boolean checkPassword(String user, String password) {
        UserStore.Account a = users.find(user);
        return a != null && verify(password == null ? new char[0] : password.toCharArray(), a.hash());
    }

    void refreshSessions(String user) {
        UserStore.Account a = users.find(user);
        sessions.values().removeIf(s -> s.principal.user().equalsIgnoreCase(user) && (a == null || !a.enabled()));
        if (a != null && a.enabled()) {
            Principal p = principalFor(a);
            sessions.values().forEach(s -> {
                if (s.principal.user().equalsIgnoreCase(user)) s.principal = p;
            });
        }
    }

    void dropSessions(String user, HttpExchange keep) {
        String keepToken = keep == null ? null : cookie(keep, COOKIE);
        sessions.entrySet().removeIf(e -> e.getValue().principal.user().equalsIgnoreCase(user) && !e.getKey().equals(keepToken));
    }

    Map<String, Integer> activeSessions() {
        Map<String, Integer> m = new java.util.HashMap<>();
        long cutoff = System.currentTimeMillis() - cfg.sessionTimeoutMinutes * 60_000L;
        sessions.values().forEach(s -> {
            if (s.lastSeen >= cutoff) m.merge(s.principal.user().toLowerCase(java.util.Locale.ROOT), 1, Integer::sum);
        });
        return m;
    }

    private Principal principalFor(UserStore.Account a) {
        return new Principal(a.name(), cfg.readOnly ? Role.VIEWER : a.role(), a.role());
    }

    void logout(HttpExchange ex) {
        String token = cookie(ex, COOKIE);
        if (token != null) sessions.remove(token);
    }

    String sessionCookie(String token) {
        return COOKIE + "=" + token + "; Path=/; HttpOnly; SameSite=Strict" + (cfg.cookieSecure ? "; Secure" : "");
    }

    String clearCookie() {
        return COOKIE + "=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0" + (cfg.cookieSecure ? "; Secure" : "");
    }

    void purgeExpired() {
        long cutoff = System.currentTimeMillis() - cfg.sessionTimeoutMinutes * 60_000L;
        sessions.values().removeIf(s -> s.lastSeen < cutoff);
        long failCutoff = System.currentTimeMillis() - FAILURE_WINDOW_MS;
        failures.values().forEach(d -> {
            synchronized (d) {
                while (!d.isEmpty() && d.peekFirst() < failCutoff) d.pollFirst();
            }
        });
        failures.values().removeIf(Deque::isEmpty);
    }

    private boolean blocked(String ip) {
        Deque<Long> d = failures.get(ip);
        if (d == null) return false;
        long cutoff = System.currentTimeMillis() - FAILURE_WINDOW_MS;
        synchronized (d) {
            while (!d.isEmpty() && d.peekFirst() < cutoff) d.pollFirst();
            return d.size() >= MAX_FAILURES;
        }
    }

    static String hash(char[] password) {
        byte[] salt = new byte[16];
        RANDOM.nextBytes(salt);
        byte[] dk = pbkdf2(password, salt, ITERATIONS);
        Base64.Encoder b64 = Base64.getEncoder().withoutPadding();
        return "pbkdf2$" + ITERATIONS + "$" + b64.encodeToString(salt) + "$" + b64.encodeToString(dk);
    }

    static boolean verify(char[] password, String stored) {
        String[] parts = stored.split("\\$");
        if (parts.length != 4 || !"pbkdf2".equals(parts[0])) return false;
        try {
            int iterations = Integer.parseInt(parts[1]);
            byte[] salt = Base64.getDecoder().decode(parts[2]);
            byte[] expected = Base64.getDecoder().decode(parts[3]);
            return MessageDigest.isEqual(expected, pbkdf2(password, salt, iterations));
        } catch (IllegalArgumentException e) {
            return false;
        }
    }

    private static byte[] pbkdf2(char[] password, byte[] salt, int iterations) {
        try {
            PBEKeySpec spec = new PBEKeySpec(password, salt, iterations, 256);
            return SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).getEncoded();
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }

    private static String token() {
        byte[] b = new byte[32];
        RANDOM.nextBytes(b);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(b);
    }

    private static String cookie(HttpExchange ex, String name) {
        for (String header : ex.getRequestHeaders().getOrDefault("Cookie", java.util.List.of())) {
            for (String part : header.split(";")) {
                String p = part.trim();
                if (p.startsWith(name + "=")) return p.substring(name.length() + 1);
            }
        }
        return null;
    }
}
