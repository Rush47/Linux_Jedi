import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export const OPERATOR_TOKEN_MIN_LENGTH = 32;
export const OPERATOR_SESSION_COOKIE_NAME = 'linux_jedi_operator_session';
export const OPERATOR_SESSION_MAX_AGE_SEC = 30 * 24 * 60 * 60; // 30 days
const OPERATOR_AUTH_RECORD_FILENAME = 'omega_operator_auth.json';

export interface OperatorAuthRequest {
  method?: string;
  headers?: {
    authorization?: string;
    cookie?: string;
    origin?: string;
    host?: string;
    'x-forwarded-host'?: string;
    'x-requested-with'?: string;
    'x-linux-jedi-operator-token'?: string;
  };
}

export interface PersistedOperatorAuthRecord {
  version: 1;
  saltHex: string;
  scryptHashHex: string;
  sessionSecretHex: string;
  sessionUnlocked: boolean;
  claimedAtIso: string;
  updatedAtIso: string;
}

const fallbackEnvSessionSecretHex = randomBytes(32).toString('hex');

function tokensMatchConstantTime(candidate: string, required: string): boolean {
  if (candidate.length < OPERATOR_TOKEN_MIN_LENGTH || required.length < OPERATOR_TOKEN_MIN_LENGTH) {
    return false;
  }
  const candidateBytes = Buffer.from(candidate, 'utf8');
  const requiredBytes = Buffer.from(required, 'utf8');
  return candidateBytes.length === requiredBytes.length && timingSafeEqual(candidateBytes, requiredBytes);
}

export function extractCandidateOperatorToken(req: OperatorAuthRequest): string {
  const authorization = req.headers?.authorization;
  const bearer = authorization?.toLowerCase().startsWith('bearer ') ? authorization.slice(7).trim() : '';
  const headerToken = req.headers?.['x-linux-jedi-operator-token']?.trim() || '';
  return bearer || headerToken;
}

export function hasPrivilegedOperatorRequestAuth(req: OperatorAuthRequest, requiredToken: string): boolean {
  const candidate = extractCandidateOperatorToken(req);
  return tokensMatchConstantTime(candidate, requiredToken.trim());
}

export function hashOperatorTokenScrypt(
  rawToken: string,
  existingSaltHex?: string,
): { saltHex: string; scryptHashHex: string } {
  const clean = rawToken.trim();
  if (clean.length < OPERATOR_TOKEN_MIN_LENGTH) {
    throw new Error(`Wymagany jest prawidłowy token operatora (minimum ${OPERATOR_TOKEN_MIN_LENGTH} znaki).`);
  }
  const saltBuf = existingSaltHex ? Buffer.from(existingSaltHex, 'hex') : randomBytes(16);
  const derived = scryptSync(clean, saltBuf, 64);
  return {
    saltHex: saltBuf.toString('hex'),
    scryptHashHex: derived.toString('hex'),
  };
}

export function verifyOperatorTokenAgainstRecord(
  candidateToken: string,
  record: Pick<PersistedOperatorAuthRecord, 'saltHex' | 'scryptHashHex'>,
): boolean {
  const clean = candidateToken.trim();
  if (clean.length < OPERATOR_TOKEN_MIN_LENGTH) return false;
  try {
    const saltBuf = Buffer.from(record.saltHex, 'hex');
    const expectedBuf = Buffer.from(record.scryptHashHex, 'hex');
    if (saltBuf.length < 16 || expectedBuf.length !== 64) return false;
    const actualBuf = scryptSync(clean, saltBuf, 64);
    return actualBuf.length === expectedBuf.length && timingSafeEqual(actualBuf, expectedBuf);
  } catch {
    return false;
  }
}

export function createOperatorSessionToken(
  sessionSecretHex: string,
  credentialFingerprint: string,
  nowMs: number = Date.now(),
): string {
  const issuedAt = Math.floor(nowMs);
  const payload = `v1.${issuedAt}`;
  const mac = createHmac('sha256', Buffer.from(sessionSecretHex, 'hex'))
    .update(`${payload}.${credentialFingerprint}`, 'utf8')
    .digest('base64url');
  return `${payload}.${mac}`;
}

export function verifyOperatorSessionToken(
  token: string,
  sessionSecretHex: string,
  credentialFingerprint: string,
  nowMs: number = Date.now(),
): boolean {
  const clean = (token || '').trim();
  if (!clean.startsWith('v1.')) return false;
  const parts = clean.split('.');
  if (parts.length !== 3) return false;
  const issuedAt = Number(parts[1]);
  if (!Number.isFinite(issuedAt) || issuedAt <= 0) return false;
  const maxAgeMs = OPERATOR_SESSION_MAX_AGE_SEC * 1000;
  if (nowMs - issuedAt > maxAgeMs || issuedAt > nowMs + 60_000) return false;

  const expectedMac = createHmac('sha256', Buffer.from(sessionSecretHex, 'hex'))
    .update(`v1.${issuedAt}.${credentialFingerprint}`, 'utf8')
    .digest('base64url');
  const candidateBytes = Buffer.from(parts[2], 'utf8');
  const expectedBytes = Buffer.from(expectedMac, 'utf8');
  return candidateBytes.length === expectedBytes.length && timingSafeEqual(candidateBytes, expectedBytes);
}

