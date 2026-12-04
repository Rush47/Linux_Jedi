import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildFactoryResetWelcomeMessage,
  isFactoryResetChatDirective,
  resolveSyncedChatMessages,
} from './factoryReset';
import type { ChatTurnMessage } from './types';
import { OmegaKernelStore } from './omegaKernel';

test('detects Polish chat factory reset and explicit wipe-all-messages directives without false positives', () => {
  assert.equal(
    isFactoryResetChatDirective(
      'Stwórz i przygotuj oraz wdroz procedurę ustawień fabrycznych która wyczyści wszystkie wiadomości i skonfiguruje wszystko od nowa tak żeby działało jak najlepiej.'
    ),
    true
  );
  assert.equal(isFactoryResetChatDirective('/root ustawienia fabryczne'), true);
  assert.equal(isFactoryResetChatDirective('Przywróć ustawienia fabryczne i wyczyść czat'), true);
  assert.equal(isFactoryResetChatDirective('Wyczyść wszystkie wiadomości'), true);
  assert.equal(isFactoryResetChatDirective('Wykonaj factory reset systemu'), true);
  assert.equal(isFactoryResetChatDirective('Co to są ustawienia fabryczne?'), false);
  assert.equal(isFactoryResetChatDirective('Jak się dzisiaj czujesz?'), false);
});

test('performFactoryReset resets kernel cleanly to v21 optimal defaults with auto-push disabled', () => {
  const store = new OmegaKernelStore();
  store.appendRootTerminalEntry({
    source: 'chat',
    command: 'old test cmd',
    shellEquivalent: 'uname -a',
    output: 'stale output',
    exitCode: 0,
    latencyMs: 1,
    executedBy: 'test',
    timestampIso: new Date().toISOString(),
  });

  const resetState = store.performFactoryReset({
    reason: 'unit_test_factory_reset',
    preferredModel: 'gemini-3.5-flash-lite',
  });

  assert.equal(resetState.uiDesign.brandVersion, 'v21');
  assert.equal(resetState.activeModel, 'gemini-3.5-flash-lite');
  assert.equal(resetState.customAiAgents.length, 0);
  assert.equal(resetState.radialSphereV16?.strictLinuxJediOnly, false);
  assert.equal(resetState.linuxJediDirectives?.hyperspatialAutoPush, false);
  assert.equal(resetState.linuxJediDirectives?.rootTerminalLog?.length, 0);

  const welcome = buildFactoryResetWelcomeMessage({
    state: resetState,
    wipedMessagesCount: 83,
    reason: 'unit_test_factory_reset',
  });
  assert.equal(welcome.intentCategory, 'factory_reset_v21');
  assert.match(welcome.text, /83/);
  assert.match(welcome.text, /Linux_Jedi Client v21/);
  assert.match(welcome.text, /gemini-3\.5-flash-lite/);
});

test('resolveSyncedChatMessages clears 81 messages to 0 and never blocks server-authoritative shrinks', () => {
  const makeMsg = (i: number): ChatTurnMessage => ({
    id: `msg-${i}`,
    role: i % 2 === 0 ? 'operator' : 'jyn',
    author: i % 2 === 0 ? 'Operator' : 'System',
    channelId: 'private',
    timestamp: new Date(1700000000000 + i * 1000).toISOString(),
    text: `Wiadomość testowa #${i}`,
  });

  const oldHistory = Array.from({ length: 81 }, (_, i) => makeMsg(i));

  // Authoritative empty wipe from factory reset / chat clear must yield 0 messages
  const cleared = resolveSyncedChatMessages(oldHistory, []);
  assert.equal(cleared.length, 0);

  // Authoritative shrink from 81 to 1 must NOT be blocked by any legacy length guard
  const shrunk = resolveSyncedChatMessages(oldHistory, [makeMsg(999)]);
  assert.equal(shrunk.length, 1);
  assert.equal(shrunk[0].id, 'msg-999');

  // While busy, normal background poll preserves optimistic state, but forceReplace (factory reset SSE) still clears
  const keptWhileBusy = resolveSyncedChatMessages(oldHistory, [], { busy: true, forceReplace: false });
  assert.equal(keptWhileBusy.length, 81);
  const forcedWhileBusy = resolveSyncedChatMessages(oldHistory, [], { busy: true, forceReplace: true });
  assert.equal(forcedWhileBusy.length, 0);

  // Identical list keeps same array reference to avoid redundant renders
  const unchanged = resolveSyncedChatMessages(oldHistory, oldHistory.map((m) => ({ ...m })));
  assert.equal(unchanged, oldHistory);
});
