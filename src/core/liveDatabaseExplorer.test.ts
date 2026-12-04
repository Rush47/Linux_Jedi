import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildLiveInfrastructureDatabase,
  filterLiveDatabaseRecords,
  parseJediDbCliCommand,
} from './liveDatabaseExplorer';
import { OmegaKernelStore } from './omegaKernel';
import type { ChatTurnMessage } from './types';

test('parseJediDbCliCommand parses jedi-db-query with category and filter', () => {
  const parsed = parseJediDbCliCommand('jedi-db-query --cat=SOS --filter="CALLISTO"');
  assert.equal(parsed.isCliCommand, true);
  assert.equal(parsed.commandType, 'query');
  assert.equal(parsed.category, 'SOS');
  assert.equal(parsed.filterText, 'CALLISTO');
});

test('parseJediDbCliCommand parses jedi-db-manager command', () => {
  const parsed = parseJediDbCliCommand('jedi-db-manager --init --view=main-menu');
  assert.equal(parsed.isCliCommand, true);
  assert.equal(parsed.commandType, 'manager');
  assert.equal(parsed.category, 'ALL');
});

test('buildLiveInfrastructureDatabase indexes INFRA, NAV, SOS, SEC, DELTA9, LOGS live and updates when new chat/state data arrives', () => {
  const kernel = new OmegaKernelStore();
  kernel.deployOmegaStationAndSyncAllChatDirectives();
  const state = kernel.getState();

  const sampleMessages: ChatTurnMessage[] = [
    {
      id: 'hyper-rx-test-callisto',
      role: 'jyn',
      author: 'Szpital Polowy CALLISTO-RELAY-9',
      timestamp: new Date().toISOString(),
      channelId: 'monitor',
      intentCategory: 'hyperspatial_emergency_broadcast',
      text: 'MAYDAY-MED-829 CALLISTO-RELAY-9 · O2_CRITICAL · Pasmo 966.0 GHz · Eskorta ETA 10 min',
    },
  ];

  const db1 = buildLiveInfrastructureDatabase(state, sampleMessages);
  assert.ok(db1.totalRecords > 25);
  assert.ok(db1.categoryCounts.INFRA > 0);
  assert.ok(db1.categoryCounts.NAV > 0);
  assert.ok(db1.categoryCounts.SOS > 0);
  assert.ok(db1.categoryCounts.SEC > 0);
  assert.ok(db1.categoryCounts.DELTA9 > 0);
  assert.ok(db1.categoryCounts.LOGS > 0);

  // CLI query search works for CALLISTO
  const callistoRes = filterLiveDatabaseRecords(db1.records, {
    query: 'jedi-db-query --cat=SOS --filter="CALLISTO"',
  });
  assert.equal(callistoRes.category, 'SOS');
  assert.ok(callistoRes.items.some((r) => r.summary.includes('CALLISTO-RELAY-9') || r.title.includes('CALLISTO')));

  // Phase-Shift Extraction research is searchable in NAV
  const researchRes = filterLiveDatabaseRecords(db1.records, {
    category: 'NAV',
    query: 'Phase-Shift',
  });
  assert.ok(researchRes.items.some((r) => r.id === 'RESEARCH-OMEGA-STATION-PHASE-SHIFT-100'));

  // Naped_osobliwosci, Prototyp_OB1, and Proactive Initiative channel are indexed live
  const napedRes = filterLiveDatabaseRecords(db1.records, {
    category: 'NAV',
    query: 'Naped_osobliwosci',
  });
  assert.ok(napedRes.items.some((r) => r.id === 'RESEARCH-NAPED-OSOBLIWOSCI-DIGITAL-V22'));

  const ob1Res = filterLiveDatabaseRecords(db1.records, {
    category: 'ALL',
    query: 'Prototyp_OB1',
  });
  assert.ok(ob1Res.items.some((r) => r.id === 'RESEARCH-PROTOTYP-OB1-JUMP-PROOFS'));
  assert.ok(ob1Res.items.some((r) => r.id.includes('PROTOTYP_OB1') || r.title.includes('Prototyp_OB1')));

  const secProactiveRes = filterLiveDatabaseRecords(db1.records, {
    category: 'SEC',
    query: 'Inicjatywa',
  });
  assert.ok(secProactiveRes.items.some((r) => r.id === 'SEC-PROACTIVE-INITIATIVE-CHANNEL-V22'));

  // Simulate live incoming record: adding a new chat message increases LIVE SOS count immediately
  const db2 = buildLiveInfrastructureDatabase(state, [
    ...sampleMessages,
    {
      id: 'hyper-rx-test-enceladus',
      role: 'jyn',
      author: 'Obserwatorium ENCELADUS-LAB-1',
      timestamp: new Date(Date.now() + 1000).toISOString(),
      channelId: 'monitor',
      intentCategory: 'hyperspatial_emergency_broadcast',
      text: 'DISTRESS-PLUME-451 ENCELADUS-LAB-1 · O2_CRITICAL · 964.8 GHz',
    },
  ]);
  assert.equal(db2.categoryCounts.SOS, db1.categoryCounts.SOS + 1);
});

