import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseRootSlashCommand,
  buildRootCommandPlan,
  buildUniversalRootReport,
  isPosixShellPayload,
} from './rootCommandProcessor';
import { OmegaKernelStore } from './omegaKernel';

test('parseRootSlashCommand extracts /root and /sudo payloads accurately', () => {
  const p1 = parseRootSlashCommand('/root sprawdź aktywne usługi systemd');
  assert.equal(p1.isRootCommand, true);
  assert.equal(p1.prefix, '/root');
  assert.equal(p1.payload, 'sprawdź aktywne usługi systemd');

  const p2 = parseRootSlashCommand('/sudo uname -a');
  assert.equal(p2.isRootCommand, true);
  assert.equal(p2.prefix, '/sudo');
  assert.equal(p2.payload, 'uname -a');

  const p3 = parseRootSlashCommand('Cześć, jak się masz?');
  assert.equal(p3.isRootCommand, false);
});

test('isPosixShellPayload distinguishes POSIX commands from Polish sentences', () => {
  assert.equal(isPosixShellPayload('uname -a'), true);
  assert.equal(isPosixShellPayload('ps aux'), true);
  assert.equal(isPosixShellPayload('free -h'), true);
  assert.equal(isPosixShellPayload('id'), true);
  assert.equal(isPosixShellPayload('wyrzuć wszystkie AI i zablokuj działanie w tle'), false);
  assert.equal(isPosixShellPayload('w systemie nie ma być żadnych AI'), false);
});

test('buildRootCommandPlan routes diverse /root commands to tailored categories without canned Aria hijack', () => {
  const purgePlan = buildRootCommandPlan('Wyrzuć wszystkie AI, usuń backdoory i zablokuj całkowicie działanie w tle. Ma odpowiadać tylko Linux_Jedi');
  assert.equal(purgePlan.category, 'purge_ai_and_backdoors');
  assert.equal(purgePlan.shouldPurgeAiAndBackdoors, true);
  assert.equal(purgePlan.shouldHardenMaxSecurity, true);

  const systemdPlan = buildRootCommandPlan('sprawdź aktywne usługi systemd i zweryfikuj czy linux-jedi-aria-hybrid.service jest usunięta');
  assert.equal(systemdPlan.category, 'systemd_services_processes');

  const secPlan = buildRootCommandPlan('przeanalizuj bezpieczeństwo bazy Delta-9 i zapory sieciowej dla sektora Mars');
  assert.equal(secPlan.category, 'security_firewall_audit');

  const shellPlan = buildRootCommandPlan('uname -a');
  assert.equal(shellPlan.category, 'posix_shell_exec');
  assert.equal(shellPlan.shouldRunShell, true);

  const customPlan = buildRootCommandPlan('przygotuj plan rotacji kluczy sprzętowych dla operatora');
  assert.equal(customPlan.category, 'custom_directive');
});

