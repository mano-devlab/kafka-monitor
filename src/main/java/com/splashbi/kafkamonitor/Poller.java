package com.splashbi.kafkamonitor;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.apache.kafka.clients.admin.Admin;
import org.apache.kafka.clients.admin.ConsumerGroupDescription;
import org.apache.kafka.clients.admin.ConsumerGroupListing;
import org.apache.kafka.clients.admin.DescribeClusterResult;
import org.apache.kafka.clients.admin.ListTopicsOptions;
import org.apache.kafka.clients.admin.TopicDescription;
import org.apache.kafka.clients.consumer.OffsetAndMetadata;
import org.apache.kafka.common.KafkaFuture;
import org.apache.kafka.common.Node;
import org.apache.kafka.common.TopicPartition;
import org.apache.kafka.common.TopicPartitionInfo;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

import static com.splashbi.kafkamonitor.KafkaService.get;

final class Poller {

    private static final DateTimeFormatter TIME_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");
    private static final long LOG_DIRS_EVERY_MS = 30_000;
    private static final long STALL_MS = 5 * 60_000;

    private final MonitorConfig cfg;
    private final KafkaService kafka;
    private final ConnectService connect;
    private final History history;
    private final Alerts alerts;
    private final ScheduledExecutorService scheduler;
    private final List<SseClient> clients = new CopyOnWriteArrayList<>();

    private volatile ObjectNode snapshot;
    private volatile String snapshotJson = "{\"loading\":true}";
    private volatile String metrics = "";
    private volatile boolean kafkaUp;
    private volatile long lastPoll;

    private Map<String, Long> prevTopicEnd = new HashMap<>();
    private Map<String, Long> prevGroupCommitted = new HashMap<>();
    private final Map<String, Long> lastWrite = new HashMap<>();
    private final Map<String, Long> groupLastAdvance = new HashMap<>();
    private long prevPollMs;
    private int maxBrokers;
    private long lastLogDirs;
    private Map<Integer, Long> brokerBytes = Map.of();
    private Map<String, Long> topicBytes = Map.of();

    Poller(MonitorConfig cfg, KafkaService kafka, ConnectService connect, History history, Alerts alerts, ScheduledExecutorService scheduler) {
        this.cfg = cfg;
        this.kafka = kafka;
        this.connect = connect;
        this.history = history;
        this.alerts = alerts;
        this.scheduler = scheduler;
    }

    void start() {
        scheduler.scheduleWithFixedDelay(this::poll, 0, cfg.pollSeconds, TimeUnit.SECONDS);
        scheduler.scheduleWithFixedDelay(() -> clients.removeIf(c -> !c.ping()), 15, 15, TimeUnit.SECONDS);
    }

    void refreshSoon() {
        scheduler.schedule(this::poll, 300, TimeUnit.MILLISECONDS);
        scheduler.schedule(this::poll, 3, TimeUnit.SECONDS);
    }

    void addClient(SseClient c) {
        if (c.send("status", snapshotJson)) clients.add(c);
    }

    String snapshotJson() {
        return snapshotJson;
    }

    ObjectNode snapshot() {
        return snapshot;
    }

    String metrics() {
        return metrics;
    }

    boolean kafkaUp() {
        return kafkaUp;
    }

    long lastPoll() {
        return lastPoll;
    }

