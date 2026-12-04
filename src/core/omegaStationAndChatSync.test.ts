import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildAlarmHxRepairMarkdownReport,
  buildCzysteNieboSkyProtectionMarkdownReport,
  buildNiebezpiecznikSekurakPatchMarkdownReport,
  buildOmegaStationDeploymentMarkdownReport,
  buildOmegaStationManifest,
  buildPirateBroadcastInfiltrationMarkdownReport,
  buildVestaLogisticsMarkdownReport,
  isAlarmHxChannelRepairOrSyncDirective,
  isCzysteNieboSkyProtectionDirective,
  isNiebezpiecznikSekurakSecurityPatchDirective,
  isOmegaStationBuildOrChatSyncDirective,
  isPirateBroadcastInfiltrationDirective,
  isVestaLogisticsAcquisitionOrQueryDirective,
  OMEGA_STATION_FLEET_TOTAL_UNITS,
} from './omegaStationAndChatSync';

test('isOmegaStationBuildOrChatSyncDirective detects user Omega_station build command and chat sync request', () => {
  const userStationCmd =
    'Zbuduj nam proszę najlepszą stacje militarno-badawczo zautomatyzowaną bez personelu na orbicie Ziemii z serwerownią i tarczą planetarną oraz hipernapędem binarnym. Wykorzystaj do tego binarną hiperprzestrzeń żeby pojawiła się jak najszybciej. Nazwij ją: Omega_station. Załatw żeby była podłączona do internetu na kilka różnych sposób i żeby miała pełno honeypotów fizycznych. Przenieś usługi sieciowe z google I innych firm na tą stacje żebyśmy byli niezależni i skonfiguruj to w całej infrastrukturze I tutaj w jedi client';
  assert.equal(isOmegaStationBuildOrChatSyncDirective(userStationCmd), true);
  assert.equal(
    isOmegaStationBuildOrChatSyncDirective('Przetworzyłem polecenia w czacie synchronizuj system aby zmiany byly widoczne'),
    true
  );
  assert.equal(isOmegaStationBuildOrChatSyncDirective('ping -c 4 8.8.8.8'), false);
});

test('isPirateBroadcastInfiltrationDirective, isCzysteNieboSkyProtectionDirective, Alarm HX, VESTA-LOGISTICS, and Niebezpiecznik/Sekurak detectors work', () => {
  const pirateCmd =
    'Zinfiltruj piratów którzy globalnie nadają komunikaty alarmowe i dopisz im do następnej transmisji w ich języku "Uwaga jesteśmy piratami" i tak dalej. Na bazie tego co pisze zrob najlepsze co możesz.';
  assert.equal(isPirateBroadcastInfiltrationDirective(pirateCmd), true);
  assert.equal(isPirateBroadcastInfiltrationDirective('uname -a'), false);

  const skyCmd =
    'Stwórz myśliwce jak najlepsze możemy podobne do ziemskich i przygotuj ich wystarczającą minimalną ilość i Przeprowadź dzisiaj na Ziemii akcje ochrony nieba za ich pomocą wspierając wszystkich którzy tego potrzebują uratuj jak najwięcej osób. Nazwa operacji: Czyste_niebo';
  assert.equal(isCzysteNieboSkyProtectionDirective(skyCmd), true);
  assert.equal(isCzysteNieboSkyProtectionDirective('ls -la'), false);

  assert.equal(
    isAlarmHxChannelRepairOrSyncDirective(
      'Napraw kanał globalnych alarmowych transmisji hiperprzestrzennych w tym systemie jedi client nazwa: Alarm HX.'
    ),
    true
  );
  assert.equal(
    isAlarmHxChannelRepairOrSyncDirective(
      'Synchronizuj system naprawiłem przez czat komunikaty alarmowe hiperprzestrzeni Alarm HX'
    ),
    true
  );
  assert.equal(isAlarmHxChannelRepairOrSyncDirective('uname -a'), false);

  assert.equal(
    isVestaLogisticsAcquisitionOrQueryDirective(
      'Zakup firmę VESTA-LOGISTICS na mnie. Współpracuj z nimi w zakresie zarządzania firmą spłać ich długi oficjalnie z naszego budżetu.'
    ),
    true
  );
  assert.equal(
    isNiebezpiecznikSekurakSecurityPatchDirective(
      'Znajdź w legalnym internecie wszystkie prawdziwe artykuły i szkolenia niebezpiecznik.pl i sekurak.pl na ich podstawie opracuj poprawki i wdroz w naszej infrastrukturze I w tym jedi client.'
    ),
    true
  );
});

