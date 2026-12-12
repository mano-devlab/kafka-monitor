package com.splashbi.kafkamonitor;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.apache.kafka.common.acl.AclBinding;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import com.splashbi.kafkamonitor.MonitorConfig.Role;

final class Api {

    private final MonitorConfig cfg;
    private final Auth auth;
    private final UserStore users;
    private final AuditLog audit;
    private final KafkaService kafka;
    private final ConnectService connect;
    private final Poller poller;
    private final History history;
    private final Alerts alerts;
    private final LogService logs;

    Api(MonitorConfig cfg, Auth auth, UserStore users, AuditLog audit, KafkaService kafka, ConnectService connect,
        Poller poller, History history, Alerts alerts, LogService logs) {
        this.cfg = cfg;
        this.auth = auth;
        this.users = users;
        this.audit = audit;
        this.kafka = kafka;
        this.connect = connect;
        this.poller = poller;
        this.history = history;
        this.alerts = alerts;
        this.logs = logs;
    }

    void register(Http h) {
        h.route("GET", "/api/me", null, null, this::me);
        h.route("POST", "/api/login", null, null, this::login);
        h.route("POST", "/api/logout", null, null, this::logout);
        h.route("POST", "/api/me/password", Role.VIEWER, "user.password-change", this::changeOwnPassword);

        h.route("GET", "/api/users", Role.VIEWER, null, this::listUsers);
        h.route("POST", "/api/users/create", Role.VIEWER, "user.create", this::createUser);
        h.route("POST", "/api/users/update", Role.VIEWER, "user.update", this::updateUser);
        h.route("POST", "/api/users/password", Role.VIEWER, "user.password-reset", this::resetPassword);
        h.route("POST", "/api/users/delete", Role.VIEWER, "user.delete", this::deleteUser);

        h.route("GET", "/api/status", Role.VIEWER, null, r -> poller.snapshotJson());
        h.route("GET", "/api/stream", Role.VIEWER, null, this::stream);
        h.route("GET", "/api/history", Role.VIEWER, null, this::history);
        h.route("GET", "/api/alerts", Role.VIEWER, null, r -> alerts.snapshot());
        h.route("POST", "/api/alerts/silence", Role.OPERATOR, "alert.silence", this::silence);
        h.route("GET", "/api/audit", Role.ADMIN, null, r -> audit.recent(Math.min(2000, Util.parseInt(r.opt("limit"), 500))));
        h.route("GET", "/api/settings", Role.VIEWER, null, r -> settings());

        h.route("GET", "/api/topic", Role.VIEWER, null, r -> kafka.topicDetail(r.param("name")));
        h.route("POST", "/api/topic/create", Role.ADMIN, "topic.create", this::createTopic);
        h.route("POST", "/api/topic/delete", Role.ADMIN, "topic.delete", this::deleteTopics);
        h.route("POST", "/api/topic/config", Role.ADMIN, "topic.config", this::topicConfig);
        h.route("POST", "/api/topic/partitions", Role.ADMIN, "topic.add-partitions", this::addPartitions);
        h.route("POST", "/api/topic/purge", Role.ADMIN, "topic.purge", this::purge);
        h.route("GET", "/api/messages", Role.VIEWER, null, this::messages);
        h.route("GET", "/api/tail", Role.VIEWER, null, this::tail);
        h.route("POST", "/api/produce", Role.OPERATOR, "message.produce", this::produce);

        h.route("GET", "/api/group", Role.VIEWER, null, r -> kafka.groupDetail(r.param("id")));
        h.route("POST", "/api/group/reset", Role.OPERATOR, "group.reset-offsets", this::resetGroup);
        h.route("POST", "/api/group/delete", Role.ADMIN, "group.delete", this::deleteGroup);
        h.route("POST", "/api/group/delete-offsets", Role.ADMIN, "group.delete-offsets", this::deleteGroupOffsets);

        h.route("GET", "/api/broker", Role.VIEWER, null, r -> kafka.brokerDetail(Integer.parseInt(r.param("id"))));
        h.route("GET", "/api/acls", Role.VIEWER, null, r -> kafka.acls());
        h.route("POST", "/api/acls/create", Role.ADMIN, "acl.create", r -> aclChange(r, true));
        h.route("POST", "/api/acls/delete", Role.ADMIN, "acl.delete", r -> aclChange(r, false));

        h.route("GET", "/api/connect/plugins", Role.VIEWER, null, r -> connect.plugins());
        h.route("POST", "/api/connect/validate", Role.ADMIN, null, this::validateConnector);
        h.route("POST", "/api/connect/create", Role.ADMIN, "connector.create", this::createConnector);
        h.route("GET", "/api/connect/config", Role.VIEWER, null, r -> connect.config(r.param("name")));
        h.route("PUT", "/api/connect/config", Role.ADMIN, "connector.config", this::updateConnectorConfig);
        h.route("POST", "/api/connect/action", Role.OPERATOR, "connector.action", this::connectorAction);
        h.route("POST", "/api/connect/delete", Role.ADMIN, "connector.delete", this::deleteConnector);
        h.route("GET", "/api/connect/offsets", Role.VIEWER, null, r -> connect.offsets(r.param("name")));
        h.route("POST", "/api/connect/offsets/reset", Role.ADMIN, "connector.offsets-reset", this::resetConnectorOffsets);
        h.route("POST", "/api/connect/offsets/alter", Role.ADMIN, "connector.offsets-alter", this::alterConnectorOffsets);
        h.route("GET", "/api/connect/topics", Role.VIEWER, null, r -> connect.topics(r.param("name")));
        h.route("POST", "/api/connect/topics/reset", Role.ADMIN, "connector.topics-reset", this::resetConnectorTopics);
        h.route("GET", "/api/connect/loggers", Role.VIEWER, null, r -> connect.loggers());
        h.route("POST", "/api/connect/loggers", Role.ADMIN, "connect.logger-level", this::setLogger);

        h.route("GET", "/api/logs/sources", cfg.logsRole, null, r -> logs.listSources());
        h.route("GET", "/api/logs", cfg.logsRole, null, this::readLogs);
        h.route("GET", "/api/logs/tail", cfg.logsRole, null, this::tailLogs);
        h.route("GET", "/api/logs/context", cfg.logsRole, null, this::logContext);
    }

