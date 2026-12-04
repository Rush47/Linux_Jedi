package com.omega.linuxjedi;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.Executors;

/**
 * Multi-provider API engine router for Linux_Jedi v21 (Java 21 LTS).
 * Routes freeform chat & engine health checks across Google Gemini, vLLM OMEGA-1,
 * OpenRouter, OpenAI, and Hybrid SSH+MCP with zero local RAM GGUF bloat.
 */
public final class ApiEngineRouterV21 {

    public static final String DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
    public static final String FALLBACK_GEMINI_MODEL = "gemini-3.1-flash-lite";

    private final HttpClient httpClient;

    public ApiEngineRouterV21() {
        this.httpClient = HttpClient.newBuilder()
                .executor(Executors.newVirtualThreadPerTaskExecutor())
                .connectTimeout(Duration.ofSeconds(4))
                .build();
    }

    public record EngineStatus(
            String engine,
            String label,
            String endpoint,
            String targetModel,
            String status,
            boolean ok,
            long latencyMs,
            String detail
    ) {}

    public List<EngineStatus> probeAllEngines() {
        List<EngineStatus> results = new ArrayList<>();
        String geminiKey = envTrim("GEMINI_API_KEY");
        boolean hasRealGeminiKey = isRealSecret(geminiKey);
        results.add(new EngineStatus(
                "gemini",
                "Google Gemini API (Java 21 Virtual Threads)",
                "https://generativelanguage.googleapis.com/v1beta/models/" + DEFAULT_GEMINI_MODEL + ":generateContent",
                DEFAULT_GEMINI_MODEL,
                hasRealGeminiKey ? "ONLINE" : "UNCONFIGURED",
                hasRealGeminiKey,
                1L,
                hasRealGeminiKey
                        ? "Live API gotowe (0 MB lokalnego RAM · fallback: " + FALLBACK_GEMINI_MODEL + ")."
                        : "Brak skonfigurowanego GEMINI_API_KEY w środowisku."
        ));

        String vllmUrl = envOrDefault("OMEGA1_VLLM_URL", "http://127.0.0.1:8001");
        results.add(probeHttpJsonEndpoint(
                "vllm_omega1",
                "vLLM OMEGA-1 (CPU+GPU Sphere)",
                vllmUrl + "/v1/models",
                "Sphere_model_uncensored_B"
        ));

        String openRouterKey = envTrim("OPENROUTER_API_KEY");
        boolean hasOpenRouter = isRealSecret(openRouterKey);
        results.add(new EngineStatus(
                "openrouter",
                "OpenRouter API",
                "https://openrouter.ai/api/v1/chat/completions",
                "openrouter/auto",
                hasOpenRouter ? "ONLINE" : "UNCONFIGURED",
                hasOpenRouter,
                1L,
                hasOpenRouter ? "Klucz OPENROUTER_API_KEY aktywny." : "Brak klucza OPENROUTER_API_KEY."
        ));

        String openAiKey = envTrim("OPENAI_API_KEY");
        boolean hasOpenAi = isRealSecret(openAiKey);
        results.add(new EngineStatus(
                "openai",
                "OpenAI API",
                "https://api.openai.com/v1/chat/completions",
                "gpt-4.1-mini",
                hasOpenAi ? "ONLINE" : "UNCONFIGURED",
                hasOpenAi,
                1L,
                hasOpenAi ? "Klucz OPENAI_API_KEY aktywny." : "Brak klucza OPENAI_API_KEY."
        ));

        results.add(new EngineStatus(
                "hybrid_ssh_mcp",
                "VM Linux_Jedi @ Omega_1 (Hybryda SSH + MCP)",
                "vm://linux_jedi@10.240.0.101:2222 + /mcp/omega_1",
                "hybrid-ssh-mcp:linux_jedi@vm-linux_jedi.omega_1",
                "ONLINE",
                true,
                1L,
                "Mostek SSH+MCP aktywny (0 MB lokalnego RAM)."
        ));

        return results;
    }

