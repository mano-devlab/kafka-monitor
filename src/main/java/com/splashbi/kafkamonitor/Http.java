package com.splashbi.kafkamonitor;

import com.fasterxml.jackson.databind.JsonNode;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;
import org.apache.kafka.common.errors.GroupIdNotFoundException;
import org.apache.kafka.common.errors.GroupNotEmptyException;
import org.apache.kafka.common.errors.InvalidConfigurationException;
import org.apache.kafka.common.errors.InvalidPartitionsException;
import org.apache.kafka.common.errors.InvalidReplicationFactorException;
import org.apache.kafka.common.errors.InvalidRequestException;
import org.apache.kafka.common.errors.InvalidTopicException;
import org.apache.kafka.common.errors.PolicyViolationException;
import org.apache.kafka.common.errors.SecurityDisabledException;
import org.apache.kafka.common.errors.TimeoutException;
import org.apache.kafka.common.errors.TopicAuthorizationException;
import org.apache.kafka.common.errors.TopicExistsException;
import org.apache.kafka.common.errors.UnknownTopicOrPartitionException;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.Map;

import com.splashbi.kafkamonitor.MonitorConfig.Role;

final class Http implements HttpHandler {

    static final int MAX_BODY_BYTES = 4 * 1024 * 1024;

    static final class ApiError extends RuntimeException {
        final int status;

        ApiError(int status, String message) {
            super(message);
            this.status = status;
        }
    }

    interface Handler {
        Object handle(Req r) throws Exception;
    }

    record Route(String method, String path, Role role, String audit, Handler handler) {
    }

    static final class Req {
        final HttpExchange ex;
        final Auth.Principal who;
        final String ip;
        final Map<String, String> query;
        private JsonNode body;
        String action;
        String target;
        JsonNode detail;
        boolean skipAudit;
        boolean responded;

        Req(HttpExchange ex, Auth.Principal who, String ip) {
            this.ex = ex;
            this.who = who;
            this.ip = ip;
            this.query = parseQuery(ex.getRequestURI().getRawQuery());
        }

        String param(String name) {
            String v = query.get(name);
            if (Util.blank(v)) throw new IllegalArgumentException(name + " is required");
            return v.trim();
        }

        String opt(String name) {
            String v = query.get(name);
            return Util.blank(v) ? null : v.trim();
        }

        JsonNode body() throws IOException {
            if (body == null) body = Json.parse(readBody(ex));
            return body;
        }

        String field(String name) throws IOException {
            String v = Json.text(body(), name);
            if (Util.blank(v)) throw new IllegalArgumentException(name + " is required");
            return v.trim();
        }

        String optField(String name) throws IOException {
            String v = Json.text(body(), name);
            return Util.blank(v) ? null : v;
        }
    }

    private final Map<String, Route> routes = new LinkedHashMap<>();
    private final Map<String, Boolean> paths = new HashMap<>();
    private final Map<String, byte[]> statics = new HashMap<>();
    private final Map<String, String> staticTypes = new HashMap<>();
    private final Auth auth;
    private final AuditLog audit;
    private final MonitorConfig cfg;
    private Poller poller;

    Http(MonitorConfig cfg, Auth auth, AuditLog audit) {
        this.cfg = cfg;
        this.auth = auth;
        this.audit = audit;
        addStatic("/", "/kafka-monitor/index.html", "text/html; charset=utf-8");
        addStatic("/index.html", "/kafka-monitor/index.html", "text/html; charset=utf-8");
        addStatic("/app.css", "/kafka-monitor/app.css", "text/css; charset=utf-8");
        addStatic("/app.js", "/kafka-monitor/app.js", "application/javascript; charset=utf-8");
        addStatic("/favicon.svg", "/kafka-monitor/favicon.svg", "image/svg+xml");
    }

    void poller(Poller p) {
        this.poller = p;
    }

    private void addStatic(String path, String resource, String type) {
        statics.put(path, Util.resource(resource));
        staticTypes.put(path, type);
    }

    void route(String method, String path, Role role, String auditAction, Handler h) {
        routes.put(method + " " + path, new Route(method, path, role, auditAction, h));
        paths.put(path, true);
    }

    @Override
    public void handle(HttpExchange ex) {
        try {
            securityHeaders(ex);
            String path = ex.getRequestURI().getPath();
            String method = ex.getRequestMethod().toUpperCase();
            if (!cfg.basePath.isEmpty()) {
                if (path.equals(cfg.basePath)) {
                    String query = ex.getRequestURI().getRawQuery();
                    ex.getResponseHeaders().set("Location", cfg.basePath + "/" + (query == null ? "" : "?" + query));
                    ex.sendResponseHeaders(302, -1);
                    ex.close();
                    return;
                }
                if (path.startsWith(cfg.basePath + "/")) path = path.substring(cfg.basePath.length());
            }
            if ("/health".equals(path)) {
                JsonNode h = poller.health();
                sendJson(ex, "DOWN".equals(h.path("status").asText()) ? 503 : 200, Json.write(h));
                return;
            }
            if ("/metrics".equals(path)) {
                if (!cfg.metricsEnabled) {
                    sendError(ex, 404, "Metrics are disabled");
                    return;
                }
                send(ex, 200, "text/plain; version=0.0.4; charset=utf-8", poller.metrics().getBytes(StandardCharsets.UTF_8));
                return;
            }
            if (path.startsWith("/api/")) {
                api(ex, method, path);
                return;
            }
            byte[] body = statics.get(path);
            if (body == null || !"GET".equals(method)) {
                sendError(ex, 404, "Not found");
                return;
            }
            ex.getResponseHeaders().set("Cache-Control", "no-cache");
            send(ex, 200, staticTypes.get(path), body);
        } catch (Exception e) {
            try {
                sendError(ex, 500, Util.rootMessage(e));
            } catch (Exception ignore) {
                ex.close();
            }
        }
    }

