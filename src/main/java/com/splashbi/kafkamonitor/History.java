package com.splashbi.kafkamonitor;

import com.fasterxml.jackson.databind.node.ArrayNode;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

final class History {

    private static final class Series {
        final long[] t;
        final double[] v;
        int start;
        int size;
        volatile long lastUpdate;

        Series(int capacity) {
            t = new long[capacity];
            v = new double[capacity];
        }

        synchronized void add(long ts, double value) {
            int idx = (start + size) % t.length;
            t[idx] = ts;
            v[idx] = value;
            if (size < t.length) size++;
            else start = (start + 1) % t.length;
            lastUpdate = ts;
        }

        synchronized ArrayNode points(int maxPoints) {
            ArrayNode a = Json.arr();
            if (size == 0) return a;
            int bucket = Math.max(1, (int) Math.ceil(size / (double) Math.max(1, maxPoints)));
            for (int i = 0; i < size; i += bucket) {
                double sum = 0;
                int n = 0;
                long ts = 0;
                for (int j = i; j < Math.min(size, i + bucket); j++) {
                    int idx = (start + j) % t.length;
                    sum += v[idx];
                    ts = t[idx];
                    n++;
                }
                ArrayNode p = a.addArray();
                p.add(ts);
                p.add(Math.round(sum / n * 100) / 100.0);
            }
            return a;
        }

        synchronized ArrayNode tail(int n) {
            ArrayNode a = Json.arr();
            for (int j = Math.max(0, size - n); j < size; j++) a.add(Math.round(v[(start + j) % t.length] * 100) / 100.0);
            return a;
        }
    }

    private final int capacity;
    private final long windowMs;
    private final Map<String, Series> series = new ConcurrentHashMap<>();

    History(int minutes, int pollSeconds) {
        this.capacity = Math.max(10, minutes * 60 / pollSeconds);
        this.windowMs = minutes * 60_000L;
    }

    void add(String key, long ts, double value) {
        series.computeIfAbsent(key, k -> new Series(capacity)).add(ts, value);
    }

    ArrayNode points(String key, int maxPoints) {
        Series s = series.get(key);
        return s == null ? Json.arr() : s.points(maxPoints);
    }

    ArrayNode tail(String key, int n) {
        Series s = series.get(key);
        return s == null ? Json.arr() : s.tail(n);
    }

    void prune(long now) {
        series.values().removeIf(s -> now - s.lastUpdate > windowMs);
    }
}
