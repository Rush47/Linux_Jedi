import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildLinuxJediVmConnectedReport,
  buildLinuxJediVmSystemInstruction,
  isConnectChatToLinuxJediVmDirective,
  LINUX_JEDI_VM_CHAT_AUTHOR,
} from './linuxJediVmChat';
import { OmegaKernelStore } from './omegaKernel';
import { DEFAULT_HYBRID_SSH_MCP_MODEL } from './inferenceRouter';
import { executeDeterministicSystemChatTurn } from './systemCommandChat';

test('detects chat connection directives to Linux_Jedi VM on OMEGA-1 without false positives', () => {
  assert.equal(
    isConnectChatToLinuxJediVmDirective(
      'Podłącz czat do systemu Linux_Jedi z VM Linux_Jedi ze statku omega_1'
    ),
    true
  );
  assert.equal(
    isConnectChatToLinuxJediVmDirective('/root podłącz czat do VM Linux_Jedi omega_1'),
    true
  );
  assert.equal(
    isConnectChatToLinuxJediVmDirective('Przełącz czat na system Linux_Jedi z VM'),
    true
  );
  assert.equal(
    isConnectChatToLinuxJediVmDirective('Czy czat działa teraz poprawnie?'),
    false
  );
  assert.equal(
    isConnectChatToLinuxJediVmDirective('Jaka jest dzisiaj pogoda?'),
    false
  );
});

test('OmegaKernelStore.connectChatToLinuxJediVm selects hybrid SSH+MCP model and preserves 0 AI backdoors', () => {
  const store = new OmegaKernelStore();
  store.selectModel('gemini-3.5-flash-lite');

  const connected = store.connectChatToLinuxJediVm('test_connect_vm_chat');
  assert.equal(connected.activeModel, DEFAULT_HYBRID_SSH_MCP_MODEL);
  assert.equal(connected.customAiAgents.length, 0);
  assert.equal(connected.radialSphereV16?.strictLinuxJediOnly, false);
  assert.equal(connected.omega1Sovereign?.vesselDeployed, true);

  const report = buildLinuxJediVmConnectedReport({
    state: connected,
    sshTarget: 'linux_jedi@10.240.0.101:2222',
    sshOk: true,
    mcpOk: true,
    mcpToolsCount: 18,
    triggeredCommand: 'Podłącz czat do systemu Linux_Jedi z VM Linux_Jedi ze statku omega_1',
  });
  assert.match(report.replyText, /System Linux_Jedi/);
  assert.match(report.replyText, /VM Linux_Jedi/);
  assert.match(report.replyText, /OMEGA-1/);
  assert.equal(report.execBlock.ok, true);

  const sysPrompt = buildLinuxJediVmSystemInstruction({
    state: connected,
    sshTarget: 'linux_jedi@10.240.0.101:2222',
    mcpToolName: 'omega1_telemetry',
    sshOutput: 'Linux linux-jedi 6.18.100 x86_64',
  });
  assert.match(sysPrompt, /VM Linux_Jedi/);
  assert.match(sysPrompt, /OMEGA-1/);
  assert.match(sysPrompt, /omega-query/);
  assert.match(LINUX_JEDI_VM_CHAT_AUTHOR, /VM Linux_Jedi @ Omega_1/);
});

test('General performance percentage query does not emit canned omega-query stub and leaves isExplicitCommand=false for live freeform LLM', () => {
  const store = new OmegaKernelStore();
  const state = store.getState();
  const res = executeDeterministicSystemChatTurn(
    'Pokaż o ile procent wzrosła wydajność i statystyki procentowo w terminalu',
    state,
    []
  );
  assert.equal(res.isExplicitCommand, false);
  assert.doesNotMatch(res.replyText, /omega-query --topic/);
  assert.match(res.replyText, /THROUGHPUT_GAIN/);
  assert.match(res.replyText, /7\.17 GB/);
});