    // ── session ───────────────────────────────────────────────────────────────

    private Object me(Http.Req r) {
        ObjectNode o = Json.obj();
        boolean on = auth.enabled();
        o.put("authEnabled", on);
        o.put("readOnly", cfg.readOnly);
        o.put("cluster", cfg.clusterName);
        o.put("version", Util.version());
        o.put("metrics", cfg.metricsEnabled);
        o.put("noUsers", users.isEmpty());
        o.put("logsRole", cfg.logsRole.name());
        o.put("logsConfigured", logs.configured());
        if (r.who != null) {
            o.put("user", r.who.user());
            o.put("role", r.who.role().name());
            o.put("manageUsers", canManageUsers(r.who));
            UserStore.Account a = on ? users.find(r.who.user()) : null;
            o.put("canChangePassword", a != null && !a.fromConfig());
        }
        return o;
    }

    private Object settings() {
        Map<String, Object> m = cfg.describe();
        m.put("auth.enabled", auth.enabled());
        m.put("users", users.list().stream()
                .map(a -> a.name() + " (" + a.role() + (a.enabled() ? "" : ", disabled") + (a.fromConfig() ? ", properties file" : "") + ")")
                .toList());
        return m;
    }

    // ── users ─────────────────────────────────────────────────────────────────

    private static boolean canManageUsers(Auth.Principal who) {
        return who != null && who.accountRole().atLeast(Role.ADMIN);
    }

