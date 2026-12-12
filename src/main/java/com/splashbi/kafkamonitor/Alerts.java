package com.splashbi.kafkamonitor;

import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.Deque;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

final class Alerts {

    record Candidate(String id, String severity, String category, String target, String message) {
    }

    private static final class Active {
        Candidate c;
        final long since;
        long lastSeen;

        Active(Candidate c, long since) {
            this.c = c;
            this.since = since;
            this.lastSeen = since;
        }
    }

    private static final int MAX_EVENTS = 300;

    private final MonitorConfig cfg;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
    private final ExecutorService sender = Executors.newSingleThreadExecutor(Util.daemon("webhook"));
    private final Map<String, Integer> pending = new HashMap<>();
    private final Map<String, Active> active = new LinkedHashMap<>();
    private final Map<String, Long> silenced = new HashMap<>();
    private final Deque<ObjectNode> events = new ArrayDeque<>();

    Alerts(MonitorConfig cfg) {
        this.cfg = cfg;
    }

    synchronized void evaluate(List<Candidate> candidates, long now) {
        silenced.entrySet().removeIf(e -> e.getValue() < now);
        Set<String> seen = new HashSet<>();
        for (Candidate c : candidates) {
            seen.add(c.id());
            Active a = active.get(c.id());
            if (a != null) {
                a.c = c;
                a.lastSeen = now;
                continue;
            }
            int n = pending.merge(c.id(), 1, Integer::sum);
            if (n >= cfg.alertForPolls) {
                active.put(c.id(), new Active(c, now));
                pending.remove(c.id());
                event("FIRING", c, now, now);
            }
        }
        pending.keySet().retainAll(seen);
        Iterator<Map.Entry<String, Active>> it = active.entrySet().iterator();
        while (it.hasNext()) {
            Active a = it.next().getValue();
            if (!seen.contains(a.c.id())) {
                it.remove();
                event("RESOLVED", a.c, a.since, now);
            }
        }
    }

    synchronized void silence(String id, int minutes) {
        if (minutes <= 0) silenced.remove(id);
        else silenced.put(id, System.currentTimeMillis() + minutes * 60_000L);
    }

    synchronized ObjectNode snapshot() {
        ObjectNode o = Json.obj();
        ArrayNode a = o.putArray("active");
        List<Active> list = new ArrayList<>(active.values());
        list.sort(Comparator.comparingInt((Active x) -> rank(x.c.severity())).thenComparingLong(x -> x.since));
        int critical = 0, warning = 0;
        for (Active x : list) {
            ObjectNode n = a.addObject();
            n.put("id", x.c.id());
            n.put("severity", x.c.severity());
            n.put("category", x.c.category());
            n.put("target", x.c.target());
            n.put("message", x.c.message());
            n.put("since", x.since);
            Long until = silenced.get(x.c.id());
            if (until != null) n.put("silencedUntil", until);
            if ("critical".equals(x.c.severity())) critical++;
            else warning++;
        }
        ObjectNode counts = o.putObject("counts");
        counts.put("critical", critical);
        counts.put("warning", warning);
        ArrayNode ev = o.putArray("events");
        Iterator<ObjectNode> it = events.descendingIterator();
        while (it.hasNext() && ev.size() < 100) ev.add(it.next());
        o.put("webhook", cfg.webhookUrl != null);
        o.put("forPolls", cfg.alertForPolls);
        o.put("lagThreshold", cfg.lagThreshold);
        return o;
    }

    private static int rank(String severity) {
        return "critical".equals(severity) ? 0 : "warning".equals(severity) ? 1 : 2;
    }

    private void event(String status, Candidate c, long since, long now) {
        ObjectNode e = Json.obj();
        e.put("time", now);
        e.put("status", status);
        e.put("id", c.id());
        e.put("severity", c.severity());
        e.put("category", c.category());
        e.put("target", c.target());
        e.put("message", c.message());
        if ("RESOLVED".equals(status)) e.put("durationMs", now - since);
        events.addLast(e);
        while (events.size() > MAX_EVENTS) events.pollFirst();
        if (cfg.webhookUrl != null && !silenced.containsKey(c.id())) notifyWebhook(status, c);
    }

    private void notifyWebhook(String status, Candidate c) {
        String icon = "RESOLVED".equals(status) ? "✅" : "critical".equals(c.severity()) ? "🔴" : "🟠";
        ObjectNode body = Json.obj();
        body.put("text", icon + " [" + cfg.clusterName + "] " + status + " " + c.severity().toUpperCase() + " - " + c.message());
        ObjectNode alert = body.putObject("alert");
        alert.put("status", status);
        alert.put("id", c.id());
        alert.put("severity", c.severity());
        alert.put("category", c.category());
        alert.put("target", c.target());
        alert.put("message", c.message());
        alert.put("cluster", cfg.clusterName);
        String json = Json.write(body);
        sender.submit(() -> {
            try {
                HttpRequest req = HttpRequest.newBuilder(URI.create(cfg.webhookUrl))
                        .timeout(Duration.ofSeconds(10))
                        .header("Content-Type", "application/json")
                        .POST(HttpRequest.BodyPublishers.ofString(json)).build();
                HttpResponse<Void> r = http.send(req, HttpResponse.BodyHandlers.discarding());
                if (r.statusCode() >= 300) System.err.println("[KafkaMonitor] Webhook returned HTTP " + r.statusCode());
            } catch (Exception e) {
                System.err.println("[KafkaMonitor] Webhook failed: " + Util.rootMessage(e));
            }
        });
    }
}