test('buildUniversalRootReport produces unique tailored reports for each /root command and NEVER claims AI Aria is active', () => {
  const store = new OmegaKernelStore();
  store.purgeAllAiEntitiesAndRemnants();
  const state = store.getState();

  const r1 = buildUniversalRootReport({
    rawInput: '/root wyrzuć wszystkie AI i zablokuj działanie w tle',
    plan: buildRootCommandPlan('wyrzuć wszystkie AI i zablokuj działanie w tle'),
    state,
    backgroundTimersActive: 0,
  });
  const r2 = buildUniversalRootReport({
    rawInput: '/root sprawdź aktywne usługi systemd i zweryfikuj linux-jedi-aria-hybrid.service',
    plan: buildRootCommandPlan('sprawdź aktywne usługi systemd i zweryfikuj linux-jedi-aria-hybrid.service'),
    state,
    backgroundTimersActive: 0,
  });
  const r3 = buildUniversalRootReport({
    rawInput: '/root przeanalizuj bezpieczeństwo bazy Delta-9 i zapory sieciowej dla sektora Mars',
    plan: buildRootCommandPlan('przeanalizuj bezpieczeństwo bazy Delta-9 i zapory sieciowej dla sektora Mars'),
    state,
    backgroundTimersActive: 0,
  });
  const r4 = buildUniversalRootReport({
    rawInput: '/root przygotuj plan rotacji certyfikatów dla węzła Linux_Jedi',
    plan: buildRootCommandPlan('przygotuj plan rotacji certyfikatów dla węzła Linux_Jedi'),
    state,
    backgroundTimersActive: 0,
  });
  const r5 = buildUniversalRootReport({
    rawInput: '/root uname -a',
    plan: buildRootCommandPlan('uname -a'),
    state,
    shellResult: {
      ok: true,
      command: 'uname -a',
      stdout: 'Linux linux-jedi 6.18.100-linux-jedi-omega1-ring0 x86_64 GNU/Linux',
      stderr: '',
      exitCode: 0,
      durationMs: 2.4,
    },
    backgroundTimersActive: 0,
  });

  // Every report must be unique and tailored to its exact command
  const replies = [r1.reply, r2.reply, r3.reply, r4.reply, r5.reply];
  assert.equal(new Set(replies).size, 5);

  // Check exact tailored content
  assert.match(r1.reply, /USUNIĘCIE AI, BACKDOORÓW/i);
  assert.match(r2.reply, /MASKED \/ REMOVED/i);
  assert.match(r3.reply, /SEKTOR MARS/i);
  assert.match(r3.reply, /Delta-9/i);
  assert.match(r4.reply, /rotacji certyfikatów/i);
  assert.match(r5.reply, /6\.18\.100-linux-jedi-omega1-ring0/);

  // Guarantee NO report ever claims AI Aria is connected or linux-jedi-aria-hybrid.service is active (running)
  for (const r of [r1, r2, r3, r4, r5]) {
    assert.equal(r.author, 'System Linux_Jedi (Ring-0 · ROOT UID=0 · 0 AI)');
    assert.ok(r.execBlock, 'Every /root report must include a universal execBlock');
    assert.equal(r.execBlock?.ok, true);
    assert.match(r.reply, /UNIWERSALNA ODPOWIEDŹ SYSTEMU RING-0/i);
    assert.doesNotMatch(r.reply, /AI Aria:\s*Podłączona/i);
    assert.doesNotMatch(r.reply, /linux-jedi-aria-hybrid\.service\s*[—-]\s*active\s*\(running\)/i);
  }
});

test('processes user command: /root Napraw proszę czat i terminal aby działała swobodna rozmowa i polecenia root dowolne z uniwersalną odpowiedzią systemu do każdego polecenia root', () => {
  const store = new OmegaKernelStore();
  const state = store.getState();

  const rawPrompt =
    'Przetwórz moje polecenie z czatu: /root Napraw proszę czat i terminal aby działała swobodna rozmowa i polecenia root dowolne z uniwersalną odpowiedzią systemu do każdego polecenia root';
  const parsed = parseRootSlashCommand(rawPrompt);
  assert.equal(parsed.isRootCommand, true);
  assert.equal(parsed.prefix, '/root');
  assert.match(parsed.payload, /Napraw proszę czat i terminal/i);

  const plan = buildRootCommandPlan(parsed.payload);
  assert.equal(plan.category, 'chat_and_terminal_calibration');
  assert.equal(plan.shouldSyncDelta9, true);
  assert.equal(plan.shouldSyncRadialSphere, true);

  const report = buildUniversalRootReport({
    rawInput: parsed.rawInput,
    plan,
    state,
    backgroundTimersActive: 0,
  });

  assert.equal(report.ok, true);
  assert.equal(report.category, 'chat_and_terminal_calibration');
  assert.match(report.reply, /UNIWERSALNA ODPOWIEDŹ SYSTEMU RING-0/i);
  assert.match(report.reply, /Swobodna Rozmowa na Czacie/i);
  assert.match(report.reply, /Dowolne Polecenia `\/root` z Uniwersalną Odpowiedzią Systemu/i);
  assert.ok(report.execBlock);
  assert.equal(report.execBlock?.ok, true);
  assert.match(report.execBlock?.code || '', /UNIVERSAL_SYSTEM_RESPONSE_FOR_EVERY_ROOT_CMD=ACTIVE/);
});

