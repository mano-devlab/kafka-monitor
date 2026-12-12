package com.splashbi.kafkamonitor;

import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.ByteBuffer;
import java.nio.channels.FileChannel;
import java.nio.charset.StandardCharsets;
import java.nio.file.AccessDeniedException;
import java.nio.file.Files;
import java.nio.file.LinkOption;
import java.nio.file.NoSuchFileException;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.nio.file.attribute.BasicFileAttributes;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.Comparator;
import java.util.Deque;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.concurrent.Semaphore;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Stream;

final class LogService {

    record Source(String name, Path file) {
    }

    static final class Parsed {
        String ts;
        long epoch;
        String level;
        String ctx;
        String task;
        String logger;
        String msg;
    }

    static final class Entry {
        final String line;
        final long off;
        final List<String> more = new ArrayList<>();
        boolean cut;
        String src;
        String file;
        private Parsed parsed;

        Entry(String line, long off) {
            this.line = line;
            this.off = off;
        }

        void add(String l) {
            if (more.size() >= MAX_ENTRY_LINES) {
                cut = true;
                return;
            }
            more.add(clip(l));
        }

        Parsed parsed() {
            if (parsed == null) parsed = parse(line);
            return parsed;
        }
    }

    record Filter(Set<String> levels, String connector, String query, String logger, boolean hideRest,
                  String pattern, long since, long until) {

        static Filter of(String levels, String connector, String query, String logger, boolean hideRest,
                         String pattern, String since, String until) {
            Set<String> lv = new LinkedHashSet<>();
            if (!Util.blank(levels)) {
                for (String l : levels.split(",")) {
                    if (!l.isBlank()) lv.add(levelKey(l));
                }
            }
            return new Filter(lv,
                    Util.blank(connector) ? null : connector.trim().toLowerCase(Locale.ROOT),
                    Util.blank(query) ? null : query.trim().toLowerCase(Locale.ROOT),
                    Util.blank(logger) ? null : logger.trim().toLowerCase(Locale.ROOT),
                    hideRest,
                    Util.blank(pattern) ? null : pattern,
                    Math.max(0, millis(since, 0)),
                    millis(until, Long.MAX_VALUE));
        }

        private static long millis(String s, long def) {
            if (Util.blank(s)) return def;
            try {
                return Long.parseLong(s.trim());
            } catch (NumberFormatException e) {
                throw new IllegalArgumentException("Invalid time " + s);
            }
        }

        boolean baseOk(Entry e, Parsed p) {
            if (p.epoch > 0 && (p.epoch < since || p.epoch > until)) return false;
            if (hideRest && p.logger != null && p.logger.endsWith(".RestServer")) return false;
            if (logger != null && (p.logger == null || !p.logger.toLowerCase(Locale.ROOT).contains(logger))) return false;
            if (pattern != null && !pattern.equals(template(p.msg))) return false;
            if (query != null) {
                if (e.line.toLowerCase(Locale.ROOT).contains(query)) return true;
                for (String m : e.more) if (m.toLowerCase(Locale.ROOT).contains(query)) return true;
                return false;
            }
            return true;
        }

        boolean levelOk(Parsed p) {
            return levels.isEmpty() || levels.contains(levelKey(p.level));
        }

        boolean connectorOk(Parsed p) {
            return connector == null || (p.ctx != null && connector.equals(p.ctx.toLowerCase(Locale.ROOT)));
        }

        boolean all(Entry e) {
            Parsed p = e.parsed();
            return baseOk(e, p) && levelOk(p) && connectorOk(p);
        }
    }

    private interface Sink {
        boolean accept(Entry e);
    }

    private static final int CHUNK = 64 * 1024;
    private static final int MAX_ENTRY_LINES = 400;
    private static final int MAX_LINE_CHARS = 8000;
    private static final int MAX_CARRY = 4 * 1024 * 1024;
    private static final int MAX_ROLLED = 200;
    private static final int MAX_BUCKETS = 120;
    private static final long TAIL_MAX_MS = 30 * 60_000L;
    private static final long FLUSH_AFTER_MS = 1500;
    private static final long SEARCH_WAIT_SECONDS = 20;
    private static final ZoneId ZONE = ZoneId.systemDefault();
    private static final long[] BUCKET_STEPS = {1_000, 5_000, 10_000, 30_000, 60_000, 120_000, 300_000, 600_000,
            900_000, 1_800_000, 3_600_000, 7_200_000, 10_800_000, 21_600_000, 43_200_000, 86_400_000};

