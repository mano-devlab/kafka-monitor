package com.splashbi.kafkamonitor;

import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.apache.kafka.clients.admin.Admin;
import org.apache.kafka.clients.admin.AdminClientConfig;
import org.apache.kafka.clients.admin.AlterConfigOp;
import org.apache.kafka.clients.admin.Config;
import org.apache.kafka.clients.admin.ConfigEntry;
import org.apache.kafka.clients.admin.ConsumerGroupDescription;
import org.apache.kafka.clients.admin.DescribeConfigsOptions;
import org.apache.kafka.clients.admin.ListOffsetsResult;
import org.apache.kafka.clients.admin.LogDirDescription;
import org.apache.kafka.clients.admin.MemberDescription;
import org.apache.kafka.clients.admin.NewPartitions;
import org.apache.kafka.clients.admin.NewTopic;
import org.apache.kafka.clients.admin.OffsetSpec;
import org.apache.kafka.clients.admin.RecordsToDelete;
import org.apache.kafka.clients.admin.ReplicaInfo;
import org.apache.kafka.clients.admin.TopicDescription;
import org.apache.kafka.clients.consumer.ConsumerConfig;
import org.apache.kafka.clients.consumer.ConsumerRecord;
import org.apache.kafka.clients.consumer.KafkaConsumer;
import org.apache.kafka.clients.consumer.OffsetAndMetadata;
import org.apache.kafka.clients.consumer.OffsetAndTimestamp;
import org.apache.kafka.clients.producer.KafkaProducer;
import org.apache.kafka.clients.producer.ProducerConfig;
import org.apache.kafka.clients.producer.ProducerRecord;
import org.apache.kafka.clients.producer.RecordMetadata;
import org.apache.kafka.common.KafkaFuture;
import org.apache.kafka.common.Node;
import org.apache.kafka.common.PartitionInfo;
import org.apache.kafka.common.TopicPartition;
import org.apache.kafka.common.TopicPartitionInfo;
import org.apache.kafka.common.acl.AccessControlEntry;
import org.apache.kafka.common.acl.AccessControlEntryFilter;
import org.apache.kafka.common.acl.AclBinding;
import org.apache.kafka.common.acl.AclBindingFilter;
import org.apache.kafka.common.acl.AclOperation;
import org.apache.kafka.common.acl.AclPermissionType;
import org.apache.kafka.common.config.ConfigResource;
import org.apache.kafka.common.errors.SecurityDisabledException;
import org.apache.kafka.common.header.Header;
import org.apache.kafka.common.header.internals.RecordHeader;
import org.apache.kafka.common.resource.PatternType;
import org.apache.kafka.common.resource.ResourcePattern;
import org.apache.kafka.common.resource.ResourcePatternFilter;
import org.apache.kafka.common.resource.ResourceType;
import org.apache.kafka.common.serialization.ByteArrayDeserializer;
import org.apache.kafka.common.serialization.ByteArraySerializer;

import java.nio.ByteBuffer;
import java.nio.CharBuffer;
import java.nio.charset.CharacterCodingException;
import java.nio.charset.CharsetDecoder;
import java.nio.charset.CodingErrorAction;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.Base64;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Properties;
import java.util.Set;
import java.util.TreeMap;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

final class KafkaService implements AutoCloseable {

    static final int TIMEOUT_SEC = 10;
    static final int MAX_VALUE_CHARS = 200_000;
    static final long TAIL_MAX_MS = Duration.ofMinutes(30).toMillis();
    private static final Pattern TOPIC_NAME = Pattern.compile("[a-zA-Z0-9._-]{1,249}");

    private final MonitorConfig cfg;
    private final AtomicInteger liveTails = new AtomicInteger();
    private Admin admin;
    private KafkaProducer<byte[], byte[]> producer;

    KafkaService(MonitorConfig cfg) {
        this.cfg = cfg;
    }

    synchronized Admin admin() {
        if (admin == null) {
            Properties p = clientProps("kafka-monitor-admin");
            p.putIfAbsent(AdminClientConfig.REQUEST_TIMEOUT_MS_CONFIG, String.valueOf(TIMEOUT_SEC * 1000));
            p.putIfAbsent(AdminClientConfig.DEFAULT_API_TIMEOUT_MS_CONFIG, String.valueOf(TIMEOUT_SEC * 1000));
            admin = Admin.create(p);
        }
        return admin;
    }

    synchronized void resetAdmin() {
        if (admin != null) {
            try {
                admin.close(Duration.ofSeconds(2));
            } catch (Exception ignore) {
            }
            admin = null;
        }
    }

    private synchronized KafkaProducer<byte[], byte[]> producer() {
        if (producer == null) {
            Properties p = clientProps("kafka-monitor-producer");
            p.put(ProducerConfig.KEY_SERIALIZER_CLASS_CONFIG, ByteArraySerializer.class.getName());
            p.put(ProducerConfig.VALUE_SERIALIZER_CLASS_CONFIG, ByteArraySerializer.class.getName());
            p.putIfAbsent(ProducerConfig.ACKS_CONFIG, "all");
            p.putIfAbsent(ProducerConfig.DELIVERY_TIMEOUT_MS_CONFIG, "15000");
            p.putIfAbsent(ProducerConfig.REQUEST_TIMEOUT_MS_CONFIG, "10000");
            p.putIfAbsent(ProducerConfig.MAX_BLOCK_MS_CONFIG, "10000");
            producer = new KafkaProducer<>(p);
        }
        return producer;
    }