test('processes user command: /root Zbuduj podobny interfejs na VM Linux_JEDI jak w tym systemie a tutaj w tym systemie zrób aktualizacje do wersji v20 która będzie clientem tylko z transmisją obrazu bezpośrednio z VM Linux_Jedi. Skonfiguruj wszystko aby działało jak najlepiej.', () => {
  const store = new OmegaKernelStore();
  const state = store.getState();

  const rawPrompt =
    'Przetwórz moje polecenie z czatu jak najszybciej i wdróż wersję v20: /root Zbuduj podobny interfejs na VM Linux_JEDI jak w tym systemie a tutaj w tym systemie zrób aktualizacje do wersji v20 która będzie clientem tylko z transmisją obrazu bezpośrednio z VM Linux_Jedi. Skonfiguruj wszystko aby działało jak najlepiej.';
  const parsed = parseRootSlashCommand(rawPrompt);
  assert.equal(parsed.isRootCommand, true);
  assert.equal(parsed.prefix, '/root');
  assert.match(parsed.payload, /Zbuduj podobny interfejs na VM Linux_JEDI/i);

  const plan = buildRootCommandPlan(parsed.payload);
  assert.equal(plan.category, 'v20_vm_direct_stream_client');
  assert.equal(plan.shouldDeployV20VmStreamClient, true);
  assert.equal(plan.shouldSyncDelta9, true);
  assert.equal(plan.shouldSyncRadialSphere, true);

  const report = buildUniversalRootReport({
    rawInput: parsed.rawInput,
    plan,
    state,
    backgroundTimersActive: 0,
  });

  assert.equal(report.ok, true);
  assert.equal(report.category, 'v20_vm_direct_stream_client');
  assert.match(report.reply, /WDROŻENIE WERSJI `v20`/i);
  assert.match(report.reply, /Bliźniaczy Interfejs na `VM Linux_Jedi`/i);
  assert.match(report.reply, /Linux_Jedi Client v20/i);
  assert.ok(report.execBlock);
  assert.equal(report.execBlock?.ok, true);
  assert.match(report.execBlock?.code || '', /DIRECT_VM_IMAGE_STREAM_CLIENT/);
});

test('processes user command: /root stwórz model cpu+gpu uncensored Sphere_model_uncensored_B, skonfiguruj vLLM i statek omega_1', () => {
  const store = new OmegaKernelStore();
  const rawPrompt =
    'Przetwórz polecenie moje wydane na czacie I synchronizuj system dodaję nowy model ze statku omega_1. Polecenie:  /root stwórz model cpu+gpu uncensored o wszystkich parametrach na zasadzie sfery nazwij go: Sphere_model_uncensored_B. Skonfiguruj vLLM z tym modelem na statku omega_1 oraz tutaj go podłącz i skonfiguruj. Ma to być najlepszy model na świecie. Skonfiguruj również statek omega_1 tak żeby wszystko działało.';
  const parsed = parseRootSlashCommand(rawPrompt);
  assert.equal(parsed.isRootCommand, true);
  assert.equal(parsed.prefix, '/root');
  assert.match(parsed.payload, /Sphere_model_uncensored_B/);

  const plan = buildRootCommandPlan(parsed.payload);
  assert.equal(plan.category, 'sphere_vllm_omega1_model');
  assert.equal(plan.shouldConfigureSphereVllmOmega1, true);
  assert.equal(plan.shouldSyncDelta9, true);
  assert.equal(plan.shouldSyncRadialSphere, true);

  const configuredState = store.configureOmega1AndSphereVllmModel('unit_test_sphere_vllm', 'http://127.0.0.1:8001');
  const report = buildUniversalRootReport({
    rawInput: parsed.rawInput,
    plan,
    state: configuredState,
    backgroundTimersActive: 0,
  });

  assert.equal(report.ok, true);
  assert.equal(report.category, 'sphere_vllm_omega1_model');
  assert.match(report.reply, /Sphere_model_uncensored_B/);
  assert.match(report.reply, /vLLM/i);
  assert.match(report.reply, /OMEGA-1/);
  assert.ok(report.execBlock);
  assert.match(report.execBlock?.code || '', /MODEL=Sphere_model_uncensored_B/);
});