    private static final Pattern START = Pattern.compile(
            "^(?:\\[?\\d{4}-\\d{2}-\\d{2}[ T]\\d{2}:\\d{2}|\\d{2}-\\d{2}-\\d{4} \\d{2}:\\d{2}|\\d+ \\[[^\\]]*\\] )");
    private static final Pattern KAFKA = Pattern.compile(
            "^\\[(\\d{4}-\\d{2}-\\d{2}[ T][\\d:.,]+)\\]\\s+(TRACE|DEBUG|INFO|WARN|ERROR|FATAL)\\s+(.*)$");
    private static final Pattern TS = Pattern.compile(
            "(\\d{4}-\\d{2}-\\d{2}[ T]\\d{2}:\\d{2}:\\d{2}(?:[.,]\\d{1,3})?|\\d{2}-\\d{2}-\\d{4} \\d{2}:\\d{2}:\\d{2}(?:[.,]\\d{1,3})?)");
    private static final Pattern LEVEL = Pattern.compile("\\b(TRACE|DEBUG|INFO|WARN|WARNING|ERROR|SEVERE|FATAL)\\b");
    private static final Pattern CONTEXT = Pattern.compile("^\\[([^\\]|\\s]+)\\|([^\\]\\s]+)\\]\\s*");
    private static final Pattern CLIENT = Pattern.compile(
            "clientId=connector-(?:producer|consumer|dlq-producer|adminclient)-(.+?)-(\\d+)\\]");
    private static final Pattern LOGGER_SUFFIX = Pattern.compile("\\s*\\(([A-Za-z_$][\\w$.]*)(?::\\d+)?\\)\\s*$");
    private static final Pattern LOGGER_DASH = Pattern.compile(
            "\\b(?:TRACE|DEBUG|INFO|WARN|WARNING|ERROR|SEVERE|FATAL)\\s+([A-Za-z_$][\\w$.]*)\\s+-\\s");
    private static final Pattern VARIABLE = Pattern.compile(
            "'[^']*'|\"[^\"]*\"|\\b0x[0-9a-fA-F]+\\b|\\b[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F-]{4,}\\b|\\d+(?:[.,:]\\d+)*");
    private static final Pattern SEGMENT = Pattern.compile("^\\d{20}\\.log$");

    private final MonitorConfig cfg;
    private final AtomicInteger liveTails = new AtomicInteger();
    private final Semaphore searches;

    LogService(MonitorConfig cfg) {
        this.cfg = cfg;
        this.searches = new Semaphore(cfg.logsMaxSearches, true);
    }

    boolean configured() {
        return !cfg.logFiles.isEmpty() || !dirs().isEmpty();
    }

    // ── sources ───────────────────────────────────────────────────────────────

    private List<Path> dirs() {
        if (!cfg.logDirs.isEmpty() || !cfg.logFiles.isEmpty() || !cfg.logsAuto) return cfg.logDirs;
        Path found = autoDir();
        return found == null ? List.of() : List.of(found);
    }

    static Path autoDir() {
        List<Path> bases = new ArrayList<>();
        bases.add(Path.of("").toAbsolutePath());
        try {
            Path code = Path.of(LogService.class.getProtectionDomain().getCodeSource().getLocation().toURI());
            bases.add(Files.isRegularFile(code) ? code.getParent() : code);
        } catch (Exception ignored) {
        }
        List<Path> candidates = new ArrayList<>();
        for (Path b : bases) {
            if (b == null) continue;
            if (b.getParent() != null) candidates.add(b.getParent().resolve("logs").normalize());
            candidates.add(b.resolve("logs").normalize());
        }
        for (Path c : candidates.stream().distinct().toList()) {
            if (!currentLogsIn(c).isEmpty()) return c;
        }
        return null;
    }

    List<Source> sources() {
        Map<String, Source> out = new LinkedHashMap<>();
        cfg.logFiles.forEach((name, file) -> out.put(name, new Source(name, file)));
        List<Path> dirs = dirs();
        for (Path dir : dirs) {
            String prefix = dirs.size() > 1 ? dir.getFileName() + "/" : "";
            for (Path f : currentLogsIn(dir)) {
                String name = prefix + dir.relativize(f).toString().replace('\\', '/');
                String unique = name;
                for (int i = 2; out.containsKey(unique); i++) unique = name + " (" + i + ")";
                out.put(unique, new Source(unique, f));
            }
        }
        return new ArrayList<>(out.values());
    }