    private void api(HttpExchange ex, String method, String path) throws IOException {
        Route route = routes.get(method + " " + path);
        if (route == null) {
            sendError(ex, paths.containsKey(path) ? 405 : 404, paths.containsKey(path) ? "Method not allowed" : "Unknown API " + path);
            return;
        }
        String ip = clientIp(ex);
        Auth.Principal who = auth.principal(ex);
        if (route.role() != null) {
            if (who == null) {
                sendError(ex, 401, "Please sign in");
                return;
            }
            if (!who.role().atLeast(route.role())) {
                sendError(ex, 403, cfg.readOnly ? "The monitor is running in read-only mode"
                        : "This action needs the " + route.role() + " role (you are " + who.role() + ")");
                return;
            }
        }
        if (!"GET".equals(method) && !"1".equals(ex.getRequestHeaders().getFirst("X-Monitor"))) {
            sendError(ex, 403, "Missing X-Monitor header");
            return;
        }
        Req r = new Req(ex, who, ip);
        int status = 200;
        String error = null;
        try {
            Object result = route.handler().handle(r);
            if (!r.responded) {
                if (result instanceof String s) sendJson(ex, 200, s);
                else sendJson(ex, 200, Json.write(result == null ? Json.obj().put("ok", true) : result));
            }
        } catch (Exception e) {
            Throwable t = Util.unwrap(e);
            status = statusFor(t);
            error = Util.rootMessage(t);
            if (status >= 500 && !(t instanceof ConnectService.ConnectError)) {
                System.err.println("[KafkaMonitor] " + method + " " + path + " failed: " + t);
            }
            if (!r.responded) sendError(ex, status, error);
        } finally {
            if (route.audit() != null && !r.skipAudit) {
                audit.record(r.who, ip, r.action != null ? r.action : route.audit(), r.target, r.detail, error == null, error);
            }
        }
    }

    private static int statusFor(Throwable t) {
        if (t instanceof ApiError a) return a.status;
        if (t instanceof ConnectService.ConnectError c) return c.status >= 400 ? c.status : 502;
        if (t instanceof KafkaService.NotFound || t instanceof UnknownTopicOrPartitionException || t instanceof GroupIdNotFoundException) return 404;
        if (t instanceof TopicExistsException || t instanceof GroupNotEmptyException || t instanceof IllegalStateException) return 409;
        if (t instanceof IllegalArgumentException || t instanceof InvalidRequestException || t instanceof InvalidTopicException
                || t instanceof InvalidPartitionsException || t instanceof InvalidReplicationFactorException
                || t instanceof InvalidConfigurationException || t instanceof PolicyViolationException
                || t instanceof SecurityDisabledException) return 400;
        if (t instanceof TopicAuthorizationException || t instanceof org.apache.kafka.common.errors.AuthorizationException) return 403;
        if (t instanceof TimeoutException || t instanceof java.util.concurrent.TimeoutException) return 504;
        if (t instanceof java.net.ConnectException || t instanceof java.net.http.HttpConnectTimeoutException) return 502;
        if (t instanceof org.apache.kafka.common.errors.ApiException) return 400;
        return 500;
    }

    private static void securityHeaders(HttpExchange ex) {
        var h = ex.getResponseHeaders();
        h.set("X-Content-Type-Options", "nosniff");
        h.set("X-Frame-Options", "DENY");
        h.set("Referrer-Policy", "no-referrer");
        h.set("Content-Security-Policy", "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; "
                + "img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    }

    static String clientIp(HttpExchange ex) {
        return ex.getRemoteAddress() == null ? "-" : ex.getRemoteAddress().getAddress().getHostAddress();
    }

    static void sendJson(HttpExchange ex, int code, String body) throws IOException {
        ex.getResponseHeaders().set("Cache-Control", "no-store");
        send(ex, code, "application/json; charset=utf-8", body.getBytes(StandardCharsets.UTF_8));
    }

    static void sendError(HttpExchange ex, int code, String message) throws IOException {
        sendJson(ex, code, Json.write(Json.obj().put("error", message)));
    }

    static void send(HttpExchange ex, int code, String type, byte[] b) throws IOException {
        ex.getResponseHeaders().set("Content-Type", type);
        ex.sendResponseHeaders(code, b.length == 0 ? -1 : b.length);
        try (OutputStream os = ex.getResponseBody()) {
            if (b.length > 0) os.write(b);
        }
    }

    static String readBody(HttpExchange ex) throws IOException {
        try (InputStream in = ex.getRequestBody()) {
            byte[] b = in.readNBytes(MAX_BODY_BYTES + 1);
            if (b.length > MAX_BODY_BYTES) throw new IllegalArgumentException("Request body too large");
            return new String(b, StandardCharsets.UTF_8);
        }
    }

    static Map<String, String> parseQuery(String raw) {
        Map<String, String> m = new HashMap<>();
        if (raw == null || raw.isEmpty()) return m;
        for (String pair : raw.split("&")) {
            int eq = pair.indexOf('=');
            String k = eq < 0 ? pair : pair.substring(0, eq);
            String v = eq < 0 ? "" : pair.substring(eq + 1);
            m.put(URLDecoder.decode(k, StandardCharsets.UTF_8), URLDecoder.decode(v, StandardCharsets.UTF_8));
        }
        return m;
    }
}