    @Override
    public synchronized void close() {
        resetAdmin();
        if (producer != null) {
            producer.close(Duration.ofSeconds(2));
            producer = null;
        }
    }

    Properties clientProps(String clientId) {
        Properties p = new Properties();
        p.putAll(cfg.kafkaProps);
        p.put(AdminClientConfig.CLIENT_ID_CONFIG, clientId);
        return p;
    }

    Properties consumerProps() {
        Properties p = clientProps("kafka-monitor-reader");
        p.remove(ConsumerConfig.GROUP_ID_CONFIG);
        p.put(ConsumerConfig.KEY_DESERIALIZER_CLASS_CONFIG, ByteArrayDeserializer.class.getName());
        p.put(ConsumerConfig.VALUE_DESERIALIZER_CLASS_CONFIG, ByteArrayDeserializer.class.getName());
        p.put(ConsumerConfig.ENABLE_AUTO_COMMIT_CONFIG, "false");
        p.putIfAbsent(ConsumerConfig.REQUEST_TIMEOUT_MS_CONFIG, "10000");
        p.putIfAbsent(ConsumerConfig.DEFAULT_API_TIMEOUT_MS_CONFIG, "10000");
        p.put(ConsumerConfig.MAX_POLL_RECORDS_CONFIG, "500");
        return p;
    }

    static <T> T get(KafkaFuture<T> f) throws Exception {
        return f.get(TIMEOUT_SEC, TimeUnit.SECONDS);
    }

    static long offsetOrMinus(KafkaFuture<ListOffsetsResult.ListOffsetsResultInfo> f) {
        try {
            return get(f).offset();
        } catch (Exception e) {
            return -1;
        }
    }

    void listOffsets(Collection<TopicPartition> tps, Map<TopicPartition, Long> begin, Map<TopicPartition, Long> end) {
        if (tps.isEmpty()) return;
        Map<TopicPartition, OffsetSpec> earliest = new HashMap<>();
        Map<TopicPartition, OffsetSpec> latest = new HashMap<>();
        for (TopicPartition tp : tps) {
            earliest.put(tp, OffsetSpec.earliest());
            latest.put(tp, OffsetSpec.latest());
        }
        ListOffsetsResult er = admin().listOffsets(earliest);
        ListOffsetsResult lr = admin().listOffsets(latest);
        for (TopicPartition tp : tps) {
            if (begin != null) begin.put(tp, offsetOrMinus(er.partitionResult(tp)));
            end.put(tp, offsetOrMinus(lr.partitionResult(tp)));
        }
    }

    static List<TopicPartition> partitionsOf(Collection<TopicDescription> descs) {
        List<TopicPartition> tps = new ArrayList<>();
        for (TopicDescription td : descs) {
            for (TopicPartitionInfo p : td.partitions()) tps.add(new TopicPartition(td.name(), p.partition()));
        }
        return tps;
    }

    private TopicDescription describe(String topic) throws Exception {
        return get(admin().describeTopics(List.of(topic)).allTopicNames()).get(topic);
    }

    // ── topics ────────────────────────────────────────────────────────────────

    ObjectNode topicDetail(String topic) throws Exception {
        TopicDescription td = describe(topic);
        List<TopicPartition> tps = partitionsOf(List.of(td));
        Map<TopicPartition, Long> begin = new HashMap<>();
        Map<TopicPartition, Long> end = new HashMap<>();
        listOffsets(tps, begin, end);

        ObjectNode o = Json.obj();
        o.put("name", topic);
        o.put("internal", td.isInternal());
        o.put("topicId", String.valueOf(td.topicId()));
        ArrayNode parts = o.putArray("partitions");
        for (TopicPartitionInfo p : td.partitions()) {
            TopicPartition tp = new TopicPartition(topic, p.partition());
            long b = begin.getOrDefault(tp, -1L), e = end.getOrDefault(tp, -1L);
            ObjectNode n = parts.addObject();
            n.put("id", p.partition());
            n.put("leader", p.leader() == null || p.leader().isEmpty() ? -1 : p.leader().id());
            ArrayNode replicas = n.putArray("replicas");
            p.replicas().forEach(r -> replicas.add(r.id()));
            ArrayNode isr = n.putArray("isr");
            p.isr().forEach(r -> isr.add(r.id()));
            n.put("inSync", p.isr().size() >= p.replicas().size());
            n.put("preferredLeader", !p.replicas().isEmpty() && p.leader() != null && p.replicas().get(0).id() == p.leader().id());
            n.put("earliest", b);
            n.put("latest", e);
            n.put("messages", b >= 0 && e >= 0 ? e - b : -1);
        }
        o.set("configs", configs(new ConfigResource(ConfigResource.Type.TOPIC, topic)));
        return o;
    }

