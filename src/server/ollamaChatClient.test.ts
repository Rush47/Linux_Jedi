import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import {
  executeOllamaFreeformChat,
  pickBestInstalledOllamaModel,
  stripOllamaThinkingTags,
} from './ollamaChatClient';

function startTestServer(
  handler: (req: http.IncomingMessage, body: string, res: http.ServerResponse) => void,
): Promise<{ url: string; close: () => Promise<void> }> {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const chunks: Buffer[] = [];
      req.on('data', (c) => chunks.push(Buffer.from(c)));
      req.on('end', () => handler(req, Buffer.concat(chunks).toString('utf8'), res));
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      if (!addr || typeof addr === 'string') {
        reject(new Error('Invalid test server address'));
        return;
      }
      resolve({
        url: `http://127.0.0.1:${addr.port}`,
        close: () =>
          new Promise<void>((resClose, rejClose) => {
            server.close((err) => (err ? rejClose(err) : resClose()));
          }),
      });
    });
  });
}

test('stripOllamaThinkingTags removes reasoning tags while preserving Polish prose', () => {
  const cleaned = stripOllamaThinkingTags('<think>\nAnaliza...\n</think>\n\nCześć Mateusz! W czym mogę pomóc?');
  assert.equal(cleaned, 'Cześć Mateusz! W czym mogę pomóc?');
});

test('pickBestInstalledOllamaModel excludes embeddings and prefers 14B Qwen2.5 models', () => {
  const best = pickBestInstalledOllamaModel('qwen2.5-14b-uncensored:latest', [
    'nomic-embed-text:latest',
    'llama3.2:latest',
    'qwen2.5:14b',
  ]);
  assert.deepEqual(best, {
    model: 'qwen2.5:14b',
    substitutedFrom: 'qwen2.5-14b-uncensored:latest',
  });

  const exact = pickBestInstalledOllamaModel('omega1-qwen2.5-14b:latest', [
    'omega1-qwen2.5-14b:latest',
    'qwen2.5:7b',
  ]);
  assert.deepEqual(exact, { model: 'omega1-qwen2.5-14b:latest' });
});

test('executeOllamaFreeformChat sends multi-turn history and strips thinking tags on live server', async () => {
  let receivedPayload: { model?: string; stream?: boolean; messages?: Array<{ role: string; content: string }> } = {};
  const srv = await startTestServer((req, body, res) => {
    if (req.url === '/api/chat' && req.method === 'POST') {
      receivedPayload = JSON.parse(body);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          model: receivedPayload.model,
          message: {
            role: 'assistant',
            content: '<think>Krótka analiza.</think>\nCześć Mateusz! Lokalna Ollama 14B działa płynnie.',
          },
        }),
      );
      return;
    }
    res.writeHead(404);
    res.end('{}');
  });

  try {
    const result = await executeOllamaFreeformChat({
      baseUrls: [srv.url],
      apiModel: 'qwen2.5-14b-uncensored:latest',
      systemInstruction: 'Rozmawiaj naturalnie po polsku.',
      history: [
        { role: 'user', text: 'Cześć!' },
        { role: 'model', text: 'Cześć Mateusz, słucham Cię.' },
      ],
      message: 'Jak działa nasz mostek?',
    });

    assert.equal(result.ok, true);
    assert.equal(result.model, 'qwen2.5-14b-uncensored:latest');
    assert.equal(result.reply, 'Cześć Mateusz! Lokalna Ollama 14B działa płynnie.');
    assert.equal(receivedPayload.stream, false);
    assert.equal(receivedPayload.messages?.length, 4);
    assert.equal(receivedPayload.messages?.[1]?.content, 'Cześć!');
    assert.equal(receivedPayload.messages?.[2]?.role, 'assistant');
    assert.equal(receivedPayload.messages?.[3]?.content, 'Jak działa nasz mostek?');
  } finally {
    await srv.close();
  }
});

test('executeOllamaFreeformChat recovers from 404 custom tag by resolving installed model via /api/tags', async () => {
  const requestedModels: string[] = [];
  const srv = await startTestServer((req, body, res) => {
    if (req.url === '/api/tags' && req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          models: [{ name: 'nomic-embed-text:latest' }, { name: 'qwen2.5:14b' }],
        }),
      );
      return;
    }
    if (req.url === '/api/chat' && req.method === 'POST') {
      const parsed = JSON.parse(body);
      requestedModels.push(parsed.model);
      if (parsed.model === 'omega1-qwen2.5-14b:latest') {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: `model '${parsed.model}' not found` }));
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          model: parsed.model,
          message: { role: 'assistant', content: 'Pozdrowienia z pokładu Omega_1 na qwen2.5:14b!' },
        }),
      );
      return;
    }
    res.writeHead(404);
    res.end('{}');
  });

  try {
    const result = await executeOllamaFreeformChat({
      baseUrls: [srv.url],
      apiModel: 'omega1-qwen2.5-14b:latest',
      systemInstruction: 'Rozmawiaj po polsku z Omega_1.',
      history: [],
      message: 'Halo Omega_1!',
    });

    assert.equal(result.ok, true);
    assert.equal(result.model, 'qwen2.5:14b');
    assert.equal(result.substitutedFrom, 'omega1-qwen2.5-14b:latest');
    assert.equal(result.reply, 'Pozdrowienia z pokładu Omega_1 na qwen2.5:14b!');
    assert.deepEqual(requestedModels, ['omega1-qwen2.5-14b:latest', 'qwen2.5:14b']);
  } finally {
    await srv.close();
  }
});

test('executeOllamaFreeformChat reports OFFLINE cleanly when port is closed', async () => {
  const srv = await startTestServer((_req, _body, res) => {
    res.writeHead(200);
    res.end('{}');
  });
  const closedUrl = srv.url;
  await srv.close();

  const result = await executeOllamaFreeformChat({
    baseUrls: [closedUrl],
    apiModel: 'qwen2.5-14b-uncensored:latest',
    systemInstruction: 'Test',
    history: [],
    message: 'Cześć',
    timeoutMs: 2_000,
  });

  assert.equal(result.ok, false);
  assert.equal(result.errorCode, 'OFFLINE');
  assert.ok(result.error && result.error.length > 0);
});