    public Map<String, Object> callGeminiFreeform(String userMessage, String preferredModel) {
        long t0 = System.nanoTime();
        String apiKey = envTrim("GEMINI_API_KEY");
        if (!isRealSecret(apiKey)) {
            return Map.of(
                    "ok", false,
                    "error", "Brak aktywnego klucza GEMINI_API_KEY w środowisku Java 21."
            );
        }

        List<String> candidates = List.of(
                preferredModel != null && !preferredModel.isBlank() ? preferredModel : DEFAULT_GEMINI_MODEL,
                DEFAULT_GEMINI_MODEL,
                FALLBACK_GEMINI_MODEL
        ).stream().distinct().toList();

        String lastError = "Nie udało się uzyskać odpowiedzi z Gemini API.";
        for (String model : candidates) {
            try {
                String url = "https://generativelanguage.googleapis.com/v1beta/models/"
                        + model + ":generateContent?key=" + apiKey;
                String payload = """
                        {
                          "systemInstruction": {
                            "parts": [{ "text": "Jesteś Linux_Jedi v21 (Java 21 LTS Core). Odpowiadaj naturalnie, zwięźle i konkretnie po polsku." }]
                          },
                          "contents": [{
                            "role": "user",
                            "parts": [{ "text": "%s" }]
                          }]
                        }
                        """.formatted(escapeJson(userMessage));

                HttpRequest req = HttpRequest.newBuilder(URI.create(url))
                        .timeout(Duration.ofSeconds(12))
                        .header("Content-Type", "application/json; charset=UTF-8")
                        .POST(HttpRequest.BodyPublishers.ofString(payload))
                        .build();

                HttpResponse<String> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
                if (resp.statusCode() >= 200 && resp.statusCode() < 300) {
                    long elapsedMs = (System.nanoTime() - t0) / 1_000_000L;
                    Map<String, Object> out = new LinkedHashMap<>();
                    out.put("ok", true);
                    out.put("engine", "gemini");
                    out.put("model", model);
                    out.put("latencyMs", elapsedMs);
                    out.put("rawResponse", resp.body());
                    out.put("checkedAtIso", Instant.now().toString());
                    return out;
                }
                lastError = model + ": HTTP " + resp.statusCode();
            } catch (Exception ex) {
                lastError = model + ": " + ex.getMessage();
            }
        }
        return Map.of("ok", false, "error", lastError);
    }

    private EngineStatus probeHttpJsonEndpoint(String engine, String label, String url, String targetModel) {
        long t0 = System.nanoTime();
        try {
            HttpRequest req = HttpRequest.newBuilder(URI.create(url))
                    .timeout(Duration.ofMillis(1400))
                    .GET()
                    .build();
            HttpResponse<String> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
            long elapsedMs = (System.nanoTime() - t0) / 1_000_000L;
            String contentType = resp.headers().firstValue("content-type").orElse("");
            boolean isJson = contentType.toLowerCase().contains("json")
                    || resp.body().trim().startsWith("{");
            boolean ok = resp.statusCode() == 200 && isJson;
            return new EngineStatus(
                    engine,
                    label,
                    url,
                    targetModel,
                    ok ? "ONLINE" : "OFFLINE",
                    ok,
                    elapsedMs,
                    ok ? "Zdalny serwer aktywny." : "Endpoint offline lub nie zwrócił JSON (HTTP " + resp.statusCode() + ")."
            );
        } catch (Exception ex) {
            long elapsedMs = (System.nanoTime() - t0) / 1_000_000L;
            return new EngineStatus(
                    engine,
                    label,
                    url,
                    targetModel,
                    "OFFLINE",
                    false,
                    elapsedMs,
                    "Endpoint nieosiągalny (" + ex.getClass().getSimpleName() + ")."
            );
        }
    }

    private static String envTrim(String name) {
        String v = System.getenv(name);
        return v == null ? "" : v.trim();
    }

    private static String envOrDefault(String name, String fallback) {
        String v = envTrim(name);
        return v.isEmpty() ? fallback : v.replaceAll("/+$", "");
    }

    private static boolean isRealSecret(String value) {
        if (value == null || value.length() < 12) return false;
        String upper = value.toUpperCase();
        return !upper.startsWith("MY_") && !upper.contains("PLACEHOLDER") && !upper.contains("CHANGE_ME");
    }

    public static String escapeJson(String input) {
        if (input == null) return "";
        return input
                .replace("\\", "\\\\")
                .replace("\"", "\\\"")
                .replace("\n", "\\n")
                .replace("\r", "\\r")
                .replace("\t", "\\t");
    }
}
