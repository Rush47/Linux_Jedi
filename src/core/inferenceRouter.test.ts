import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildStandardChatMessages,
  DEFAULT_HYBRID_SSH_MCP_MODEL,
  DEFAULT_LLAMA_SERVER_14B_MODEL,
  DEFAULT_LOCAL_OLLAMA_14B_MODEL,
  DEFAULT_OMEGA1_OLLAMA_MODEL,
  DEFAULT_SPHERE_VLLM_MODEL,
  normalizeOllamaBaseUrl,
  normalizeSelectedModelId,
  resolveInferenceTarget,
} from './inferenceRouter';

test('resolveInferenceTarget routes Hybrid SSH+MCP, OpenAI, Gemini, OpenRouter, and Ollama accurately', () => {
  const hybridDefault = resolveInferenceTarget(DEFAULT_HYBRID_SSH_MCP_MODEL);
  assert.equal(hybridDefault.engine, 'hybrid_ssh_mcp');
  assert.equal(hybridDefault.providerLabel.includes('VM Linux_Jedi @ Omega_1'), true);

  const hybridAlias = resolveInferenceTarget('vm://linux_jedi@omega-1');
  assert.equal(hybridAlias.engine, 'hybrid_ssh_mcp');

  const openai = resolveInferenceTarget('gpt-4.1');
  assert.equal(openai.engine, 'openai');
  assert.equal(openai.apiModel, 'gpt-4.1');

  const codex = resolveInferenceTarget('codex-1');
  assert.equal(codex.engine, 'openai');
  assert.equal(codex.apiModel, 'gpt-4.1');

  const gemini = resolveInferenceTarget('gemini-4-hydrogen');
  assert.equal(gemini.engine, 'gemini');
  assert.equal(gemini.apiModel, 'gemini-4-hydrogen');

  const llamaServer14b = resolveInferenceTarget(DEFAULT_LLAMA_SERVER_14B_MODEL);
  assert.equal(llamaServer14b.engine, 'llama_server');
  assert.equal(llamaServer14b.apiModel, 'qwen2.5-14b-uncensored:latest');

  const sphereVllm = resolveInferenceTarget(DEFAULT_SPHERE_VLLM_MODEL);
  assert.equal(sphereVllm.engine, 'vllm_omega1');
  assert.equal(sphereVllm.apiModel, 'Sphere_model_uncensored_B');
  assert.equal(sphereVllm.providerLabel.includes('vLLM OMEGA-1'), true);

  const bareSphere = resolveInferenceTarget('Sphere_model_uncensored_B');
  assert.equal(bareSphere.engine, 'vllm_omega1');
  assert.equal(bareSphere.apiModel, 'Sphere_model_uncensored_B');

  const local14bUncensored = resolveInferenceTarget('local-ollama:qwen2.5-14b-uncensored:latest');
  assert.equal(local14bUncensored.engine, 'ollama_local');
  assert.equal(local14bUncensored.apiModel, 'qwen2.5-14b-uncensored:latest');

  const localOllama = resolveInferenceTarget('local-ollama:qwen2.5:7b');
  assert.equal(localOllama.engine, 'ollama_local');
  assert.equal(localOllama.apiModel, 'qwen2.5:7b');

  const ex1000 = resolveInferenceTarget('ollama-core-ex-1000:latest');
  assert.equal(ex1000.engine, 'ollama_local');
  assert.equal(ex1000.apiModel, 'ollama-core-ex-1000:latest');
  assert.equal(ex1000.providerLabel.includes('OLLAMA-CORE-EX-1000'), true);

  const localEx1000 = resolveInferenceTarget('local-ollama:ollama-core-ex-1000:latest');
  assert.equal(localEx1000.engine, 'ollama_local');
  assert.equal(localEx1000.apiModel, 'ollama-core-ex-1000:latest');
  assert.equal(localEx1000.providerLabel.includes('OLLAMA-CORE-EX-1000'), true);

  const bare14b = resolveInferenceTarget('dolphin-qwen2.5:14b');
  assert.equal(bare14b.engine, 'ollama_local');
  assert.equal(bare14b.apiModel, 'dolphin-qwen2.5:14b');

  const openRouterDefault = resolveInferenceTarget('openrouter:omega-apex-auto');
  assert.equal(openRouterDefault.engine, 'openrouter');
  assert.equal(openRouterDefault.apiModel, 'openrouter/auto');
  assert.equal(openRouterDefault.providerLabel.includes('OpenRouter API'), true);

  const omega1Ship14b = resolveInferenceTarget('omega1-ollama:omega1-qwen2.5-14b:latest');
  assert.equal(omega1Ship14b.engine, 'ollama_omega1');
  assert.equal(omega1Ship14b.apiModel, 'omega1-qwen2.5-14b:latest');
  assert.equal(omega1Ship14b.providerLabel.includes('Omega_1'), true);

  const omega1Apex = resolveInferenceTarget('svl364-apex-uncensored:latest');
  assert.equal(omega1Apex.engine, 'ollama_omega1');
  assert.equal(omega1Apex.apiModel, 'svl364-apex-uncensored:latest');
});

