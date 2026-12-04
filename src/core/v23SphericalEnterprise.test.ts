import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildV23DeploymentMarkdownReport,
  buildV23SphericalEnterpriseManifest,
  buildV23TerminalOutput,
  isOperatorRequestingWebImage,
  isV23SphericalReleaseDirective,
  pickCuratedWebImageForTopic,
  V23_AI_ENGINES_REGISTRY,
  V23_CURATED_WEB_IMAGES,
  V23_JAVA21_ENTERPRISE_CAPABILITIES,
  V23_QUANTUM_SECURITY_MODULES,
  V23_SPHERICAL_PILLARS,
} from './v23SphericalEnterprise';
import { OmegaKernelStore } from './omegaKernel';
import { buildLiveInfrastructureDatabase } from './liveDatabaseExplorer';
import { executeDeterministicSystemChatTurn } from './systemCommandChat';
import { containsLikelySecret } from '../utils/githubFiles';
import { extractImageRequestsFromReply } from './chatMedia';
import { validateExternalImageUrl } from './fleetTelemetry';

test('v23SphericalEnterprise directives and outbound web image intent detection work accurately', () => {
  assert.equal(
    isV23SphericalReleaseDirective('Synchronizuj system i wdróż wersję v23 z repozytorium'),
    true
  );
  assert.equal(
    isV23SphericalReleaseDirective('omega-v23-ctl --status --verify-all --sync-repo=main'),
    true
  );
  assert.equal(isV23SphericalReleaseDirective('Cześć, jak tam system?'), false);

  assert.equal(isOperatorRequestingWebImage('Pokaż mi zdjęcie Ziemi z internetu'), true);
  assert.equal(isOperatorRequestingWebImage('Wyślij mi fotkę czarnej dziury z sieci'), true);
  assert.equal(isOperatorRequestingWebImage('Wklej proszę jakieś dowolne zdjęcie z internetu'), true);
  assert.equal(isOperatorRequestingWebImage('Sprawdź temperaturę reaktora'), false);

  const bhImg = pickCuratedWebImageForTopic('Pokaż zdjęcie czarnej dziury i osobliwości');
  assert.equal(bhImg.id, 'blackhole-singularity');
  const earthImg = pickCuratedWebImageForTopic('Wyślij obraz orbity Ziemi i stacji');
  assert.equal(earthImg.id, 'earth-orbit-iss');
  assert.ok(V23_CURATED_WEB_IMAGES.length >= 4);

  const extracted = extractImageRequestsFromReply(
    'Proszę bardzo:\n\n[[WEB_IMAGE:https://images-assets.nasa.gov/image/as17-148-22727/as17-148-22727~medium.jpg|Ziemia z orbity]]\n\nJak się podoba?'
  );
  assert.equal(extracted.webImageRequests.length, 1);
  assert.equal(
    extracted.webImageRequests[0].url,
    'https://images-assets.nasa.gov/image/as17-148-22727/as17-148-22727~medium.jpg'
  );
  assert.equal(extracted.webImageRequests[0].caption, 'Ziemia z orbity');
  assert.equal(extracted.cleanedText.includes('[]'), false);
  assert.equal(extracted.cleanedText.includes('WEB_IMAGE'), false);

  assert.equal(validateExternalImageUrl('http://[2600:9000:209d:3200:d:4bb1:a680:93a1]/').ok, true);
  assert.equal(validateExternalImageUrl('http://[::1]/').ok, false);
});