    private static List<Path> currentLogsIn(Path dir) {
        if (!Files.isDirectory(dir)) return List.of();
        List<Path> found = new ArrayList<>();
        try (Stream<Path> s = Files.walk(dir, 2)) {
            s.filter(p -> Files.isRegularFile(p, LinkOption.NOFOLLOW_LINKS))
                    .filter(p -> {
                        String n = p.getFileName().toString();
                        return n.endsWith(".log") && !SEGMENT.matcher(n).matches();
                    })
                    .forEach(found::add);
        } catch (IOException e) {
            return List.of();
        }
        found.removeIf(p -> found.stream().anyMatch(o -> o != p && Objects.equals(o.getParent(), p.getParent())
                && isRolledOf(p.getFileName().toString(), o.getFileName().toString())));
        found.sort(Comparator.comparing(Path::toString));
        return found;
    }

    static boolean isRolledOf(String candidate, String current) {
        if (candidate.equals(current) || candidate.endsWith(".gz") || candidate.endsWith(".zip")) return false;
        if (candidate.startsWith(current + ".") && startsWithDigit(candidate, current.length() + 1)) return true;
        int dot = current.lastIndexOf('.');
        String stem = dot > 0 ? current.substring(0, dot) : current;
        return (candidate.startsWith(stem + "-") || candidate.startsWith(stem + "_") || candidate.startsWith(stem + "."))
                && startsWithDigit(candidate, stem.length() + 1);
    }

    private static boolean startsWithDigit(String s, int i) {
        return i < s.length() && Character.isDigit(s.charAt(i));
    }

    ArrayNode listSources() {
        ArrayNode arr = Json.arr();
        for (Source s : sources()) {
            ObjectNode o = arr.addObject();
            o.put("name", s.name());
            o.put("path", s.file().toAbsolutePath().toString());
            BasicFileAttributes a = attrs(s.file());
            o.put("exists", a != null);
            if (a != null) {
                o.put("size", a.size());
                o.put("modified", a.lastModifiedTime().toMillis());
            }
            o.put("older", rolled(s).size());
        }
        return arr;
    }

    private static List<Path> rolled(Source s) {
        Path dir = s.file().toAbsolutePath().getParent();
        String current = s.file().getFileName().toString();
        if (dir == null || !Files.isDirectory(dir)) return List.of();
        List<Path> out = new ArrayList<>();
        try (Stream<Path> st = Files.list(dir)) {
            st.filter(p -> isRolledOf(p.getFileName().toString(), current))
                    .filter(p -> Files.isRegularFile(p, LinkOption.NOFOLLOW_LINKS))
                    .forEach(out::add);
        } catch (IOException e) {
            return List.of();
        }
        out.sort(Comparator.comparingLong(LogService::modified).reversed());
        return out.size() > MAX_ROLLED ? out.subList(0, MAX_ROLLED) : out;
    }

    private static long modified(Path p) {
        BasicFileAttributes a = attrs(p);
        return a == null ? 0 : a.lastModifiedTime().toMillis();
    }

    private static BasicFileAttributes attrs(Path p) {
        try {
            return Files.readAttributes(p, BasicFileAttributes.class);
        } catch (IOException e) {
            return null;
        }
    }

    Source source(String name) {
        return sources().stream().filter(s -> s.name().equals(name)).findFirst()
                .orElseThrow(() -> new Http.ApiError(404, "Unknown log source " + name));
    }

    List<Source> sources(String names) {
        if (Util.blank(names)) throw new IllegalArgumentException("Pick at least one log file");
        List<Source> all = sources();
        List<Source> out = new ArrayList<>();
        for (String n : names.split(",")) {
            if (n.isBlank()) continue;
            Source s = all.stream().filter(x -> x.name().equals(n.trim())).findFirst()
                    .orElseThrow(() -> new Http.ApiError(404, "Unknown log source " + n.trim()));
            if (!out.contains(s)) out.add(s);
        }
        if (out.isEmpty()) throw new IllegalArgumentException("Pick at least one log file");
        return out;
    }

    Path resolve(Source s, String fileName) {
        if (Util.blank(fileName) || fileName.equals(s.file().getFileName().toString())) return s.file();
        return rolled(s).stream().filter(p -> p.getFileName().toString().equals(fileName)).findFirst()
                .orElseThrow(() -> new Http.ApiError(404, "Unknown file " + fileName + " for " + s.name()));
    }

    // ── search ────────────────────────────────────────────────────────────────

