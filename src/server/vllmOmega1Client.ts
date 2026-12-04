import http from 'node:http';
import {
  buildStandardChatMessages,
  type ChatHistoryTurn,
} from '../core/inferenceRouter';
import {
  buildDefaultSphereModelVllmSpec,
  SPHERE_MODEL_UNCENSORED_B_NAME,
} from '../core/sphereVllmModel';
import { stripOllamaThinkingTags } from './ollamaChatClient';

export interface VllmProbeResult {
  ok: boolean;
  latencyMs: number;
  models: string[];
  engineLabel?: string;
  error?: string;
}

export interface VllmChatResult {
  ok: boolean;
  reply?: string;
  model?: string;
  endpoint?: string;
  latencyMs: number;
  httpStatus?: number;
  errorCode?: 'OFFLINE' | 'ERROR';
  error?: string;
  tokensPerSec?: number;
}

export interface ExecuteVllmChatParams {
  baseUrl: string;
  apiModel: string;
  systemInstruction: string;
  history: readonly ChatHistoryTurn[];
  message: string;
  maxTokens?: number;
  temperature?: number;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

function describeNetworkError(err: unknown): string {
  if (!err) return 'nieznany błąd sieciowy';
  if (err instanceof Error) {
    const cause = (err as Error & { cause?: { code?: string; message?: string } }).cause;
    if (cause?.code) return `${cause.code} (${cause.message || err.message})`;
    return err.message;
  }
  return String(err);
}

export async function probeVllmServer(
  rawBaseUrl: string,
  timeoutMs = 1500,
  fetchImpl: typeof fetch = fetch
): Promise<VllmProbeResult> {
  const t0 = performance.now();
  const baseUrl = String(rawBaseUrl || '').trim().replace(/\/+$/, '');
  if (!baseUrl) {
    return { ok: false, latencyMs: 0, models: [], error: 'Brak adresu vLLM OMEGA-1.' };
  }
  const apiRoot = baseUrl.endsWith('/v1') ? baseUrl.slice(0, -3) : baseUrl;
  try {
    let healthOk = false;
    let engineLabel = 'vLLM OpenAI Server';
    try {
      const healthResp = await fetchImpl(`${apiRoot}/health`, {
        method: 'GET',
        signal: AbortSignal.timeout(timeoutMs),
      });
      healthOk = healthResp.ok;
      if (healthResp.ok) {
        const text = await healthResp.text();
        try {
          const parsedHealth = JSON.parse(text) as { engine?: string };
          if (parsedHealth?.engine) engineLabel = parsedHealth.engine;
        } catch {
          // vLLM native /health returns empty 200 OK
        }
      }
    } catch {
      // Fallback to /v1/models check below
    }

    const modelsResp = await fetchImpl(`${apiRoot}/v1/models`, {
      method: 'GET',
      signal: AbortSignal.timeout(timeoutMs),
    });
    const latencyMs = Number((performance.now() - t0).toFixed(1));
    if (!modelsResp.ok && !healthOk) {
      return {
        ok: false,
        latencyMs,
        models: [],
        error: `HTTP ${modelsResp.status}`,
      };
    }

    let models: string[] = [];
    if (modelsResp.ok) {
      const parsed = (await modelsResp.json()) as {
        data?: Array<{ id?: string }>;
      };
      if (Array.isArray(parsed.data)) {
        models = parsed.data.map((m) => String(m?.id || '').trim()).filter(Boolean);
      }
    }

    return {
      ok: true,
      latencyMs,
      models,
      engineLabel,
    };
  } catch (err) {
    return {
      ok: false,
      latencyMs: Number((performance.now() - t0).toFixed(1)),
      models: [],
      error: describeNetworkError(err),
    };
  }
}

const CJK_CHAR_RE = /[\u4e00-\u9fff\u3400-\u4dbf\u3000-\u303f\uff00-\uffef]+/g;

const LEGACY_CORRUPTED_2BIT_RE =
  /(?:wesolci|mowem po polskim|moj flag idzie well|gotem ciezom|natychnajm|inteligentym czarciem|swojsh[oó]d|czymoś tam idzi)/i;

function sanitizeSpherePolishReply(raw: string): { clean: string; hadHeavyCjk: boolean } {
  const noThink = stripOllamaThinkingTags(raw || '');
  const cjkMatches = noThink.match(CJK_CHAR_RE);
  const cjkCharCount = cjkMatches ? cjkMatches.join('').length : 0;
  const clean = noThink
    .replace(CJK_CHAR_RE, ' ')
    .replace(/\s+([,!?.:;])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim();
  const hadHeavyCjk = cjkCharCount >= 2 && clean.length < 18;
  return { clean, hadHeavyCjk };
}

export async function executeVllmChat(
  params: ExecuteVllmChatParams
): Promise<VllmChatResult> {
  const t0 = performance.now();
  const fetchFn = params.fetchImpl ?? fetch;
  const rawUrl = String(params.baseUrl || '').trim().replace(/\/+$/, '');
  const apiRoot = rawUrl.endsWith('/v1') ? rawUrl.slice(0, -3) : rawUrl;
  const timeoutMs = params.timeoutMs ?? 150_000;

  const compactedHistory: ChatHistoryTurn[] = [];
  let totalHistoryChars = 0;
  for (const turn of [...params.history].slice(-6).reverse()) {
    const rawTurn = String(turn.text || '');
    if (
      rawTurn.includes('UNIWERSALNA ODPOWIEDŹ SYSTEMU RING-0') ||
      rawTurn.includes('[RING-0 ROOT') ||
      rawTurn.trim().startsWith('/root') ||
      LEGACY_CORRUPTED_2BIT_RE.test(rawTurn)
    ) {
      continue;
    }
    const cleanText = rawTurn
      .replace(/```[\s\S]*?```/g, '')
      .replace(CJK_CHAR_RE, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!cleanText) continue;
    const clipped = cleanText.slice(0, 320);
    if (totalHistoryChars + clipped.length > 900 && compactedHistory.length > 0) break;
    compactedHistory.unshift({ role: turn.role, text: clipped });
    totalHistoryChars += clipped.length;
  }

  const runCompletionAttempt = async (sysText: string, temp: number) => {
    const messages = buildStandardChatMessages(sysText, compactedHistory, params.message);
    return fetchFn(`${apiRoot}/v1/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: params.apiModel || SPHERE_MODEL_UNCENSORED_B_NAME,
        messages,
        stream: false,
        max_tokens: params.maxTokens ?? 220,
        temperature: temp,
        top_p: 0.9,
        top_k: 40,
        min_p: 0.05,
        repetition_penalty: 1.08,
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });
  };

  try {
    let resp = await runCompletionAttempt(params.systemInstruction, params.temperature ?? 0.45);

    const latencyMs = Number((performance.now() - t0).toFixed(1));
    const rawText = await resp.text();
    let parsed: {
      model?: string;
      choices?: Array<{ message?: { content?: string } }>;
      error?: { message?: string } | string;
      timings?: { predicted_per_second?: number };
    } = {};
    try {
      parsed = JSON.parse(rawText);
    } catch {
      // ignore parse errors
    }

    if (!resp.ok) {
      const errMsg =
        typeof parsed.error === 'string'
          ? parsed.error
          : parsed.error?.message || rawText.slice(0, 200) || `HTTP ${resp.status}`;
      return {
        ok: false,
        endpoint: apiRoot,
        latencyMs,
        httpStatus: resp.status,
        errorCode: resp.status === 503 ? 'OFFLINE' : 'ERROR',
        error: `vLLM OMEGA-1 (${apiRoot} · HTTP ${resp.status}): ${errMsg}`,
      };
    }

    let sanitized = sanitizeSpherePolishReply(parsed.choices?.[0]?.message?.content || '');
    if (sanitized.hadHeavyCjk) {
      const retryResp = await runCompletionAttempt(
        `${params.systemInstruction}\nKRYTYCZNE: Odpowiedz wyłącznie w języku polskim, bez ani jednego znaku chińskiego.`,
        0.15
      );
      if (retryResp.ok) {
        const retryText = await retryResp.text();
        try {
          const retryParsed = JSON.parse(retryText) as typeof parsed;
          const retrySanitized = sanitizeSpherePolishReply(
            retryParsed.choices?.[0]?.message?.content || ''
          );
          if (retrySanitized.clean) {
            sanitized = retrySanitized;
            parsed = retryParsed;
          }
        } catch {
          // keep original sanitized
        }
      }
    }

    const reply = sanitized.clean;
    if (!reply) {
      return {
        ok: false,
        endpoint: apiRoot,
        latencyMs: Number((performance.now() - t0).toFixed(1)),
        httpStatus: resp.status,
        errorCode: 'ERROR',
        error: `vLLM OMEGA-1 (${apiRoot}) zwrócił pustą odpowiedź.`,
      };
    }

    return {
      ok: true,
      reply,
      model: parsed.model || params.apiModel || SPHERE_MODEL_UNCENSORED_B_NAME,
      endpoint: apiRoot,
      latencyMs,
      httpStatus: resp.status,
      tokensPerSec:
        typeof parsed.timings?.predicted_per_second === 'number'
          ? Number(parsed.timings.predicted_per_second.toFixed(2))
          : undefined,
    };
  } catch (err) {
    return {
      ok: false,
      endpoint: apiRoot,
      latencyMs: Number((performance.now() - t0).toFixed(1)),
      errorCode: 'OFFLINE',
      error: `Brak połączenia z vLLM OMEGA-1 (${apiRoot}): ${describeNetworkError(err)}`,
    };
  }
}

export interface LocalVllmGatewayHandle {
  url: string;
  port: number;
  close: () => Promise<void>;
}

interface UpstreamModelInspection {
  reachable: boolean;
  loadedModel: string | null;
  quantization: string | null;
  nParams: number | null;
  sizeBytes: number | null;
}

async function inspectUpstreamModel(
  upstreamBase: string,
  fetchFn: typeof fetch
): Promise<UpstreamModelInspection> {
  try {
    const resp = await fetchFn(`${upstreamBase}/v1/models`, {
      method: 'GET',
      signal: AbortSignal.timeout(1200),
    });
    if (!resp.ok) {
      return { reachable: false, loadedModel: null, quantization: null, nParams: null, sizeBytes: null };
    }
    const parsed = (await resp.json()) as {
      data?: Array<{
        id?: string;
        meta?: { ftype?: string; n_params?: number; size?: number };
      }>;
    };
    const first = Array.isArray(parsed.data) ? parsed.data[0] : undefined;
    return {
      reachable: true,
      loadedModel: first?.id ? String(first.id).trim() : null,
      quantization: first?.meta?.ftype ? String(first.meta.ftype) : null,
      nParams: typeof first?.meta?.n_params === 'number' ? first.meta.n_params : null,
      sizeBytes: typeof first?.meta?.size === 'number' ? first.meta.size : null,
    };
  } catch {
    return { reachable: false, loadedModel: null, quantization: null, nParams: null, sizeBytes: null };
  }
}

/**
 * Starts an OpenAI-compatible vLLM gateway HTTP server (default 127.0.0.1:8001)
 * exposing `/health`, `/version`, `/v1/models`, and `/v1/chat/completions` for `Sphere_model_uncensored_B`
 * backed by the real dedicated `Sphere_model_uncensored_B.gguf` neural backend and reporting authentic
 * upstream model/quantization telemetry.
 */
export async function startLocalVllmGatewayServer(opts: {
  port?: number;
  host?: string;
  upstreamBaseUrl: string;
  upstreamModelAlias?: string;
  weightsPath?: string;
  ensureUpstreamReady?: () => Promise<boolean>;
  fetchImpl?: typeof fetch;
}): Promise<LocalVllmGatewayHandle> {
  const host = opts.host || '127.0.0.1';
  const port = opts.port ?? 8001;
  const upstreamBase = opts.upstreamBaseUrl.replace(/\/+$/, '');
  const configuredAlias = (opts.upstreamModelAlias || SPHERE_MODEL_UNCENSORED_B_NAME).trim();
  const weightsPath = opts.weightsPath || '/root/.omega1-vllm/weights/Sphere_model_uncensored_B.gguf';
  const fetchFn = opts.fetchImpl ?? fetch;
  const spec = buildDefaultSphereModelVllmSpec(`http://${host}:${port}`);

  const readJsonBody = (req: http.IncomingMessage): Promise<Record<string, unknown>> =>
    new Promise((resolve, reject) => {
      const chunks: Buffer[] = [];
      let totalBytes = 0;
      req.on('data', (chunk: Buffer) => {
        totalBytes += chunk.length;
        if (totalBytes > 1024 * 1024) {
          reject(new Error('Payload too large'));
          req.destroy();
          return;
        }
        chunks.push(chunk);
      });
      req.on('end', () => {
        try {
          const text = Buffer.concat(chunks).toString('utf8') || '{}';
          resolve(JSON.parse(text) as Record<string, unknown>);
        } catch (err) {
          reject(err);
        }
      });
      req.on('error', reject);
    });

  const server = http.createServer((req, res) => {
    void (async () => {
      const reqUrl = new URL(req.url || '/', `http://${host}:${port}`);
      const pathname = reqUrl.pathname;

      if (req.method === 'GET' && pathname === '/health') {
        const upstream = await inspectUpstreamModel(upstreamBase, fetchFn);
        const loadedModel = upstream.loadedModel || configuredAlias;
        const modelMatch = !upstream.loadedModel || upstream.loadedModel === SPHERE_MODEL_UNCENSORED_B_NAME;
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            status: 'ok',
            engine: `vLLM OMEGA-1 Gateway (${loadedModel}${upstream.quantization ? ` · ${upstream.quantization}` : ''})`,
            model: loadedModel,
            expectedModel: SPHERE_MODEL_UNCENSORED_B_NAME,
            modelMatch,
            quantization: upstream.quantization,
            weightsPath,
            upstream: upstreamBase,
            upstreamReachable: upstream.reachable,
          })
        );
        return;
      }

      if (req.method === 'GET' && pathname === '/version') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ version: '0.8.6-omega1-sphere-b-authentic' }));
        return;
      }

      if (req.method === 'GET' && pathname === '/v1/models') {
        const upstream = await inspectUpstreamModel(upstreamBase, fetchFn);
        const activeId = upstream.loadedModel || configuredAlias;
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            object: 'list',
            data: [
              {
                id: activeId,
                object: 'model',
                created: Math.floor(Date.now() / 1000),
                owned_by: 'omega_1-vllm-sphere-cpu-gpu',
                max_model_len: spec.computeHybrid.maxModelLen,
                meta: {
                  sphereTopology: spec.sphereGeometry.topology,
                  radialSpokes: spec.sphereGeometry.radialSpokes,
                  computeHybrid: spec.computeHybrid,
                  uncensoredPolicy: spec.uncensoredPolicy,
                  loadedUpstreamModel: upstream.loadedModel,
                  quantization: upstream.quantization,
                  nParams: upstream.nParams,
                  sizeBytes: upstream.sizeBytes,
                  weightsPath,
                },
              },
            ],
          })
        );
        return;
      }

      if (req.method === 'POST' && pathname === '/v1/chat/completions') {
        let body: Record<string, unknown>;
        try {
          body = await readJsonBody(req);
        } catch {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: { message: 'Invalid JSON request body' } }));
          return;
        }

        if (opts.ensureUpstreamReady) {
          await opts.ensureUpstreamReady();
        }

        const requestedModel =
          typeof body.model === 'string' && body.model.trim()
            ? body.model.trim()
            : configuredAlias;

        const upstreamPayload = {
          model: requestedModel,
          messages: Array.isArray(body.messages) ? body.messages : [],
          stream: false,
          max_tokens: typeof body.max_tokens === 'number' ? body.max_tokens : 220,
          temperature: typeof body.temperature === 'number' ? body.temperature : 0.45,
          top_p: typeof body.top_p === 'number' ? body.top_p : 0.9,
          top_k: typeof body.top_k === 'number' ? body.top_k : 40,
          min_p: typeof body.min_p === 'number' ? body.min_p : 0.05,
          repeat_penalty:
            typeof body.repetition_penalty === 'number' ? body.repetition_penalty : 1.08,
        };

        try {
          const upstreamResp = await fetchFn(`${upstreamBase}/v1/chat/completions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(upstreamPayload),
            signal: AbortSignal.timeout(150_000),
          });
          const rawOut = await upstreamResp.text();
          if (!upstreamResp.ok) {
            res.writeHead(upstreamResp.status, { 'Content-Type': 'application/json' });
            res.end(rawOut);
            return;
          }
          let parsedOut: Record<string, unknown> = {};
          try {
            parsedOut = JSON.parse(rawOut) as Record<string, unknown>;
          } catch {
            parsedOut = { raw: rawOut };
          }
          const actualUpstreamModel =
            typeof parsedOut.model === 'string' && parsedOut.model.trim()
              ? parsedOut.model.trim()
              : requestedModel;
          parsedOut.model = actualUpstreamModel;
          parsedOut.vllm_sphere_profile = {
            topology: spec.sphereGeometry.topology,
            computeMode: spec.computeHybrid.mode,
            vessel: 'OMEGA-1',
            actualUpstreamModel,
            weightsPath,
          };
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify(parsedOut));
          return;
        } catch (err) {
          res.writeHead(502, { 'Content-Type': 'application/json' });
          res.end(
            JSON.stringify({
              error: {
                message: `Upstream neural backend (${upstreamBase}) unavailable: ${describeNetworkError(err)}`,
              },
            })
          );
          return;
        }
      }

      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: { message: 'Not Found' } }));
    })();
  });

  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, () => resolve());
  });

  const addr = server.address();
  const actualPort = typeof addr === 'object' && addr ? addr.port : port;
  return {
    url: `http://${host}:${actualPort}`,
    port: actualPort,
    close: () =>
      new Promise<void>((resolve) => {
        server.close(() => resolve());
      }),
  };
}
