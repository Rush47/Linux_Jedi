import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import { executeLlamaServerChat, probeLlamaServer } from './llamaServerClient';

test('probeLlamaServer detects live llama-server health and loaded 14B model', async () => {
  const server = http.createServer((req, res) => {
    if (req.url === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ status: 'ok' }));
      return;
    }
    if (req.url === '/v1/models') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          object: 'list',
          data: [{ id: 'qwen2.5-14b-uncensored:latest', object: 'model' }],
        }),
      );
      return;
    }
    res.writeHead(404).end();
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address() as { port: number };
  try {
    const probe = await probeLlamaServer(`http://127.0.0.1:${addr.port}`);
    assert.equal(probe.ok, true);
    assert.deepEqual(probe.models, ['qwen2.5-14b-uncensored:latest']);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

test('probeLlamaServer rejects non-JSON HTML responses (e.g. nginx proxy on :8080) as OFFLINE', async () => {
  const htmlServer = http.createServer((_req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end('<!doctype html><html><body>nginx proxy</body></html>');
  });
  await new Promise<void>((resolve) => htmlServer.listen(0, '127.0.0.1', resolve));
  const addr = htmlServer.address() as { port: number };
  try {
    const probe = await probeLlamaServer(`http://127.0.0.1:${addr.port}`);
    assert.equal(probe.ok, false);
    assert.equal(probe.models.length, 0);
  } finally {
    await new Promise<void>((resolve) => htmlServer.close(() => resolve()));
  }
});

test('executeLlamaServerChat sends chat history and strips think tags from response', async () => {
  let capturedBody: Record<string, unknown> = {};
  const server = http.createServer((req, res) => {
    if (req.url === '/v1/chat/completions' && req.method === 'POST') {
      let raw = '';
      req.on('data', (c) => (raw += c));
      req.on('end', () => {
        capturedBody = JSON.parse(raw);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            model: 'qwen2.5-14b-uncensored:latest',
            choices: [
              {
                message: {
                  role: 'assistant',
                  content: '<think>analiza</think>Cześć Mateusz! llama-server 14B działa płynnie.',
                },
              },
            ],
            timings: { predicted_per_second: 2.34 },
          }),
        );
      });
      return;
    }
    res.writeHead(404).end();
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address() as { port: number };
  try {
    const res = await executeLlamaServerChat({
      baseUrl: `http://127.0.0.1:${addr.port}`,
      apiModel: 'qwen2.5-14b-uncensored:latest',
      systemInstruction: 'Odpowiadaj swobodnie po polsku.',
      history: [{ role: 'user', text: 'Hej' }],
      message: 'Jak działa 14B?',
    });
    assert.equal(res.ok, true);
    assert.equal(res.model, 'qwen2.5-14b-uncensored:latest');
    assert.equal(res.reply, 'Cześć Mateusz! llama-server 14B działa płynnie.');
    assert.equal(res.tokensPerSec, 2.34);
    assert.equal((capturedBody.messages as unknown[]).length, 3);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

test('executeLlamaServerChat reports OFFLINE cleanly when port is closed', async () => {
  const res = await executeLlamaServerChat({
    baseUrl: 'http://127.0.0.1:59997',
    apiModel: 'qwen2.5-14b-uncensored:latest',
    systemInstruction: 'Test',
    history: [],
    message: 'Cześć',
    timeoutMs: 1000,
  });
  assert.equal(res.ok, false);
  assert.equal(res.errorCode, 'OFFLINE');
});
