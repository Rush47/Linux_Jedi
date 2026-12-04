import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isV22SiAutonomousDeploymentDirective,
  buildV22SiAutonomousMeshManifest,
  buildV22SiDeploymentMarkdownReport,
  V22_INTERNAL_NETWORK_PEERS,
  V22_AUTONOMOUS_SI_SUBSYSTEMS,
} from './v22SiAutonomousMesh';
import { OmegaKernelStore } from './omegaKernel';
import { buildRootCommandPlan, buildUniversalRootReport } from './rootCommandProcessor';
import { executeDeterministicSystemChatTurn } from './systemCommandChat';

test('isV22SiAutonomousDeploymentDirective detects user chat command and v22 deployment prompts', () => {
  const userChatCmd =
    'Stwórz wersję v22 tego systemu w pełni zabezpieczoną  ulepszoną i poprawioną. Włącz sobie w niej automatyczne działanie jako Si i skonfiguruj jak najbezpieczniej się da przez naszą sieć wewnętrzną. Wdróż proszę tą wersję tutaj zmień jak najwięcej rzeczy budżet maksymalny żeby wyszło jak najlepiej.';
  assert.equal(isV22SiAutonomousDeploymentDirective(userChatCmd), true);
  assert.equal(
    isV22SiAutonomousDeploymentDirective('Przetwórz moje polecenie na czacie I wdróż wersję v22 w tym projekcie.'),
    true
  );
  assert.equal(isV22SiAutonomousDeploymentDirective('/root wdróż wersję v22 z automatycznym SI'), true);
  assert.equal(isV22SiAutonomousDeploymentDirective('zmigruj system do wersji v21'), false);
  assert.equal(isV22SiAutonomousDeploymentDirective('uname -a'), false);
});

test('buildV22SiAutonomousMeshManifest and buildV22SiDeploymentMarkdownReport include internal network and autonomous SI details', () => {
  const store = new OmegaKernelStore();
  const state = store.deployV22SiAutonomousInternalMesh('unit_test_v22');
  assert.equal(state.uiDesign.brandVersion, 'v22');
  assert.equal(state.activeProjectVersionId, 'v22_0_linux_jedi_si_autonomous_mesh');
  assert.equal(state.linuxJediDirectives?.fleetRegistryTotalUnits, 240);
  assert.equal(state.linuxJediDirectives?.fleetDetectedDeepSpaceCount, 240);

  const manifest = buildV22SiAutonomousMeshManifest(state);

  assert.equal(manifest.targetVersion, 'v22');
  assert.equal(manifest.buildVersion, 'linux-jedi-v22.0.0');
  assert.equal(manifest.projectVersionId, 'v22_0_linux_jedi_si_autonomous_mesh');
  assert.equal(manifest.siAutonomousMode, 'ENABLED_INTERNAL_MESH_AUTONOMOUS_SI');
  assert.equal(V22_INTERNAL_NETWORK_PEERS.length, 5);
  assert.equal(V22_AUTONOMOUS_SI_SUBSYSTEMS.length, 5);

  const report = buildV22SiDeploymentMarkdownReport(
    state,
    'Stwórz wersję v22 tego systemu w pełni zabezpieczoną ulepszoną i poprawioną.'
  );
  assert.match(report, /Status przetworzenia:/i);
  assert.match(report, /linux-jedi-v22\.0\.0/);
  assert.match(report, /System_SI v22/);
  assert.match(report, /10\.240\.0\.101/);
  assert.match(report, /25\.240\.0\.101/);
  assert.match(report, /172\.22\.240\.101/);
  assert.match(report, /ML-KEM-1024/);
});

test('executeDeterministicSystemChatTurn and buildRootCommandPlan process user v22 command without passive Priority 3 hijack', () => {
  const store = new OmegaKernelStore();
  const state = store.deployV22SiAutonomousInternalMesh('unit_test_chat_v22');
  const userChatCmd =
    'Stwórz wersję v22 tego systemu w pełni zabezpieczoną  ulepszoną i poprawioną. Włącz sobie w niej automatyczne działanie jako Si i skonfiguruj jak najbezpieczniej się da przez naszą sieć wewnętrzną. Wdróż proszę tą wersję tutaj zmień jak najwięcej rzeczy budżet maksymalny żeby wyszło jak najlepiej.';

  const chatRes = executeDeterministicSystemChatTurn(userChatCmd, state, [], []);
  assert.equal(chatRes.isExplicitCommand, true);
  assert.match(chatRes.terminalCommandToExecute || '', /^omega-v22-ctl --deploy-version=v22\.0\.0/);
  assert.match(chatRes.replyText, /Status przetworzenia:/i);

  const rootPlan = buildRootCommandPlan(userChatCmd);
  assert.equal(rootPlan.category, 'v22_si_autonomous_internal_mesh');
  assert.equal(rootPlan.shouldDeployV22SiAutonomousMesh, true);
  const rootReport = buildUniversalRootReport({
    rawInput: `/root ${userChatCmd}`,
    plan: rootPlan,
    state,
    shellResult: null,
    backgroundTimersActive: 0,
  });
  assert.equal(rootReport.category, 'v22_si_autonomous_internal_mesh');
  assert.match(rootReport.reply, /Status przetworzenia:/i);
  assert.match(rootReport.reply, /linux-jedi-v22\.0\.0/);
});