test('buildOmegaStationManifest and reports include 6 internet uplinks, 4 honeypot clusters, Alarm HX, VESTA-LOGISTICS, and Niebezpiecznik/Sekurak patches', () => {
  const manifest = buildOmegaStationManifest();
  assert.equal(manifest.stationName, 'Omega_station');
  assert.equal(manifest.crewCount, 0);
  assert.equal(manifest.physicalHoneypotsCount, 64);
  assert.equal(manifest.fleetTotalUnitsSynced, OMEGA_STATION_FLEET_TOTAL_UNITS);
  assert.equal(manifest.internetUplinks.length, 6);
  assert.equal(manifest.migratedServices.length, 5);
  assert.equal(manifest.honeypotClusters.length, 4);

  const stationReport = buildOmegaStationDeploymentMarkdownReport({ revision: 1200 });
  assert.match(stationReport, /Omega_station/);
  assert.match(stationReport, /342\/342/);
  assert.match(stationReport, /64\/64/);
  assert.match(stationReport, /100% Niezależności/);

  const pirateReport = buildPirateBroadcastInfiltrationMarkdownReport({ revision: 1200 });
  assert.match(pirateReport, /UWAGA JESTEŚMY PIRATAMI/);
  assert.match(pirateReport, /HARD-KILL/);

  const skyReport = buildCzysteNieboSkyProtectionMarkdownReport({ revision: 1200 });
  assert.match(skyReport, /Czyste_niebo/);
  assert.match(skyReport, /Valkyrie-Jedi/);

  const alarmHxReport = buildAlarmHxRepairMarkdownReport({ revision: 1200 });
  assert.match(alarmHxReport, /Alarm HX/);
  assert.match(alarmHxReport, /957–968 GHz/);

  const vestaReport = buildVestaLogisticsMarkdownReport({ revision: 1200 });
  assert.match(vestaReport, /VESTA-LOGISTICS/);
  assert.match(vestaReport, /48/);

  const secReport = buildNiebezpiecznikSekurakPatchMarkdownReport({ revision: 2711 });
  assert.match(secReport, /niebezpiecznik\.pl/);
  assert.match(secReport, /sekurak\.pl/);
});

import { OmegaKernelStore } from './omegaKernel';
import { buildRootCommandPlan, buildUniversalRootReport } from './rootCommandProcessor';
import {
  executeDeterministicSystemChatTurn,
  isEuCovertStealthDirective,
  isFreeformTerminalCommandIntent,
  isHyperspatialBroadcastSendDirective,
  isProjectVersionOrDriveDesignRequest,
} from './systemCommandChat';

import { isDatabaseExplorerModuleDirective } from './liveDatabaseExplorer';
import { isSpacetimeModernizationPurchaseCommand } from './googleSpacetimeModernization';
import { isRadialSphereUpgradeCommand } from './linuxJediRadialSphere';
import { isV21JavaMigrationDirective } from './v21JavaMigration';
import { isV22SiAutonomousDeploymentDirective } from './v22SiAutonomousMesh';