export function parseCookieHeader(cookieHeader?: string): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const rawVal = part.slice(idx + 1).trim();
    if (!key) continue;
    try {
      out[key] = decodeURIComponent(rawVal);
    } catch {
      out[key] = rawVal;
    }
  }
  return out;
}

export function buildOperatorSessionSetCookieHeader(sessionToken: string): string {
  return `${OPERATOR_SESSION_COOKIE_NAME}=${encodeURIComponent(sessionToken)}; Path=/; Max-Age=${OPERATOR_SESSION_MAX_AGE_SEC}; HttpOnly; Secure; SameSite=None; Partitioned`;
}

export function buildOperatorSessionClearCookieHeader(): string {
  return `${OPERATOR_SESSION_COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=None; Partitioned`;
}

export function hasValidCookieCsrfProtection(req: OperatorAuthRequest): boolean {
  const method = (req.method || 'GET').toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return true;
  }
  const requestedWith = req.headers?.['x-requested-with']?.trim() || '';
  if (requestedWith.length > 0) {
    return true;
  }
  const origin = req.headers?.origin?.trim() || '';
  if (origin) {
    try {
      const originHost = new URL(origin).host.toLowerCase();
      const targetHost = (req.headers?.['x-forwarded-host'] || req.headers?.host || '').split(',')[0].trim().toLowerCase();
      if (originHost && targetHost && originHost === targetHost) {
        return true;
      }
    } catch {
      return false;
    }
  }
  return false;
}