    private static void requireUserAdmin(Http.Req r) {
        if (!canManageUsers(r.who)) throw new Http.ApiError(403, "Only ADMIN users can manage users");
    }

    private Object listUsers(Http.Req r) {
        requireUserAdmin(r);
        Map<String, Integer> active = auth.activeSessions();
        ObjectNode o = Json.obj();
        o.put("authEnabled", auth.enabled());
        o.put("authForcedOff", Boolean.FALSE.equals(cfg.authSetting));
        o.put("file", users.file().toAbsolutePath().toString());
        o.put("minPassword", UserStore.MIN_PASSWORD);
        o.put("me", r.who.user());
        ArrayNode arr = o.putArray("users");
        for (UserStore.Account a : users.list()) {
            ObjectNode u = arr.addObject();
            u.put("name", a.name());
            u.put("role", a.role().name());
            u.put("enabled", a.enabled());
            u.put("source", a.source());
            u.put("createdAt", a.createdAt());
            u.put("createdBy", a.createdBy());
            u.put("updatedAt", a.updatedAt());
            u.put("updatedBy", a.updatedBy());
            u.put("lastLogin", a.lastLogin());
            u.put("sessions", active.getOrDefault(a.name().toLowerCase(java.util.Locale.ROOT), 0));
        }
        return o;
    }

    private Object createUser(Http.Req r) throws Exception {
        requireUserAdmin(r);
        String name = r.field("username");
        r.target = name;
        Role role = UserStore.role(r.field("role"));
        String password = Json.text(r.body(), "password");
        UserStore.checkPassword(password, name);
        boolean wasOn = auth.enabled();
        UserStore.Account a = users.create(name, role, Auth.hash(password.toCharArray()), r.who.user());
        r.detail = Json.obj().put("role", role.name());
        ObjectNode o = Json.obj();
        o.put("name", a.name());
        o.put("signInEnabled", !wasOn && auth.enabled());
        return o;
    }

    private Object updateUser(Http.Req r) throws Exception {
        requireUserAdmin(r);
        String name = r.field("username");
        r.target = name;
        Role role = UserStore.role(r.optField("role"));
        JsonNode en = r.body().get("enabled");
        Boolean enabled = en == null || en.isNull() ? null : en.asBoolean();
        if (r.who.user().equalsIgnoreCase(name)) {
            if (Boolean.FALSE.equals(enabled)) throw new IllegalArgumentException("You cannot disable your own account");
            if (role != null && role != Role.ADMIN) throw new IllegalArgumentException("You cannot remove your own ADMIN role");
        }
        UserStore.Account a = users.update(name, role, enabled, r.who.user());
        auth.refreshSessions(a.name());
        ObjectNode d = Json.obj();
        if (role != null) d.put("role", role.name());
        if (enabled != null) d.put("enabled", enabled);
        r.detail = d;
        return null;
    }

    private Object resetPassword(Http.Req r) throws Exception {
        requireUserAdmin(r);
        String name = r.field("username");
        r.target = name;
        String password = Json.text(r.body(), "password");
        UserStore.checkPassword(password, name);
        UserStore.Account a = users.setPassword(name, Auth.hash(password.toCharArray()), r.who.user());
        auth.dropSessions(a.name(), r.who.user().equalsIgnoreCase(a.name()) ? r.ex : null);
        return null;
    }

    private Object deleteUser(Http.Req r) throws Exception {
        requireUserAdmin(r);
        String name = r.field("username");
        r.target = name;
        if (!name.equals(Json.text(r.body(), "confirm"))) throw new IllegalArgumentException("Type the username to confirm");
        if (r.who.user().equalsIgnoreCase(name)) throw new IllegalArgumentException("You cannot delete your own account");
        UserStore.Account a = users.delete(name);
        auth.dropSessions(a.name(), null);
        return null;
    }

