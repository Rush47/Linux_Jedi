import {
  buildStandardChatMessages,
  type ChatHistoryTurn,
} from '../core/inferenceRouter';
import { stripOllamaThinkingTags } from './ollamaChatClient';

export interface LlamaServerProbeResult {
  ok: boolean;
  loading?: boolean;
  latencyMs: number;
  models: string[];
  error?: string;
}

export interface LlamaServerChatResult {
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

export interface ExecuteLlamaServerChatParams {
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

export async function probeLlamaServer(
  rawBaseUrl: string,
  timeoutMs = 1500,
  fetchImpl: typeof fetch = fetch,
): Promise<LlamaServerProbeResult> {
  const t0 = performance.now();
  const baseUrl = String(rawBaseUrl || '').trim().replace(/\/+$/, '');
  if (!baseUrl) {
    return { ok: false, latencyMs: 0, models: [], error: 'Brak adresu llama-server.' };
  }
  try {
    const healthResp = await fetchImpl(`${baseUrl}/health`, {
      method: 'GET',
      signal: AbortSignal.timeout(timeoutMs),
    });
    const latencyMs = Number((performance.now() - t0).toFixed(1));
    if (healthResp.status === 503) {
      return {
        ok: false,
        loading: true,
        latencyMs,
        models: [],
        error: 'llama-server uruchamia się i ładuje model 14B do pamięci RAM.',
      };
    }
    if (!healthResp.ok) {
      return {
        ok: false,
        latencyMs,
        models: [],
        error: `HTTP ${healthResp.status}`,
      };
    }
    const contentType = (healthResp.headers.get('content-type') || '').toLowerCase();
    const healthBody = await healthResp.text();
    let parsedHealth: { status?: string } | null = null;
    try {
      parsedHealth = JSON.parse(healthBody) as { status?: string };
    } catch {
      parsedHealth = null;
    }
    if (!parsedHealth || (!contentType.includes('json') && parsedHealth.status !== 'ok')) {
      return {
        ok: false,
        latencyMs,
        models: [],
        error: 'Brak procesu llama-server (port odpowiada innym serwisem HTTP).',
      };
    }
    if (parsedHealth.status && parsedHealth.status !== 'ok') {
      return {
        ok: false,
        loading: parsedHealth.status === 'loading model',
        latencyMs,
        models: [],
        error: `llama-server status: ${parsedHealth.status}`,
      };
    }
    let models: string[] = [];
    try {
      const modelsResp = await fetchImpl(`${baseUrl}/v1/models`, {
        method: 'GET',
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (modelsResp.ok) {
        const parsed = (await modelsResp.json()) as {
          data?: Array<{ id?: string }>;
          models?: Array<{ name?: string; model?: string }>;
        };
        if (Array.isArray(parsed.data)) {
          models = parsed.data
            .map((m) => String(m?.id || '').trim())
            .filter(Boolean);
        } else if (Array.isArray(parsed.models)) {
          models = parsed.models
            .map((m) => String(m?.name || m?.model || '').trim())
            .filter(Boolean);
        }
      }
    } catch {
      // /health OK even if /v1/models failed briefly
    }
    return {
      ok: true,
      latencyMs,
      models,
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

export async function executeLlamaServerChat(
  params: ExecuteLlamaServerChatParams,
): Promise<LlamaServerChatResult> {
  const t0 = performance.now();
  const fetchFn = params.fetchImpl ?? fetch;
  const baseUrl = String(params.baseUrl || '').trim().replace(/\/+$/, '');
  const timeoutMs = params.timeoutMs ?? 150_000;
  const compactedHistory: ChatHistoryTurn[] = [];
  let totalHistoryChars = 0;
  for (const turn of [...params.history].slice(-3).reverse()) {
    const cleanText = String(turn.text || '')
      .replace(/```[\s\S]*?```/g, '[terminal]')
      .replace(/[\u4e00-\u9fff]+/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!cleanText) continue;
    const clipped = cleanText.slice(0, 240);
    if (totalHistoryChars + clipped.length > 700 && compactedHistory.length > 0) break;
    compactedHistory.unshift({ role: turn.role, text: clipped });
    totalHistoryChars += clipped.length;
  }
  const messages = buildStandardChatMessages(
    params.systemInstruction,
    compactedHistory,
    params.message,
  );

  try {
    const resp = await fetchFn(`${baseUrl}/v1/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: params.apiModel || 'qwen2.5-14b-uncensored:latest',
        messages,
        stream: false,
        max_tokens: params.maxTokens ?? 96,
        temperature: params.temperature ?? 0.35,
        top_p: 0.85,
        min_p: 0.1,
        repeat_penalty: 1.15,
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });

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
      // ignore non-json
    }

    if (!resp.ok) {
      const errMsg =
        typeof parsed.error === 'string'
          ? parsed.error
          : parsed.error?.message || rawText.slice(0, 200) || `HTTP ${resp.status}`;
      return {
        ok: false,
        endpoint: baseUrl,
        latencyMs,
        httpStatus: resp.status,
        errorCode: resp.status === 503 ? 'OFFLINE' : 'ERROR',
        error: `llama-server (${baseUrl} · HTTP ${resp.status}): ${errMsg}`,
      };
    }

    const reply = stripOllamaThinkingTags(parsed.choices?.[0]?.message?.content || '');
    if (!reply) {
      return {
        ok: false,
        endpoint: baseUrl,
        latencyMs,
        httpStatus: resp.status,
        errorCode: 'ERROR',
        error: `llama-server (${baseUrl}) zwrócił pustą odpowiedź.`,
      };
    }

    return {
      ok: true,
      reply,
      model: parsed.model || params.apiModel || 'qwen2.5-14b-uncensored:latest',
      endpoint: baseUrl,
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
      endpoint: baseUrl,
      latencyMs: Number((performance.now() - t0).toFixed(1)),
      errorCode: 'OFFLINE',
      error: `Brak połączenia z llama-server (${baseUrl}): ${describeNetworkError(err)}`,
    };
  }
}
