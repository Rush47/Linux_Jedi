import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildDefaultSphereModelVllmSpec,
  buildOmega1VllmConfigJson,
  buildOmega1VllmLaunchScript,
  isSphereModelCreateRootDirective,
  SPHERE_MODEL_UNCENSORED_B_ID,
  SPHERE_MODEL_UNCENSORED_B_NAME,
} from './sphereVllmModel';

test('isSphereModelCreateRootDirective recognizes Sphere_model_uncensored_B and CPU+GPU vLLM commands', () => {
  assert.equal(
    isSphereModelCreateRootDirective(
      '/root stwórz model cpu+gpu uncensored o wszystkich parametrach na zasadzie sfery nazwij go: Sphere_model_uncensored_B. Skonfiguruj vLLM z tym modelem na statku omega_1 oraz tutaj go podłącz i skonfiguruj.'
    ),
    true
  );
  assert.equal(isSphereModelCreateRootDirective('stwórz model cpu+gpu na zasadzie sfery z vLLM'), true);
  assert.equal(isSphereModelCreateRootDirective('Cześć co słychać na orbicie?'), false);
});

test('buildDefaultSphereModelVllmSpec produces complete CPU+GPU spherical vLLM parameters and valid launch script', () => {
  const spec = buildDefaultSphereModelVllmSpec('http://127.0.0.1:8001', '2026-12-03T20:20:00.000Z');
  assert.equal(spec.modelId, SPHERE_MODEL_UNCENSORED_B_ID);
  assert.equal(spec.modelName, SPHERE_MODEL_UNCENSORED_B_NAME);
  assert.equal(spec.sphereGeometry.topology, '360_RADIAL_SPHERE_ZERO_HOP');
  assert.equal(spec.sphereGeometry.radialSpokes, 12);
  assert.equal(spec.computeHybrid.mode, 'CPU+GPU Hybrid Heterogeneous');
  assert.equal(spec.computeHybrid.cpuOffloadGb, 24);
  assert.equal(spec.computeHybrid.gpuMemoryUtilization, 0.92);

  const script = buildOmega1VllmLaunchScript(spec);
  assert.match(script, /--served-model-name "\$\{MODEL_NAME\}"/);
  assert.match(script, /--cpu-offload-gb 24/);
  assert.match(script, /--gpu-memory-utilization 0\.92/);
  assert.match(script, /--enable-chunked-prefill/);

  const parsedJson = JSON.parse(buildOmega1VllmConfigJson(spec));
  assert.equal(parsedJson.servedModelName, 'Sphere_model_uncensored_B');
  assert.equal(parsedJson.vessel, 'OMEGA-1');
});