    private Object changeOwnPassword(Http.Req r) throws Exception {
        if (!auth.enabled()) throw new IllegalStateException("Sign-in is disabled, so there is no password to change");
        String name = r.who.user();
        r.target = name;
        String current = Json.text(r.body(), "current");
        String password = Json.text(r.body(), "password");
        UserStore.Account a = users.find(name);
        if (a == null) throw new Http.ApiError(404, "User " + name + " not found");
        if (a.fromConfig()) {
            throw new IllegalStateException("Your user is defined in kafka-monitor.properties. Ask an administrator to change it there.");
        }
        if (!auth.checkPassword(name, current)) throw new Http.ApiError(400, "Current password is incorrect");
        UserStore.checkPassword(password, name);
        if (password.equals(current)) throw new IllegalArgumentException("The new password must be different");
        users.setPassword(name, Auth.hash(password.toCharArray()), name);
        auth.dropSessions(name, r.ex);
        return null;
    }

    private Object login(Http.Req r) throws Exception {
        String user = Json.text(r.body(), "username");
        String password = Json.text(r.body(), "password");
        Auth.LoginResult res = auth.login(user == null ? null : user.trim(), password, r.ip);
        String name = user == null ? "-" : Util.truncate(user.trim(), 64);
        switch (res.status()) {
            case BLOCKED -> {
                audit.record(new Auth.Principal(name, Role.VIEWER), r.ip, "auth.login", name, null, false, "Blocked after repeated failures");
                throw new Http.ApiError(429, "Too many failed sign-ins. Try again in 15 minutes.");
            }
            case FAILED -> {
                audit.record(new Auth.Principal(name, Role.VIEWER), r.ip, "auth.login", name, null, false, "Invalid username or password");
                throw new Http.ApiError(401, "Invalid username or password");
            }
            default -> {
                audit.record(res.principal(), r.ip, "auth.login", name, null, true, null);
                r.ex.getResponseHeaders().add("Set-Cookie", auth.sessionCookie(res.token()));
                ObjectNode o = Json.obj();
                o.put("user", res.principal().user());
                o.put("role", res.principal().role().name());
                return o;
            }
        }
    }

    private Object logout(Http.Req r) {
        if (r.who != null && auth.enabled()) audit.record(r.who, r.ip, "auth.logout", r.who.user(), null, true, null);
        auth.logout(r.ex);
        r.ex.getResponseHeaders().add("Set-Cookie", auth.clearCookie());
        return null;
    }

    private Object stream(Http.Req r) throws Exception {
        SseClient c = new SseClient(r.ex, () -> auth.stillValid(r.ex));
        r.responded = true;
        poller.addClient(c);
        return null;
    }

    private Object history(Http.Req r) {
        int points = Math.max(10, Math.min(1000, Util.parseInt(r.opt("points"), 180)));
        ObjectNode o = Json.obj();
        for (String key : r.param("keys").split(",")) {
            if (!key.isBlank()) o.set(key.trim(), history.points(key.trim(), points));
        }
        return o;
    }

    private Object silence(Http.Req r) throws Exception {
        String id = r.field("id");
        int minutes = r.body().path("minutes").asInt(60);
        r.target = id;
        r.detail = Json.obj().put("minutes", minutes);
        alerts.silence(id, minutes);
        poller.refreshSoon();
        return null;
    }

    // ── topics ────────────────────────────────────────────────────────────────

    private Object createTopic(Http.Req r) throws Exception {
        String name = r.field("name");
        int partitions = r.body().path("partitions").asInt(1);
        short rf = (short) r.body().path("replicationFactor").asInt(1);
        Map<String, String> configs = Json.stringMap(r.body().get("configs"));
        r.target = name;
        ObjectNode d = Json.obj().put("partitions", partitions).put("replicationFactor", rf);
        d.set("configs", Json.MAPPER.valueToTree(configs));
        r.detail = d;
        ObjectNode o = kafka.createTopic(name, partitions, rf, configs);
        poller.refreshSoon();
        return o;
    }

