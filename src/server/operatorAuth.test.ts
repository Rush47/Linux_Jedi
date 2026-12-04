import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  evaluateOperatorRequestAuth,
  hasPrivilegedOperatorRequestAuth,
  loadPersistedOperatorAuthRecord,
  lockPersistedOperatorSession,
  OPERATOR_SESSION_COOKIE_NAME,
} from './operatorAuth';

const TOKEN = 'linux_jedi_operator_token_48_chars_long_for_tests';

test('privileged Linux_Jedi endpoints require the configured token', () => {
  assert.equal(hasPrivilegedOperatorRequestAuth({ headers: {} }, TOKEN), false);
  assert.equal(
    hasPrivilegedOperatorRequestAuth({ headers: { 'x-linux-jedi-operator-token': 'wrong-token' } }, TOKEN),
    false,
  );
  assert.equal(
    hasPrivilegedOperatorRequestAuth({ headers: { 'x-linux-jedi-operator-token': TOKEN } }, TOKEN),
    true,
  );
  assert.equal(
    hasPrivilegedOperatorRequestAuth({ headers: { authorization: `Bearer ${TOKEN}` } }, TOKEN),
    true,
  );
});

test('first-run operator token claim hashes with scrypt, persists session, and rejects wrong tokens', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'linux-jedi-auth-test-'));
  try {
    // 1. Before claim, unauthenticated requests return 401 with claimAvailable
    const initial = evaluateOperatorRequestAuth({ method: 'GET', headers: {} }, tmpDir, '');
    assert.equal(initial.authorized, false);
    assert.equal(initial.claimAvailable, true);
    assert.equal(initial.status, 401);

    // 2. First valid token (>= 32 chars) claims & saves scrypt hash
    const claimRes = evaluateOperatorRequestAuth(
      {
        method: 'POST',
        headers: {
          'x-linux-jedi-operator-token': TOKEN,
          'x-requested-with': 'LinuxJediClient',
        },
      },
      tmpDir,
      '',
    );
    assert.equal(claimRes.authorized, true);
    assert.equal(claimRes.claimed, true);
    assert.ok(claimRes.sessionToken?.startsWith('v1.'));
    assert.ok(claimRes.setCookieHeader?.includes(`${OPERATOR_SESSION_COOKIE_NAME}=`));
    assert.ok(claimRes.setCookieHeader?.includes('HttpOnly; Secure; SameSite=None; Partitioned'));

    // Verify stored record does NOT contain plaintext token
    const storedRaw = fs.readFileSync(path.join(tmpDir, 'omega_operator_auth.json'), 'utf8');
    assert.equal(storedRaw.includes(TOKEN), false);
    const record = loadPersistedOperatorAuthRecord(tmpDir);
    assert.ok(record);
    assert.equal(record.sessionUnlocked, true);

    // 3. Subsequent request with wrong token is rejected with 401
    const wrongRes = evaluateOperatorRequestAuth(
      {
        method: 'GET',
        headers: {
          'x-linux-jedi-operator-token': 'wrong_operator_token_that_is_at_least_32_characters_long',
        },
      },
      tmpDir,
      '',
    );
    assert.equal(wrongRes.authorized, false);
    assert.equal(wrongRes.status, 401);

    // 4. Subsequent request with session cookie succeeds
    const cookieRes = evaluateOperatorRequestAuth(
      {
        method: 'POST',
        headers: {
          cookie: `${OPERATOR_SESSION_COOKIE_NAME}=${encodeURIComponent(claimRes.sessionToken!)}`,
          'x-requested-with': 'LinuxJediClient',
        },
      },
      tmpDir,
      '',
    );
    assert.equal(cookieRes.authorized, true);

    // 5. Locking session requires token re-entry when no valid cookie is sent
    lockPersistedOperatorSession(tmpDir);
    const lockedRes = evaluateOperatorRequestAuth(
      {
        method: 'GET',
        headers: { 'x-requested-with': 'LinuxJediClient' },
      },
      tmpDir,
      '',
    );
    assert.equal(lockedRes.authorized, false);
    assert.equal(lockedRes.status, 401);

    // 6. Re-entering the claimed token unlocks the session again
    const reAuthRes = evaluateOperatorRequestAuth(
      {
        method: 'POST',
        headers: {
          'x-linux-jedi-operator-token': TOKEN,
          'x-requested-with': 'LinuxJediClient',
        },
      },
      tmpDir,
      '',
    );
    assert.equal(reAuthRes.authorized, true);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
