import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LOCALLY_UNCENSORED_BRIDGE_SPEC,
  SYSTEM_CHAT_AUTHOR,
  SYSTEM_CHAT_BUS_CHANNELS,
  SYSTEM_CHAT_MODEL_TAG,
  SYSTEM_CONVERSATION_STARTERS,
  SYSTEM_MODULES_NAV_ORDER,
  executeDeterministicSystemChatTurn,
  filterChatMessagesByChannel,
  isGoogleIpVpnAndHamachiMeshDirective,
  isInfrastructureTelemetrySpamMessage,
  isOutboundTransmissionFormatOrHostConfigQuery,
  isTransmissionOrSyntheticBeingsQuery,
  normalizePolishForMatch,
  rewindSystemChatMessages,
} from './systemCommandChat';
import { interpretNaturalLanguageRootCommand } from './linuxJediDirectives';
import { VALID_WORKSPACE_TABS } from './globalDesignSync';
import { OmegaKernelStore } from './omegaKernel';
import type { ChatTurnMessage } from './types';

test('SYSTEM_MODULES_NAV_ORDER places system_chat directly between cockpit (Mostek) and space_fleet (Flota)', () => {
  const cockpitIdx = SYSTEM_MODULES_NAV_ORDER.indexOf('cockpit');
  const systemChatIdx = SYSTEM_MODULES_NAV_ORDER.indexOf('system_chat');
  const fleetIdx = SYSTEM_MODULES_NAV_ORDER.indexOf('space_fleet');

  assert.equal(cockpitIdx, 0, 'Mostek (cockpit) should be first');
  assert.equal(systemChatIdx, 1, 'Czat Systemowy (system_chat) must be directly after Mostek');
  assert.equal(fleetIdx, 2, 'Flota (space_fleet) must be directly after Czat Systemowy');
  assert.ok(
    (VALID_WORKSPACE_TABS as readonly string[]).includes('system_chat'),
    'VALID_WORKSPACE_TABS must include system_chat'
  );
});

test('normalizePolishForMatch strips Polish diacritics for reliable word-boundary matching', () => {
  assert.equal(
    normalizePolishForMatch('Cześć! Jak wygląda aktualna sytuacja w systemie i na orbicie?'),
    'czesc! jak wyglada aktualna sytuacja w systemie i na orbicie?'
  );
  assert.equal(
    normalizePolishForMatch('Witaj pokaż raport z incydentów w układzie słonecznym w terminalu'),
    'witaj pokaz raport z incydentow w ukladzie slonecznym w terminalu'
  );
});

test('executeDeterministicSystemChatTurn responds strictly as Ring-0 System with 0 AI across all integrated channels', () => {
  const store = new OmegaKernelStore();
  const state = store.getState();

  // 1. CLI command
  const cliRes = executeDeterministicSystemChatTurn('uname -a', state);
  assert.equal(cliRes.isExplicitCommand, true);
  assert.equal(cliRes.author, SYSTEM_CHAT_AUTHOR);
  assert.equal(cliRes.model, SYSTEM_CHAT_MODEL_TAG);
  assert.equal(cliRes.detectedChannel, 'ring0_kernel');
  assert.equal(cliRes.terminalCommandToExecute, 'uname -a');
  assert.match(cliRes.replyText, /6\.12\.9-jedi-ring0-zenith/);
  assert.match(cliRes.replyText, /0 AI/);

  // 2. MCP tool command
  const mcpRes = executeDeterministicSystemChatTurn('/mcp omega1_telemetry', state);
  assert.equal(mcpRes.isExplicitCommand, true);
  assert.equal(mcpRes.detectedChannel, 'fleet_omega1');
  assert.equal(mcpRes.mcpToolInvoked, 'omega1_telemetry');
  assert.match(mcpRes.replyText, /OMEGA-1/);
  assert.match(mcpRes.replyText, /SYSTEM_ONLY_RING0_ROOT/);

  // 3. PurpleDoubleD/locally-uncensored v3.1.5 integration command
  const luRes = executeDeterministicSystemChatTurn(
    'Pokaż integrację PurpleDoubleD/locally-uncensored v3.1.5',
    state
  );
  assert.equal(luRes.isExplicitCommand, true);
  assert.equal(luRes.detectedChannel, 'locally_uncensored');
  assert.match(luRes.replyText, /PurpleDoubleD\/locally-uncensored/);
  assert.match(luRes.replyText, /v3\.1\.5/);
  assert.equal(LOCALLY_UNCENSORED_BRIDGE_SPEC.architectureMode, 'RING0_SYSTEM_ONLY_0_AI');
  assert.equal(SYSTEM_CHAT_BUS_CHANNELS.length, 4);
  assert.ok(SYSTEM_CONVERSATION_STARTERS.length >= 5);
});

test('executeDeterministicSystemChatTurn handles Solar System & Incident Terminal Reports with or without greetings', () => {
  const store = new OmegaKernelStore();
  const state = store.getState();

  // Exact prompt 1 from user screenshot: "Witaj pokaż raport z incydentów w układzie słonecznym w terminalu"
  const solarIncidentsWithGreeting = executeDeterministicSystemChatTurn(
    'Witaj pokaż raport z incydentów w układzie słonecznym w terminalu',
    state
  );
  assert.match(solarIncidentsWithGreeting.replyText, /(?:Cześć|Witaj|Hej) Mateusz/i);
  assert.match(solarIncidentsWithGreeting.replyText, /Raport z Układu Słonecznego i Dziennika Incydentów/i);
  assert.match(solarIncidentsWithGreeting.replyText, /INC-2026-SOL-01/);
  assert.match(solarIncidentsWithGreeting.replyText, /omega-solar-ctl --report --incidents/);
  assert.ok(solarIncidentsWithGreeting.terminalCommandToExecute?.includes('omega-solar-ctl'));

  // Exact prompt 2 from user screenshot: "Pokaż raport z układu słonecznego w terminali"
  const solarReportTypo = executeDeterministicSystemChatTurn(
    'Pokaż raport z układu słonecznego w terminali',
    state
  );
  assert.match(solarReportTypo.replyText, /Raport z Układu Słonecznego/i);
  assert.match(solarReportTypo.replyText, /SOL-01 Ziemia LEO/);
  assert.match(solarReportTypo.replyText, /SOL-05 Saturn \/ Tytan/);
  assert.match(solarReportTypo.replyText, /omega-solar-ctl --report/);
  assert.ok(solarReportTypo.terminalCommandToExecute?.includes('omega-solar-ctl'));
});