export function loadPersistedOperatorAuthRecord(dataDir: string): PersistedOperatorAuthRecord | null {
  try {
    const filePath = path.join(dataDir, OPERATOR_AUTH_RECORD_FILENAME);
    if (!fs.existsSync(filePath)) return null;
    const raw = JSON.parse(fs.readFileSync(filePath, 'utf8')) as Partial<PersistedOperatorAuthRecord>;
    if (
      raw &&
      raw.version === 1 &&
      typeof raw.saltHex === 'string' &&
      raw.saltHex.length >= 32 &&
      typeof raw.scryptHashHex === 'string' &&
      raw.scryptHashHex.length === 128 &&
      typeof raw.sessionSecretHex === 'string' &&
      raw.sessionSecretHex.length >= 64
    ) {
      return {
        version: 1,
        saltHex: raw.saltHex,
        scryptHashHex: raw.scryptHashHex,
        sessionSecretHex: raw.sessionSecretHex,
        sessionUnlocked: raw.sessionUnlocked !== false,
        claimedAtIso: typeof raw.claimedAtIso === 'string' ? raw.claimedAtIso : new Date().toISOString(),
        updatedAtIso: typeof raw.updatedAtIso === 'string' ? raw.updatedAtIso : new Date().toISOString(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function savePersistedOperatorAuthRecord(dataDir: string, record: PersistedOperatorAuthRecord): void {
  fs.mkdirSync(dataDir, { recursive: true });
  const filePath = path.join(dataDir, OPERATOR_AUTH_RECORD_FILENAME);
  const tmpPath = `${filePath}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(record, null, 2), { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmpPath, filePath);
}

export function lockPersistedOperatorSession(dataDir: string): void {
  const existing = loadPersistedOperatorAuthRecord(dataDir);
  if (!existing) return;
  savePersistedOperatorAuthRecord(dataDir, {
    ...existing,
    sessionUnlocked: false,
    updatedAtIso: new Date().toISOString(),
  });
}

export function isOperatorCredentialConfigured(dataDir: string, envToken?: string): boolean {
  const cleanEnv = (envToken ?? process.env.LINUX_JEDI_OPERATOR_TOKEN ?? '').trim();
  if (cleanEnv.length >= OPERATOR_TOKEN_MIN_LENGTH) return true;
  return loadPersistedOperatorAuthRecord(dataDir) !== null;
}

export interface OperatorRequestAuthEvaluation {
  authorized: boolean;
  claimed?: boolean;
  claimAvailable?: boolean;
  sessionToken?: string;
  setCookieHeader?: string;
  status: number;
  error?: string;
}

export function evaluateOperatorRequestAuth(
  req: OperatorAuthRequest,
  dataDir: string,
  envToken?: string,
): OperatorRequestAuthEvaluation {
  const cleanEnv = (envToken ?? process.env.LINUX_JEDI_OPERATOR_TOKEN ?? '').trim();
  const candidate = extractCandidateOperatorToken(req);
  const cookies = parseCookieHeader(req.headers?.cookie);
  const cookieToken = cookies[OPERATOR_SESSION_COOKIE_NAME] || '';
  const hasCsrfHeader = Boolean(req.headers?.['x-requested-with']?.trim());

  // 1. When LINUX_JEDI_OPERATOR_TOKEN is set in process.env, it overrides any claimed fallback hash
  if (cleanEnv.length >= OPERATOR_TOKEN_MIN_LENGTH) {
    const fingerprint = createHash('sha256').update(cleanEnv, 'utf8').digest('hex');
    const record = loadPersistedOperatorAuthRecord(dataDir);
    const sessionSecretHex = record?.sessionSecretHex || fallbackEnvSessionSecretHex;

    if (candidate) {
      if (candidate.startsWith('v1.')) {
        if (verifyOperatorSessionToken(candidate, sessionSecretHex, fingerprint)) {
          return { authorized: true, sessionToken: candidate, status: 200 };
        }
        return { authorized: false, status: 401, error: 'Sesja operatora wygasła. Wprowadź token ponownie.' };
      }
      if (tokensMatchConstantTime(candidate, cleanEnv)) {
        const sessionToken = createOperatorSessionToken(sessionSecretHex, fingerprint);
        return {
          authorized: true,
          sessionToken,
          setCookieHeader: buildOperatorSessionSetCookieHeader(sessionToken),
          status: 200,
        };
      }
      return { authorized: false, status: 401, error: 'Nieprawidłowy token operatora.' };
    }

    if (
      cookieToken &&
      hasValidCookieCsrfProtection(req) &&
      verifyOperatorSessionToken(cookieToken, sessionSecretHex, fingerprint)
    ) {
      return { authorized: true, sessionToken: cookieToken, status: 200 };
    }

    return { authorized: false, status: 401, error: 'Wymagany prawidłowy token operatora.' };
  }

  // 2. Fallback to persisted scrypt record in dataDir (or atomic first-run claim)
  const record = loadPersistedOperatorAuthRecord(dataDir);

  if (record) {
    const fingerprint = record.scryptHashHex;
    if (candidate) {
      if (candidate.startsWith('v1.')) {
        if (verifyOperatorSessionToken(candidate, record.sessionSecretHex, fingerprint)) {
          return { authorized: true, sessionToken: candidate, status: 200 };
        }
        return { authorized: false, status: 401, error: 'Sesja operatora wygasła. Wprowadź token ponownie.' };
      }
      if (verifyOperatorTokenAgainstRecord(candidate, record)) {
        if (!record.sessionUnlocked) {
          savePersistedOperatorAuthRecord(dataDir, {
            ...record,
            sessionUnlocked: true,
            updatedAtIso: new Date().toISOString(),
          });
        }
        const sessionToken = createOperatorSessionToken(record.sessionSecretHex, fingerprint);
        return {
          authorized: true,
          sessionToken,
          setCookieHeader: buildOperatorSessionSetCookieHeader(sessionToken),
          status: 200,
        };
      }
      return { authorized: false, status: 401, error: 'Nieprawidłowy token operatora.' };
    }

    if (
      cookieToken &&
      hasValidCookieCsrfProtection(req) &&
      verifyOperatorSessionToken(cookieToken, record.sessionSecretHex, fingerprint)
    ) {
      return { authorized: true, sessionToken: cookieToken, status: 200 };
    }

    // In cross-origin preview iframes (e.g. Brave with third-party cookie blocking), allow requests
    // carrying our SPA CSRF header when the operator has already unlocked and saved the session on the server.
    if (record.sessionUnlocked && hasCsrfHeader && hasValidCookieCsrfProtection(req)) {
      const sessionToken = createOperatorSessionToken(record.sessionSecretHex, fingerprint);
      return {
        authorized: true,
        sessionToken,
        setCookieHeader: buildOperatorSessionSetCookieHeader(sessionToken),
        status: 200,
      };
    }

    return { authorized: false, status: 401, error: 'Wymagany prawidłowy token operatora.' };
  }

  // 3. First-run bootstrap: atomically hash and claim the first valid operator token (>= 32 chars)
  if (candidate && !candidate.startsWith('v1.')) {
    if (candidate.length < OPERATOR_TOKEN_MIN_LENGTH) {
      return {
        authorized: false,
        claimAvailable: true,
        status: 400,
        error: `Token operatora musi mieć co najmniej ${OPERATOR_TOKEN_MIN_LENGTH} znaki.`,
      };
    }
    const { saltHex, scryptHashHex } = hashOperatorTokenScrypt(candidate);
    const sessionSecretHex = randomBytes(32).toString('hex');
    const nowIso = new Date().toISOString();
    const newRecord: PersistedOperatorAuthRecord = {
      version: 1,
      saltHex,
      scryptHashHex,
      sessionSecretHex,
      sessionUnlocked: true,
      claimedAtIso: nowIso,
      updatedAtIso: nowIso,
    };
    savePersistedOperatorAuthRecord(dataDir, newRecord);
    const sessionToken = createOperatorSessionToken(sessionSecretHex, scryptHashHex);
    return {
      authorized: true,
      claimed: true,
      sessionToken,
      setCookieHeader: buildOperatorSessionSetCookieHeader(sessionToken),
      status: 200,
    };
  }

  return {
    authorized: false,
    claimAvailable: true,
    status: 401,
    error: 'Wprowadź token operatora (minimum 32 znaki), aby zapisać i aktywować sesję.',
  };
}