    ArrayNode configs(ConfigResource resource) throws Exception {
        Map<ConfigResource, Config> m = get(admin().describeConfigs(List.of(resource),
                new DescribeConfigsOptions().includeDocumentation(true)).all());
        ArrayNode a = Json.arr();
        Config c = m.get(resource);
        if (c == null) return a;
        List<ConfigEntry> entries = new ArrayList<>(c.entries());
        entries.sort(Comparator.comparing(ConfigEntry::name));
        for (ConfigEntry e : entries) {
            ObjectNode n = a.addObject();
            n.put("name", e.name());
            boolean sensitive = e.isSensitive() || MonitorConfig.SECRET_KEY.matcher(e.name()).matches();
            n.put("value", sensitive && e.value() != null ? Util.MASK : e.value());
            n.put("source", String.valueOf(e.source()));
            n.put("isDefault", resource.type() == ConfigResource.Type.TOPIC
                    ? e.source() != ConfigEntry.ConfigSource.DYNAMIC_TOPIC_CONFIG
                    : e.source() == ConfigEntry.ConfigSource.DEFAULT_CONFIG);
            n.put("readOnly", e.isReadOnly());
            n.put("sensitive", sensitive);
            n.put("type", String.valueOf(e.type()));
            if (e.documentation() != null) n.put("doc", e.documentation());
        }
        return a;
    }

    ObjectNode createTopic(String name, int partitions, short rf, Map<String, String> configs) throws Exception {
        if (name == null || !TOPIC_NAME.matcher(name).matches() || ".".equals(name) || "..".equals(name)) {
            throw new IllegalArgumentException("Topic name must be 1-249 characters of a-z, A-Z, 0-9, '.', '_' or '-'");
        }
        if (partitions < 1) throw new IllegalArgumentException("Partitions must be at least 1");
        if (rf < 1) throw new IllegalArgumentException("Replication factor must be at least 1");
        NewTopic t = new NewTopic(name, partitions, rf);
        Map<String, String> c = new LinkedHashMap<>();
        configs.forEach((k, v) -> {
            if (!Util.blank(k) && v != null && !v.isBlank()) c.put(k.trim(), v.trim());
        });
        if (!c.isEmpty()) t.configs(c);
        get(admin().createTopics(List.of(t)).all());
        ObjectNode o = Json.obj();
        o.put("created", name);
        return o;
    }

    static boolean protectedTopic(String name) {
        return name.startsWith("__");
    }

    ObjectNode deleteTopics(List<String> names) throws Exception {
        if (names.isEmpty()) throw new IllegalArgumentException("No topics selected");
        for (String n : names) {
            if (protectedTopic(n)) throw new IllegalArgumentException("Internal topic " + n + " cannot be deleted from the monitor");
        }
        Map<String, KafkaFuture<Void>> results = admin().deleteTopics(names).topicNameValues();
        ObjectNode o = Json.obj();
        ArrayNode deleted = o.putArray("deleted");
        ObjectNode failed = o.putObject("failed");
        for (String n : names) {
            try {
                get(results.get(n));
                deleted.add(n);
            } catch (Exception e) {
                failed.put(n, Util.rootMessage(e));
            }
        }
        return o;
    }

    void alterTopicConfig(String topic, Map<String, String> set, List<String> delete) throws Exception {
        ConfigResource r = new ConfigResource(ConfigResource.Type.TOPIC, topic);
        List<AlterConfigOp> ops = new ArrayList<>();
        set.forEach((k, v) -> {
            if (Util.blank(k)) throw new IllegalArgumentException("Config name is empty");
            ops.add(new AlterConfigOp(new ConfigEntry(k.trim(), v == null ? "" : v.trim()), AlterConfigOp.OpType.SET));
        });
        for (String k : delete) {
            if (!Util.blank(k)) ops.add(new AlterConfigOp(new ConfigEntry(k.trim(), null), AlterConfigOp.OpType.DELETE));
        }
        if (ops.isEmpty()) throw new IllegalArgumentException("No config changes");
        get(admin().incrementalAlterConfigs(Map.of(r, ops)).all());
    }

    void addPartitions(String topic, int count) throws Exception {
        TopicDescription td = describe(topic);
        if (count <= td.partitions().size()) {
            throw new IllegalArgumentException("New partition count must be greater than the current " + td.partitions().size());
        }
        get(admin().createPartitions(Map.of(topic, NewPartitions.increaseTo(count))).all());
    }