    synchronized void poll() {
        try {
            long now = System.currentTimeMillis();
            List<Alerts.Candidate> cands = new ArrayList<>();
            ObjectNode s = Json.obj();
            s.put("serverTime", now);
            s.put("lastUpdated", LocalDateTime.now().format(TIME_FMT));
            s.put("pollSeconds", cfg.pollSeconds);
            s.put("readOnly", cfg.readOnly);
            ObjectNode cluster = s.putObject("cluster");
            cluster.put("name", cfg.clusterName);
            cluster.put("bootstrap", cfg.bootstrap());
            ObjectNode totals = s.putObject("totals");
            try {
                pollKafka(now, s, cluster, totals, cands);
                kafkaUp = true;
            } catch (Exception e) {
                kafka.resetAdmin();
                kafkaUp = false;
                String err = Util.rootMessage(e);
                cluster.put("error", err);
                s.putArray("brokers");
                s.putArray("topics");
                s.putArray("groups");
                cands.add(new Alerts.Candidate("kafka.down", "critical", "Kafka", "cluster", "Kafka is unreachable: " + err));
            }
            cluster.put("up", kafkaUp);
            pollConnect(s, totals, cands);
            alerts.evaluate(cands, now);
            s.set("alerts", alerts.snapshot());
            history.prune(now);
            snapshot = s;
            snapshotJson = Json.write(s);
            if (cfg.metricsEnabled) metrics = Metrics.render(s);
            lastPoll = now;
            for (SseClient c : clients) {
                if (!c.send("status", snapshotJson)) clients.remove(c);
            }
        } catch (Throwable t) {
            System.err.println("[KafkaMonitor] Poll error: " + t);
        }
    }

    @SuppressWarnings("deprecation")
    private void pollKafka(long now, ObjectNode s, ObjectNode cluster, ObjectNode totals, List<Alerts.Candidate> cands) throws Exception {
        Admin a = kafka.admin();
        DescribeClusterResult dc = a.describeCluster();
        Collection<Node> nodes = get(dc.nodes());
        Node controller = get(dc.controller());
        cluster.put("id", get(dc.clusterId()));
        cluster.put("controllerId", controller == null ? -1 : controller.id());

        maxBrokers = Math.max(maxBrokers, nodes.size());
        if (nodes.size() < maxBrokers) {
            cands.add(new Alerts.Candidate("broker.missing", "critical", "Broker", "cluster",
                    "Only " + nodes.size() + " of " + maxBrokers + " brokers are online"));
        }

        Set<String> names = get(a.listTopics(new ListTopicsOptions().listInternal(true)).names());
        Map<String, TopicDescription> descs = names.isEmpty() ? Map.of() : get(a.describeTopics(names).allTopicNames());
        List<TopicPartition> allTps = KafkaService.partitionsOf(descs.values());
        Map<TopicPartition, Long> begin = new HashMap<>();
        Map<TopicPartition, Long> end = new HashMap<>();
        kafka.listOffsets(allTps, begin, end);

        if (now - lastLogDirs > LOG_DIRS_EVERY_MS) {
            try {
                KafkaService.LogDirStats st = kafka.logDirStats(nodes);
                brokerBytes = st.brokerBytes();
                topicBytes = st.topicBytes();
            } catch (Exception ignore) {
            }
            lastLogDirs = now;
        }

        Map<Integer, int[]> load = new HashMap<>();
        for (TopicDescription td : descs.values()) {
            for (TopicPartitionInfo p : td.partitions()) {
                if (p.leader() != null && !p.leader().isEmpty()) load.computeIfAbsent(p.leader().id(), k -> new int[2])[0]++;
                p.replicas().forEach(r -> load.computeIfAbsent(r.id(), k -> new int[2])[1]++);
            }
        }

        ArrayNode brokers = s.putArray("brokers");
        List<Node> sorted = new ArrayList<>(nodes);
        sorted.sort(Comparator.comparingInt(Node::id));
        for (Node n : sorted) {
            ObjectNode b = brokers.addObject();
            b.put("id", n.id());
            b.put("host", n.host());
            b.put("port", n.port());
            b.put("rack", n.rack());
            b.put("controller", controller != null && n.id() == controller.id());
            int[] l = load.getOrDefault(n.id(), new int[2]);
            b.put("leaders", l[0]);
            b.put("replicas", l[1]);
            Long bytes = brokerBytes.get(n.id());
            if (bytes != null) b.put("bytes", bytes);
        }

        long dt = prevPollMs == 0 ? 0 : now - prevPollMs;
        Map<String, Long> nextEnd = new HashMap<>();
        ArrayNode topics = s.putArray("topics");
        int partitions = 0, under = 0, offline = 0;
        long messages = 0;
        double clusterRate = 0;
        for (String name : new TreeSet<>(descs.keySet())) {
            TopicDescription td = descs.get(name);
            List<TopicPartitionInfo> parts = td.partitions();
            int rf = parts.isEmpty() ? 0 : parts.get(0).replicas().size();
            int tUnder = 0, tOffline = 0;
            long msgs = 0, endSum = 0;
            for (TopicPartitionInfo p : parts) {
                if (p.leader() == null || p.leader().isEmpty()) tOffline++;
                if (p.isr().size() < p.replicas().size()) tUnder++;
                TopicPartition tp = new TopicPartition(name, p.partition());
                long b = begin.getOrDefault(tp, -1L), e = end.getOrDefault(tp, -1L);
                if (b >= 0 && e >= 0) {
                    msgs += e - b;
                    endSum += e;
                }
            }
            nextEnd.put(name, endSum);
            Long prev = prevTopicEnd.get(name);
            double rate = 0;
            if (prev != null && endSum > prev) {
                lastWrite.put(name, now);
                if (dt > 0) rate = (endSum - prev) * 1000.0 / dt;
            }
            boolean internal = td.isInternal() || name.startsWith("_") || name.startsWith("connect-");
            if (!internal) clusterRate += rate;
            history.add("topic.rate:" + name, now, rate);
            partitions += parts.size();
            under += tUnder;
            offline += tOffline;
            messages += msgs;
            if (tOffline > 0) {
                cands.add(new Alerts.Candidate("topic.offline:" + name, "critical", "Topic", name,
                        tOffline + " partition(s) of " + name + " have no leader"));
            }
            if (tUnder > 0) {
                cands.add(new Alerts.Candidate("topic.urp:" + name, "warning", "Topic", name,
                        tUnder + " partition(s) of " + name + " are under-replicated"));
            }
            ObjectNode t = topics.addObject();
            t.put("name", name);
            t.put("internal", internal);
            t.put("partitions", parts.size());
            t.put("rf", rf);
            t.put("under", tUnder);
            t.put("offline", tOffline);
            t.put("messages", msgs);
            t.put("end", endSum);
            t.put("rate", Math.round(rate * 100) / 100.0);
            t.put("lastWrite", lastWrite.getOrDefault(name, 0L));
            Long bytes = topicBytes.get(name);
            if (bytes != null) t.put("bytes", bytes);
            t.set("spark", history.tail("topic.rate:" + name, 30));
        }
        lastWrite.keySet().retainAll(descs.keySet());

        long totalLag = pollGroups(a, now, dt, end, s, cands);

        history.add("cluster.rate", now, clusterRate);
        history.add("cluster.lag", now, totalLag);
        history.add("cluster.messages", now, messages);
        totals.put("brokers", nodes.size());
        totals.put("brokersExpected", maxBrokers);
        totals.put("topics", descs.size());
        totals.put("partitions", partitions);
        totals.put("underReplicated", under);
        totals.put("offline", offline);
        totals.put("messages", messages);
        totals.put("rate", Math.round(clusterRate * 100) / 100.0);
        totals.put("lag", totalLag);
        long totalBytes = 0;
        for (Long v : brokerBytes.values()) totalBytes += v;
        totals.put("bytes", totalBytes);

        prevTopicEnd = nextEnd;
        prevPollMs = now;
    }

