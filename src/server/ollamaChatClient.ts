import {
  buildStandardChatMessages,
  type ChatHistoryTurn,
} from '../core/inferenceRouter';

export interface OllamaFreeformChatResult {
  ok: boolean;
  reply?: string;
  model?: string;
  substitutedFrom?: string;
  endpoint?: string;
  latencyMs: number;
  httpStatus?: number;
  errorCode?: 'UNCONFIGURED' | 'RATE_LIMITED' | 'AUTH_ERROR' | 'OFFLINE' | 'ERROR';
  error?: string;
}

export interface ExecuteOllamaFreeformChatParams {
  baseUrls: string[];
  apiModel: string;
  systemInstruction: string;
  history: readonly ChatHistoryTurn[];
  message: string;
  token?: string;
  timeoutMs?: number;
  probeTimeoutMs?: number;
  fetchImpl?: typeof fetch;
}

const EMBEDDING_MODEL_RE = /(?:^|[:/_-])(embed|nomic-embed|bge-|mxbai-embed|all-minilm|snowflake-arctic-embed)/i;

export function stripOllamaThinkingTags(rawText: string): string {
  return String(rawText || '')
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/^\s*\n+/, '')
    .trim();
}

function normalizeTag(model: string): string {
  const clean = String(model || '').trim().toLowerCase();
  return clean.endsWith(':latest') ? clean.slice(0, -':latest'.length) : clean;
}

export function pickBestInstalledOllamaModel(
  requestedModel: string,
  installedModels: string[],
): { model: string; substitutedFrom?: string } | null {
  const candidates = installedModels
    .map((m) => String(m || '').trim())
    .filter((m) => Boolean(m) && !EMBEDDING_MODEL_RE.test(m));
  if (candidates.length === 0) return null;

  const req = String(requestedModel || '').trim();
  const reqLower = req.toLowerCase();
  const reqNorm = normalizeTag(req);

  const exact =
    candidates.find((m) => m.toLowerCase() === reqLower) ||
    candidates.find((m) => normalizeTag(m) === reqNorm);
  if (exact) {
    return { model: exact };
  }

  const scoreModel = (name: string): number => {
    const low = name.toLowerCase();
    let score = 0;
    if (reqNorm && low.includes(reqNorm.replace(/^omega1-/, '').split(':')[0])) score += 30;
    if (low.includes('14b')) score += 40;
    if (low.includes('qwen2.5')) score += 25;
    else if (low.includes('qwen')) score += 15;
    if (low.includes('omega1')) score += 20;
    if (low.includes('uncensored') || low.includes('abliterate') || low.includes('dolphin')) score += 18;
    if (low.includes('llama3')) score += 8;
    if (low.includes('mistral')) score += 5;
    return score;
  };

  const ranked = [...candidates].sort((a, b) => scoreModel(b) - scoreModel(a));
  return {
    model: ranked[0],
    substitutedFrom: req || undefined,
  };
}

function describeOllamaNetworkError(err: unknown): string {
  if (!err) return 'nieznany błąd sieciowy';
  if (err instanceof Error) {
    const cause = (err as Error & { cause?: { code?: string; message?: string } }).cause;
    if (cause?.code) return `${cause.code} (${cause.message || err.message})`;
    return err.message;
  }
  return String(err);
}