    ObjectNode purge(String topic, Integer partition) throws Exception {
        TopicDescription td = describe(topic);
        List<TopicPartition> tps = partitionsOf(List.of(td)).stream()
                .filter(tp -> partition == null || tp.partition() == partition).toList();
        if (tps.isEmpty()) throw new IllegalArgumentException("Partition not found");
        Map<TopicPartition, Long> end = new HashMap<>();
        listOffsets(tps, null, end);
        Map<TopicPartition, RecordsToDelete> req = new HashMap<>();
        for (TopicPartition tp : tps) {
            long e = end.getOrDefault(tp, -1L);
            if (e > 0) req.put(tp, RecordsToDelete.beforeOffset(e));
        }
        ObjectNode o = Json.obj();
        ArrayNode rows = o.putArray("partitions");
        if (!req.isEmpty()) {
            var res = admin().deleteRecords(req).lowWatermarks();
            for (TopicPartition tp : req.keySet()) {
                ObjectNode n = rows.addObject();
                n.put("partition", tp.partition());
                try {
                    n.put("lowWatermark", get(res.get(tp)).lowWatermark());
                } catch (Exception e) {
                    n.put("error", Util.rootMessage(e));
                }
            }
        }
        return o;
    }

    // ── messages ──────────────────────────────────────────────────────────────

    ObjectNode browse(String topic, String mode, Integer partition, Long offset, Long timestamp, int limit, String search) throws Exception {
        String q = Util.blank(search) ? null : search.toLowerCase(Locale.ROOT);
        List<ConsumerRecord<byte[], byte[]>> out = new ArrayList<>();
        ObjectNode o = Json.obj();
        o.put("topic", topic);
        o.put("mode", mode);
        int scanned = 0;
        try (KafkaConsumer<byte[], byte[]> consumer = new KafkaConsumer<>(consumerProps())) {
            List<PartitionInfo> infos = consumer.partitionsFor(topic, Duration.ofSeconds(TIMEOUT_SEC));
            List<TopicPartition> tps = infos == null ? List.of() : infos.stream()
                    .map(pi -> new TopicPartition(topic, pi.partition()))
                    .filter(tp -> partition == null || tp.partition() == partition)
                    .sorted(Comparator.comparingInt(TopicPartition::partition))
                    .toList();
            if (tps.isEmpty()) throw new NotFound("Topic or partition not found");
            if ("offset".equals(mode) && (partition == null || offset == null)) {
                throw new IllegalArgumentException("Offset mode needs a partition and an offset");
            }
            if ("timestamp".equals(mode) && timestamp == null) throw new IllegalArgumentException("Timestamp mode needs a time");

            Map<TopicPartition, Long> b = consumer.beginningOffsets(tps);
            Map<TopicPartition, Long> e = consumer.endOffsets(tps);
            Map<TopicPartition, Long> times = new HashMap<>();
            if ("timestamp".equals(mode)) tps.forEach(tp -> times.put(tp, timestamp));
            Map<TopicPartition, OffsetAndTimestamp> byTime = times.isEmpty() ? Map.of() : consumer.offsetsForTimes(times);

            int window = q == null ? limit : Math.max(limit, cfg.browseMaxScan / tps.size());
            Map<TopicPartition, Long> start = new HashMap<>();
            Map<TopicPartition, Long> stop = new HashMap<>();
            ArrayNode pinfo = o.putArray("partitions");
            for (TopicPartition tp : tps) {
                long lo = b.getOrDefault(tp, 0L), hi = e.getOrDefault(tp, 0L);
                ObjectNode pn = pinfo.addObject();
                pn.put("partition", tp.partition());
                pn.put("earliest", lo);
                pn.put("latest", hi);
                long s;
                switch (mode) {
                    case "oldest" -> s = lo;
                    case "offset" -> s = Math.max(lo, Math.min(hi, offset));
                    case "timestamp" -> {
                        OffsetAndTimestamp ot = byTime.get(tp);
                        s = ot == null ? hi : ot.offset();
                    }
                    default -> s = Math.max(lo, hi - window);
                }
                long t = "newest".equals(mode) ? hi : Math.min(hi, s + window);
                if (s < t) {
                    start.put(tp, s);
                    stop.put(tp, t);
                }
            }
            if (!stop.isEmpty()) {
                consumer.assign(stop.keySet());
                start.forEach(consumer::seek);
                long deadline = System.currentTimeMillis() + 10_000;
                Map<TopicPartition, Long> pending = new HashMap<>(stop);
                while (!pending.isEmpty() && System.currentTimeMillis() < deadline) {
                    for (ConsumerRecord<byte[], byte[]> r : consumer.poll(Duration.ofMillis(400))) {
                        Long end = stop.get(new TopicPartition(r.topic(), r.partition()));
                        if (end == null || r.offset() >= end) continue;
                        scanned++;
                        if (q == null || matches(r, q)) out.add(r);
                    }
                    pending.entrySet().removeIf(en -> consumer.position(en.getKey()) >= en.getValue());
                }
                o.put("incomplete", !pending.isEmpty());
            }
        }
        Comparator<ConsumerRecord<byte[], byte[]>> asc = Comparator.<ConsumerRecord<byte[], byte[]>>comparingLong(ConsumerRecord::timestamp)
                .thenComparingInt(ConsumerRecord::partition).thenComparingLong(ConsumerRecord::offset);
        out.sort("newest".equals(mode) ? asc.reversed() : asc);
        o.put("scanned", scanned);
        o.put("matched", out.size());
        ArrayNode msgs = o.putArray("messages");
        for (int i = 0; i < Math.min(limit, out.size()); i++) msgs.add(record(out.get(i)));
        return o;
    }