    @SuppressWarnings("deprecation")
    private long pollGroups(Admin a, long now, long dt, Map<TopicPartition, Long> end, ObjectNode s, List<Alerts.Candidate> cands) throws Exception {
        Collection<ConsumerGroupListing> listings = get(a.listConsumerGroups().all());
        List<String> ids = listings.stream().map(ConsumerGroupListing::groupId).sorted().toList();
        ArrayNode groups = s.putArray("groups");
        if (ids.isEmpty()) {
            prevGroupCommitted = new HashMap<>();
            return 0;
        }
        Map<String, KafkaFuture<ConsumerGroupDescription>> descFutures = a.describeConsumerGroups(ids).describedGroups();
        Map<String, KafkaFuture<Map<TopicPartition, OffsetAndMetadata>>> offsetFutures = new LinkedHashMap<>();
        for (String id : ids) offsetFutures.put(id, a.listConsumerGroupOffsets(id).partitionsToOffsetAndMetadata());

        Map<String, Long> nextCommitted = new HashMap<>();
        long clusterLag = 0;
        for (String id : ids) {
            String state = "UNKNOWN";
            int members = 0;
            try {
                ConsumerGroupDescription d = get(descFutures.get(id));
                state = String.valueOf(d.state());
                members = d.members().size();
            } catch (Exception ignore) {
            }
            Map<TopicPartition, OffsetAndMetadata> committed = Map.of();
            try {
                committed = get(offsetFutures.get(id));
            } catch (Exception ignore) {
            }
            List<TopicPartition> tps = new ArrayList<>(committed.keySet());
            tps.sort(Comparator.comparing(TopicPartition::topic).thenComparingInt(TopicPartition::partition));
            long lag = tps.isEmpty() ? -1 : 0;
            long committedSum = 0;
            Set<String> topics = new TreeSet<>();
            Map<String, Long> lagByTopic = new LinkedHashMap<>();
            ArrayNode parts = Json.arr();
            for (TopicPartition tp : tps) {
                OffsetAndMetadata om = committed.get(tp);
                if (om == null) continue;
                topics.add(tp.topic());
                committedSum += om.offset();
                long e = end.getOrDefault(tp, -1L);
                long l = e >= 0 ? Math.max(0, e - om.offset()) : -1;
                if (l > 0) {
                    lag += l;
                    lagByTopic.merge(tp.topic(), l, Long::sum);
                } else {
                    lagByTopic.putIfAbsent(tp.topic(), 0L);
                }
                ObjectNode p = parts.addObject();
                p.put("topic", tp.topic());
                p.put("partition", tp.partition());
                p.put("committed", om.offset());
                p.put("end", e);
                p.put("lag", l);
            }
            nextCommitted.put(id, committedSum);
            Long prev = prevGroupCommitted.get(id);
            double rate = 0;
            if (prev != null && committedSum > prev) {
                groupLastAdvance.put(id, now);
                if (dt > 0) rate = (committedSum - prev) * 1000.0 / dt;
            }
            groupLastAdvance.putIfAbsent(id, now);
            if (lag > 0) clusterLag += lag;
            history.add("group.lag:" + id, now, Math.max(0, lag));
            history.add("group.rate:" + id, now, rate);

            long threshold = cfg.lagThresholdFor(id);
            if (lag > threshold) {
                cands.add(new Alerts.Candidate("group.lag:" + id, "warning", "Consumer lag", id,
                        "Consumer group " + id + " lag is " + lag + " (threshold " + threshold + ")"));
            }
            long idle = now - groupLastAdvance.get(id);
            if (lag > 0 && members > 0 && idle > STALL_MS) {
                cands.add(new Alerts.Candidate("group.stalled:" + id, "warning", "Consumer lag", id,
                        "Consumer group " + id + " has lag " + lag + " but has not committed for " + (idle / 60_000) + " min"));
            }

            ObjectNode g = groups.addObject();
            g.put("id", id);
            g.put("state", state);
            g.put("members", members);
            g.put("lag", lag);
            g.put("rate", Math.round(rate * 100) / 100.0);
            g.put("threshold", threshold);
            g.put("lastCommitAdvance", groupLastAdvance.get(id));
            ArrayNode tn = g.putArray("topics");
            topics.forEach(tn::add);
            ObjectNode lt = g.putObject("lagByTopic");
            lagByTopic.forEach(lt::put);
            g.set("partitions", parts);
            g.set("spark", history.tail("group.lag:" + id, 30));
        }
        prevGroupCommitted = nextCommitted;
        groupLastAdvance.keySet().retainAll(ids);
        return clusterLag;
    }