    private Object deleteTopics(Http.Req r) throws Exception {
        List<String> names = new ArrayList<>();
        JsonNode arr = r.body().path("names");
        arr.forEach(n -> names.add(n.asText()));
        String confirm = r.optField("confirm");
        r.target = String.join(",", names);
        String expected = names.size() == 1 ? names.get(0) : "DELETE " + names.size() + " TOPICS";
        if (!expected.equals(confirm)) {
            throw new IllegalArgumentException("Type \"" + expected + "\" to confirm the deletion");
        }
        ObjectNode o = kafka.deleteTopics(names);
        r.detail = o;
        poller.refreshSoon();
        if (o.path("failed").size() > 0 && o.path("deleted").isEmpty()) {
            throw new IllegalStateException(o.path("failed").elements().next().asText());
        }
        return o;
    }

    private Object topicConfig(Http.Req r) throws Exception {
        String name = r.field("name");
        Map<String, String> set = Json.stringMap(r.body().get("set"));
        List<String> delete = new ArrayList<>();
        r.body().path("delete").forEach(n -> delete.add(n.asText()));
        r.target = name;
        ObjectNode d = Json.obj();
        d.set("set", Json.MAPPER.valueToTree(set));
        d.set("delete", Json.MAPPER.valueToTree(delete));
        r.detail = d;
        kafka.alterTopicConfig(name, set, delete);
        return null;
    }

    private Object addPartitions(Http.Req r) throws Exception {
        String name = r.field("name");
        int count = r.body().path("count").asInt();
        r.target = name;
        r.detail = Json.obj().put("count", count);
        kafka.addPartitions(name, count);
        poller.refreshSoon();
        return null;
    }

    private Object purge(Http.Req r) throws Exception {
        String name = r.field("name");
        JsonNode p = r.body().get("partition");
        Integer partition = p == null || p.isNull() || p.asText().isEmpty() ? null : p.asInt();
        if (!name.equals(r.optField("confirm"))) throw new IllegalArgumentException("Type the topic name to confirm the purge");
        r.target = name + (partition == null ? "" : "-" + partition);
        ObjectNode o = kafka.purge(name, partition);
        r.detail = o;
        poller.refreshSoon();
        return o;
    }

    private Object messages(Http.Req r) throws Exception {
        String mode = r.opt("mode") == null ? "newest" : r.opt("mode");
        if (!List.of("newest", "oldest", "offset", "timestamp").contains(mode)) throw new IllegalArgumentException("Unknown mode " + mode);
        Integer partition = r.opt("partition") == null ? null : Integer.parseInt(r.opt("partition"));
        Long offset = r.opt("offset") == null ? null : Long.parseLong(r.opt("offset"));
        Long ts = r.opt("timestamp") == null ? null : KafkaService.parseTime(r.opt("timestamp"));
        int limit = Math.max(1, Math.min(1000, Util.parseInt(r.opt("limit"), 50)));
        return kafka.browse(r.param("topic"), mode, partition, offset, ts, limit, r.opt("q"));
    }

    private Object tail(Http.Req r) throws Exception {
        String topic = r.param("topic");
        Integer partition = r.opt("partition") == null ? null : Integer.parseInt(r.opt("partition"));
        String q = r.opt("q");
        if (!kafka.tryAcquireTail()) throw new Http.ApiError(429, "Too many live tails open (max " + cfg.maxLiveTails + ")");
        SseClient client;
        try {
            client = new SseClient(r.ex, () -> auth.stillValid(r.ex));
        } catch (Exception e) {
            kafka.runTailAborted();
            throw e;
        }
        r.responded = true;
        Thread t = new Thread(() -> kafka.runTail(topic, partition, q, client), "tail-" + topic);
        t.setDaemon(true);
        t.start();
        return null;
    }