    private static boolean matches(ConsumerRecord<byte[], byte[]> r, String q) {
        if (contains(r.key(), q) || contains(r.value(), q)) return true;
        for (Header h : r.headers()) {
            if (h.key().toLowerCase(Locale.ROOT).contains(q) || contains(h.value(), q)) return true;
        }
        return false;
    }

    private static boolean contains(byte[] b, String q) {
        return b != null && new String(b, StandardCharsets.UTF_8).toLowerCase(Locale.ROOT).contains(q);
    }

    static ObjectNode record(ConsumerRecord<byte[], byte[]> r) {
        ObjectNode n = Json.obj();
        n.put("partition", r.partition());
        n.put("offset", r.offset());
        n.put("timestamp", r.timestamp());
        n.put("timestampType", String.valueOf(r.timestampType()));
        decode(n, "key", r.key());
        decode(n, "value", r.value());
        n.put("size", Math.max(0, r.serializedValueSize()));
        n.put("keySize", Math.max(0, r.serializedKeySize()));
        ArrayNode h = n.putArray("headers");
        for (Header header : r.headers()) {
            ObjectNode hn = h.addObject();
            hn.put("key", header.key());
            hn.put("value", header.value() == null ? null : new String(header.value(), StandardCharsets.UTF_8));
        }
        return n;
    }

    private static void decode(ObjectNode n, String field, byte[] b) {
        if (b == null) {
            n.putNull(field);
            n.put(field + "Format", "null");
            return;
        }
        String text = utf8(b);
        String format;
        String shown;
        if (text != null) {
            String t = text.stripLeading();
            format = t.startsWith("{") || t.startsWith("[") ? "json" : "text";
            shown = text;
        } else if (b.length >= 5 && b[0] == 0) {
            format = "schema-registry #" + ByteBuffer.wrap(b, 1, 4).getInt();
            shown = Base64.getEncoder().encodeToString(b);
        } else {
            format = "binary";
            shown = Base64.getEncoder().encodeToString(b);
        }
        boolean truncated = shown.length() > MAX_VALUE_CHARS;
        n.put(field, truncated ? shown.substring(0, MAX_VALUE_CHARS) : shown);
        n.put(field + "Format", format);
        if (truncated) n.put(field + "Truncated", true);
    }

    private static String utf8(byte[] b) {
        CharsetDecoder d = StandardCharsets.UTF_8.newDecoder()
                .onMalformedInput(CodingErrorAction.REPORT).onUnmappableCharacter(CodingErrorAction.REPORT);
        try {
            CharBuffer cb = d.decode(ByteBuffer.wrap(b));
            for (int i = 0; i < cb.length(); i++) {
                char c = cb.charAt(i);
                if (c < 0x20 && c != '\n' && c != '\r' && c != '\t') return null;
            }
            return cb.toString();
        } catch (CharacterCodingException e) {
            return null;
        }
    }

    ObjectNode produce(String topic, Integer partition, String key, String value, Map<String, String> headers, int count) throws Exception {
        if (Util.blank(topic)) throw new IllegalArgumentException("topic is required");
        int n = Math.max(1, Math.min(1000, count));
        List<RecordHeader> hs = new ArrayList<>();
        headers.forEach((k, v) -> {
            if (!Util.blank(k)) hs.add(new RecordHeader(k, v == null ? null : v.getBytes(StandardCharsets.UTF_8)));
        });
        byte[] k = key == null || key.isEmpty() ? null : key.getBytes(StandardCharsets.UTF_8);
        byte[] v = value == null ? null : value.getBytes(StandardCharsets.UTF_8);
        RecordMetadata last = null;
        for (int i = 0; i < n; i++) {
            ProducerRecord<byte[], byte[]> rec = new ProducerRecord<>(topic, partition, k, v, new ArrayList<>(hs));
            last = producer().send(rec).get(15, TimeUnit.SECONDS);
        }
        ObjectNode o = Json.obj();
        o.put("count", n);
        o.put("partition", last.partition());
        o.put("offset", last.offset());
        o.put("timestamp", last.timestamp());
        return o;
    }

    boolean tryAcquireTail() {
        if (liveTails.incrementAndGet() > cfg.maxLiveTails) {
            liveTails.decrementAndGet();
            return false;
        }
        return true;
    }

    void runTailAborted() {
        liveTails.decrementAndGet();
    }

