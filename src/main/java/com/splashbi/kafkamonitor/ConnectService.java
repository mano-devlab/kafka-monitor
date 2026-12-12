package com.splashbi.kafkamonitor;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Base64;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

final class ConnectService {

    record Resp(int status, String body, String worker) {
        boolean ok() {
            return status >= 200 && status < 300;
        }

        JsonNode json() {
            return Json.parse(body);
        }

        String message() {
            String b = body == null ? "" : body.trim();
            if (b.startsWith("{")) {
                try {
                    String m = Json.text(Json.parse(b), "message");
                    if (!Util.blank(m)) return m;
                } catch (IllegalArgumentException ignore) {
                }
            }
            return b.isEmpty() ? "HTTP " + status : Util.truncate(b, 500);
        }
    }

    record Snapshot(ArrayNode workers, ArrayNode connectors) {
    }

    static final class ConnectError extends RuntimeException {
        final int status;

        ConnectError(int status, String message) {
            super(message);
            this.status = status;
        }
    }

    private final MonitorConfig cfg;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(4)).build();
    private final String authHeader;

    ConnectService(MonitorConfig cfg) {
        this.cfg = cfg;
        this.authHeader = cfg.connectUsername == null ? null : "Basic " + Base64.getEncoder().encodeToString(
                (cfg.connectUsername + ":" + (cfg.connectPassword == null ? "" : cfg.connectPassword)).getBytes(StandardCharsets.UTF_8));
    }

    boolean configured() {
        return !cfg.connectUrls.isEmpty();
    }

    Resp send(String base, String method, String path, String body, int timeoutSec) throws IOException, InterruptedException {
        HttpRequest.Builder b = HttpRequest.newBuilder(URI.create(base + path))
                .timeout(Duration.ofSeconds(timeoutSec))
                .header("Accept", "application/json");
        if (authHeader != null) b.header("Authorization", authHeader);
        if (body != null) {
            b.header("Content-Type", "application/json");
            b.method(method, HttpRequest.BodyPublishers.ofString(body));
        } else {
            b.method(method, HttpRequest.BodyPublishers.noBody());
        }
        HttpResponse<String> r = http.send(b.build(), HttpResponse.BodyHandlers.ofString());
        return new Resp(r.statusCode(), r.body(), base);
    }

    Resp call(String method, String path, String body) throws Exception {
        Exception last = new IOException("No Kafka Connect URL is configured");
        for (String base : cfg.connectUrls) {
            try {
                return send(base, method, path, body, 30);
            } catch (IOException e) {
                last = e;
            }
        }
        throw last;
    }

    Resp require(String method, String path, String body) throws Exception {
        Resp r = call(method, path, body);
        if (!r.ok()) throw new ConnectError(r.status(), r.message());
        return r;
    }

    Snapshot snapshot() {
        ArrayNode workers = Json.arr();
        Map<String, ObjectNode> connectors = new TreeMap<>();
        for (String base : cfg.connectUrls) {
            ObjectNode w = workers.addObject();
            w.put("url", base);
            long t0 = System.nanoTime();
            try {
                Resp root = send(base, "GET", "/", null, 5);
                w.put("latencyMs", (System.nanoTime() - t0) / 1_000_000);
                if (root.ok()) {
                    JsonNode j = root.json();
                    w.put("reachable", true);
                    w.put("version", Json.text(j, "version"));
                    w.put("commit", Json.text(j, "commit"));
                    w.put("kafkaClusterId", Json.text(j, "kafka_cluster_id"));
                } else {
                    w.put("reachable", false);
                    w.put("error", "HTTP " + root.status() + ": " + root.message());
                    continue;
                }
                Resp list = send(base, "GET", "/connectors?expand=status&expand=info", null, 10);
                if (!list.ok()) {
                    w.put("error", "HTTP " + list.status() + ": " + list.message());
                    continue;
                }
                JsonNode j = list.json();
                Iterator<Map.Entry<String, JsonNode>> it = j.fields();
                int count = 0;
                while (it.hasNext()) {
                    Map.Entry<String, JsonNode> e = it.next();
                    count++;
                    if (!connectors.containsKey(e.getKey())) connectors.put(e.getKey(), connector(e.getKey(), e.getValue(), base));
                }
                w.put("connectors", count);
            } catch (Exception e) {
                w.put("reachable", false);
                w.put("error", Util.rootMessage(e));
            }
        }
        ArrayNode list = Json.arr();
        connectors.values().forEach(list::add);
        return new Snapshot(workers, list);
    }

    private static ObjectNode connector(String name, JsonNode n, String worker) {
        ObjectNode c = Json.obj();
        c.put("name", name);
        c.put("worker", worker);
        JsonNode status = n.path("status");
        JsonNode info = n.path("info");
        c.put("type", status.path("type").asText(info.path("type").asText("")));
        JsonNode config = info.path("config");
        c.put("class", config.path("connector.class").asText(""));
        c.put("tasksMax", config.path("tasks.max").asText(""));
        String topics = config.path("topics").asText(config.path("topics.regex").asText(""));
        if (!topics.isEmpty()) c.put("topicsConfig", topics);
        JsonNode cs = status.path("connector");
        c.put("state", cs.path("state").asText("UNKNOWN"));
        c.put("workerId", cs.path("worker_id").asText(""));
        if (cs.hasNonNull("trace")) c.put("trace", cs.get("trace").asText());
        ArrayNode tasks = c.putArray("tasks");
        int failed = 0;
        for (JsonNode t : status.path("tasks")) {
            ObjectNode tn = tasks.addObject();
            tn.put("id", t.path("id").asInt());
            tn.put("state", t.path("state").asText("UNKNOWN"));
            tn.put("workerId", t.path("worker_id").asText(""));
            if (t.hasNonNull("trace")) tn.put("trace", t.get("trace").asText());
            if ("FAILED".equals(tn.get("state").asText())) failed++;
        }
        c.put("failedTasks", failed);
        return c;
    }

    // ── connector operations ──────────────────────────────────────────────────

    private static String base(String name) {
        return "/connectors/" + Util.encPath(name);
    }

    ObjectNode config(String name) throws Exception {
        Map<String, String> cfgMap = new TreeMap<>(Json.stringMap(require("GET", base(name) + "/config", null).json()));
        ObjectNode o = Json.obj();
        o.put("name", name);
        ObjectNode shown = o.putObject("config");
        ArrayNode masked = o.putArray("masked");
        cfgMap.forEach((k, v) -> {
            if (Util.isSecret(k, v)) {
                shown.put(k, Util.MASK);
                masked.add(k);
            } else {
                shown.put(k, v);
            }
        });
        return o;
    }

    Map<String, String> rawConfig(String name) throws Exception {
        return Json.stringMap(require("GET", base(name) + "/config", null).json());
    }

    void updateConfig(String name, Map<String, String> incoming) throws Exception {
        if (incoming.containsKey("name") && !name.equals(incoming.get("name"))) {
            throw new IllegalArgumentException("\"name\" in the config must match the connector name");
        }
        Map<String, String> merged = Util.mergeMasked(incoming, rawConfig(name));
        require("PUT", base(name) + "/config", Json.write(merged));
    }

    ObjectNode validate(String connectorClass, Map<String, String> config, String existingName) throws Exception {
        Map<String, String> c = new LinkedHashMap<>(config);
        if (existingName != null) c = Util.mergeMasked(c, rawConfig(existingName));
        c.put("connector.class", connectorClass);
        JsonNode j = require("PUT", "/connector-plugins/" + Util.encPath(connectorClass) + "/config/validate", Json.write(c)).json();
        ObjectNode o = Json.obj();
        o.put("errorCount", j.path("error_count").asInt());
        ObjectNode errors = o.putObject("errors");
        ArrayNode defs = o.putArray("definitions");
        for (JsonNode item : j.path("configs")) {
            JsonNode def = item.path("definition");
            JsonNode val = item.path("value");
            String key = def.path("name").asText(val.path("name").asText());
            List<String> errs = new ArrayList<>();
            val.path("errors").forEach(e -> errs.add(e.asText()));
            if (!errs.isEmpty()) errors.put(key, String.join("; ", errs));
            ObjectNode d = defs.addObject();
            d.put("name", key);
            d.put("type", def.path("type").asText());
            d.put("required", def.path("required").asBoolean());
            d.put("importance", def.path("importance").asText());
            d.put("group", def.path("group").asText());
            d.put("doc", def.path("documentation").asText());
            if (def.hasNonNull("default_value")) d.put("default", def.get("default_value").asText());
        }
        return o;
    }

    void create(String name, Map<String, String> config) throws Exception {
        if (Util.blank(name)) throw new IllegalArgumentException("Connector name is required");
        if (Util.blank(config.get("connector.class"))) throw new IllegalArgumentException("connector.class is required");
        Map<String, String> c = new LinkedHashMap<>(config);
        c.remove("name");
        ObjectNode body = Json.obj();
        body.put("name", name);
        ObjectNode cn = body.putObject("config");
        c.forEach(cn::put);
        require("POST", "/connectors", Json.write(body));
    }

    void delete(String name) throws Exception {
        require("DELETE", base(name), null);
    }

    void action(String name, String action, String task) throws Exception {
        String b = base(name);
        switch (action) {
            case "restart" -> require("POST", b + "/restart?includeTasks=true&onlyFailed=false", null);
            case "restart-failed" -> require("POST", b + "/restart?includeTasks=true&onlyFailed=true", null);
            case "restart-task" -> {
                if (task == null || !task.matches("\\d+")) throw new IllegalArgumentException("task must be a number");
                require("POST", b + "/tasks/" + task + "/restart", null);
            }
            case "pause" -> require("PUT", b + "/pause", null);
            case "resume" -> require("PUT", b + "/resume", null);
            case "stop" -> require("PUT", b + "/stop", null);
            default -> throw new IllegalArgumentException("Unknown action: " + action);
        }
    }

    JsonNode offsets(String name) throws Exception {
        return require("GET", base(name) + "/offsets", null).json();
    }

    JsonNode resetOffsets(String name) throws Exception {
        return require("DELETE", base(name) + "/offsets", null).json();
    }

    JsonNode alterOffsets(String name, JsonNode offsets) throws Exception {
        if (!offsets.has("offsets") || !offsets.get("offsets").isArray()) {
            throw new IllegalArgumentException("Body must look like {\"offsets\":[{\"partition\":{...},\"offset\":{...}}]}");
        }
        return require("PATCH", base(name) + "/offsets", Json.write(offsets)).json();
    }

    JsonNode topics(String name) throws Exception {
        return require("GET", base(name) + "/topics", null).json();
    }

    void resetTopics(String name) throws Exception {
        require("PUT", base(name) + "/topics/reset", null);
    }

    JsonNode plugins() throws Exception {
        return require("GET", "/connector-plugins", null).json();
    }

    JsonNode loggers() throws Exception {
        return require("GET", "/admin/loggers", null).json();
    }

    JsonNode setLogger(String logger, String level) throws Exception {
        if (Util.blank(logger)) throw new IllegalArgumentException("logger is required");
        if (!level.matches("(?i)TRACE|DEBUG|INFO|WARN|ERROR|FATAL|OFF")) throw new IllegalArgumentException("Invalid level " + level);
        Resp r = require("PUT", "/admin/loggers/" + Util.encPath(logger) + "?scope=cluster",
                Json.write(Json.obj().put("level", level.toUpperCase())));
        return Util.blank(r.body()) ? Json.obj() : r.json();
    }
}