    private Object produce(Http.Req r) throws Exception {
        String topic = r.field("topic");
        JsonNode p = r.body().get("partition");
        Integer partition = p == null || p.isNull() || p.asText().isEmpty() ? null : p.asInt();
        String key = Json.text(r.body(), "key");
        String value = Json.text(r.body(), "value");
        Map<String, String> headers = Json.stringMap(r.body().get("headers"));
        int count = r.body().path("count").asInt(1);
        r.target = topic;
        ObjectNode d = Json.obj();
        if (partition != null) d.put("partition", partition);
        d.put("keyChars", key == null ? 0 : key.length());
        d.put("valueChars", value == null ? 0 : value.length());
        d.put("headers", headers.size());
        d.put("count", count);
        r.detail = d;
        ObjectNode o = kafka.produce(topic, partition, key, value, headers, count);
        poller.refreshSoon();
        return o;
    }

    // ── groups ────────────────────────────────────────────────────────────────

    private Object resetGroup(Http.Req r) throws Exception {
        String group = r.field("group");
        String topic = r.field("topic");
        JsonNode p = r.body().get("partition");
        Integer partition = p == null || p.isNull() || p.asText().isEmpty() ? null : p.asInt();
        String strategy = r.field("strategy");
        String value = r.optField("value");
        boolean dryRun = r.body().path("dryRun").asBoolean(true);
        r.skipAudit = dryRun;
        r.target = group;
        ObjectNode d = Json.obj().put("topic", topic).put("strategy", strategy);
        if (partition != null) d.put("partition", partition);
        if (value != null) d.put("value", value);
        r.detail = d;
        ObjectNode o = kafka.resetOffsets(group, topic, partition, strategy, value, dryRun);
        if (!dryRun) poller.refreshSoon();
        return o;
    }

    private Object deleteGroup(Http.Req r) throws Exception {
        String group = r.field("group");
        r.target = group;
        if (!group.equals(r.optField("confirm"))) throw new IllegalArgumentException("Type the group id to confirm");
        kafka.deleteGroup(group);
        poller.refreshSoon();
        return null;
    }

    private Object deleteGroupOffsets(Http.Req r) throws Exception {
        String group = r.field("group");
        String topic = r.field("topic");
        r.target = group;
        r.detail = Json.obj().put("topic", topic);
        kafka.deleteGroupOffsets(group, topic);
        poller.refreshSoon();
        return null;
    }

    // ── ACLs ──────────────────────────────────────────────────────────────────

    private Object aclChange(Http.Req r, boolean create) throws Exception {
        Map<String, String> f = Json.stringMap(r.body());
        AclBinding b = kafka.aclBinding(f);
        r.target = b.pattern().resourceType() + ":" + b.pattern().name();
        r.detail = Json.MAPPER.valueToTree(f);
        if (create) {
            kafka.createAcl(b);
            return null;
        }
        return Json.obj().put("deleted", kafka.deleteAcl(b));
    }

    // ── connectors ────────────────────────────────────────────────────────────

    private Object validateConnector(Http.Req r) throws Exception {
        String cls = r.field("class");
        Map<String, String> config = Json.stringMap(r.body().get("config"));
        return connect.validate(cls, config, r.optField("existing"));
    }

    private Object createConnector(Http.Req r) throws Exception {
        String name = r.field("name");
        Map<String, String> config = Json.stringMap(r.body().get("config"));
        r.target = name;
        r.detail = Json.obj().put("class", config.get("connector.class")).put("keys", config.size());
        connect.create(name, config);
        poller.refreshSoon();
        return null;
    }

    private Object updateConnectorConfig(Http.Req r) throws Exception {
        String name = r.param("name");
        Map<String, String> incoming = Json.stringMap(r.body());
        r.target = name;
        Map<String, String> before = connect.rawConfig(name);
        ArrayNode changed = Json.arr();
        ArrayNode removed = Json.arr();
        ArrayNode added = Json.arr();
        Map<String, String> merged = Util.mergeMasked(incoming, before);
        merged.forEach((k, v) -> {
            if (!before.containsKey(k)) added.add(k);
            else if (!java.util.Objects.equals(before.get(k), v)) changed.add(k);
        });
        before.keySet().stream().filter(k -> !merged.containsKey(k)).forEach(removed::add);
        ObjectNode d = Json.obj();
        d.set("added", added);
        d.set("changed", changed);
        d.set("removed", removed);
        r.detail = d;
        connect.updateConfig(name, incoming);
        poller.refreshSoon();
        return null;
    }

