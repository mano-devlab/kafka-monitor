package com.splashbi.kafkamonitor;

import com.sun.net.httpserver.HttpServer;

import java.io.BufferedReader;
import java.io.Console;
import java.io.InputStreamReader;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

public final class KafkaMonitor {

    private KafkaMonitor() {
    }

    public static void main(String[] args) throws Exception {
        if (args.length > 0) {
            switch (args[0]) {
                case "hash-password" -> {
                    hashPassword(args);
                    return;
                }
                case "-h", "--help", "help" -> {
                    usage();
                    return;
                }
                case "--version", "version" -> {
                    System.out.println("kafka-monitor " + Util.version());
                    return;
                }
                default -> {
                    System.err.println("Unknown argument: " + args[0]);
                    usage();
                    System.exit(2);
                }
            }
        }

        MonitorConfig cfg;
        try {
            cfg = MonitorConfig.load();
        } catch (Exception e) {
            System.err.println("[KafkaMonitor] Configuration error: " + e.getMessage());
            System.exit(1);
            return;
        }

        ScheduledExecutorService scheduler = Executors.newScheduledThreadPool(2, Util.daemon("poller"));
        KafkaService kafka = new KafkaService(cfg);
        ConnectService connect = new ConnectService(cfg);
        History history = new History(cfg.historyMinutes, cfg.pollSeconds);
        Alerts alerts = new Alerts(cfg);
        AuditLog audit = new AuditLog(cfg.auditFile);
        UserStore users = new UserStore(cfg.usersFile, cfg.users);
        if (Boolean.TRUE.equals(cfg.authSetting) && users.isEmpty()) {
            throw new IllegalStateException("auth.enabled=true but no users exist. Add an auth.user.<name> entry, "
                    + "or remove auth.enabled and create the first ADMIN from the Users page.");
        }
        Auth auth = new Auth(cfg, users);
        Poller poller = new Poller(cfg, kafka, connect, history, alerts, scheduler);

        Http http = new Http(cfg, auth, audit);
        http.poller(poller);
        new Api(cfg, auth, users, audit, kafka, connect, poller, history, alerts, new LogService(cfg)).register(http);

        HttpServer server = HttpServer.create(new InetSocketAddress(cfg.bind, cfg.port), 0);
        server.createContext("/", http);
        ExecutorService pool = Executors.newFixedThreadPool(16, Util.daemon("http"));
        server.setExecutor(pool);
        server.start();

        poller.start();
        scheduler.scheduleWithFixedDelay(auth::purgeExpired, 5, 5, TimeUnit.MINUTES);

        Runtime.getRuntime().addShutdownHook(new Thread(() -> {
            server.stop(1);
            scheduler.shutdownNow();
            pool.shutdownNow();
            kafka.close();
        }, "shutdown"));

        System.out.printf("[KafkaMonitor] %s %s listening on http://%s:%d%s/%n", cfg.clusterName, Util.version(), cfg.bind, cfg.port, cfg.basePath);
        System.out.printf("[KafkaMonitor] config=%s bootstrap=%s connect=%s poll=%ds auth=%s%s%n",
                cfg.source == null ? "(defaults)" : cfg.source, cfg.bootstrap(), String.join(",", cfg.connectUrls), cfg.pollSeconds,
                auth.enabled() ? users.size() + " user(s)" : "DISABLED", cfg.readOnly ? " READ-ONLY" : "");
        System.out.printf("[KafkaMonitor] users file=%s%n", cfg.usersFile.toAbsolutePath());
        if (!auth.enabled() && !cfg.readOnly) {
            System.out.println("[KafkaMonitor] WARNING: sign-in is disabled and everyone gets ADMIN rights. "
                    + "Create the first ADMIN on the Users page (or add auth.user.<name> entries) before sharing this URL.");
        }
        Thread.currentThread().join();
    }

    private static void hashPassword(String[] args) throws Exception {
        char[] pw;
        if (args.length > 1) {
            pw = args[1].toCharArray();
        } else {
            Console console = System.console();
            if (console != null) {
                pw = console.readPassword("Password: ");
                char[] again = console.readPassword("Repeat:   ");
                if (!Arrays.equals(pw, again)) {
                    System.err.println("Passwords do not match");
                    System.exit(1);
                }
            } else {
                BufferedReader in = new BufferedReader(new InputStreamReader(System.in, StandardCharsets.UTF_8));
                String line = in.readLine();
                pw = line == null ? new char[0] : line.toCharArray();
            }
        }
        if (pw.length < 8) {
            System.err.println("Use a password of at least 8 characters");
            System.exit(1);
        }
        System.out.println(Auth.hash(pw));
    }

    private static void usage() {
        System.out.println("""
                Kafka Monitor %s

                Usage:
                  java -jar kafka-monitor.jar                    start the server (reads ./kafka-monitor.properties)
                  java -Dconfig=path/to/file.properties -jar kafka-monitor.jar
                  java -jar kafka-monitor.jar hash-password      print a password hash for auth.user.<name>
                  java -jar kafka-monitor.jar --version

                Any property from the config file can also be passed as -Dname=value, for example
                  -Dkafka.bootstrap.servers=host:9092 -Dconnect.urls=http://host:8083 -Dserver.port=9999 -Dreadonly=true
                """.formatted(Util.version()));
    }
}