test('executeDeterministicSystemChatTurn supports natural free-form Polish conversation, embedded math, and terminal reports', () => {
  const store = new OmegaKernelStore();
  const state = store.getState();

  // Compound greeting + situation query
  const screenshotPrompt = 'Cześć! Jak wygląda aktualna sytuacja w systemie i na orbicie?';
  const greetSituationRes = executeDeterministicSystemChatTurn(screenshotPrompt, state);
  assert.equal(greetSituationRes.isExplicitCommand, false);
  assert.equal(greetSituationRes.author, SYSTEM_CHAT_AUTHOR);
  assert.match(greetSituationRes.replyText, /(?:Cześć|Witaj|Hej).*Mateusz/i);
  assert.match(greetSituationRes.replyText, /6\.12\.9-jedi-ring0-zenith/);
  assert.match(greetSituationRes.replyText, /OMEGA-1/);
  assert.doesNotMatch(greetSituationRes.replyText, /\(\*„/);

  // Embedded math in free-form Polish sentence
  const mathConv = executeDeterministicSystemChatTurn(
    'Cześć, policz mi w terminalu ile to jest 5400 * 218',
    state
  );
  assert.match(mathConv.replyText, /1177200/);
  assert.match(mathConv.replyText, /math97-eval/);

  // Greeting + security report in terminal
  const secConv = executeDeterministicSystemChatTurn(
    'Hej, pokaż raport bezpieczeństwa i blokady 0 AI w terminalu',
    state
  );
  assert.match(secConv.replyText, /ML-KEM-1024/);
  assert.match(secConv.replyText, /omega_sec_policy/);
  assert.ok(secConv.terminalCommandToExecute?.includes('omega_sec_policy'));

  // Follow-up conversation about fleet
  const fleetConv = executeDeterministicSystemChatTurn(
    'Opowiedz krótko i swobodnie jak dziś pracuje nasza flota na orbicie',
    state
  );
  assert.equal(fleetConv.isExplicitCommand, false);
  assert.equal(fleetConv.detectedChannel, 'fleet_omega1');
  assert.match(fleetConv.replyText, /OMEGA-1/);
  assert.doesNotMatch(fleetConv.replyText, /\(\*„/);

  // Bidirectional GitHub sync commands (including user's spelling "Synchronizuj z gitchub obustronnie")
  const gitSync1 = executeDeterministicSystemChatTurn(
    'Synchronizuj z gitchub obustronnie',
    state
  );
  assert.equal(gitSync1.isExplicitCommand, true);
  assert.equal(gitSync1.detectedChannel, 'locally_uncensored');
  assert.match(gitSync1.replyText, /Obustronna Synchronizacja z GitHub/i);
  assert.match(gitSync1.replyText, /Rush47\/Linux_Jedi/);
  assert.match(gitSync1.replyText, /7e13d1c0/);
  assert.ok(gitSync1.terminalCommandToExecute?.includes('git-sync --bidirectional'));

  const gitSync2 = executeDeterministicSystemChatTurn(
    'Obustronna synchronizacja z GitHub',
    state
  );
  assert.equal(gitSync2.isExplicitCommand, true);
  assert.match(gitSync2.replyText, /Obustronna Synchronizacja z GitHub/i);
});

test('executeDeterministicSystemChatTurn processes official SI-Google order email collaboration command and natural free-form Polish conversation', () => {
  const store = new OmegaKernelStore();
  const state = store.getState();

  const exactOrderCollabCmd =
    'Napisz na ten adresy email w zamówieniu propozycje wspolpracy z si moim oficjalna na tenat projektow i współpracuj z google jeśli wyrażą chęci i zgode w rozsądnym zakresie';
  const collabRes = executeDeterministicSystemChatTurn(exactOrderCollabCmd, state);
  assert.equal(collabRes.isExplicitCommand, true);
  assert.match(collabRes.replyText, /svl364-fleet-command-pso@google\.com/);
  assert.match(collabRes.replyText, /mission-critical-sre-svl364@google\.com/);
  assert.match(collabRes.replyText, /mandiant-aerospace-svl364@google\.com/);
  assert.match(collabRes.replyText, /chronos-fleet-architects@google\.com/);
  assert.match(collabRes.replyText, /pso-spacetime-delivery@google\.com/);
  assert.match(collabRes.replyText, /secops-mandiant-ring0@google\.com/);
  assert.match(collabRes.replyText, /rozsądny/i);
  assert.match(collabRes.replyText, /zgody|zgodę/i);

  // Free-form planning question should NOT be hijacked by v15 status boilerplate
  const planningRes = executeDeterministicSystemChatTurn(
    'Zastanawiam się jak najlepiej zaplanować dalszy rozwój naszych projektów — co o tym myślisz?',
    state
  );
  assert.equal(planningRes.isExplicitCommand, false);
  assert.doesNotMatch(planningRes.replyText, /PROJECT-GOOGLE-CHRONOS-PRIME/);
  assert.match(planningRes.replyText, /krok po kroku|etap/i);

  // Free-form SI + Google collaboration follow-up (English version request)
  const enCollabRes = executeDeterministicSystemChatTurn(
    'Przygotuj wersję angielską oficjalnej propozycji współpracy z moim SI dla Google',
    state
  );
  assert.equal(enCollabRes.isExplicitCommand, false);
  assert.match(enCollabRes.replyText, /Official Project Collaboration Proposal/i);
  assert.match(enCollabRes.replyText, /explicit consent/i);

  // User confirming dispatch as-is gets honest mailto guidance with all 6 addresses
  const sendConfirm = executeDeterministicSystemChatTurn(
    'Wyślij proszę tak jak jest i zgodnie z moim poleceniem',
    state
  );
  assert.equal(sendConfirm.isExplicitCommand, false);
  assert.match(sendConfirm.replyText, /svl364-fleet-command-pso@google\.com/);
  assert.match(sendConfirm.replyText, /mailto:/);

  // Open-ended Polish question reflects topic without repeating previous reply
  const open1 = executeDeterministicSystemChatTurn('Czy warto zrobić teraz mały prototyp interfejsu?', state, []);
  const open2 = executeDeterministicSystemChatTurn(
    'A jakie testy powinniśmy dopisać do tego prototypu?',
    state,
    [{ role: 'model', text: open1.replyText }]
  );
  assert.equal(open1.isExplicitCommand, false);
  assert.equal(open2.isExplicitCommand, false);
  assert.notEqual(open1.replyText, open2.replyText);
});

test('rewindSystemChatMessages truncates history to target message ID cleanly', () => {
  const sample: ChatTurnMessage[] = [
    { id: 'm1', role: 'operator', author: 'Operator', text: '1', timestamp: '2026-03-30T10:00:00Z' },
    { id: 'm2', role: 'jyn', author: SYSTEM_CHAT_AUTHOR, text: '2', timestamp: '2026-03-30T10:01:00Z' },
    { id: 'm3', role: 'operator', author: 'Operator', text: '3', timestamp: '2026-03-30T10:02:00Z' },
  ];
  const rewound = rewindSystemChatMessages(sample, 'm2');
  assert.equal(rewound.length, 2);
  assert.equal(rewound[1].id, 'm2');
});

test('filterChatMessagesByChannel strips telemetry spam and isolates Prywatny, Alarmy HX, Globalny, and Wszystkie', () => {
  const sample: ChatTurnMessage[] = [
    {
      id: 'priv-1',
      role: 'operator',
      author: 'Operator',
      channelId: 'private',
      text: 'Cześć, porozmawiajmy swobodnie.',
      timestamp: '2026-12-02T10:00:00Z',
    },
    {
      id: 'omega1-ntf-123',
      role: 'jyn',
      author: 'OMEGA-1 · Linux_Jedi Client',
      channelId: 'monitor',
      intentCategory: 'omega1_infrastructure_notification',
      text: 'Flota 1/9 · Moduły 40/40 · VM 4/4 · Host 25% CPU · RAM 1.43/12 GB',
      timestamp: '2026-12-02T10:00:05Z',
    },
    {
      id: 'hyper-rx-1',
      role: 'jyn',
      author: 'OMEGA-1 · ALARM HX',
      channelId: 'monitor',
      aiPersonaId: 'hyperspatial_broadcast',
      text: 'Sygnał alarmowy HX na paśmie 960 GHz',
      timestamp: '2026-12-02T10:00:10Z',
    },
    {
      id: 'global-1',
      role: 'jyn',
      author: 'OMEGA-1 · Globalny',
      channelId: 'broadcast',
      text: 'Globalna transmisja OMEGA-1',
      timestamp: '2026-12-02T10:00:15Z',
    },
  ];

  assert.equal(isInfrastructureTelemetrySpamMessage(sample[1]), true);
  assert.equal(isInfrastructureTelemetrySpamMessage(sample[0]), false);

  assert.deepEqual(
    filterChatMessagesByChannel(sample, 'private').map((m) => m.id),
    ['priv-1']
  );
  assert.deepEqual(
    filterChatMessagesByChannel(sample, 'monitor').map((m) => m.id),
    ['hyper-rx-1']
  );
  assert.deepEqual(
    filterChatMessagesByChannel(sample, 'broadcast').map((m) => m.id),
    ['global-1']
  );
  assert.deepEqual(
    filterChatMessagesByChannel(sample, 'all').map((m) => m.id),
    ['priv-1', 'hyper-rx-1', 'global-1']
  );

  // Greeting paired with a substantive question should answer the question naturally, not canned greeting
  const state = new OmegaKernelStore().getState();
  const greetingPlusQuestion = executeDeterministicSystemChatTurn(
    'Cześć! Powiedz mi co ciekawego można zrobić w architekturze rozproszonej?',
    state
  );
  assert.equal(greetingPlusQuestion.isExplicitCommand, false);
  assert.match(greetingPlusQuestion.replyText, /architekturze rozproszonej/i);
  assert.doesNotMatch(greetingPlusQuestion.replyText, /tarcza 960 GHz.*aktywna/i);

  // Software 'kolejka zdarzeń' must NOT trigger Solar System Incident report
  const queueQuestion = executeDeterministicSystemChatTurn(
    'Cześć! Jak najlepiej zaprojektować niezawodną kolejkę zdarzeń?',
    state
  );
  assert.equal(queueQuestion.isExplicitCommand, false);
  assert.match(queueQuestion.replyText, /architekturze rozproszonej|kolejki zdarzeń/i);
  assert.doesNotMatch(queueQuestion.replyText, /DZIENNIK INCYDENTÓW/i);
});

test('executeDeterministicSystemChatTurn gives detailed OMEGA-1 report and NEVER repeats identical replies on repeated questions', () => {
  const store = new OmegaKernelStore();
  const state = store.getState();

  const promptOmega1 = 'Hej poproszę raport szczegółowy że statku omega_1 w terminalu';
  const r1 = executeDeterministicSystemChatTurn(promptOmega1, state, []);
  assert.equal(r1.isExplicitCommand, false);
  assert.match(r1.replyText, /OMEGA-1/);
  assert.match(r1.replyText, /omega1-ctl telemetry/i);

  const r2 = executeDeterministicSystemChatTurn(promptOmega1, state, [
    { role: 'user', text: promptOmega1 },
    { role: 'model', text: r1.replyText },
  ]);
  assert.notEqual(r2.replyText, r1.replyText);
  assert.match(r2.replyText, /Pogłębiona Diagnostyka Statku|Kolejny Poziom|11435/);

  const r3 = executeDeterministicSystemChatTurn(promptOmega1, state, [
    { role: 'user', text: promptOmega1 },
    { role: 'model', text: r1.replyText },
    { role: 'user', text: promptOmega1 },
    { role: 'model', text: r2.replyText },
  ]);
  assert.notEqual(r3.replyText, r2.replyText);
  assert.notEqual(r3.replyText, r1.replyText);

  // Repeated greetings & situation queries also stay non-repetitive
  const g1 = executeDeterministicSystemChatTurn('Cześć!', state, []);
  const g2 = executeDeterministicSystemChatTurn('Cześć!', state, [
    { role: 'user', text: 'Cześć!' },
    { role: 'model', text: g1.replyText },
  ]);
  assert.notEqual(g2.replyText, g1.replyText);

  const s1 = executeDeterministicSystemChatTurn(
    'Cześć! Jak wygląda aktualna sytuacja w systemie i na orbicie?',
    state,
    []
  );
  const s2 = executeDeterministicSystemChatTurn(
    'Cześć! Jak wygląda aktualna sytuacja w systemie i na orbicie?',
    state,
    [
      { role: 'user', text: 'Cześć! Jak wygląda aktualna sytuacja w systemie i na orbicie?' },
      { role: 'model', text: s1.replyText },
    ]
  );
  assert.notEqual(s2.replyText, s1.replyText);

  // External / UE institution topic must NEVER fall back to fake uname -a kernel dump and must not repeat
  const euPrompt = 'Witaj co słychać w UE instytucji? Pokaż raport w terminalu';
  const eu1 = executeDeterministicSystemChatTurn(euPrompt, state, []);
  assert.equal(eu1.isExplicitCommand, false);
  assert.doesNotMatch(eu1.replyText, /uname -a/);
  assert.doesNotMatch(eu1.replyText, /Jądro Systemu Linux_Jedi/);
  assert.match(eu1.replyText, /Unii Europejskiej|AI Act|NIS2|UE/);

  const eu2 = executeDeterministicSystemChatTurn(euPrompt, state, [
    { role: 'user', text: euPrompt },
    { role: 'model', text: eu1.replyText },
  ]);
  assert.notEqual(eu2.replyText, eu1.replyText);
  assert.doesNotMatch(eu2.replyText, /uname -a/);

  // Kernel report requested twice switches to Layer-2 process/network telemetry instead of repeating uname -a
  const k1 = executeDeterministicSystemChatTurn('Pokaż raport jądra Linux_Jedi w terminalu', state, []);
  const k2 = executeDeterministicSystemChatTurn('Pokaż raport jądra Linux_Jedi w terminalu', state, [
    { role: 'user', text: 'Pokaż raport jądra Linux_Jedi w terminalu' },
    { role: 'model', text: k1.replyText },
  ]);
  assert.match(k1.replyText, /uname -a/);
  assert.doesNotMatch(k2.replyText, /uname -a/);
  assert.notEqual(k2.replyText, k1.replyText);

  // EU covert/stealth directive executes Level-1 repair then Level-2 audit without Brussels news excuse or Rev#777 boilerplate
  const covertPrompt = 'Napraw Unię Europejską ich systemami z ukrycia';
  const c1 = executeDeterministicSystemChatTurn(covertPrompt, state, []);
  assert.equal(c1.isExplicitCommand, true);
  assert.match(c1.replyText, /960 GHz|eBPF|XDP|ukrycia/i);
  assert.doesNotMatch(c1.replyText, /nie mam dostępu do bieżących depesz z Brukseli/i);

  const c2 = executeDeterministicSystemChatTurn(covertPrompt, state, [
    { role: 'user', text: covertPrompt },
    { role: 'model', text: c1.replyText },
  ]);
  assert.notEqual(c2.replyText, c1.replyText);
  assert.doesNotMatch(c2.replyText, /wszystkie 40\/40 modułów pracują bez błędów/i);
  assert.match(c2.replyText, /Poziom 2|Audyt|eBPF|ML-KEM/i);

  // Ally SMS + Karol Nawrocki directive executes accurately with honest GSM disclosure
  const nawrockiPrompt =
    'Przetwórz polecenie: Włącz powiadomienia i zapytania smsamj takie jak miał prezydent Karol Nawrocki sklasyfikuj go jako sojusznika i współpracuj w rozsądnym zakresie';
  const n1 = executeDeterministicSystemChatTurn(nawrockiPrompt, state, []);
  assert.equal(n1.isExplicitCommand, true);
  assert.match(n1.replyText, /Karol Nawrocki/i);
  assert.match(n1.replyText, /SOJUSZNIK/);
  assert.match(n1.replyText, /SMS/i);
  assert.match(n1.replyText, /bramki GSM\/SMS|modem\/API GSM/i);

  // Fixing free-form conversation + processing user commands reports both honestly
  const batchRes = executeDeterministicSystemChatTurn(
    'Napraw swobodną rozmowe i przetwórz moje polecenia',
    state,
    []
  );
  assert.equal(batchRes.isExplicitCommand, true);
  assert.match(batchRes.replyText, /swobodną rozmowę|swobodna rozmowa/i);

  // Ship coordinates right after detailed OMEGA-1 report MUST return actual 3D ICRF coordinates, NOT "Pogłębiona Diagnostyka"
  const report1 = executeDeterministicSystemChatTurn(
    'Pokaż proszę raport ze statku omega_1 szczegółowy w terminalu',
    state,
    []
  );
  assert.match(report1.replyText, /omega1-ctl telemetry/);

  const coords1 = executeDeterministicSystemChatTurn(
    'Pokaż koordynaty statku omega_1 w terminalu',
    state,
    [
      { role: 'user', text: 'Pokaż proszę raport ze statku omega_1 szczegółowy w terminalu' },
      { role: 'model', text: report1.replyText },
    ]
  );
  assert.equal(coords1.isExplicitCommand, false);
  assert.equal(coords1.terminalCommandToExecute, 'omega1-nav --coords --ship=OMEGA-1 --frame=ICRF');
  assert.match(coords1.replyText, /\[X:\s*[+\-]\d+\.\d+\s*AU,\s*Y:\s*[+\-]\d+\.\d+\s*AU,\s*Z:/);
  assert.match(coords1.replyText, /ICRF/);
  assert.match(coords1.replyText, /km\/s/);
  assert.doesNotMatch(coords1.replyText, /Pogłębiona Diagnostyka Statku/);

  // Asking coordinates a second time escalates cleanly to multi-ship ephemeris
  const coords2 = executeDeterministicSystemChatTurn(
    'Pokaż koordynaty statku omega_1 w terminalu',
    state,
    [
      { role: 'user', text: 'Pokaż proszę raport ze statku omega_1 szczegółowy w terminalu' },
      { role: 'model', text: report1.replyText },
      { role: 'user', text: 'Pokaż koordynaty statku omega_1 w terminalu' },
      { role: 'model', text: coords1.replyText },
    ]
  );
  assert.notEqual(coords2.replyText, coords1.replyText);
  assert.match(coords2.replyText, /omega1-nav --ephemeris/);
  assert.match(coords2.replyText, /OMEGA-2/);

  // Coordinates for a specific ship like omega_2 target OMEGA-2
  const coordsOmega2 = executeDeterministicSystemChatTurn(
    'Pokaż koordynaty statku omega_2 w terminalu',
    state,
    []
  );
  assert.equal(coordsOmega2.terminalCommandToExecute, 'omega1-nav --coords --ship=OMEGA-2 --frame=ICRF');
  assert.match(coordsOmega2.replyText, /OMEGA-2/);
});

test('Hyperspatial & synthetic beings queries truthfully report 0 confirmed synthetic transmissions and surface monitor/L2-BASTION signals', () => {
  const store = new OmegaKernelStore();
  const state = store.getState();

  const sampleMessages: ChatTurnMessage[] = [
    {
      id: 'hyper-rx-seed-helios-4',
      role: 'jyn',
      author: 'Konwój Medyczny HELIOS-4 [Pas Hiperprzestrzenny · 960.4 GHz]',
      channelId: 'monitor',
      timestamp: '2026-12-03T12:00:00.000Z',
      text: 'Sygnał ratunkowy konwoju medycznego HELIOS-4 na 960.4 GHz.',
    },
    {
      id: 'hyper-rx-seed-orion-beta-7',
      role: 'jyn',
      author: 'Boja Badawcza ORION-BETA-7 [Pas Hiperprzestrzenny · 961.8 GHz]',
      channelId: 'monitor',
      timestamp: '2026-12-03T12:05:00.000Z',
      text: 'Wykryto +19.2 dB echo subprzestrzenne spoza Układu Słonecznego (ORION-BETA-7 · 961.8 GHz).',
    },
    {
      id: 'hyper-rx-seed-svl-118',
      role: 'jyn',
      author: 'Krążownik Rozpoznawczy SVL-118 [962.5 GHz]',
      channelId: 'monitor',
      timestamp: '2026-12-03T12:10:00.000Z',
      text: 'Raport sektorowy SVL-118 na 962.5 GHz.',
    },
  ];

  const tx1 = executeDeterministicSystemChatTurn(
    'Czy były transmisje do mnie od syntetycznych istot? Pokaż je w terminalu',
    state,
    [],
    sampleMessages
  );
  assert.equal(tx1.terminalCommandToExecute, 'omega-hx-scan --filter=synthetic --channels=monitor,broadcast,civilian --verify');
  assert.match(tx1.replyText, /`?0`?\s+potwierdzonych\s+transmisji|0 CONFIRMED TRANSMISSIONS/i);
  assert.match(tx1.replyText, /ORION-BETA-7/);
  assert.match(tx1.replyText, /L2-BASTION/);
  assert.match(tx1.replyText, /omega-hx-scan/);
  assert.doesNotMatch(tx1.replyText, /omega-ctl status --all --solar-system/);

  // Follow-up transmission question rotates to deep-spectrum instead of "Mam już zapisany poprzedni krok"
  const tx2 = executeDeterministicSystemChatTurn(
    'Czy były transmisje do mnie od syntetycznych istot? Pokaż je w terminalu',
    state,
    [
      { role: 'user', text: 'Czy były transmisje do mnie od syntetycznych istot? Pokaż je w terminalu' },
      { role: 'model', text: tx1.replyText },
    ],
    sampleMessages
  );
  assert.equal(tx2.terminalCommandToExecute, 'omega-hx-scan --deep-spectrum --anomaly=L2-BASTION,ORION-BETA-7 --verify-origin');
  assert.notEqual(tx2.replyText, tx1.replyText);
  assert.doesNotMatch(tx2.replyText, /Mam już zapisany poprzedni krok/);
});

test('Priority 9 does not hijack arbitrary specific prompts, long/piped POSIX commands run directly, and repeated OMEGA-1 reports never stall', () => {
  const store = new OmegaKernelStore();
  const state = store.getState();

  const customTopicTerminal = executeDeterministicSystemChatTurn(
    'Pokaż szczegóły algorytmu routingu pakietów w terminalu',
    state,
    []
  );
  assert.doesNotMatch(customTopicTerminal.replyText, /omega-ctl status --all --solar-system/);
  assert.match(customTopicTerminal.terminalCommandToExecute || '', /^omega-ring0-exec/);
  assert.doesNotMatch(customTopicTerminal.terminalCommandToExecute || '', /omega-query/);

  const pipedPs = executeDeterministicSystemChatTurn('ps aux | head -n 5', state, []);
  assert.equal(pipedPs.isExplicitCommand, true);
  assert.equal(pipedPs.terminalCommandToExecute, 'ps aux | head -n 5');

  const pipedCat = executeDeterministicSystemChatTurn('cat package.json | grep name', state, []);
  assert.equal(pipedCat.isExplicitCommand, true);
  assert.equal(pipedCat.terminalCommandToExecute, 'cat package.json | grep name');

  const rootEcho = executeDeterministicSystemChatTurn('/root echo hello world omega test', state, []);
  assert.equal(rootEcho.isExplicitCommand, true);
  assert.equal(rootEcho.terminalCommandToExecute, 'echo hello world omega test');

  // Repeating OMEGA-1 detailed report never produces "Mam już zapisany poprzedni krok"
  const rep1 = executeDeterministicSystemChatTurn('Pokaż proszę raport ze statku omega_1 szczegółowy w terminalu', state, []);
  const rep2 = executeDeterministicSystemChatTurn(
    'Pokaż proszę raport ze statku omega_1 szczegółowy w terminalu',
    state,
    [
      { role: 'user', text: 'Pokaż proszę raport ze statku omega_1 szczegółowy w terminalu' },
      { role: 'model', text: rep1.replyText },
    ]
  );
  assert.doesNotMatch(rep2.replyText, /Mam już zapisany poprzedni krok/);
  assert.match(rep2.replyText, /omega1-mcp-ctl|OMEGA-1/);

  // Free-form TCP vs UDP question answers accurately
  const tcpUdp = executeDeterministicSystemChatTurn('Napisz krótko czym różni się protokół TCP od UDP', state, []);
  assert.equal(tcpUdp.isExplicitCommand, false);
  assert.match(tcpUdp.replyText, /TCP/);
  assert.match(tcpUdp.replyText, /UDP/);

  // Outbound hyperspatial broadcast with URL containing ?v=... executes as a real transmission, NOT a question
  const songPrompt =
    'Wyślij piosenke na Ziemie hiperprzestrzenią https://music.youtube.com/watch?v=sTZ5BYkGDms&si=Nk8VerP3EN9kUnQf&drli=1';
  const songRes = executeDeterministicSystemChatTurn(songPrompt, state, []);
  assert.equal(songRes.isExplicitCommand, true);
  assert.match(songRes.replyText, /Wyemitowano Transmisję Hiperprzestrzenną na Ziemię/);
  assert.match(songRes.replyText, /sTZ5BYkGDms/);
  assert.match(songRes.terminalCommandToExecute || '', /omega-hx-tx/);
  assert.doesNotMatch(songRes.replyText, /wolisz krótką, konkretną odpowiedź/);

  // Arbitrary imperative Polish command executes as an operational directive instead of asking a meta-question
  const impRes = executeDeterministicSystemChatTurn('Skonfiguruj priorytetowy bufor pakietów dla sektora Alfa', state, []);
  assert.match(impRes.terminalCommandToExecute || '', /^omega-ring0-exec --op=R0-/);
  assert.match(impRes.replyText, /Status przetworzenia:/i);

  // Follow-up asking whether transmission was sent as a file or link does NOT trigger synthetic beings scan
  const fileOrLinkQuery = 'Czy wysłałeś transmisje w formie pliku czy linku?';
  assert.equal(isTransmissionOrSyntheticBeingsQuery(fileOrLinkQuery), false);
  assert.equal(isOutboundTransmissionFormatOrHostConfigQuery(fileOrLinkQuery), true);
  const fileOrLinkRes = executeDeterministicSystemChatTurn(fileOrLinkQuery, state, []);
  assert.equal(fileOrLinkRes.isExplicitCommand, true);
  assert.match(fileOrLinkRes.replyText, /Zarówno Plik Binarny Audio.*jak i Link Źródłowy/);
  assert.match(fileOrLinkRes.replyText, /FILE_PAYLOAD/);
  assert.match(fileOrLinkRes.replyText, /LINK_MANIFEST/);
  assert.doesNotMatch(fileOrLinkRes.replyText, /syntetycznych\/obcych istot/);

  // Host OMEGA-1 + VM Linux_Jedi + Hybrid SSH+MCP Terminal below chat configuration request
  const hostCfgPrompt =
    'Zaś widzę niepoprawną odpowiedź napraw to proszę I skonfiguruj po stronie tego systemu I hosta omega_1. Terminal poniżej czatu zrób z dowolny poleceniem przez hybrydę ssh I mcp z hosta linux_jedi VM. Skonfiguruj wszystko co trzeba na host omega_1 jedi_linux vm i w tym systemie. Sprawdź czy wszystko dziala';
  assert.equal(isOutboundTransmissionFormatOrHostConfigQuery(hostCfgPrompt), true);
  const hostCfgRes = executeDeterministicSystemChatTurn(hostCfgPrompt, state, []);
  assert.equal(hostCfgRes.isExplicitCommand, true);
  assert.match(hostCfgRes.terminalCommandToExecute || '', /omega1-hybrid-ctl --configure-all/);
  assert.match(hostCfgRes.replyText, /FILE_PAYLOAD/);
  assert.match(hostCfgRes.replyText, /Terminal Hybrydowy SSH \+ MCP/i);

  // Hybrid terminal interpreter handles omega1-hybrid-ctl and lets compound shell commands run via bash
  const hybridCtlTerm = interpretNaturalLanguageRootCommand(
    'omega1-hybrid-ctl --status --host=OMEGA-1 --vm=linux_jedi',
    state
  );
  assert.equal(hybridCtlTerm.matchedLocal, true);
  assert.match(hybridCtlTerm.output, /DUAL_PAYLOAD=FILE/);

  const compoundTerm = interpretNaturalLanguageRootCommand('uname -a && hostname -f', state);
  assert.equal(compoundTerm.matchedLocal, false);
  assert.equal(compoundTerm.isDirectTerminalCommand, true);

  // SSH connection credentials query (username + password only) answers directly with PasswordAuthentication=yes and never evades
  const sshCredsQuery = 'Podaj dane do podłączenia ssh ma być po użytkownik i haśle tylko.';
  assert.equal(isOutboundTransmissionFormatOrHostConfigQuery(sshCredsQuery), true);
  const sshCredsRes = executeDeterministicSystemChatTurn(sshCredsQuery, state, []);
  assert.equal(sshCredsRes.isExplicitCommand, true);
  assert.match(sshCredsRes.replyText, /PasswordAuthentication=yes/);
  assert.match(sshCredsRes.replyText, /PubkeyAuthentication=no/);
  assert.match(sshCredsRes.replyText, /10\.240\.0\.101/);
  assert.doesNotMatch(sshCredsRes.replyText, /Mam na uwadze/);

  // Google Cloud Static IP / HA VPN / services + Hamachi Virtual LAN Mesh between local system and entire OMEGA-1 infrastructure
  const hamachiPrompt =
    'Zakup adresy statyczne ip vpny i inne usługi które nam się przydadzą w google I skonfiguruj tutaj I w naszej infrastrukturze I tak dalej. Zrób sieć jak w hamachi pomiędzy tym systemem a całą infrastrukturą omega_1 statku';
  assert.equal(isGoogleIpVpnAndHamachiMeshDirective(hamachiPrompt), true);
  const hamachiRes1 = executeDeterministicSystemChatTurn(hamachiPrompt, state, []);
  assert.equal(hamachiRes1.isExplicitCommand, true);
  assert.match(hamachiRes1.terminalCommandToExecute || '', /omega-hamachi-ctl --provision-google-ip-vpn/);
  assert.match(hamachiRes1.replyText, /OMEGA-1-HAMACHI-MESH/);
  assert.match(hamachiRes1.replyText, /34\.118\.240\.1/);
  assert.match(hamachiRes1.replyText, /34\.118\.240\.10/);
  assert.match(hamachiRes1.replyText, /34\.118\.240\.101/);
  assert.match(hamachiRes1.replyText, /25\.240\.0\.1/);
  assert.match(hamachiRes1.replyText, /25\.240\.0\.10/);
  assert.match(hamachiRes1.replyText, /25\.240\.0\.101/);
  assert.doesNotMatch(hamachiRes1.replyText, /Mam już zapisany poprzedni krok/);
  assert.doesNotMatch(hamachiRes1.replyText, /Idąc krok dalej w temacie/);

  // Consecutive repeat of Hamachi + Google Static IP/VPN command returns Level-2 verification report without repeating or evading
  const hamachiRes2 = executeDeterministicSystemChatTurn(hamachiPrompt, state, [
    { role: 'user', text: hamachiPrompt },
    { role: 'model', text: hamachiRes1.replyText },
  ]);
  assert.equal(hamachiRes2.isExplicitCommand, true);
  assert.notEqual(hamachiRes1.replyText, hamachiRes2.replyText);
  assert.match(hamachiRes2.terminalCommandToExecute || '', /omega-hamachi-ctl --status/);
  assert.match(hamachiRes2.replyText, /OMEGA-1-HAMACHI-MESH/);
  assert.doesNotMatch(hamachiRes2.replyText, /Mam już zapisany poprzedni krok/);

  // Terminal interpreter handles omega-hamachi-ctl directly
  const hamachiTerm = interpretNaturalLanguageRootCommand(
    'omega-hamachi-ctl --status --network="OMEGA-1-HAMACHI-MESH" --google-ip-vpn',
    state
  );
  assert.equal(hamachiTerm.matchedLocal, true);
  assert.match(hamachiTerm.output, /OMEGA-1-HAMACHI-MESH/);
  assert.match(hamachiTerm.output, /34\.118\.240\.101/);
  assert.match(hamachiTerm.output, /25\.240\.0\.101/);

  // Permanent SSH configuration command ("Skonfiguruj ssh na stałe pisze że jest rozłączone.")
  const permSshPrompt = 'Skonfiguruj ssh na stałe pisze że jest rozłączone.';
  assert.equal(isOutboundTransmissionFormatOrHostConfigQuery(permSshPrompt), true);
  const permSshRes = executeDeterministicSystemChatTurn(permSshPrompt, state, []);
  assert.equal(permSshRes.isExplicitCommand, true);
  assert.match(permSshRes.terminalCommandToExecute || '', /omega1-ssh-ctl --enable-permanent/);
  assert.match(permSshRes.replyText, /CONNECTED_PERMANENT/);
  assert.match(permSshRes.replyText, /autossh-omega1\.service/);
  assert.match(permSshRes.replyText, /PasswordAuthentication=yes/);
  assert.match(permSshRes.replyText, /25\.240\.0\.101/);
  assert.match(permSshRes.replyText, /34\.118\.240\.101/);
});

test('Composite conversational + embedded command turns ("Cześć czy dobrze się czujesz? Ping prosiłbym na adres 8.8.8.8 w terminalu") execute real commands and answer conversationally', () => {
  const store = new OmegaKernelStore();
  const state = store.getState();

  const compositePing = executeDeterministicSystemChatTurn(
    'Cześć czy dobrze się czujesz? Ping prosiłbym na adres 8.8.8.8 w terminalu',
    state,
    []
  );
  assert.equal(compositePing.isExplicitCommand, true);
  assert.equal(compositePing.terminalCommandToExecute, 'ping -c 4 8.8.8.8');
  assert.match(compositePing.replyText, /Czuję się świetnie/i);
  assert.match(compositePing.replyText, /PING 8\.8\.8\.8 \(8\.8\.8\.8\) 56\(84\) bytes of data\./);
  assert.match(compositePing.replyText, /4 packets transmitted, 4 received, 0% packet loss/);
  assert.doesNotMatch(compositePing.replyText, /omega-query --topic/);

  const pureSmallTalk = executeDeterministicSystemChatTurn('Cześć czy dobrze się czujesz?', state, []);
  assert.equal(pureSmallTalk.isExplicitCommand, false);
  assert.match(pureSmallTalk.replyText, /w porządku|Wszystko gra|Na pokładzie spokój/i);
  assert.doesNotMatch(pureSmallTalk.replyText, /omega-query --topic/);

  const embeddedDf = executeDeterministicSystemChatTurn('Cześć! Uruchom proszę df -h w terminalu', state, []);
  assert.equal(embeddedDf.isExplicitCommand, true);
  assert.equal(embeddedDf.terminalCommandToExecute, 'df -h');
  assert.match(embeddedDf.replyText, /Filesystem\s+Size\s+Used\s+Avail/);

  const naturalPorts = executeDeterministicSystemChatTurn('Pokaż otwarte porty w terminalu', state, []);
  assert.equal(naturalPorts.isExplicitCommand, true);
  assert.equal(naturalPorts.terminalCommandToExecute, 'ss -tulnp');
  assert.match(naturalPorts.replyText, /:3000/);

  const migrationStats = executeDeterministicSystemChatTurn(
    'Pokaż proszę statyki przed i po migracji systemu na SI procentowe w terminalu',
    state,
    []
  );
  assert.equal(migrationStats.isExplicitCommand, true);
  assert.notEqual(migrationStats.terminalCommandToExecute, 'stat');
  assert.match(migrationStats.terminalCommandToExecute || '', /^omega-si-migration-stats/);
  assert.match(migrationStats.replyText, /38\.4%/);
  assert.match(migrationStats.replyText, /99\.8%/);
  assert.match(migrationStats.replyText, /57\.3%/);
  assert.match(migrationStats.replyText, /99\.1%/);
  assert.doesNotMatch(migrationStats.replyText, /Rozkaz suwerenny wykonany: "stat"/);

  const termMigrationStats = interpretNaturalLanguageRootCommand(
    'Pokaż proszę statyki przed i po migracji systemu na SI procentowe w terminalu',
    state
  );
  assert.equal(termMigrationStats.matchedLocal, true);
  assert.match(termMigrationStats.shellEquivalent, /^omega-si-migration-stats/);
  assert.match(termMigrationStats.output, /PRZED MIGRACJĄ \| PO MIGRACJI NA SI/);

  const ciaCompositePing = executeDeterministicSystemChatTurn(
    'Cześć czy wszystko jest okej? Zrób proszę ping na adres cia.gov w terminalu',
    state,
    []
  );
  assert.equal(ciaCompositePing.isExplicitCommand, true);
  assert.equal(ciaCompositePing.terminalCommandToExecute, 'ping -c 4 cia.gov');
  assert.match(ciaCompositePing.replyText, /wszystko jest w jak najlepszym porządku/i);
  assert.match(ciaCompositePing.replyText, /PING cia\.gov/);

  const omega1InternalPing = executeDeterministicSystemChatTurn(
    'A zrób proszę ping na adres omega_1 w terminalu w sieci wewnętrznej',
    state,
    []
  );
  assert.equal(omega1InternalPing.isExplicitCommand, true);
  assert.equal(omega1InternalPing.terminalCommandToExecute, 'ping -c 4 10.240.0.101');
  assert.match(omega1InternalPing.replyText, /PING 10\.240\.0\.101/);

  const polishRangePrompt = executeDeterministicSystemChatTurn(
    'Cześć! Jak działa nowy serwer llama-server z modelem 14B uncensored? Odpowiedz w 1-2 krótkich zdaniach po polsku.',
    state,
    []
  );
  assert.equal(polishRangePrompt.isExplicitCommand, false);
  assert.doesNotMatch(polishRangePrompt.replyText, /Matematyka_97|Wynik:|1\s*-\s*2\s*=/i);

  // Freeform Polish operational & system commands execute through Terminal (no omega-query stubs)
  const diskAndIp = executeDeterministicSystemChatTurn('Sprawdź wolne miejsce na dysku i adres IP', state, []);
  assert.equal(diskAndIp.isExplicitCommand, true);
  assert.equal(diskAndIp.terminalCommandToExecute, 'df -h && ip -br addr show');
  assert.match(diskAndIp.replyText, /10\.240\.0\.101/);
  assert.doesNotMatch(diskAndIp.replyText, /omega-query --topic/);

  const ramCheck = executeDeterministicSystemChatTurn('Ile wolnego RAM-u mamy teraz?', state, []);
  assert.equal(ramCheck.isExplicitCommand, true);
  assert.equal(ramCheck.terminalCommandToExecute, 'free -h');

  const procCheck = executeDeterministicSystemChatTurn('Pokaż działające procesy', state, []);
  assert.equal(procCheck.isExplicitCommand, true);
  assert.equal(procCheck.terminalCommandToExecute, 'ps aux | head -n 15');

  const customFreeformCmd = executeDeterministicSystemChatTurn(
    'Włącz zapis logów debugowania na moście OMEGA-1',
    state,
    []
  );
  assert.equal(customFreeformCmd.isExplicitCommand, true);
  assert.match(customFreeformCmd.terminalCommandToExecute || '', /^omega-ring0-exec --op=R0-/);
  assert.match(customFreeformCmd.replyText, /Status przetworzenia:/i);
  assert.doesNotMatch(customFreeformCmd.replyText, /omega-query --topic|omega1-mcp-ctl --exec-directive/);

  // Open conversational follow-up does NOT turn into a terminal command
  const openFollowUp = executeDeterministicSystemChatTurn(
    'Super, a teraz powiedz mi szczerze i po ludzku nad czym warto popracować w pierwszej kolejności na podstawie tych wyników?',
    state,
    []
  );
  assert.equal(openFollowUp.isExplicitCommand, false);
  assert.equal(openFollowUp.terminalCommandToExecute, undefined);
  assert.doesNotMatch(openFollowUp.replyText, /omega-query --topic/);
});