    private void pollConnect(ObjectNode s, ObjectNode totals, List<Alerts.Candidate> cands) {
        ConnectService.Snapshot cs = connect.snapshot();
        s.set("workers", cs.workers());
        s.set("connectors", cs.connectors());
        int up = 0;
        for (JsonNode w : cs.workers()) {
            if (w.path("reachable").asBoolean()) {
                up++;
            } else {
                String url = w.path("url").asText();
                cands.add(new Alerts.Candidate("connect.worker:" + url, "warning", "Connect", url,
                        "Kafka Connect worker " + url + " is unreachable: " + w.path("error").asText("")));
            }
        }
        int running = 0, failed = 0, paused = 0, failedTasks = 0;
        for (JsonNode c : cs.connectors()) {
            String name = c.path("name").asText();
            String state = c.path("state").asText();
            switch (state) {
                case "RUNNING" -> running++;
                case "FAILED" -> failed++;
                case "PAUSED", "STOPPED" -> paused++;
                default -> {
                }
            }
            if ("FAILED".equals(state)) {
                cands.add(new Alerts.Candidate("connector.failed:" + name, "critical", "Connector", name,
                        "Connector " + name + " is FAILED"));
            }
            for (JsonNode t : c.path("tasks")) {
                if ("FAILED".equals(t.path("state").asText())) {
                    failedTasks++;
                    String tid = name + "/" + t.path("id").asInt();
                    String trace = t.path("trace").asText("");
                    String first = trace.isEmpty() ? "" : ": " + Util.truncate(trace.lines().findFirst().orElse(""), 200);
                    cands.add(new Alerts.Candidate("task.failed:" + tid, "critical", "Connector", tid,
                            "Task " + tid + " is FAILED" + first));
                }
            }
        }
        totals.put("workers", cs.workers().size());
        totals.put("workersUp", up);
        totals.put("connectors", cs.connectors().size());
        totals.put("connectorsRunning", running);
        totals.put("connectorsFailed", failed);
        totals.put("connectorsPaused", paused);
        totals.put("tasksFailed", failedTasks);
    }