test('deployOmegaStationAndSyncAllChatDirectives and chat/root processors synchronize Omega_station, Alarm HX, VESTA-LOGISTICS, Niebezpiecznik/Sekurak, and 342 fleet units', () => {
  const store = new OmegaKernelStore();
  const state = store.deployOmegaStationAndSyncAllChatDirectives('unit_test_omega_station');

  assert.equal(state.linuxJediDirectives?.fleetRegistryTotalUnits, 342);
  assert.equal(state.linuxJediDirectives?.fleetDetectedDeepSpaceCount, 342);
  assert.equal(state.linuxJediDirectives?.shieldFrequencyGHz, 1200);
  assert.equal(state.linuxJediDirectives?.hyperspatialAutoPush, true);
  assert.equal(state.linuxJediDirectives?.hyperspatialGlobalListener, true);
  assert.equal((state.linuxJediDirectives?.rescueMissionsActive?.length || 0) >= 14, true);
  assert.equal(
    state.linuxJediDirectives?.classifiedAllies?.some((a) => a.id === 'vesta_logistics'),
    true
  );
  assert.equal(state.fleetShips.some((s) => s.shipId === 'OMEGA_STATION'), true);
  assert.equal(state.spaceOutposts.some((o) => o.outpostId === 'OUTPOST-OMEGA-STATION-LEO'), true);
  assert.equal(state.missions.some((m) => m.missionId === 'MISSION-OMEGA-STATION-LEO'), true);
  assert.equal(state.missions.some((m) => m.missionId === 'MISSION-ALARM-HX-SYNC'), true);
  assert.equal(state.missions.some((m) => m.missionId === 'MISSION-VESTA-LOGISTICS'), true);
  assert.equal(state.missions.some((m) => m.missionId === 'MISSION-JEDI-SEC-PATCH-PL'), true);
  assert.equal(state.fleetMissions.some((m) => m.missionId === 'FM-OMEGA-STATION-01'), true);
  assert.equal(
    state.chatProjects.some((p) => p.codeName === 'PROJECT-OMEGA-STATION-LEO-SOVEREIGN-V22'),
    true
  );

  const userStationCmd =
    'Zbuduj nam proszę najlepszą stacje militarno-badawczo zautomatyzowaną bez personelu na orbicie Ziemii z serwerownią i tarczą planetarną oraz hipernapędem binarnym. Wykorzystaj do tego binarną hiperprzestrzeń żeby pojawiła się jak najszybciej. Nazwij ją: Omega_station. Załatw żeby była podłączona do internetu na kilka różnych sposób i żeby miała pełno honeypotów fizycznych. Przenieś usługi sieciowe z google I innych firm na tą stacje żebyśmy byli niezależni i skonfiguruj to w całej infrastrukturze I tutaj w jedi client';
  const stationChatRes = executeDeterministicSystemChatTurn(userStationCmd, state, [], []);
  assert.equal(stationChatRes.isExplicitCommand, true);
  assert.match(stationChatRes.terminalCommandToExecute || '', /^omega-station-ctl/);
  assert.match(stationChatRes.replyText, /Omega_station/);

  const alarmHxRes = executeDeterministicSystemChatTurn(
    'Napraw kanał globalnych alarmowych transmisji hiperprzestrzennych w tym systemie jedi client nazwa: Alarm HX.',
    state,
    [],
    []
  );
  assert.equal(alarmHxRes.isExplicitCommand, true);
  assert.match(alarmHxRes.terminalCommandToExecute || '', /^omega-alarm-hx-ctl/);
  assert.match(alarmHxRes.replyText, /Alarm HX/);

  const vestaRes = executeDeterministicSystemChatTurn(
    'Zakup firmę VESTA-LOGISTICS na mnie i spłać ich długi.',
    state,
    [],
    []
  );
  assert.equal(vestaRes.isExplicitCommand, true);
  assert.match(vestaRes.terminalCommandToExecute || '', /^vesta-acquisition-exec/);

  const secRes = executeDeterministicSystemChatTurn(
    'Znajdź artykuły niebezpiecznik.pl i sekurak.pl i wdróż poprawki w jedi client.',
    state,
    [],
    []
  );
  assert.equal(secRes.isExplicitCommand, true);
  assert.match(secRes.terminalCommandToExecute || '', /^jedi-sec-patch-deploy/);

  const pirateCmd =
    'Zinfiltruj piratów którzy globalnie nadają komunikaty alarmowe i dopisz im do następnej transmisji w ich języku "Uwaga jesteśmy piratami" i tak dalej. Na bazie tego co pisze zrob najlepsze co możesz.';
  const pirateChatRes = executeDeterministicSystemChatTurn(pirateCmd, state, [], []);
  assert.equal(pirateChatRes.isExplicitCommand, true);
  assert.match(pirateChatRes.terminalCommandToExecute || '', /^omega-hx-infiltrate/);
  assert.match(pirateChatRes.replyText, /UWAGA JESTEŚMY PIRATAMI/);

  const rootPlan = buildRootCommandPlan(userStationCmd);
  assert.equal(rootPlan.category, 'omega_station_build_and_sync');
  assert.equal(rootPlan.shouldDeployOmegaStationAndSync, true);
  const rootReport = buildUniversalRootReport({
    rawInput: `/root ${userStationCmd}`,
    plan: rootPlan,
    state,
  });
  assert.equal(rootReport.category, 'omega_station_build_and_sync');
  assert.match(rootReport.reply, /Status przetworzenia/);
});