    void runTail(String topic, Integer partition, String search, SseClient client) {
        String q = Util.blank(search) ? null : search.toLowerCase(Locale.ROOT);
        try (KafkaConsumer<byte[], byte[]> consumer = new KafkaConsumer<>(consumerProps())) {
            List<PartitionInfo> infos = consumer.partitionsFor(topic, Duration.ofSeconds(TIMEOUT_SEC));
            if (infos == null || infos.isEmpty()) {
                client.send("fail", "{\"error\":\"Topic not found\"}");
                return;
            }
            List<TopicPartition> tps = infos.stream().map(pi -> new TopicPartition(topic, pi.partition()))
                    .filter(tp -> partition == null || tp.partition() == partition).toList();
            consumer.assign(tps);
            consumer.seekToEnd(tps);
            tps.forEach(consumer::position);
            if (!client.send("ready", "{}")) return;
            long started = System.currentTimeMillis();
            long lastPing = started;
            while (client.isOpen() && System.currentTimeMillis() - started < TAIL_MAX_MS) {
                for (ConsumerRecord<byte[], byte[]> r : consumer.poll(Duration.ofSeconds(1))) {
                    if (q != null && !matches(r, q)) continue;
                    if (!client.send("msg", Json.write(record(r)))) return;
                }
                if (System.currentTimeMillis() - lastPing > 15_000) {
                    if (!client.ping()) return;
                    lastPing = System.currentTimeMillis();
                }
            }
            client.send("end", "{\"reason\":\"Live tail stops after 30 minutes\"}");
        } catch (Exception e) {
            client.send("fail", Json.write(Json.obj().put("error", Util.rootMessage(e))));
        } finally {
            liveTails.decrementAndGet();
            client.close();
        }
    }

    // ── consumer groups ───────────────────────────────────────────────────────

    @SuppressWarnings("deprecation")
    ObjectNode groupDetail(String id) throws Exception {
        ConsumerGroupDescription d = get(admin().describeConsumerGroups(List.of(id)).describedGroups().get(id));
        Map<TopicPartition, OffsetAndMetadata> committed = get(admin().listConsumerGroupOffsets(id).partitionsToOffsetAndMetadata());
        Set<TopicPartition> all = new HashSet<>(committed.keySet());
        Map<TopicPartition, MemberDescription> owner = new HashMap<>();
        for (MemberDescription m : d.members()) {
            for (TopicPartition tp : m.assignment().topicPartitions()) {
                owner.put(tp, m);
                all.add(tp);
            }
        }
        Map<TopicPartition, Long> begin = new HashMap<>();
        Map<TopicPartition, Long> end = new HashMap<>();
        listOffsets(all, begin, end);

        ObjectNode o = Json.obj();
        o.put("id", id);
        o.put("state", String.valueOf(d.state()));
        o.put("assignor", d.partitionAssignor());
        o.put("simple", d.isSimpleConsumerGroup());
        o.put("coordinator", d.coordinator() == null ? -1 : d.coordinator().id());
        ArrayNode members = o.putArray("members");
        for (MemberDescription m : d.members()) {
            ObjectNode mn = members.addObject();
            mn.put("memberId", m.consumerId());
            mn.put("clientId", m.clientId());
            mn.put("host", m.host());
            mn.put("instanceId", m.groupInstanceId().orElse(null));
            ArrayNode as = mn.putArray("assignment");
            m.assignment().topicPartitions().stream()
                    .sorted(Comparator.comparing(TopicPartition::topic).thenComparingInt(TopicPartition::partition))
                    .forEach(tp -> as.add(tp.topic() + "-" + tp.partition()));
        }
        ArrayNode parts = o.putArray("partitions");
        long total = 0;
        List<TopicPartition> sorted = new ArrayList<>(all);
        sorted.sort(Comparator.comparing(TopicPartition::topic).thenComparingInt(TopicPartition::partition));
        for (TopicPartition tp : sorted) {
            OffsetAndMetadata om = committed.get(tp);
            long e = end.getOrDefault(tp, -1L);
            ObjectNode n = parts.addObject();
            n.put("topic", tp.topic());
            n.put("partition", tp.partition());
            n.put("committed", om == null ? -1 : om.offset());
            n.put("earliest", begin.getOrDefault(tp, -1L));
            n.put("latest", e);
            long lag = om != null && e >= 0 ? Math.max(0, e - om.offset()) : -1;
            n.put("lag", lag);
            if (lag > 0) total += lag;
            if (om != null && om.metadata() != null && !om.metadata().isEmpty()) n.put("metadata", om.metadata());
            MemberDescription m = owner.get(tp);
            if (m != null) {
                n.put("clientId", m.clientId());
                n.put("host", m.host());
            }
        }
        o.put("lag", total);
        return o;
    }

