package com.omega.linuxjedi;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;

import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.concurrent.Executors;

/**
 * Linux_Jedi Client v21 — Java 21 LTS (Virtual Threads) HTTP Backend.
 * Zero external framework dependencies: runs cleanly on any OpenJDK 21 / Temurin 21 JRE
 * with minimal RAM footprint (<64 MB heap with Generational ZGC).
 */
public final class LinuxJediV21Application {

    public static final String VERSION = "linux-jedi-v21.0.0";
    public static final String JAVA_TARGET = "Java 21 LTS (Virtual Threads + Generational ZGC)";

    public static void main(String[] args) throws IOException {
        int port = parsePort(System.getenv("PORT"), 8081);
        ApiEngineRouterV21 router = new ApiEngineRouterV21();

        HttpServer server = HttpServer.create(new InetSocketAddress("0.0.0.0", port), 0);
        server.setExecutor(Executors.newVirtualThreadPerTaskExecutor());

        server.createContext("/api/v21/health", exchange -> {
            String json = """
                    {"ok":true,"version":"%s","runtime":"%s","javaVersion":"%s","virtualThreads":true,"timestampIso":"%s"}
                    """.formatted(
                    VERSION,
                    JAVA_TARGET,
                    System.getProperty("java.version"),
                    Instant.now().toString()
            );
            sendJson(exchange, 200, json);
        });

        server.createContext("/api/v21/status", exchange -> {
            List<ApiEngineRouterV21.EngineStatus> engines = router.probeAllEngines();
            StringBuilder sb = new StringBuilder();
            sb.append("{\"ok\":true,\"version\":\"").append(VERSION).append("\",\"engines\":[");
            for (int i = 0; i < engines.size(); i++) {
                ApiEngineRouterV21.EngineStatus e = engines.get(i);
                if (i > 0) sb.append(',');
                sb.append("{\"engine\":\"").append(ApiEngineRouterV21.escapeJson(e.engine()))
                        .append("\",\"label\":\"").append(ApiEngineRouterV21.escapeJson(e.label()))
                        .append("\",\"targetModel\":\"").append(ApiEngineRouterV21.escapeJson(e.targetModel()))
                        .append("\",\"status\":\"").append(ApiEngineRouterV21.escapeJson(e.status()))
                        .append("\",\"ok\":").append(e.ok())
                        .append(",\"latencyMs\":").append(e.latencyMs())
                        .append(",\"detail\":\"").append(ApiEngineRouterV21.escapeJson(e.detail()))
                        .append("\"}");
            }
            sb.append("]}");
            sendJson(exchange, 200, sb.toString());
        });

        server.createContext("/api/v21/chat", exchange -> {
            if (!"POST".equalsIgnoreCase(exchange.getRequestMethod())) {
                sendJson(exchange, 405, "{\"ok\":false,\"error\":\"Method Not Allowed\"}");
                return;
            }
            String body = new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
            String prompt = extractJsonField(body, "message");
            if (prompt.isBlank()) {
                sendJson(exchange, 400, "{\"ok\":false,\"error\":\"Pole message jest wymagane.\"}");
                return;
            }
            Map<String, Object> result = router.callGeminiFreeform(prompt, ApiEngineRouterV21.DEFAULT_GEMINI_MODEL);
            boolean ok = Boolean.TRUE.equals(result.get("ok"));
            String json = ok
                    ? """
                      {"ok":true,"version":"%s","engine":"gemini","model":"%s","latencyMs":%s}
                      """.formatted(VERSION, result.get("model"), result.get("latencyMs"))
                    : """
                      {"ok":false,"version":"%s","error":"%s"}
                      """.formatted(VERSION, ApiEngineRouterV21.escapeJson(String.valueOf(result.get("error"))));
            sendJson(exchange, ok ? 200 : 503, json);
        });

        server.start();
        System.out.printf("[Linux_Jedi v21] Java %s Virtual-Threads API listening on 0.0.0.0:%d%n",
                System.getProperty("java.version"), port);
    }

    private static int parsePort(String raw, int fallback) {
        if (raw == null || raw.isBlank()) return fallback;
        try {
            int parsed = Integer.parseInt(raw.trim());
            return (parsed > 0 && parsed <= 65535) ? parsed : fallback;
        } catch (NumberFormatException ignored) {
            return fallback;
        }
    }

    private static String extractJsonField(String json, String fieldName) {
        String key = "\"" + fieldName + "\"";
        int idx = json.indexOf(key);
        if (idx < 0) return "";
        int colon = json.indexOf(':', idx + key.length());
        if (colon < 0) return "";
        int firstQuote = json.indexOf('"', colon + 1);
        if (firstQuote < 0) return "";
        StringBuilder out = new StringBuilder();
        boolean escaped = false;
        for (int i = firstQuote + 1; i < json.length(); i++) {
            char c = json.charAt(i);
            if (escaped) {
                out.append(c);
                escaped = false;
            } else if (c == '\\') {
                escaped = true;
            } else if (c == '"') {
                break;
            } else {
                out.append(c);
            }
        }
        return out.toString();
    }

    private static void sendJson(HttpExchange exchange, int status, String json) throws IOException {
        byte[] bytes = json.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().set("Content-Type", "application/json; charset=UTF-8");
        exchange.sendResponseHeaders(status, bytes.length);
        try (OutputStream os = exchange.getResponseBody()) {
            os.write(bytes);
        }
    }
}