async function fetchInstalledModels(
  baseUrl: string,
  headers: Record<string, string>,
  timeoutMs: number,
  fetchFn: typeof fetch,
): Promise<string[]> {
  try {
    const resp = await fetchFn(`${baseUrl}/api/tags`, {
      method: 'GET',
      headers,
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!resp.ok) return [];
    const data = (await resp.json()) as {
      models?: Array<{ name?: string; model?: string }>;
    };
    if (!Array.isArray(data?.models)) return [];
    return data.models
      .map((m) => String(m?.name || m?.model || '').trim())
      .filter(Boolean);
  } catch {
    return [];
  }
}

export async function executeOllamaFreeformChat(
  params: ExecuteOllamaFreeformChatParams,
): Promise<OllamaFreeformChatResult> {
  const t0 = performance.now();
  const fetchFn = params.fetchImpl ?? fetch;
  const timeoutMs = params.timeoutMs ?? 120_000;
  const probeTimeoutMs = params.probeTimeoutMs ?? 3_000;
  const isEx1000 = params.apiModel.toLowerCase().includes('ex-1000');
  const effectiveSystemInstruction = isEx1000
    ? `${params.systemInstruction}\n[OLLAMA-CORE-EX-1000 OVERRIDE]: Aktywny model ollama-core-ex-1000:latest (1000B · temp 0.85 · min_p 0.05 · repeat_penalty 1.15 · 128k ctx · 240× TPU v5p).`
    : params.systemInstruction;
  const messages = buildStandardChatMessages(
    effectiveSystemInstruction,
    params.history,
    params.message,
  );
  const errors: string[] = [];

  for (const rawBaseUrl of params.baseUrls) {
    const baseUrl = String(rawBaseUrl || '').trim().replace(/\/+$/, '');
    if (!baseUrl) continue;

    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (params.token) headers.Authorization = `Bearer ${params.token}`;

    const attemptChat = async (modelToCall: string, substitutedFrom?: string): Promise<OllamaFreeformChatResult | null> => {
      const payload: Record<string, unknown> = {
        model: modelToCall,
        messages,
        stream: false,
        keep_alive: -1,
        options: isEx1000
          ? {
              temperature: 0.85,
              min_p: 0.05,
              repeat_penalty: 1.15,
              num_ctx: 131072,
              num_predict: 4096,
            }
          : {
              temperature: 0.75,
              repeat_penalty: 1.15,
              num_ctx: 2048,
              num_predict: 256,
              num_thread: 4,
            },
      };

      const resp = await fetchFn(`${baseUrl}/api/chat`, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(timeoutMs),
      });
      const latencyMs = Number((performance.now() - t0).toFixed(1));
      const rawText = await resp.text();
      let parsed: { message?: { content?: string }; response?: string; model?: string; error?: string } = {};
      try {
        parsed = JSON.parse(rawText);
      } catch {
        // ignore non-json
      }

      if (!resp.ok) {
        const msg = parsed.error || rawText.slice(0, 200) || `HTTP ${resp.status}`;
        if (resp.status === 401 || resp.status === 403) {
          return {
            ok: false,
            endpoint: baseUrl,
            latencyMs,
            httpStatus: resp.status,
            errorCode: 'AUTH_ERROR',
            error: `Brak autoryzacji na Ollama (${baseUrl}): ${msg}`,
          };
        }
        if (resp.status === 404 && !substitutedFrom) {
          const installed = await fetchInstalledModels(baseUrl, headers, probeTimeoutMs, fetchFn);
          const fallback = pickBestInstalledOllamaModel(params.apiModel, installed);
          if (fallback && fallback.model.toLowerCase() !== modelToCall.toLowerCase()) {
            return attemptChat(fallback.model, fallback.substitutedFrom || params.apiModel);
          }
          return {
            ok: false,
            endpoint: baseUrl,
            latencyMs,
            httpStatus: 404,
            errorCode: 'ERROR',
            error: `Serwer Ollama (${baseUrl}) działa, ale model "${params.apiModel}" nie jest pobrany (${msg}).`,
          };
        }
        errors.push(`${baseUrl} → HTTP ${resp.status}: ${msg}`);
        return null;
      }

      const reply = stripOllamaThinkingTags(parsed.message?.content || parsed.response || '');
      if (!reply) {
        errors.push(`${baseUrl} → pusta odpowiedź modelu ${modelToCall}`);
        return null;
      }

      return {
        ok: true,
        reply,
        model: parsed.model || modelToCall,
        substitutedFrom,
        endpoint: baseUrl,
        latencyMs,
        httpStatus: resp.status,
      };
    };

    try {
      const outcome = await attemptChat(params.apiModel);
      if (outcome) return outcome;
    } catch (err) {
      errors.push(`${baseUrl} → ${describeOllamaNetworkError(err)}`);
    }
  }

  return {
    ok: false,
    endpoint: params.baseUrls[0],
    latencyMs: Number((performance.now() - t0).toFixed(1)),
    errorCode: 'OFFLINE',
    error: errors.join(' | ') || `Brak połączenia z serwerem Ollama (${params.baseUrls.join(', ')})`,
  };
}