    ObjectNode resetOffsets(String group, String topic, Integer partition, String strategy, String value, boolean dryRun) throws Exception {
        ConsumerGroupDescription d = get(admin().describeConsumerGroups(List.of(group)).describedGroups().get(group));
        if (!dryRun && !d.members().isEmpty()) {
            throw new IllegalStateException("Group " + group + " has " + d.members().size()
                    + " active member(s). Stop the consumers (or the connector) before resetting offsets.");
        }
        TopicDescription td = describe(topic);
        List<TopicPartition> tps = partitionsOf(List.of(td)).stream()
                .filter(tp -> partition == null || tp.partition() == partition).toList();
        if (tps.isEmpty()) throw new IllegalArgumentException("Partition not found");
        Map<TopicPartition, OffsetAndMetadata> committed = get(admin().listConsumerGroupOffsets(group).partitionsToOffsetAndMetadata());
        Map<TopicPartition, Long> begin = new HashMap<>();
        Map<TopicPartition, Long> end = new HashMap<>();
        listOffsets(tps, begin, end);

        Map<TopicPartition, Long> target = new LinkedHashMap<>();
        switch (strategy) {
            case "earliest" -> tps.forEach(tp -> target.put(tp, begin.get(tp)));
            case "latest" -> tps.forEach(tp -> target.put(tp, end.get(tp)));
            case "offset" -> {
                long off = parseLong(value, "offset");
                tps.forEach(tp -> target.put(tp, clamp(off, begin.get(tp), end.get(tp))));
            }
            case "shift" -> {
                long by = parseLong(value, "shift");
                tps.forEach(tp -> {
                    OffsetAndMetadata om = committed.get(tp);
                    long cur = om == null ? end.get(tp) : om.offset();
                    target.put(tp, clamp(cur + by, begin.get(tp), end.get(tp)));
                });
            }
            case "timestamp" -> {
                long ts = parseTime(value);
                Map<TopicPartition, OffsetSpec> spec = new HashMap<>();
                tps.forEach(tp -> spec.put(tp, OffsetSpec.forTimestamp(ts)));
                ListOffsetsResult r = admin().listOffsets(spec);
                for (TopicPartition tp : tps) {
                    long off = offsetOrMinus(r.partitionResult(tp));
                    target.put(tp, off < 0 ? end.get(tp) : off);
                }
            }
            default -> throw new IllegalArgumentException("Unknown strategy " + strategy);
        }

        ObjectNode o = Json.obj();
        o.put("group", group);
        o.put("topic", topic);
        o.put("strategy", strategy);
        o.put("dryRun", dryRun);
        o.put("activeMembers", d.members().size());
        ArrayNode rows = o.putArray("rows");
        Map<TopicPartition, OffsetAndMetadata> apply = new HashMap<>();
        for (Map.Entry<TopicPartition, Long> en : target.entrySet()) {
            TopicPartition tp = en.getKey();
            OffsetAndMetadata om = committed.get(tp);
            ObjectNode n = rows.addObject();
            n.put("partition", tp.partition());
            n.put("current", om == null ? -1 : om.offset());
            n.put("target", en.getValue());
            n.put("earliest", begin.get(tp));
            n.put("latest", end.get(tp));
            n.put("lagAfter", Math.max(0, end.get(tp) - en.getValue()));
            apply.put(tp, new OffsetAndMetadata(en.getValue()));
        }
        if (!dryRun) get(admin().alterConsumerGroupOffsets(group, apply).all());
        return o;
    }

    void deleteGroup(String group) throws Exception {
        get(admin().deleteConsumerGroups(List.of(group)).all());
    }

    void deleteGroupOffsets(String group, String topic) throws Exception {
        Map<TopicPartition, OffsetAndMetadata> committed = get(admin().listConsumerGroupOffsets(group).partitionsToOffsetAndMetadata());
        Set<TopicPartition> tps = committed.keySet().stream().filter(tp -> tp.topic().equals(topic)).collect(Collectors.toSet());
        if (tps.isEmpty()) throw new IllegalArgumentException("Group " + group + " has no committed offsets for " + topic);
        get(admin().deleteConsumerGroupOffsets(group, tps).all());
    }

    // ── brokers ───────────────────────────────────────────────────────────────

    ObjectNode brokerDetail(int id) throws Exception {
        ObjectNode o = Json.obj();
        o.put("id", id);
        o.set("configs", configs(new ConfigResource(ConfigResource.Type.BROKER, String.valueOf(id))));
        ArrayNode dirs = o.putArray("logDirs");
        try {
            Map<Integer, Map<String, LogDirDescription>> all = get(admin().describeLogDirs(List.of(id)).allDescriptions());
            for (Map.Entry<String, LogDirDescription> en : all.getOrDefault(id, Map.of()).entrySet()) {
                LogDirDescription ld = en.getValue();
                ObjectNode n = dirs.addObject();
                n.put("path", en.getKey());
                if (ld.error() != null) n.put("error", Util.rootMessage(ld.error()));
                ld.totalBytes().ifPresent(v -> n.put("totalBytes", v));
                ld.usableBytes().ifPresent(v -> n.put("usableBytes", v));
                Map<String, long[]> byTopic = new TreeMap<>();
                long size = 0;
                for (Map.Entry<TopicPartition, ReplicaInfo> r : ld.replicaInfos().entrySet()) {
                    size += r.getValue().size();
                    long[] agg = byTopic.computeIfAbsent(r.getKey().topic(), k -> new long[2]);
                    agg[0] += r.getValue().size();
                    agg[1]++;
                }
                n.put("sizeBytes", size);
                n.put("replicas", ld.replicaInfos().size());
                ArrayNode topics = n.putArray("topics");
                byTopic.entrySet().stream().sorted((a, b) -> Long.compare(b.getValue()[0], a.getValue()[0])).limit(50)
                        .forEach(t -> topics.addObject().put("topic", t.getKey()).put("bytes", t.getValue()[0]).put("replicas", t.getValue()[1]));
            }
        } catch (Exception e) {
            o.put("logDirsError", Util.rootMessage(e));
        }
        return o;
    }

