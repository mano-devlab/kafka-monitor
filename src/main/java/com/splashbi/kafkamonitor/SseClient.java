package com.splashbi.kafkamonitor;

import com.sun.net.httpserver.HttpExchange;

import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.function.BooleanSupplier;

final class SseClient {

    private final HttpExchange ex;
    private final OutputStream out;
    private final BooleanSupplier valid;
    private volatile boolean open = true;

    SseClient(HttpExchange ex, BooleanSupplier valid) throws IOException {
        this.ex = ex;
        this.valid = valid;
        ex.getResponseHeaders().set("Content-Type", "text/event-stream; charset=utf-8");
        ex.getResponseHeaders().set("Cache-Control", "no-cache");
        ex.getResponseHeaders().set("X-Accel-Buffering", "no");
        ex.sendResponseHeaders(200, 0);
        this.out = ex.getResponseBody();
        write("retry: 3000\n\n");
    }

    boolean isOpen() {
        if (open && !valid.getAsBoolean()) close();
        return open;
    }

    synchronized boolean send(String event, String data) {
        if (!isOpen()) return false;
        StringBuilder b = new StringBuilder(data.length() + 32).append("event: ").append(event).append('\n');
        for (String line : data.split("\n", -1)) b.append("data: ").append(line).append('\n');
        return write(b.append('\n').toString());
    }

    synchronized boolean ping() {
        if (!isOpen()) return false;
        return write(": ping\n\n");
    }

    private synchronized boolean write(String s) {
        if (!open) return false;
        try {
            out.write(s.getBytes(StandardCharsets.UTF_8));
            out.flush();
            return true;
        } catch (IOException e) {
            close();
            return false;
        }
    }

    synchronized void close() {
        if (!open) return;
        open = false;
        try {
            out.close();
        } catch (IOException ignore) {
        }
        ex.close();
    }
}
