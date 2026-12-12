package com.splashbi.kafkamonitor;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Iterator;
import java.util.List;

final class AuditLog {

    private static final int KEEP = 2000;
    private static final long MAX_LOAD_BYTES = 10L * 1024 * 1024;

    private final Path file;
    private final Deque<ObjectNode> recent = new ArrayDeque<>();

    AuditLog(Path file) {
        this.file = file;
        load();
    }

    synchronized void record(Auth.Principal who, String ip, String action, String target, JsonNode detail, boolean ok, String message) {
        ObjectNode e = Json.obj();
        e.put("time", Instant.now().toString());
        e.put("user", who == null ? "-" : who.user());
        e.put("role", who == null ? "-" : who.role().name());
        e.put("ip", ip);
        e.put("action", action);
        e.put("target", target);
        if (detail != null) e.set("detail", detail);
        e.put("ok", ok);
        if (message != null && !message.isEmpty()) e.put("message", message);
        recent.addLast(e);
        while (recent.size() > KEEP) recent.pollFirst();
        try {
            Path parent = file.toAbsolutePath().getParent();
            if (parent != null) Files.createDirectories(parent);
            Files.writeString(file, Json.write(e) + System.lineSeparator(), StandardCharsets.UTF_8,
                    StandardOpenOption.CREATE, StandardOpenOption.APPEND);
        } catch (IOException ex) {
            System.err.println("[KafkaMonitor] Cannot write audit log " + file + ": " + ex.getMessage());
        }
    }

    synchronized ArrayNode recent(int limit) {
        ArrayNode a = Json.arr();
        Iterator<ObjectNode> it = recent.descendingIterator();
        while (it.hasNext() && a.size() < limit) a.add(it.next());
        return a;
    }

    private void load() {
        try {
            if (!Files.isRegularFile(file) || Files.size(file) > MAX_LOAD_BYTES) return;
            List<String> lines = Files.readAllLines(file, StandardCharsets.UTF_8);
            for (int i = Math.max(0, lines.size() - KEEP); i < lines.size(); i++) {
                String line = lines.get(i).trim();
                if (line.isEmpty()) continue;
                try {
                    JsonNode n = Json.parse(line);
                    if (n.isObject()) recent.addLast((ObjectNode) n);
                } catch (IllegalArgumentException ignore) {
                }
            }
        } catch (IOException e) {
            System.err.println("[KafkaMonitor] Cannot read audit log " + file + ": " + e.getMessage());
        }
    }
}