    private static final class Collector {
        final Filter f;
        final int limit;
        final Map<String, List<Entry>> newest = new LinkedHashMap<>();
        final Map<String, Integer> levels = new HashMap<>();
        final Map<String, Integer> connectors = new HashMap<>();
        final Map<String, Integer> perSource = new LinkedHashMap<>();
        final Map<String, int[]> patterns = new HashMap<>();
        final Map<String, String> patternLevel = new HashMap<>();
        long[] times = new long[4096];
        byte[] kinds = new byte[4096];
        int timed;
        int matched;

        Collector(Filter f, int limit) {
            this.f = f;
            this.limit = limit;
        }

        void add(Entry e) {
            Parsed p = e.parsed();
            if (!f.baseOk(e, p)) return;
            boolean levelOk = f.levelOk(p);
            boolean connectorOk = f.connectorOk(p);
            if (connectorOk) {
                levels.merge(levelKey(p.level), 1, Integer::sum);
                if (p.epoch > 0) {
                    if (timed == times.length) {
                        times = Arrays.copyOf(times, timed * 2);
                        kinds = Arrays.copyOf(kinds, timed * 2);
                    }
                    times[timed] = p.epoch;
                    kinds[timed++] = (byte) (rank(p.level) >= 4 ? 2 : rank(p.level) == 3 ? 1 : 0);
                }
            }
            if (levelOk && p.ctx != null) connectors.merge(p.ctx, 1, Integer::sum);
            if (!levelOk || !connectorOk) return;
            matched++;
            perSource.merge(e.src, 1, Integer::sum);
            if (rank(p.level) >= 3) {
                String t = template(p.msg);
                if (!t.isBlank()) {
                    patterns.computeIfAbsent(t, k -> new int[1])[0]++;
                    patternLevel.merge(t, levelKey(p.level), (a, b) -> rank(a) >= rank(b) ? a : b);
                }
            }
            List<Entry> l = newest.computeIfAbsent(e.src, k -> new ArrayList<>());
            if (l.size() < limit) l.add(e);
        }
    }