    record LogDirStats(Map<Integer, Long> brokerBytes, Map<String, Long> topicBytes) {
    }

    LogDirStats logDirStats(Collection<Node> nodes) throws Exception {
        List<Integer> ids = nodes.stream().map(Node::id).toList();
        Map<Integer, Map<String, LogDirDescription>> all = get(admin().describeLogDirs(ids).allDescriptions());
        Map<Integer, Long> brokers = new HashMap<>();
        Map<String, Long> topics = new HashMap<>();
        all.forEach((broker, dirs) -> dirs.values().forEach(ld -> ld.replicaInfos().forEach((tp, ri) -> {
            brokers.merge(broker, ri.size(), Long::sum);
            topics.merge(tp.topic(), ri.size(), Long::sum);
        })));
        return new LogDirStats(brokers, topics);
    }

    // ── ACLs ──────────────────────────────────────────────────────────────────

    ObjectNode acls() throws Exception {
        ObjectNode o = Json.obj();
        ArrayNode a = o.putArray("acls");
        try {
            Collection<AclBinding> list = get(admin().describeAcls(AclBindingFilter.ANY).values());
            for (AclBinding b : list) a.add(acl(b));
            o.put("enabled", true);
        } catch (Exception e) {
            if (Util.unwrap(e) instanceof SecurityDisabledException || Util.rootMessage(e).toLowerCase(Locale.ROOT).contains("no authorizer")) {
                o.put("enabled", false);
                o.put("message", "No authorizer is configured on the brokers, so ACLs are not enforced.");
            } else {
                throw e;
            }
        }
        return o;
    }

    private static ObjectNode acl(AclBinding b) {
        ObjectNode n = Json.obj();
        n.put("resourceType", b.pattern().resourceType().name());
        n.put("name", b.pattern().name());
        n.put("patternType", b.pattern().patternType().name());
        n.put("principal", b.entry().principal());
        n.put("host", b.entry().host());
        n.put("operation", b.entry().operation().name());
        n.put("permission", b.entry().permissionType().name());
        return n;
    }

    AclBinding aclBinding(Map<String, String> f) {
        String principal = required(f, "principal");
        if (!principal.contains(":")) throw new IllegalArgumentException("Principal must look like User:alice");
        ResourcePattern p = new ResourcePattern(
                ResourceType.valueOf(required(f, "resourceType").toUpperCase(Locale.ROOT)),
                required(f, "name"),
                PatternType.valueOf(f.getOrDefault("patternType", "LITERAL").toUpperCase(Locale.ROOT)));
        AccessControlEntry e = new AccessControlEntry(principal,
                Util.blank(f.get("host")) ? "*" : f.get("host").trim(),
                AclOperation.valueOf(required(f, "operation").toUpperCase(Locale.ROOT)),
                AclPermissionType.valueOf(f.getOrDefault("permission", "ALLOW").toUpperCase(Locale.ROOT)));
        return new AclBinding(p, e);
    }

    void createAcl(AclBinding b) throws Exception {
        get(admin().createAcls(List.of(b)).all());
    }

    int deleteAcl(AclBinding b) throws Exception {
        AclBindingFilter f = new AclBindingFilter(
                new ResourcePatternFilter(b.pattern().resourceType(), b.pattern().name(), b.pattern().patternType()),
                new AccessControlEntryFilter(b.entry().principal(), b.entry().host(), b.entry().operation(), b.entry().permissionType()));
        return get(admin().deleteAcls(List.of(f)).all()).size();
    }

    // ── helpers ───────────────────────────────────────────────────────────────

    static final class NotFound extends RuntimeException {
        NotFound(String m) {
            super(m);
        }
    }

    private static String required(Map<String, String> f, String k) {
        String v = f.get(k);
        if (Util.blank(v)) throw new IllegalArgumentException(k + " is required");
        return v.trim();
    }

    private static long clamp(long v, Long lo, Long hi) {
        long l = lo == null || lo < 0 ? 0 : lo;
        long h = hi == null || hi < 0 ? Long.MAX_VALUE : hi;
        return Math.max(l, Math.min(h, v));
    }

    private static long parseLong(String v, String what) {
        try {
            return Long.parseLong(v.trim());
        } catch (Exception e) {
            throw new IllegalArgumentException("Invalid " + what + " value: " + v);
        }
    }

    static long parseTime(String v) {
        if (Util.blank(v)) throw new IllegalArgumentException("A date/time is required");
        String s = v.trim();
        if (s.matches("\\d{10,}")) return Long.parseLong(s);
        try {
            return Instant.parse(s).toEpochMilli();
        } catch (DateTimeParseException ignore) {
        }
        try {
            return LocalDateTime.parse(s.replace(' ', 'T')).atZone(ZoneId.systemDefault()).toInstant().toEpochMilli();
        } catch (DateTimeParseException e) {
            throw new IllegalArgumentException("Invalid date/time: " + v + " (use 2026-12-03T10:15:00 or epoch millis)");
        }
    }
}