    ObjectNode health() {
        ObjectNode o = Json.obj();
        ObjectNode snap = snapshot;
        boolean fresh = System.currentTimeMillis() - lastPoll < Math.max(30_000, cfg.pollSeconds * 5_000L);
        String status = !fresh || !kafkaUp ? "DOWN" : "UP";
        if ("UP".equals(status) && snap != null && snap.path("alerts").path("counts").path("critical").asInt() > 0) status = "DEGRADED";
        o.put("status", status);
        o.put("kafka", kafkaUp ? "UP" : "DOWN");
        if (snap != null) {
            JsonNode t = snap.path("totals");
            o.put("connectWorkersUp", t.path("workersUp").asInt());
            o.put("connectWorkers", t.path("workers").asInt());
            o.put("activeAlerts", snap.path("alerts").path("active").size());
        }
        o.put("lastPoll", lastPoll);
        o.put("version", Util.version());
        return o;
    }

    static final class Metrics {
        private Metrics() {
        }

        static String render(ObjectNode s) {
            StringBuilder b = new StringBuilder(8192);
            JsonNode t = s.path("totals");
            gauge(b, "kafka_monitor_kafka_up", "1 when the monitor can reach Kafka", s.path("cluster").path("up").asBoolean() ? 1 : 0);
            gauge(b, "kafka_brokers", "Brokers online", t.path("brokers").asDouble());
            gauge(b, "kafka_brokers_expected", "Highest broker count seen since start", t.path("brokersExpected").asDouble());
            gauge(b, "kafka_topics", "Number of topics", t.path("topics").asDouble());
            gauge(b, "kafka_partitions", "Number of partitions", t.path("partitions").asDouble());
            gauge(b, "kafka_under_replicated_partitions", "Under-replicated partitions", t.path("underReplicated").asDouble());
            gauge(b, "kafka_offline_partitions", "Partitions without a leader", t.path("offline").asDouble());
            gauge(b, "kafka_produce_rate", "Messages per second written to non-internal topics", t.path("rate").asDouble());

            head(b, "kafka_topic_messages", "Messages currently retained in the topic");
            for (JsonNode x : s.path("topics")) line(b, "kafka_topic_messages", "topic", x.path("name").asText(), x.path("messages").asDouble());
            head(b, "kafka_topic_end_offset", "Sum of partition end offsets");
            for (JsonNode x : s.path("topics")) line(b, "kafka_topic_end_offset", "topic", x.path("name").asText(), x.path("end").asDouble());
            head(b, "kafka_topic_produce_rate", "Messages per second written to the topic");
            for (JsonNode x : s.path("topics")) line(b, "kafka_topic_produce_rate", "topic", x.path("name").asText(), x.path("rate").asDouble());
            head(b, "kafka_topic_size_bytes", "Bytes on disk across all replicas");
            for (JsonNode x : s.path("topics")) {
                if (x.has("bytes")) line(b, "kafka_topic_size_bytes", "topic", x.path("name").asText(), x.path("bytes").asDouble());
            }
            head(b, "kafka_consumergroup_lag", "Consumer group lag per topic");
            for (JsonNode g : s.path("groups")) {
                g.path("lagByTopic").fields().forEachRemaining(e -> b.append("kafka_consumergroup_lag{group=\"").append(esc(g.path("id").asText()))
                        .append("\",topic=\"").append(esc(e.getKey())).append("\"} ").append(num(e.getValue().asDouble())).append('\n'));
            }
            head(b, "kafka_consumergroup_lag_total", "Total consumer group lag");
            for (JsonNode g : s.path("groups")) line(b, "kafka_consumergroup_lag_total", "group", g.path("id").asText(), Math.max(0, g.path("lag").asDouble()));
            head(b, "kafka_consumergroup_members", "Active members in the consumer group");
            for (JsonNode g : s.path("groups")) line(b, "kafka_consumergroup_members", "group", g.path("id").asText(), g.path("members").asDouble());
            head(b, "kafka_consumergroup_commit_rate", "Committed offsets advanced per second");
            for (JsonNode g : s.path("groups")) line(b, "kafka_consumergroup_commit_rate", "group", g.path("id").asText(), g.path("rate").asDouble());

            head(b, "kafka_connect_worker_up", "1 when the Connect worker answers");
            for (JsonNode w : s.path("workers")) line(b, "kafka_connect_worker_up", "url", w.path("url").asText(), w.path("reachable").asBoolean() ? 1 : 0);
            head(b, "kafka_connect_connector_state", "1 for the connector's current state");
            for (JsonNode c : s.path("connectors")) {
                b.append("kafka_connect_connector_state{connector=\"").append(esc(c.path("name").asText()))
                        .append("\",state=\"").append(esc(c.path("state").asText())).append("\"} 1\n");
            }
            head(b, "kafka_connect_connector_failed_tasks", "Failed tasks per connector");
            for (JsonNode c : s.path("connectors")) line(b, "kafka_connect_connector_failed_tasks", "connector", c.path("name").asText(), c.path("failedTasks").asDouble());
            head(b, "kafka_connect_connector_tasks", "Tasks per connector");
            for (JsonNode c : s.path("connectors")) line(b, "kafka_connect_connector_tasks", "connector", c.path("name").asText(), c.path("tasks").size());

            JsonNode counts = s.path("alerts").path("counts");
            head(b, "kafka_monitor_alerts_active", "Active alerts by severity");
            line(b, "kafka_monitor_alerts_active", "severity", "critical", counts.path("critical").asDouble());
            line(b, "kafka_monitor_alerts_active", "severity", "warning", counts.path("warning").asDouble());
            return b.toString();
        }

        private static void gauge(StringBuilder b, String name, String help, double v) {
            head(b, name, help);
            b.append(name).append(' ').append(num(v)).append('\n');
        }

        private static void head(StringBuilder b, String name, String help) {
            b.append("# HELP ").append(name).append(' ').append(help).append('\n');
            b.append("# TYPE ").append(name).append(" gauge\n");
        }

        private static void line(StringBuilder b, String name, String label, String value, double v) {
            b.append(name).append('{').append(label).append("=\"").append(esc(value)).append("\"} ").append(num(v)).append('\n');
        }

        private static String esc(String s) {
            return s.replace("\\", "\\\\").replace("\"", "\\\"").replace("\n", "\\n");
        }

        private static String num(double v) {
            return v == Math.rint(v) && Math.abs(v) < 1e15 ? String.valueOf((long) v) : String.format(Locale.ROOT, "%.4f", v);
        }
    }
}