    ObjectNode search(List<Source> srcs, Filter f, int limit) throws IOException {
        try {
            if (!searches.tryAcquire(SEARCH_WAIT_SECONDS, TimeUnit.SECONDS)) {
                throw new Http.ApiError(429, "Other log searches are still running. Try again in a few seconds.");
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new Http.ApiError(503, "Log search was interrupted");
        }
        try {
            return runSearch(srcs, f, limit);
        } finally {
            searches.release();
        }
    }

    private ObjectNode runSearch(List<Source> srcs, Filter f, int limit) throws IOException {
        Collector c = new Collector(f, limit);
        ArrayNode srcInfo = Json.arr();
        long scannedTotal = 0;
        boolean anyCapped = false;
        for (Source s : srcs) {
            long[] scanned = {0};
            String status = scanSource(s, f, c, scanned);
            scannedTotal += scanned[0];
            anyCapped |= status.equals("capped");
            ObjectNode o = srcInfo.addObject();
            o.put("name", s.name());
            o.put("scanned", scanned[0]);
            o.put("status", status);
        }

        List<Entry> all = new ArrayList<>();
        c.newest.values().forEach(all::addAll);
        all.sort(Comparator.comparingLong((Entry e) -> e.parsed().epoch).reversed());
        if (all.size() > limit) all = all.subList(0, limit);

        ObjectNode o = Json.obj();
        o.set("sources", srcInfo);
        o.put("scanned", scannedTotal);
        o.put("capped", anyCapped);
        o.put("matched", c.matched);
        o.put("zoneOffsetMs", ZONE.getRules().getOffset(Instant.now()).getTotalSeconds() * 1000L);
        o.put("now", System.currentTimeMillis());
        histogram(o, c, f);
        ObjectNode facets = o.putObject("facets");
        ObjectNode lv = facets.putObject("levels");
        for (String k : List.of("ERROR", "WARN", "INFO", "DEBUG", "TRACE", "OTHER")) {
            Integer n = c.levels.get(k);
            if (n != null) lv.put(k, n);
        }
        ObjectNode cn = facets.putObject("connectors");
        c.connectors.entrySet().stream().sorted(Map.Entry.<String, Integer>comparingByValue().reversed()).limit(25)
                .forEach(en -> cn.put(en.getKey(), en.getValue()));
        ObjectNode sc = facets.putObject("sources");
        c.perSource.forEach(sc::put);
        ArrayNode pats = o.putArray("patterns");
        c.patterns.entrySet().stream().sorted((a, b) -> Integer.compare(b.getValue()[0], a.getValue()[0])).limit(8)
                .forEach(en -> pats.addObject().put("p", en.getKey()).put("n", en.getValue()[0])
                        .put("level", c.patternLevel.get(en.getKey())));
        ArrayNode arr = o.putArray("entries");
        for (int i = all.size() - 1; i >= 0; i--) arr.add(toJson(all.get(i)));
        return o;
    }

    private String scanSource(Source s, Filter f, Collector c, long[] scanned) throws IOException {
        List<Path> files = new ArrayList<>();
        files.add(s.file());
        files.addAll(rolled(s));
        long budget = cfg.logsMaxScanBytes;
        boolean[] past = {false};
        for (Path file : files) {
            BasicFileAttributes a = attrs(file);
            if (a == null) continue;
            if (f.since() > 0 && a.lastModifiedTime().toMillis() < f.since()) return "complete";
            if (scanned[0] >= budget) return "capped";
            String name = file.getFileName().toString();
            try (FileChannel ch = FileChannel.open(file, StandardOpenOption.READ)) {
                long size = ch.size();
                long got = scanBack(ch, size, budget - scanned[0], e -> {
                    if (f.hideRest() && isRestAccess(e.line)) {
                        long t = quickEpoch(e.line);
                        if (f.since() > 0 && t > 0 && t < f.since()) {
                            past[0] = true;
                            return false;
                        }
                        return true;
                    }
                    e.src = s.name();
                    e.file = name;
                    Parsed p = e.parsed();
                    if (f.since() > 0 && p.epoch > 0 && p.epoch < f.since()) {
                        past[0] = true;
                        return false;
                    }
                    c.add(e);
                    return true;
                });
                scanned[0] += got;
                if (past[0]) return "complete";
                if (got < size) return "capped";
            } catch (NoSuchFileException ignored) {
            } catch (AccessDeniedException e) {
                throw new Http.ApiError(403, "The monitor cannot read " + file.toAbsolutePath() + " (permission denied)");
            }
        }
        return "complete";
    }

    private static void histogram(ObjectNode o, Collector c, Filter f) {
        if (c.timed == 0) {
            o.putArray("buckets");
            o.put("bucketMs", 0);
            return;
        }
        long min = Long.MAX_VALUE, max = Long.MIN_VALUE;
        for (int i = 0; i < c.timed; i++) {
            min = Math.min(min, c.times[i]);
            max = Math.max(max, c.times[i]);
        }
        long lo = f.since() > 0 ? f.since() : min;
        long hi = f.until() != Long.MAX_VALUE ? f.until() : Math.max(max, f.since() > 0 ? System.currentTimeMillis() : max);
        long span = Math.max(1, hi - lo);
        long step = BUCKET_STEPS[BUCKET_STEPS.length - 1];
        for (long st : BUCKET_STEPS) {
            if (span / st <= MAX_BUCKETS / 2) {
                step = st;
                break;
            }
        }
        long offset = ZONE.getRules().getOffset(Instant.ofEpochMilli(lo)).getTotalSeconds() * 1000L;
        long start = Math.floorDiv(lo + offset, step) * step - offset;
        int n = (int) Math.min(MAX_BUCKETS * 2L, (hi - start) / step + 1);
        int[][] counts = new int[n][3];
        for (int i = 0; i < c.timed; i++) {
            long idx = (c.times[i] - start) / step;
            if (idx >= 0 && idx < n) counts[(int) idx][c.kinds[i]]++;
        }
        o.put("bucketMs", step);
        o.put("from", start);
        o.put("to", start + n * step);
        ArrayNode b = o.putArray("buckets");
        for (int i = 0; i < n; i++) {
            b.addArray().add(start + i * step).add(counts[i][2]).add(counts[i][1]).add(counts[i][0]);
        }
    }

    // ── surrounding lines ─────────────────────────────────────────────────────

    ObjectNode context(Source s, Path file, long off, int n) throws IOException {
        try (FileChannel ch = FileChannel.open(file, StandardOpenOption.READ)) {
            long size = ch.size();
            if (off < 0 || off >= size) throw new IllegalArgumentException("That line is no longer in the file");
            List<Entry> forward = readForward(ch, off, n + 1);
            List<Entry> before = new ArrayList<>();
            scanBack(ch, off, MAX_CARRY * 2L, e -> {
                before.add(e);
                return before.size() < n;
            });
            Collections.reverse(before);
            String name = file.getFileName().toString();
            ObjectNode o = Json.obj();
            ArrayNode b = o.putArray("before");
            for (Entry e : before) b.add(toJson(tag(e, s, name)));
            if (!forward.isEmpty()) o.set("entry", toJson(tag(forward.get(0), s, name)));
            ArrayNode a = o.putArray("after");
            for (Entry e : forward.subList(Math.min(1, forward.size()), forward.size())) a.add(toJson(tag(e, s, name)));
            return o;
        } catch (NoSuchFileException e) {
            throw new Http.ApiError(404, "Log file not found: " + file.toAbsolutePath());
        }
    }

    private static Entry tag(Entry e, Source s, String file) {
        e.src = s.name();
        e.file = file;
        return e;
    }

    private static List<Entry> readForward(FileChannel ch, long from, int max) throws IOException {
        int len = (int) Math.min(ch.size() - from, MAX_CARRY);
        byte[] buf = readAt(ch, from, len);
        List<Entry> out = new ArrayList<>();
        Entry cur = null;
        int start = 0;
        for (int i = 0; i <= buf.length; i++) {
            if (i < buf.length && buf[i] != '\n') continue;
            String line = decode(buf, start, i);
            long lineOff = from + start;
            start = i + 1;
            if (line.isBlank()) continue;
            if (START.matcher(line).find()) {
                if (cur != null) out.add(cur);
                if (out.size() >= max) return out;
                cur = new Entry(clip(line), lineOff);
            } else if (cur != null) {
                cur.add(line);
            }
        }
        if (cur != null && out.size() < max) out.add(cur);
        return out;
    }

    // ── live tail ─────────────────────────────────────────────────────────────

    boolean tryAcquireTail() {
        if (liveTails.incrementAndGet() > cfg.maxLiveTails) {
            liveTails.decrementAndGet();
            return false;
        }
        return true;
    }

    void tailAborted() {
        liveTails.decrementAndGet();
    }

    private static final class Follow {
        final Source s;
        final Path file;
        long pos;
        long lineStart;
        Object key;
        final ByteArrayOutputStream partial = new ByteArrayOutputStream();
        Entry pending;
        long pendingAt;

        Follow(Source s) {
            this.s = s;
            this.file = s.file();
            BasicFileAttributes a = attrs(file);
            this.pos = a == null ? 0 : a.size();
            this.lineStart = pos;
            this.key = a == null ? null : a.fileKey();
        }
    }

    void follow(List<Source> srcs, Filter f, SseClient client) {
        try {
            List<Follow> fs = srcs.stream().map(Follow::new).toList();
            if (!client.send("ready", Json.write(Json.obj().put("files", fs.size())))) return;
            long started = System.currentTimeMillis();
            long lastPing = started;
            while (client.isOpen() && System.currentTimeMillis() - started < TAIL_MAX_MS) {
                List<Entry> batch = new ArrayList<>();
                for (Follow st : fs) {
                    if (poll(st, f, batch)) {
                        if (!client.send("rotated", Json.write(Json.obj().put("source", st.s.name())))) return;
                    }
                }
                batch.sort(Comparator.comparingLong(e -> e.parsed().epoch));
                for (int i = 0; i < batch.size(); i += 200) {
                    ArrayNode arr = Json.arr();
                    batch.subList(i, Math.min(batch.size(), i + 200)).forEach(e -> arr.add(toJson(e)));
                    if (!client.send("logs", Json.write(arr))) return;
                }
                if (System.currentTimeMillis() - lastPing > 15_000) {
                    if (!client.ping()) return;
                    lastPing = System.currentTimeMillis();
                }
                Thread.sleep(700);
            }
            client.send("end", "{\"reason\":\"Live log tail stops after 30 minutes\"}");
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        } catch (Exception e) {
            client.send("fail", Json.write(Json.obj().put("error", Util.rootMessage(e))));
        } finally {
            liveTails.decrementAndGet();
            client.close();
        }
    }

    private static boolean poll(Follow st, Filter f, List<Entry> batch) throws IOException {
        boolean rotated = false;
        BasicFileAttributes a = attrs(st.file);
        String name = st.file.getFileName().toString();
        if (a != null) {
            if ((st.key != null && a.fileKey() != null && !st.key.equals(a.fileKey())) || a.size() < st.pos) {
                flush(st, f, batch);
                st.partial.reset();
                st.pos = 0;
                st.lineStart = 0;
                st.key = a.fileKey();
                rotated = true;
            }
            if (st.key == null) st.key = a.fileKey();
            if (a.size() > st.pos) {
                long upTo = Math.min(a.size(), st.pos + 4L * 1024 * 1024);
                byte[] data;
                try (FileChannel ch = FileChannel.open(st.file, StandardOpenOption.READ)) {
                    data = readAt(ch, st.pos, (int) (upTo - st.pos));
                }
                long base = st.pos;
                st.pos += data.length;
                int startLine = 0;
                for (int i = 0; i < data.length; i++) {
                    if (data[i] != '\n') continue;
                    st.partial.write(data, startLine, i - startLine);
                    byte[] lb = st.partial.toByteArray();
                    st.partial.reset();
                    long lineOff = st.lineStart;
                    st.lineStart = base + i + 1;
                    startLine = i + 1;
                    String line = decode(lb, 0, lb.length);
                    if (line.isBlank()) continue;
                    if (START.matcher(line).find()) {
                        flush(st, f, batch);
                        st.pending = tag(new Entry(clip(line), lineOff), st.s, name);
                        st.pendingAt = System.currentTimeMillis();
                    } else if (st.pending != null) {
                        st.pending.add(line);
                        st.pendingAt = System.currentTimeMillis();
                    }
                }
                st.partial.write(data, startLine, data.length - startLine);
            }
        }
        if (st.pending != null && System.currentTimeMillis() - st.pendingAt > FLUSH_AFTER_MS) flush(st, f, batch);
        return rotated;
    }

    private static void flush(Follow st, Filter f, List<Entry> batch) {
        if (st.pending != null && !(f.hideRest() && isRestAccess(st.pending.line)) && f.all(st.pending)) batch.add(st.pending);
        st.pending = null;
    }

    // ── reading ───────────────────────────────────────────────────────────────

    private static final class BackGrouper {
        final Sink sink;
        final Deque<String> cont = new ArrayDeque<>();
        boolean contCut;

        BackGrouper(Sink sink) {
            this.sink = sink;
        }

        boolean line(String l, long off) {
            if (l.isBlank()) return true;
            if (START.matcher(l).find()) {
                Entry e = new Entry(clip(l), off);
                for (String c : cont) e.add(c);
                if (contCut) e.cut = true;
                cont.clear();
                contCut = false;
                return sink.accept(e);
            }
            cont.addFirst(l);
            if (cont.size() > MAX_ENTRY_LINES) {
                cont.pollLast();
                contCut = true;
            }
            return true;
        }
    }

    private static long scanBack(FileChannel ch, long end, long budget, Sink sink) throws IOException {
        BackGrouper g = new BackGrouper(sink);
        long pos = end;
        byte[] carry = new byte[0];
        while (pos > 0 && end - pos < budget) {
            int n = (int) Math.min(CHUNK, pos);
            pos -= n;
            byte[] chunk = readAt(ch, pos, n);
            byte[] buf = new byte[chunk.length + carry.length];
            System.arraycopy(chunk, 0, buf, 0, chunk.length);
            System.arraycopy(carry, 0, buf, chunk.length, carry.length);
            int lineEnd = buf.length;
            for (int i = buf.length - 1; i >= 0; i--) {
                if (buf[i] != '\n') continue;
                if (!g.line(decode(buf, i + 1, lineEnd), pos + i + 1)) return end - pos;
                lineEnd = i;
            }
            carry = Arrays.copyOfRange(buf, 0, lineEnd);
            if (carry.length > MAX_CARRY) {
                if (!g.line(decode(carry, 0, 4 * MAX_LINE_CHARS), pos)) return end - pos;
                carry = new byte[0];
            }
        }
        if (pos == 0 && carry.length > 0) g.line(decode(carry, 0, carry.length), 0);
        return end - pos;
    }

    private static byte[] readAt(FileChannel ch, long from, int len) throws IOException {
        ByteBuffer bb = ByteBuffer.allocate(Math.max(0, len));
        while (bb.hasRemaining()) {
            if (ch.read(bb, from + bb.position()) <= 0) break;
        }
        return bb.position() == len ? bb.array() : Arrays.copyOf(bb.array(), bb.position());
    }

    // ── parsing ───────────────────────────────────────────────────────────────

    private static ObjectNode toJson(Entry e) {
        Parsed p = e.parsed();
        ObjectNode o = Json.obj();
        if (p.ts != null) o.put("ts", p.ts);
        if (p.epoch > 0) o.put("epoch", p.epoch);
        if (p.level != null) o.put("level", p.level);
        if (p.ctx != null) o.put("ctx", p.ctx);
        if (p.task != null) o.put("task", p.task);
        if (p.logger != null) o.put("logger", p.logger);
        o.put("msg", p.msg);
        o.put("line", e.line);
        if (!e.more.isEmpty()) {
            ArrayNode m = o.putArray("more");
            e.more.forEach(m::add);
        }
        if (e.cut) o.put("cut", true);
        if (e.src != null) o.put("src", e.src);
        if (e.file != null) o.put("file", e.file);
        o.put("off", e.off);
        return o;
    }

    static Parsed parse(String line) {
        Parsed p = new Parsed();
        String rest;
        Matcher k = KAFKA.matcher(line);
        if (k.matches()) {
            p.ts = k.group(1);
            p.level = normalize(k.group(2));
            rest = k.group(3);
        } else {
            Matcher t = TS.matcher(line);
            if (t.find()) p.ts = t.group(1);
            Matcher l = LEVEL.matcher(line.length() > 200 ? line.substring(0, 200) : line);
            if (l.find()) p.level = normalize(l.group(1));
            rest = line;
            Matcher d = LOGGER_DASH.matcher(line);
            if (d.find()) {
                p.logger = d.group(1);
                rest = line.substring(d.end());
            }
        }
        p.epoch = epoch(p.ts);
        Matcher c = CONTEXT.matcher(rest);
        if (c.find()) {
            p.ctx = c.group(1);
            p.task = c.group(2);
            rest = rest.substring(c.end());
        } else {
            Matcher cl = CLIENT.matcher(rest);
            if (cl.find()) {
                p.ctx = cl.group(1);
                p.task = "task-" + cl.group(2);
            }
        }
        Matcher lg = LOGGER_SUFFIX.matcher(rest);
        if (lg.find()) {
            p.logger = lg.group(1);
            rest = rest.substring(0, lg.start());
        }
        p.msg = rest;
        return p;
    }

    static boolean isRestAccess(String line) {
        int open = line.lastIndexOf('(');
        if (open < 0) return false;
        int i = line.indexOf(".RestServer", open);
        if (i < 0) return false;
        int after = i + ".RestServer".length();
        return after == line.length() || line.charAt(after) == ':' || line.charAt(after) == ')';
    }

    private static long quickEpoch(String line) {
        return line.length() > 24 && line.charAt(0) == '[' ? epoch(line.substring(1, 24)) : 0;
    }

    static long epoch(String ts) {
        if (ts == null || ts.length() < 19) return 0;
        try {
            int y, mo, d;
            if (ts.charAt(4) == '-') {
                y = num(ts, 0, 4);
                mo = num(ts, 5, 7);
                d = num(ts, 8, 10);
            } else {
                d = num(ts, 0, 2);
                mo = num(ts, 3, 5);
                y = num(ts, 6, 10);
            }
            int h = num(ts, 11, 13), mi = num(ts, 14, 16), s = num(ts, 17, 19);
            int ms = 0;
            if (ts.length() > 20) {
                int end = Math.min(ts.length(), 23);
                ms = num(ts, 20, end);
                for (int i = end - 20; i < 3; i++) ms *= 10;
            }
            return LocalDateTime.of(y, mo, d, h, mi, s, ms * 1_000_000).atZone(ZONE).toInstant().toEpochMilli();
        } catch (RuntimeException e) {
            return 0;
        }
    }

    private static int num(String s, int from, int to) {
        int v = 0;
        for (int i = from; i < to; i++) {
            char ch = s.charAt(i);
            if (ch < '0' || ch > '9') throw new NumberFormatException(s);
            v = v * 10 + (ch - '0');
        }
        return v;
    }

    static String template(String msg) {
        if (msg == null) return "";
        String m = msg.length() > 300 ? msg.substring(0, 300) : msg;
        return VARIABLE.matcher(m).replaceAll("*").trim();
    }

    static String levelKey(String level) {
        String l = normalize(level);
        return switch (l) {
            case "ERROR", "WARN", "INFO", "DEBUG", "TRACE" -> l;
            default -> "OTHER";
        };
    }

    static int rank(String level) {
        return switch (normalize(level)) {
            case "TRACE" -> 0;
            case "DEBUG" -> 1;
            case "INFO" -> 2;
            case "WARN" -> 3;
            case "ERROR" -> 4;
            default -> -1;
        };
    }

    private static String normalize(String level) {
        String l = level == null ? "" : level.trim().toUpperCase(Locale.ROOT);
        return switch (l) {
            case "WARNING" -> "WARN";
            case "SEVERE", "FATAL" -> "ERROR";
            default -> l;
        };
    }

    private static String decode(byte[] b, int from, int to) {
        int end = Math.min(to, b.length);
        if (end > from && b[end - 1] == '\r') end--;
        return new String(b, from, Math.max(0, end - from), StandardCharsets.UTF_8);
    }

    private static String clip(String s) {
        return s.length() > MAX_LINE_CHARS ? s.substring(0, MAX_LINE_CHARS) + " …" : s;
    }
}