test('deployV23SphericalEnterpriseRelease registers all v23 modules, projects, and live database records', () => {
  const store = new OmegaKernelStore();
  const state = store.deployV23SphericalEnterpriseRelease('unit_test_v23_sync');

  assert.equal(state.uiDesign.brandVersion, 'v23');
  assert.equal(state.activeProjectVersionId, 'v23_0_linux_jedi_spherical_enterprise');

  const moduleIds = new Set((state.modules || []).map((m) => m.serviceId));
  assert.equal(moduleIds.has('MODULE-SPHERICAL-HYBRID-MCP-V23'), true);
  assert.equal(moduleIds.has('MODULE-MULTIMODAL-VISION-BRIDGE-V23'), true);
  assert.equal(moduleIds.has('MODULE-JAVA21-GRAALVM-ZEROCOPY-V23'), true);
  assert.equal(moduleIds.has('MODULE-QUANTUM-ZEROTRUST-EBPF-V23'), true);

  const projectCodes = new Set((state.chatProjects || []).map((p) => p.codeName));
  assert.equal(projectCodes.has('PROJECT-LINUX-JEDI-V23-SPHERICAL-RELEASE'), true);
  assert.equal(projectCodes.has('PROJECT-V23-SPHERICAL-SSH-MCP-UNIFIED'), true);
  assert.equal(projectCodes.has('PROJECT-V23-MULTIMODAL-VISION-OUTBOUND'), true);
  assert.equal(projectCodes.has('PROJECT-V23-JAVA21-GRAALVM-ZEROCOPY'), true);
  assert.equal(projectCodes.has('PROJECT-V23-QUANTUM-ZEROTRUST-EBPF'), true);

  const manifest = buildV23SphericalEnterpriseManifest(state);
  assert.equal(manifest.targetVersion, 'v23');
  assert.equal(manifest.buildVersion, 'linux-jedi-v23.0.0');
  assert.equal(V23_SPHERICAL_PILLARS.length, 5);
  assert.equal(V23_AI_ENGINES_REGISTRY.length, 4);
  assert.equal(V23_JAVA21_ENTERPRISE_CAPABILITIES.length, 4);
  assert.equal(V23_QUANTUM_SECURITY_MODULES.length, 3);

  const dbSnapshot = buildLiveInfrastructureDatabase(state, []);
  const recordIds = new Set(dbSnapshot.records.map((r) => r.id));
  assert.equal(recordIds.has('INFRA-V23-SPHERICAL-SSH-MCP'), true);
  assert.equal(recordIds.has('INFRA-V23-JAVA21-GRAALVM-ZEROCOPY'), true);
  assert.equal(recordIds.has('INFRA-V23-MULTIMODAL-VISION-BRIDGE'), true);
  assert.equal(recordIds.has('SEC-V23-QUANTUM-ZEROTRUST-EBPF'), true);
  assert.equal(recordIds.has('NAV-V23-RETURN-VECTOR-SINGULARITY'), true);

  const report = buildV23DeploymentMarkdownReport(state, 'omega-v23-ctl --status');
  assert.match(report, /linux-jedi-v23\.0\.0/);
  assert.match(report, /GraalVM/i);
  assert.match(report, /ML-KEM-1024/);

  const cliOut = buildV23TerminalOutput(state);
  assert.match(cliOut, /OMEGA-CORE v23/);
  assert.match(cliOut, /v23\.0\.0/);

  const chatRes = executeDeterministicSystemChatTurn(
    'omega-v23-ctl --status --verify-all --sync-repo=main',
    state,
    [],
    []
  );
  assert.equal(chatRes.isExplicitCommand, true);
  assert.match(chatRes.terminalCommandToExecute || '', /^omega-v23-ctl/);
  assert.match(chatRes.replyText, /v23/);
});

test('GitHub secret scanner has zero false positives on jynRenderEngine.ts and spacetimeFilmMission.ts', () => {
  const jynPath = path.resolve(process.cwd(), 'src/core/jynRenderEngine.ts');
  const filmPath = path.resolve(process.cwd(), 'src/core/spacetimeFilmMission.ts');
  const jynContent = fs.readFileSync(jynPath, 'utf8');
  const filmContent = fs.readFileSync(filmPath, 'utf8');

  assert.equal(containsLikelySecret(jynContent), false);
  assert.equal(containsLikelySecret(filmContent), false);
});