test('normalizeSelectedModelId defaults empty and legacy ex-1000 to llama.cpp Server 14B Uncensored', () => {
  assert.equal(DEFAULT_HYBRID_SSH_MCP_MODEL, 'hybrid-ssh-mcp:linux_jedi@vm-linux_jedi.omega_1');
  assert.equal(DEFAULT_LLAMA_SERVER_14B_MODEL, 'llama-server:qwen2.5-14b-uncensored:latest');
  assert.equal(DEFAULT_LOCAL_OLLAMA_14B_MODEL, 'local-ollama:qwen2.5-14b-uncensored:latest');
  assert.equal(DEFAULT_OMEGA1_OLLAMA_MODEL, 'omega1-ollama:omega1-qwen2.5-14b:latest');
  assert.equal(DEFAULT_SPHERE_VLLM_MODEL, 'vllm-omega1:Sphere_model_uncensored_B');
  assert.equal(normalizeSelectedModelId(''), DEFAULT_LLAMA_SERVER_14B_MODEL);
  assert.equal(normalizeSelectedModelId('ollama-core-ex-1000:latest'), DEFAULT_LLAMA_SERVER_14B_MODEL);
  assert.equal(normalizeSelectedModelId('local-ollama:ollama-core-ex-1000:latest'), DEFAULT_LLAMA_SERVER_14B_MODEL);
  assert.equal(normalizeSelectedModelId('linux_jedi@omega_1'), DEFAULT_HYBRID_SSH_MCP_MODEL);
  assert.equal(normalizeSelectedModelId('qwen2.5:14b'), 'local-ollama:qwen2.5:14b');
  assert.equal(normalizeSelectedModelId('omega1-qwen2.5-14b:latest'), DEFAULT_OMEGA1_OLLAMA_MODEL);
  assert.equal(normalizeSelectedModelId('Sphere_model_uncensored_B'), DEFAULT_SPHERE_VLLM_MODEL);
  assert.equal(normalizeSelectedModelId('gemini-4-hydrogen'), 'gemini-4-hydrogen');

  const emptyTarget = resolveInferenceTarget('');
  assert.equal(emptyTarget.engine, 'llama_server');
  assert.equal(emptyTarget.apiModel, 'qwen2.5-14b-uncensored:latest');
});

test('normalizeOllamaBaseUrl cleans valid HTTP(S) URLs and rejects invalid protocols', () => {
  assert.equal(normalizeOllamaBaseUrl('http://127.0.0.1:11434///', 'http://fallback'), 'http://127.0.0.1:11434');
  assert.equal(normalizeOllamaBaseUrl('https://ollama.omega.local:11434/', 'http://fallback'), 'https://ollama.omega.local:11434');
  assert.equal(normalizeOllamaBaseUrl('javascript:alert(1)', 'http://127.0.0.1:11434'), 'http://127.0.0.1:11434');
  assert.equal(normalizeOllamaBaseUrl('', 'http://127.0.0.1:11434'), 'http://127.0.0.1:11434');
});

test('buildStandardChatMessages maps system, history, and user message cleanly for OpenAI and Ollama', () => {
  const msgs = buildStandardChatMessages(
    'Jesteś Jyn Mitek.',
    [
      { role: 'user', text: 'Cześć' },
      { role: 'model', text: 'Cześć Mateuszu!' },
    ],
    'Test połączenia'
  );
  assert.equal(msgs.length, 4);
  assert.deepEqual(msgs[0], { role: 'system', content: 'Jesteś Jyn Mitek.' });
  assert.deepEqual(msgs[1], { role: 'user', content: 'Cześć' });
  assert.deepEqual(msgs[2], { role: 'assistant', content: 'Cześć Mateuszu!' });
  assert.deepEqual(msgs[3], { role: 'user', content: 'Test połączenia' });
});
