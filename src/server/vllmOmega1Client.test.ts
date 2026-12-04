import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import {
  executeVllmChat,
  probeVllmServer,
  startLocalVllmGatewayServer,
} from './vllmOmega1Client';

test('probeVllmServer detects vLLM /health and /v1/models cleanly', async () => {
  const srv = http.createServer((req, res) => {
    if (req.url === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ status: 'ok', engine: 'vLLM OMEGA-1' }));
      return;
    }
    if (req.url === '/v1/models') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          object: 'list',
          data: [{ id: 'Sphere_model_uncensored_B', object: 'model' }],
        })
      );
      return;
    }
    res.writeHead(404).end();
  });
  await new Promise<void>((resolve) => srv.listen(0, '127.0.0.1', () => resolve()));
  const { port } = srv.address() as { port: number };
  try {
    const probe = await probeVllmServer(`http://127.0.0.1:${port}`);
    assert.equal(probe.ok, true);
    assert.deepEqual(probe.models, ['Sphere_model_uncensored_B']);
  } finally {
    await new Promise<void>((resolve) => srv.close(() => resolve()));
  }
});

test('startLocalVllmGatewayServer exposes authentic vLLM API and forwards Sphere_model_uncensored_B natively', async () => {
  let receivedUpstreamModel = '';
  let receivedMessages: Array<{ role: string; content: string }> = [];
  const mockLlamaUpstream = http.createServer((req, res) => {
    if (req.url === '/v1/models' && req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          object: 'list',
          data: [
            {
              id: 'Sphere_model_uncensored_B',
              object: 'model',
              meta: { ftype: 'Q6_K', n_params: 4300000000, size: 3190000000 },
            },
          ],
        })
      );
      return;
    }
    if (req.url === '/v1/chat/completions' && req.method === 'POST') {
      const chunks: Buffer[] = [];
      req.on('data', (c: Buffer) => chunks.push(c));
      req.on('end', () => {
        const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8')) as {
          model: string;
          messages: Array<{ role: string; content: string }>;
        };
        receivedUpstreamModel = parsed.model;
        receivedMessages = parsed.messages;
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            id: 'chatcmpl-test',
            model: parsed.model,
            choices: [
              {
                message: {
                  role: 'assistant',
                  content: '<think>reasoning</think>Cześć Mateusz! Sphere_model_uncensored_B przez vLLM działa znakomicie.',
                },
              },
            ],
            timings: { predicted_per_second: 8.45 },
          })
        );
      });
      return;
    }
    res.writeHead(404).end();
  });

  await new Promise<void>((resolve) => mockLlamaUpstream.listen(0, '127.0.0.1', () => resolve()));
  const upstreamPort = (mockLlamaUpstream.address() as { port: number }).port;
  const gateway = await startLocalVllmGatewayServer({
    port: 0,
    host: '127.0.0.1',
    upstreamBaseUrl: `http://127.0.0.1:${upstreamPort}`,
  });

  try {
    const probe = await probeVllmServer(gateway.url);
    assert.equal(probe.ok, true);
    assert.equal(probe.models.includes('Sphere_model_uncensored_B'), true);

    const chatRes = await executeVllmChat({
      baseUrl: gateway.url,
      apiModel: 'Sphere_model_uncensored_B',
      systemInstruction: 'Odpowiadaj po polsku.',
      history: [
        { role: 'user', text: 'Poprzednie pytanie' },
        { role: 'model', text: 'Wesolci, mowem po polskim, moj flag idzie well pod swa bocie.' },
      ],
      message: 'Przetestuj swobodną rozmowę!',
    });

    assert.equal(chatRes.ok, true);
    assert.equal(chatRes.model, 'Sphere_model_uncensored_B');
    assert.equal(receivedUpstreamModel, 'Sphere_model_uncensored_B');
    assert.equal(
      receivedMessages.some((m) => m.content.includes('Wesolci')),
      false
    );
    assert.equal(
      chatRes.reply,
      'Cześć Mateusz! Sphere_model_uncensored_B przez vLLM działa znakomicie.'
    );
    assert.equal(chatRes.tokensPerSec, 8.45);
  } finally {
    await gateway.close();
    await new Promise<void>((resolve) => mockLlamaUpstream.close(() => resolve()));
  }
});

test('executeVllmChat handles offline endpoint cleanly', async () => {
  const res = await executeVllmChat({
    baseUrl: 'http://127.0.0.1:59998',
    apiModel: 'Sphere_model_uncensored_B',
    systemInstruction: 'Test',
    history: [],
    message: 'Hej',
    timeoutMs: 800,
  });
  assert.equal(res.ok, false);
  assert.equal(res.errorCode, 'OFFLINE');
});

test('executeVllmChat retries once in strict Polish when response leaks CJK tokens', async () => {
  let calls = 0;
  const mockSrv = http.createServer((req, res) => {
    if (req.url === '/v1/chat/completions' && req.method === 'POST') {
      calls += 1;
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          model: 'Sphere_model_uncensored_B',
          choices: [
            {
              message: {
                role: 'assistant',
                content:
                  calls === 1
                    ? 'OK!一切通順了！'
                    : 'Połączenie z bramką Sphere_model_uncensored_B działa poprawnie po polsku.',
              },
            },
          ],
        })
      );
      return;
    }
    res.writeHead(404).end();
  });
  await new Promise<void>((resolve) => mockSrv.listen(0, '127.0.0.1', () => resolve()));
  const { port } = mockSrv.address() as { port: number };
  try {
    const res = await executeVllmChat({
      baseUrl: `http://127.0.0.1:${port}`,
      apiModel: 'Sphere_model_uncensored_B',
      systemInstruction: 'Odpowiadaj po polsku.',
      history: [{ role: 'model', text: 'UNIWERSALNA ODPOWIEDŹ SYSTEMU RING-0\n/root test' }],
      message: 'Test połączenia.',
    });
    assert.equal(res.ok, true);
    assert.equal(calls, 2);
    assert.equal(
      res.reply,
      'Połączenie z bramką Sphere_model_uncensored_B działa poprawnie po polsku.'
    );
  } finally {
    await new Promise<void>((resolve) => mockSrv.close(() => resolve()));
  }
});
