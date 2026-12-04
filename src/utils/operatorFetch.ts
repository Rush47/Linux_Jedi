export const OPERATOR_TOKEN_MIN_LENGTH = 32;

// Held strictly in JS memory (never written to localStorage or sessionStorage).
// Cross-reload persistence is handled by the server's HttpOnly; Secure; SameSite=None; Partitioned session cookie.
let inMemoryOperatorToken = '';

export function getStoredOperatorToken(): string {
  return inMemoryOperatorToken;
}

export function setStoredOperatorToken(rawToken: string): string {
  const token = rawToken.trim();
  if (!token.startsWith('v1.') && token.length < OPERATOR_TOKEN_MIN_LENGTH) {
    throw new Error(`Wymagany jest prawidłowy token operatora (minimum ${OPERATOR_TOKEN_MIN_LENGTH} znaki).`);
  }
  inMemoryOperatorToken = token;
  return token;
}

export function clearStoredOperatorToken(): void {
  inMemoryOperatorToken = '';
}

export async function fetchWithOperatorToken(
  input: RequestInfo | URL,
  init: RequestInit = {},
  explicitToken?: string,
): Promise<Response> {
  if (explicitToken !== undefined) {
    const cleanExplicit = explicitToken.trim();
    if (!cleanExplicit.startsWith('v1.') && cleanExplicit.length < OPERATOR_TOKEN_MIN_LENGTH) {
      throw new Error(`Wymagany jest prawidłowy token operatora (minimum ${OPERATOR_TOKEN_MIN_LENGTH} znaki).`);
    }
    setStoredOperatorToken(cleanExplicit);
  }

  const token = (explicitToken ?? getStoredOperatorToken()).trim();
  const headers = new Headers(init.headers);
  headers.set('X-Requested-With', 'LinuxJediClient');
  if (token) {
    headers.set('X-Linux-Jedi-Operator-Token', token);
    if (!headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  const response = await fetch(input, {
    ...init,
    headers,
    credentials: init.credentials ?? 'include',
  });

  const refreshedSessionToken = response.headers.get('X-Linux-Jedi-Session-Token')?.trim();
  if (refreshedSessionToken && refreshedSessionToken.startsWith('v1.')) {
    inMemoryOperatorToken = refreshedSessionToken;
  }

  if (response.status === 401 && explicitToken !== undefined) {
    clearStoredOperatorToken();
  }
  return response;
}