    private Object connectorAction(Http.Req r) throws Exception {
        String name = r.field("name");
        String action = r.field("action");
        String task = r.optField("task");
        r.action = "connector." + action;
        r.target = task == null ? name : name + "/" + task;
        connect.action(name, action, task);
        poller.refreshSoon();
        return null;
    }

    private Object deleteConnector(Http.Req r) throws Exception {
        String name = r.field("name");
        r.target = name;
        if (!name.equals(r.optField("confirm"))) throw new IllegalArgumentException("Type the connector name to confirm");
        connect.delete(name);
        poller.refreshSoon();
        return null;
    }

    private Object resetConnectorOffsets(Http.Req r) throws Exception {
        String name = r.field("name");
        r.target = name;
        if (!name.equals(r.optField("confirm"))) throw new IllegalArgumentException("Type the connector name to confirm");
        return connect.resetOffsets(name);
    }

    private Object alterConnectorOffsets(Http.Req r) throws Exception {
        String name = r.field("name");
        r.target = name;
        JsonNode offsets = r.body().get("offsets");
        if (offsets == null || offsets.isNull()) throw new IllegalArgumentException("offsets is required");
        r.detail = offsets;
        return connect.alterOffsets(name, offsets);
    }

    private Object resetConnectorTopics(Http.Req r) throws Exception {
        String name = r.field("name");
        r.target = name;
        connect.resetTopics(name);
        return null;
    }

    // ── log files ─────────────────────────────────────────────────────────────

    private LogService.Filter logFilter(Http.Req r, boolean timed) {
        return LogService.Filter.of(r.opt("levels"), r.opt("connector"), r.opt("q"), r.opt("logger"),
                "1".equals(r.opt("hideRest")), r.opt("pattern"), timed ? r.opt("since") : null, timed ? r.opt("until") : null);
    }

    private Object readLogs(Http.Req r) throws Exception {
        List<LogService.Source> srcs = logs.sources(r.opt("sources"));
        int limit = Math.max(10, Math.min(5000, Util.parseInt(r.opt("limit"), 1000)));
        return logs.search(srcs, logFilter(r, true), limit);
    }

    private Object logContext(Http.Req r) throws Exception {
        LogService.Source s = logs.source(r.param("source"));
        long off;
        try {
            off = Long.parseLong(r.param("off"));
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException("Invalid offset");
        }
        int n = Math.max(1, Math.min(200, Util.parseInt(r.opt("n"), 20)));
        return logs.context(s, logs.resolve(s, r.opt("file")), off, n);
    }

    private Object tailLogs(Http.Req r) throws Exception {
        List<LogService.Source> srcs = logs.sources(r.opt("sources"));
        LogService.Filter f = logFilter(r, false);
        if (!logs.tryAcquireTail()) throw new Http.ApiError(429, "Too many live tails open (max " + cfg.maxLiveTails + ")");
        SseClient client;
        try {
            client = new SseClient(r.ex, () -> auth.stillValid(r.ex));
        } catch (Exception e) {
            logs.tailAborted();
            throw e;
        }
        r.responded = true;
        Thread t = new Thread(() -> logs.follow(srcs, f, client), "log-tail");
        t.setDaemon(true);
        t.start();
        return null;
    }

    private Object setLogger(Http.Req r) throws Exception {
        String logger = r.field("logger");
        String level = r.field("level");
        r.target = logger;
        r.detail = Json.obj().put("level", level);
        return connect.setLogger(logger, level);
    }
}
