import test from 'node:test';
import assert from 'node:assert/strict';
import {
  APP_FRONTEND_BUILD_VERSION,
  buildProjectVersionsStatusList,
  CURRENT_PROJECT_VERSION_ID,
  getDefaultActiveProjectVersionId,
  isValidProjectVersionId,
  isSelectableProjectVersionId,
  PROJECT_VERSIONS_CATALOG,
  resolveProjectVersionById,
} from './projectVersions';
import { OmegaKernelStore } from './omegaKernel';

const CURRENT_VERSION_ID = CURRENT_PROJECT_VERSION_ID;

test('only Linux_Jedi v23 Spherical Quantum Enterprise edition is selectable while v22 and legacy release data remain compatible', () => {
  assert.equal(PROJECT_VERSIONS_CATALOG.length, 14);
  assert.equal(CURRENT_PROJECT_VERSION_ID, 'v23_0_linux_jedi_spherical_enterprise');
  assert.equal(PROJECT_VERSIONS_CATALOG[0].id, CURRENT_VERSION_ID);
  assert.equal(PROJECT_VERSIONS_CATALOG[0].brandVersion, 'v23');
  assert.equal(PROJECT_VERSIONS_CATALOG[0].primaryTab, 'cockpit');
  assert.equal(isValidProjectVersionId(CURRENT_VERSION_ID), true);
  assert.equal(isValidProjectVersionId('v22_0_linux_jedi_si_autonomous_mesh'), true);
  assert.equal(isValidProjectVersionId('v21_0_linux_jedi_java_v21_edition'), true);
  assert.equal(isValidProjectVersionId('v20_0_linux_jedi_vm_direct_client'), true);
  assert.equal(isValidProjectVersionId('v19_0_linux_jedi_full'), true);
  assert.equal(isValidProjectVersionId('v17_0_linux_jedi_vm_client'), true);
  assert.equal(isValidProjectVersionId('v16_0_linux_jedi_omni_sphere'), true);
  assert.equal(isValidProjectVersionId('v15_google_spacetime_modernization'), true);
  assert.equal(isValidProjectVersionId('non_existent'), false);
  assert.equal(isSelectableProjectVersionId(CURRENT_VERSION_ID), true);
  assert.equal(isSelectableProjectVersionId('v22_0_linux_jedi_si_autonomous_mesh'), false);
  assert.equal(isSelectableProjectVersionId('v21_0_linux_jedi_java_v21_edition'), false);
  assert.equal(isSelectableProjectVersionId('v20_0_linux_jedi_vm_direct_client'), false);
  assert.equal(isSelectableProjectVersionId('v16_0_linux_jedi_omni_sphere'), false);
  assert.equal(isSelectableProjectVersionId('v15_google_spacetime_modernization'), false);
  assert.equal(resolveProjectVersionById('v14_google_timeline_alpha9').id, 'v14_google_timeline_alpha9');
  assert.equal(APP_FRONTEND_BUILD_VERSION, 'linux-jedi-v23.0.0');
});

test('legacy v22, v21, v20 and v17 snapshots are normalized to Linux_Jedi v23 Spherical Quantum Enterprise edition', () => {
  const store = new OmegaKernelStore();
  const snapshot = store.exportSnapshot([]);
  snapshot.activeProjectVersionId = 'v20_0_linux_jedi_vm_direct_client';

  const restored = new OmegaKernelStore();
  restored.hydrateSnapshot(snapshot);

  assert.equal(restored.getState().activeProjectVersionId, CURRENT_VERSION_ID);
  assert.equal(getDefaultActiveProjectVersionId(restored.getState()), CURRENT_VERSION_ID);
  assert.equal(restored.getState().uiDesign.brandVersion, 'v23');
  assert.equal(restored.getState().uiDesign.activeWorkspaceTab, 'cockpit');

  const statusList = buildProjectVersionsStatusList(restored.getState());
  assert.deepEqual(statusList.map((version) => version.id), [CURRENT_VERSION_ID]);
  assert.equal(statusList[0].isActive, true);
});

test('deployGoogleSpacetimeModernizationV15 preserves Linux_Jedi v23 active version during sync', () => {
  const store = new OmegaKernelStore();
  assert.equal(store.getState().activeProjectVersionId, CURRENT_VERSION_ID);
  const synced = store.deployGoogleSpacetimeModernizationV15('github_v23_sync_test');
  assert.equal(synced.activeProjectVersionId, CURRENT_VERSION_ID);
});