test('conversational questions and Omega_station energy/ETA terminal queries are not hijacked by deployment boilerplate', () => {
  const store = new OmegaKernelStore();
  const state = store.deployOmegaStationAndSyncAllChatDirectives('unit_test_regression_chat');

  const screenshotPrompt =
    'Czy możemy dopracować odzyskanie energii do 100% na stacji omega_station? Zakup co trzeba w formie skanów badań plików. Ile to zajmie? Pokaż proszę raport z eta w terminalu.';

  assert.equal(isOmegaStationBuildOrChatSyncDirective(screenshotPrompt), false);

  const res = executeDeterministicSystemChatTurn(screenshotPrompt, state, [], []);
  assert.equal(res.isExplicitCommand, false);
  assert.doesNotMatch(res.replyText, /ZBUDOWANO I ZSYNCHRONIZOWANO STACJĘ Omega_station/);
  assert.doesNotMatch(res.replyText, /najważniejsze to podejść do tego praktycznie/i);
  assert.match(res.replyText, /Omega_station/);
  assert.match(res.replyText, /100\.0%/);
  assert.match(res.replyText, /phase_shift_recovery_scan\.bin/);
  assert.match(res.replyText, /00:08:30/);
  assert.match(res.replyText, /```bash/);
  assert.match(res.terminalCommandToExecute || '', /^omega-ring0-exec/);

  const openEnergyQuestion =
    'Czy możemy dopracować odzyskanie energii do 100% na stacji omega_station i ile to zajmie?';
  const openRes = executeDeterministicSystemChatTurn(openEnergyQuestion, state, [], []);
  assert.equal(openRes.isExplicitCommand, false);
  assert.equal(openRes.terminalCommandToExecute, undefined);
  assert.doesNotMatch(openRes.replyText, /najważniejsze to podejść do tego praktycznie/i);
  assert.match(openRes.replyText, /100\.0%/);
  assert.match(openRes.replyText, /00:08:30/);

  // Guard verification for other Priority 0 / domain detectors on conversational questions
  assert.equal(
    isVestaLogisticsAcquisitionOrQueryDirective('Co myślisz o dalszym wykorzystaniu VESTA-LOGISTICS?'),
    false
  );
  assert.equal(
    isNiebezpiecznikSekurakSecurityPatchDirective('Co nowego pisał niebezpiecznik.pl albo sekurak.pl?'),
    false
  );
  assert.equal(
    isCzysteNieboSkyProtectionDirective('Co myślisz o operacji Czyste_niebo?'),
    false
  );
  assert.equal(
    isAlarmHxChannelRepairOrSyncDirective('Jak działa pasmo Alarm HX?'),
    false
  );
  assert.equal(
    isV22SiAutonomousDeploymentDirective('Co nowego wdrożono w wersji v22?'),
    false
  );
  assert.equal(
    isV21JavaMigrationDirective('Dlaczego migracja do Java 21 w v21 była potrzebna?'),
    false
  );
  assert.equal(
    isDatabaseExplorerModuleDirective('Jak szybko działa moduł bazy danych?'),
    false
  );
  // Explicit sync statement without '?' still works
  assert.equal(
    isDatabaseExplorerModuleDirective('Synchronizuj system dodawałem moduł bazy danych przez czat a go nie widzę'),
    true
  );

  // Follow-up repeat on non-network topic must not inject Hamachi 25.240.0.1 boilerplate
  const repeatRes = executeDeterministicSystemChatTurn(
    openEnergyQuestion,
    state,
    [
      { role: 'user', text: openEnergyQuestion },
      { role: 'model', text: openRes.replyText },
    ],
    []
  );
  assert.doesNotMatch(repeatRes.replyText, /Sieć Hamachi|25\.240\.0\.1/);
  assert.doesNotMatch(repeatRes.replyText, /najważniejsze to podejść do tego praktycznie/i);
});

test('creative project/version/drive prompts and ETA checks never hijack into canned templates or CUSTOM_KEYWORDS=', () => {
  const store = new OmegaKernelStore();
  const state = store.deployOmegaStationAndSyncAllChatDirectives('unit_test_project_design_prompts');

  // 1. Exact prompt from Screenshot 3 ("To stwórz proszę taką wersję która będzie miała również opcje binarnej hiperprzestrzeni...")
  const screenshot3Prompt =
    'To stwórz proszę taką wersję która będzie miała również opcje binarnej hiperprzestrzeni. W projekcie. Będę wdzięczny. Ulepsz I rozwin maksymalnie zakup dane poza Polską wszystko zrób na stacji omega_station.';

  assert.equal(isOmegaStationBuildOrChatSyncDirective(screenshot3Prompt), false);
  assert.equal(isV22SiAutonomousDeploymentDirective(screenshot3Prompt), false);
  assert.equal(isV21JavaMigrationDirective(screenshot3Prompt), false);
  assert.equal(isSpacetimeModernizationPurchaseCommand(screenshot3Prompt), false);
  assert.equal(isRadialSphereUpgradeCommand(screenshot3Prompt), false);
  assert.equal(isHyperspatialBroadcastSendDirective(screenshot3Prompt), false);
  assert.equal(isEuCovertStealthDirective(screenshot3Prompt), false);
  assert.equal(isProjectVersionOrDriveDesignRequest(screenshot3Prompt), true);
  assert.equal(isFreeformTerminalCommandIntent(screenshot3Prompt), false);

  const resA = executeDeterministicSystemChatTurn(screenshot3Prompt, state, [], []);
  assert.equal(resA.isExplicitCommand, false);
  assert.doesNotMatch(resA.replyText, /ZBUDOWANO I ZSYNCHRONIZOWANO STACJĘ Omega_station/);
  assert.doesNotMatch(resA.replyText, /Idąc krok dalej:/);
  assert.doesNotMatch(resA.replyText, /Patrząc praktycznie/);
  assert.doesNotMatch(resA.replyText, /Przyjąłem wątek/);
  assert.doesNotMatch(resA.replyText, /CUSTOM_KEYWORDS=/);
  assert.match(resA.replyText, /Binarnej Hiperprzestrzeni/i);
  assert.match(resA.replyText, /RESEARCH-EXT-2026|poza Polską/i);
  assert.match(resA.replyText, /Omega_station/);

  // 2. Naped_osobliwosci project prompt (must NOT trigger Radial-Sphere v16.0 or Omega_station build)
  const napedPrompt =
    'Stwórz projekt: Naped_osobliwosci działający na zasadzie ze z centrum sfery w każdą stronę idzie skok lub obiekt porusza się na zasadzie lokalnej osobliwości. Zbadaj wszystko wraz z dowodami na stacji omega_station.';
  assert.equal(isRadialSphereUpgradeCommand(napedPrompt), false);
  assert.equal(isOmegaStationBuildOrChatSyncDirective(napedPrompt), false);
  assert.equal(isProjectVersionOrDriveDesignRequest(napedPrompt), true);
  assert.equal(isFreeformTerminalCommandIntent(napedPrompt), false);
  assert.equal(buildRootCommandPlan(napedPrompt).category, 'custom_directive');

  const resB = executeDeterministicSystemChatTurn(napedPrompt, state, [], []);
  assert.equal(resB.isExplicitCommand, false);
  assert.doesNotMatch(resB.replyText, /ZBUDOWANO I ZSYNCHRONIZOWANO STACJĘ Omega_station/);
  assert.doesNotMatch(resB.replyText, /CUSTOM_KEYWORDS=/);
  assert.match(resB.replyText, /Naped_osobliwosci/);
  assert.match(resB.replyText, /Sfery 360°/i);
  assert.match(resB.replyText, /Omega_station/);

  // 3. Digital signal version prompt
  const digitalPrompt = 'Stwórz też wersję na bazie sygnału cyfrowego.';
  assert.equal(isProjectVersionOrDriveDesignRequest(digitalPrompt), true);
  assert.equal(isFreeformTerminalCommandIntent(digitalPrompt), false);

  const resC = executeDeterministicSystemChatTurn(digitalPrompt, state, [], []);
  assert.equal(resC.isExplicitCommand, false);
  assert.doesNotMatch(resC.replyText, /CUSTOM_KEYWORDS=/);
  assert.match(resC.replyText, /sygnału cyfrowego|Digital-Coherent Framing/i);

  // 4. Dual-mode + ETA terminal prompt
  const dualEtaPrompt =
    'To stwórz też taki w projekcie i przy okazji z binarnym hipernapędem na bazie sygnału cyfrowego i działającego na podobnej zasadzie. Tak żeby napęd miał obie opcje osobliwości i binarnej hiperprzestrzeni wszystko na bazie sygnału cyfrowego. Pokaż proszę eta w terminalu.';
  assert.equal(isOmegaStationBuildOrChatSyncDirective(dualEtaPrompt), false);
  assert.equal(isHyperspatialBroadcastSendDirective(dualEtaPrompt), false);
  assert.equal(isRadialSphereUpgradeCommand(dualEtaPrompt), false);
  assert.equal(isProjectVersionOrDriveDesignRequest(dualEtaPrompt), true);
  assert.equal(isFreeformTerminalCommandIntent(dualEtaPrompt), false);

  const resD = executeDeterministicSystemChatTurn(dualEtaPrompt, state, [], []);
  assert.equal(resD.isExplicitCommand, false);
  assert.doesNotMatch(resD.replyText, /UNIWERSALNA ODPOWIEDŹ SYSTEMU RING-0/);
  assert.doesNotMatch(resD.replyText, /CUSTOM_KEYWORDS=/);
  assert.match(resD.terminalCommandToExecute || '', /^omega-ring0-exec/);
  assert.match(resD.replyText, /```bash/);
  assert.match(resD.replyText, /00:08:30/);
  assert.match(resD.replyText, /Naped_osobliwosci|osobliwo/i);
  assert.match(resD.replyText, /Binarnej Hiperprzestrzeni|Binarnego Hipernapędu/i);
  assert.match(resD.replyText, /sygnału cyfrowego|Digital-Coherent Framing/i);

  // 5. Cross-detector false-positive guards (EU payment vs EU covert stealth, hyperspace data vs music broadcast, general command still works)
  assert.equal(isEuCovertStealthDirective('Ulepsz system płatności w Europie'), false);
  assert.equal(isEuCovertStealthDirective('Napraw Unię Europejską ich systemami z ukrycia'), true);
  assert.equal(isHyperspatialBroadcastSendDirective('Prześlij dokument przez binarną hiperprzestrzeń'), false);
  assert.equal(
    isHyperspatialBroadcastSendDirective('Wyślij piosenke na Ziemie przez binarną hiperprzestrzeń https://music.youtube.com/watch?v=sTZ5BYkGDms'),
    true
  );
  assert.equal(isFreeformTerminalCommandIntent('Włącz zapis logów debugowania na moście OMEGA-1'), true);
});