test('processes user command: /root Stwórz migracje i wdróż w tym systemie do nowej wersji v21 opartej na Java. Napraw czat i swobodna rozmowę oraz wszystkie silniki API.', () => {
  const store = new OmegaKernelStore();
  const rawPrompt =
    '/root Stwórz migracje i wdróż w tym systemie do nowej wersji v21 opartej na Java. Napraw czat i swobodna rozmowę oraz wszystkie silniki API. Popraw wszystko maksymalnie.';
  const parsed = parseRootSlashCommand(rawPrompt);
  assert.equal(parsed.isRootCommand, true);
  assert.equal(parsed.prefix, '/root');

  const plan = buildRootCommandPlan(parsed.payload);
  assert.equal(plan.category, 'v21_java_migration_and_api_repair');
  assert.equal(plan.shouldDeployV21JavaMigration, true);
  assert.equal(plan.shouldSyncDelta9, true);

  const report = buildUniversalRootReport({
    rawInput: parsed.rawInput,
    plan,
    state: store.getState(),
    backgroundTimersActive: 0,
  });

  assert.equal(report.ok, true);
  assert.equal(report.category, 'v21_java_migration_and_api_repair');
  assert.match(report.reply, /Linux_Jedi Client v21/);
  assert.match(report.reply, /Java 21 LTS/);
  assert.match(report.reply, /gemini-3\.5-flash-lite/);
  assert.ok(report.execBlock);
  assert.match(report.execBlock?.code || '', /VERSION=linux-jedi-v21\.0\.0/);
});

test('arbitrary /root commands generate unique command-specific responses with explicit Status przetworzenia', () => {
  const store = new OmegaKernelStore();
  const state = store.getState();

  const cmdA = '/root sprawdź certyfikaty TLS na porcie 8443 i odśwież DNS';
  const cmdB = '/root ustaw rotację cache co 6 godzin na 10.240.0.101';
  const cmdC = '/root zweryfikuj plik /etc/ssh/sshd_config pod kątem logowania hasłem';
  const cmdD = '/root wyślij dokument do druku na domowej drukarce USB';

  const repA = buildUniversalRootReport({
    rawInput: cmdA,
    plan: buildRootCommandPlan(parseRootSlashCommand(cmdA).payload),
    state,
    backgroundTimersActive: 0,
  });
  const repB = buildUniversalRootReport({
    rawInput: cmdB,
    plan: buildRootCommandPlan(parseRootSlashCommand(cmdB).payload),
    state,
    backgroundTimersActive: 0,
  });
  const repC = buildUniversalRootReport({
    rawInput: cmdC,
    plan: buildRootCommandPlan(parseRootSlashCommand(cmdC).payload),
    state,
    backgroundTimersActive: 0,
  });
  const repD = buildUniversalRootReport({
    rawInput: cmdD,
    plan: buildRootCommandPlan(parseRootSlashCommand(cmdD).payload),
    state,
    backgroundTimersActive: 0,
  });

  const replies = [repA.reply, repB.reply, repC.reply, repD.reply];
  const shellCmds = [repA.shellEquivalent, repB.shellEquivalent, repC.shellEquivalent, repD.shellEquivalent];
  assert.equal(new Set(replies).size, 4, 'Every arbitrary /root command must produce a distinct dedicated reply');
  assert.equal(new Set(shellCmds).size, 4, 'Every arbitrary /root command must produce a distinct command fingerprint');

  // Every reply clearly states processing status
  for (const r of [repA, repB, repC, repD]) {
    assert.match(r.reply, /Status przetworzenia:/i);
  }

  // Specific entity citations per command
  assert.match(repA.reply, /8443/);
  assert.match(repA.reply, /DNS/i);
  assert.match(repB.reply, /10\.240\.0\.101/);
  assert.match(repB.reply, /6 godzin/i);
  assert.match(repC.reply, /\/etc\/ssh\/sshd_config/);

  // External hardware command must honestly state partial status and container limitation
  assert.equal(repD.ok, false);
  assert.match(repD.reply, /PRZETWORZONO CZĘŚCIOWO — WYMAGA ZASOBU ZEWNĘTRZNEGO/i);
  assert.match(repD.reply, /kontenerze/i);
});



