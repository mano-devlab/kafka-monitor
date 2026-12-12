package com.splashbi.kafkamonitor;

import java.io.IOException;
import java.io.InputStream;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ThreadFactory;
import java.util.concurrent.atomic.AtomicInteger;

final class Util {

    static final String MASK = "********";

    private Util() {
    }

    static String rootMessage(Throwable t) {
        Throwable r = unwrap(t);
        while (r.getCause() != null && r.getCause() != r) r = r.getCause();
        String m = r.getMessage();
        return m == null || m.isBlank() ? r.getClass().getSimpleName() : m;
    }

    static Throwable unwrap(Throwable t) {
        Throwable r = t;
        while ((r instanceof ExecutionException || r instanceof java.util.concurrent.CompletionException) && r.getCause() != null) {
            r = r.getCause();
        }
        return r;
    }

    static boolean blank(String s) {
        return s == null || s.isBlank();
    }

    static String truncate(String s, int max) {
        return s == null || s.length() <= max ? s : s.substring(0, max) + "...";
    }

    static int parseInt(String s, int def) {
        try {
            return s == null ? def : Integer.parseInt(s.trim());
        } catch (NumberFormatException e) {
            return def;
        }
    }

    static String encPath(String s) {
        return URLEncoder.encode(s, StandardCharsets.UTF_8).replace("+", "%20");
    }

    static boolean isSecret(String key, String value) {
        return MonitorConfig.SECRET_KEY.matcher(key).matches() && value != null && !value.isEmpty() && !value.startsWith("${");
    }

    static Map<String, String> mergeMasked(Map<String, String> incoming, Map<String, String> current) {
        Map<String, String> merged = new LinkedHashMap<>();
        incoming.forEach((k, v) -> merged.put(k, MASK.equals(v) && current.containsKey(k) ? current.get(k) : v));
        return merged;
    }

    static ThreadFactory daemon(String prefix) {
        AtomicInteger n = new AtomicInteger();
        return r -> {
            Thread t = new Thread(r, prefix + "-" + n.incrementAndGet());
            t.setDaemon(true);
            return t;
        };
    }

    static byte[] resource(String path) {
        try (InputStream in = Util.class.getResourceAsStream(path)) {
            if (in == null) throw new IllegalStateException("Missing resource " + path);
            return in.readAllBytes();
        } catch (IOException e) {
            throw new IllegalStateException("Cannot read resource " + path, e);
        }
    }

    static String version() {
        String v = Util.class.getPackage().getImplementationVersion();
        return v == null ? "dev" : v;
    }
}