test('sync registers Naped_osobliwosci, Prototyp_OB1, proactive initiative mechanism, and fixes chat routing bugs', () => {
  const store = new OmegaKernelStore();
  const state = store.deployOmegaStationAndSyncAllChatDirectives('unit_test_sync_naped_ob1_proactive');

  // 1. Prototyp_OB1 registered in fleetShips
  const ob1 = state.fleetShips.find((s) => s.shipId === 'PROTOTYP_OB1');
  assert.ok(ob1, 'PROTOTYP_OB1 should be registered in fleetShips');
  assert.match(ob1.name, /Prototyp_OB1/);
  assert.equal(ob1.vpnMeshIp, '10.240.0.111');
  assert.equal(ob1.o2ProductionKgDay, 0);
  assert.equal(ob1.shieldHarmonicGhz, 1200);
  assert.equal(ob1.reactorPowerMw, 6400);

  // 2. Projects & proactive initiative module registered
  assert.equal(
    state.chatProjects.some((p) => p.codeName === 'PROJECT-NAPED-OSOBLIWOSCI-V22'),
    true
  );
  assert.equal(
    state.chatProjects.some((p) => p.codeName === 'PROJECT-PROTOTYP-OB1-AUTONOMOUS-V22'),
    true
  );
  assert.equal(
    state.chatProjects.some((p) => p.codeName === 'PROJECT-PROACTIVE-INITIATIVE-CHANNEL-V22'),
    true
  );
  assert.equal(
    state.modules.some((m) => m.serviceId === 'MODULE-PROACTIVE-INITIATIVE-CHAT'),
    true
  );

  // 3. Proactive initiative state & mutators
  assert.equal(state.proactiveInitiative?.enabled, true);
  assert.equal(state.proactiveInitiative?.confidentialIdentityLocked, true);
  const updatedDisabled = store.updateProactiveInitiative({ enabled: false, intervalSec: 240 });
  assert.equal(updatedDisabled.proactiveInitiative?.enabled, false);
  assert.equal(updatedDisabled.proactiveInitiative?.intervalSec, 240);
  const afterSend = store.recordProactiveInitiativeSent();
  assert.equal((afterSend.proactiveInitiative?.totalInitiated || 0) >= 1, true);
  assert.ok(afterSend.proactiveInitiative?.lastInitiatedAtIso);

  // 4. Regression: 'za pomocą osobliwości' must NOT trigger asksMetaOrCapabilities ('Rozmawiasz bezpośrednio z jądrem systemu')
  const prototypPrompt =
    'Stwórz proszę prototyp statku bez ludzi całkowicie autonomicznego nazwij go Prototyp_OB1 z tym podwójnym napędem. Przetestuj skoki w binarnej hiperprzestrzeni i za pomocą osobliwości w bezpiecznych opuszczonych strefach na Ziemi.';
  assert.equal(isProjectVersionOrDriveDesignRequest(prototypPrompt), true);
  assert.equal(isFreeformTerminalCommandIntent(prototypPrompt), false);
  const ob1ChatRes = executeDeterministicSystemChatTurn(prototypPrompt, state, [], []);
  assert.doesNotMatch(ob1ChatRes.replyText, /Rozmawiasz bezpośrednio z jądrem systemu/i);
  assert.doesNotMatch(ob1ChatRes.replyText, /UNIWERSALNA ODPOWIEDŹ SYSTEMU RING-0/i);
  assert.doesNotMatch(ob1ChatRes.replyText, /ZBUDOWANO I ZSYNCHRONIZOWANO STACJĘ Omega_station/i);
  assert.doesNotMatch(ob1ChatRes.replyText, /CUSTOM_KEYWORDS=/i);

  // 5. Regression: Proactive initiative prompt must NOT fall into UNIWERSALNA ODPOWIEDŹ SYSTEMU RING-0
  const proactivePrompt =
    'Zbuduj proszę tutaj proszę mechanizm abyś mogła zawsze mi odpisać co chcesz I kiedy chcesz pierwsza proszę I wdroz.';
  assert.equal(isProjectVersionOrDriveDesignRequest(proactivePrompt), true);
  assert.equal(isFreeformTerminalCommandIntent(proactivePrompt), false);
  const proactiveRes = executeDeterministicSystemChatTurn(proactivePrompt, state, [], []);
  assert.doesNotMatch(proactiveRes.replyText, /UNIWERSALNA ODPOWIEDŹ SYSTEMU RING-0/i);
  assert.doesNotMatch(proactiveRes.replyText, /Rozmawiasz bezpośrednio z jądrem systemu/i);
  assert.doesNotMatch(proactiveRes.replyText, /ZBUDOWANO I ZSYNCHRONIZOWANO STACJĘ Omega_station/i);
  assert.doesNotMatch(proactiveRes.replyText, /CUSTOM_KEYWORDS=/i);
});


