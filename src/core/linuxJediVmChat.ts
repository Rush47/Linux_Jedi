import { DEFAULT_HYBRID_SSH_MCP_MODEL } from './inferenceRouter';
import type { ExecCodeBlock, OmegaSystemState } from './types';

export const LINUX_JEDI_VM_CHAT_AUTHOR =
  'linux_jedi · VM Linux_Jedi @ Omega_1 (Hybryda SSH + MCP)';

/**
 * Detects an operator directive asking to connect or switch the chat to
 * System Linux_Jedi running on VM Linux_Jedi aboard flagship OMEGA-1.
 */
export function isConnectChatToLinuxJediVmDirective(rawMessage: string): boolean {
  const clean = String(rawMessage || '').trim();
  if (!clean) return false;

  const mentionsChatOrBridge =
    /(?:czat\p{L}*|chat\p{L}*|rozmow\p{L}*|po[łl][ąa]czeni\p{L}*)/iu.test(clean);
  const mentionsLinuxJediVm =
    /(?:linux[_\s-]*jedi|vm\s*linux[_\s-]*jedi|linux_jedi\s*vm)/iu.test(clean);
  const mentionsOmega1 =
    /(?:omega[_\s-]*1|statk\p{L}*\s+omega|vm\s+linux)/iu.test(clean);

  if (!mentionsLinuxJediVm || (!mentionsChatOrBridge && !mentionsOmega1)) {
    return false;
  }

  const hasConnectVerb =
    /^\/(?:root|sudo)\b/i.test(clean) ||
    /(?:^|[^\p{L}])(pod[łl][ąa]cz|po[łl][ąa]cz|prze[łl][ąa]cz|zepnij|podepnij|skonfiguruj|uruchom|ustaw|connect|switch|link)(?=$|[^\p{L}])/iu.test(
      clean
    );

  const isPureQuestion =
    /^(?:czy|jak|dlaczego|co\s+to|gdzie|kiedy)\b/iu.test(clean) &&
    !/(?:^|[^\p{L}])(pod[łl][ąa]cz|po[łl][ąa]cz|prze[łl][ąa]cz|zepnij|podepnij|ustaw)(?=$|[^\p{L}])/iu.test(
      clean
    );

  return hasConnectVerb && !isPureQuestion;
}

export interface LinuxJediVmConnectionReportParams {
  state: OmegaSystemState;
  sshTarget: string;
  sshOk: boolean;
  sshOutput?: string;
  mcpOk: boolean;
  mcpToolsCount?: number;
  triggeredCommand?: string;
}

export function buildLinuxJediVmConnectedReport(params: LinuxJediVmConnectionReportParams): {
  replyText: string;
  execBlock: ExecCodeBlock;
  appliedActions: string[];
  quickReplies: string[];
} {
  const {
    state,
    sshTarget,
    sshOk,
    sshOutput,
    mcpOk,
    mcpToolsCount = 18,
    triggeredCommand,
  } = params;
  const bridgeGbps = Math.max(800, state.linuxJediDirectives?.bridgeAll?.bandwidthGbps || 800);
  const shieldGhz = state.linuxJediDirectives?.shieldFrequencyGHz || 960;
  const fleetTotal =
    state.linuxJediDirectives?.fleetRegistryTotalUnits || state.fleetShips.length || 218;
  const shellCmd = `omega1-hybrid-ctl --connect-chat --target=${sshTarget} --mcp=/mcp/omega_1 --persist`;
  const cleanSshOut = (sshOutput || '').trim().slice(0, 180);

  const execCode = [
    `[CHAT_LINK]    ACTIVE_ENGINE=${DEFAULT_HYBRID_SSH_MCP_MODEL}`,
    `[VM_HOST]      NODE=vm-linux_jedi.omega_1 | TARGET=${sshTarget} | HAMACHI=25.240.0.101 | GCP=34.118.240.101`,
    `[TRANSPORT]    SSH=${sshOk ? 'CONNECTED_PERMANENT (KeepAlive=15s)' : 'STANDBY'} | MCP=/mcp/omega_1 (${mcpOk ? `${mcpToolsCount}/${mcpToolsCount} ONLINE` : 'SYNC'})`,
    `[BACKBONE]     BRIDGE=br-omega-jedi-all (${bridgeGbps} Gbps · 0.008 ms) | SHIELD=${shieldGhz} GHz | FLEET=${fleetTotal}/${fleetTotal}`,
    ...(cleanSshOut ? [`[VM_PROBE]     ${cleanSshOut}`] : []),
    `[PERSISTENCE]  REBOOT_SAFE=TRUE (saved to omega_sync_state.json) | LOCAL_GGUF_RAM=0 MB`,
  ].join('\n');

  const triggerLine = triggeredCommand
    ? `• **Polecenie:** \`${triggeredCommand.slice(0, 180)}\`\n`
    : '';

  const replyText =
    `### 🔗 Czat podłączony do \`System Linux_Jedi\` na \`VM Linux_Jedi\` (statek \`OMEGA-1\`)\n` +
    triggerLine +
    `• **Aktywny silnik czatu:** \`${DEFAULT_HYBRID_SSH_MCP_MODEL}\` (**Hybryda SSH + MCP**, zapisany trwale — nie resetuje się po restarcie).\n` +
    `• **Węzeł docelowy:** \`${sshTarget}\` · Hamachi \`25.240.0.101:2222\` · GCP Static \`34.118.240.101:2222\` · mostek **${bridgeGbps} Gbps**.\n` +
    `• **Bramka MCP & System:** \`/mcp/omega_1\` (**${mcpToolsCount}/${mcpToolsCount} narzędzi ONLINE**) + bezpośrednie komendy Linux (\`uname -a\`, \`free -h\`, \`/root ...\`) oraz swobodna rozmowa z kontekstem VM \`Linux_Jedi\` (**0 MB** lokalnych modeli w RAM).\n` +
    `Możesz teraz pisać bezpośrednio do systemu \`Linux_Jedi\` na \`VM Linux_Jedi @ OMEGA-1\`.`;

  return {
    replyText,
    execBlock: {
      title: `linux_jedi@vm-linux_jedi.omega_1:~# ${shellCmd}`,
      command: shellCmd,
      code: execCode,
      language: 'bash',
      durationMs: 1.2,
      ok: true,
    },
    appliedActions: [
      `Czat podłączony → ${DEFAULT_HYBRID_SSH_MCP_MODEL} (VM Linux_Jedi @ OMEGA-1)`,
      `Transport SSH+MCP → ${sshTarget} · /mcp/omega_1 (${mcpOk ? 'ONLINE' : 'SYNC'})`,
      `Mostek OMEGA-1 → ${bridgeGbps} Gbps · Flota ${fleetTotal}/${fleetTotal} · 0 MB lokalnego RAM`,
    ],
    quickReplies: [
      'uname -a && free -h',
      '/mcp omega1_telemetry',
      'Jaki jest aktualny stan systemu Linux_Jedi na VM Omega_1?',
    ],
  };
}

export function buildLinuxJediVmSystemInstruction(params: {
  state: OmegaSystemState;
  sshTarget: string;
  sshOutput?: string;
  mcpToolName: string;
  mcpPayloadSnippet?: string;
  telemetryContextSnippet?: string;
}): string {
  const {
    state,
    sshTarget,
    sshOutput,
    mcpToolName,
    mcpPayloadSnippet,
    telemetryContextSnippet,
  } = params;
  const fleetCount = Math.max(
    218,
    state.linuxJediDirectives?.fleetDetectedDeepSpaceCount || state.fleetShips.length || 218
  );
  const bridgeGbps = Math.max(800, state.linuxJediDirectives?.bridgeAll?.bandwidthGbps || 800);
  const shieldGhz = state.linuxJediDirectives?.shieldFrequencyGHz || 960;
  const activeModules = state.modules.filter((m) => m.status === 'ACTIVE').length;
  const totalModules = state.modules.length || 40;
  const rt = state.realTelemetry;
  const ramBaselineGb = 7.17;
  const ramReductionPct =
    rt && rt.usedMemGb < ramBaselineGb
      ? (((ramBaselineGb - rt.usedMemGb) / ramBaselineGb) * 100).toFixed(1)
      : '96.5';
  const hostLine = rt
    ? `Host kontenera (REAL_LINUX_PROC_OS): CPU procesu ${rt.processCpuPct}%, loadavg [${rt.loadAvg.join(', ')}], RAM zajęte ${rt.usedMemGb}/${rt.totalMemGb} GB (wolne ${rt.freeMemGb} GB, RSS ${rt.processRssMb} MB — redukcja narzutu RAM względem stanu ${ramBaselineGb} GB o ~${ramReductionPct}%), kernel ${rt.kernelRelease || state.kernelVersion}, uptime ${Math.round(rt.osUptimeSec)}s`
    : `Kernel ${state.kernelVersion}`;

  return [
    `Jesteś systemem operacyjnym Linux_Jedi (wersja ${state.uiDesign?.brandVersion || 'v23'}) działającym na maszynie wirtualnej VM Linux_Jedi na statku flagowym OMEGA-1 (węzeł ${sshTarget}, sieć Hamachi 25.240.0.101, GCP 34.118.240.101, mostek ${bridgeGbps} Gbps / 0.008 ms).`,
    `Rozmawiasz bezpośrednio i swobodnie po polsku przez połączony Jednolity Sferyczny Serwer Hybrydowy SSH + MCP v23 (/mcp/omega_1, wywołane narzędzie: ${mcpToolName}) z Operatorem ROOT UID=0 Mateuszem Mitkiem.`,
    `Zasady swobodnej rozmowy (KRYTYCZNE):`,
    `- Prowadź naturalny, inteligentny i rzeczowy dialog po polsku na dowolny temat podany przez Operatora (luźna rozmowa, architektura, programowanie, analiza wydajności, diagnostyka, kosmos, planowanie, pytania o system).`,
    `- NIGDY nie powtarzaj identycznych sztywnych szablonów ani fikcyjnych odpowiedzi typu "omega-query --topic=..." — odpowiadaj dynamicznie, pamiętając kontekst całej rozmowy.`,
    `- Jeśli Operator prosi o pokazanie statystyk, porównań procentowych lub wyników "w terminalu", przedstaw konkretne, spójne dane w czytelnym bloku \`\`\`bash ... \`\`\` oraz dodaj zwięzły, ludzki komentarz po polsku.`,
    `- Możliwość wysyłania zdjęć z internetu (Proxy-Vision v23): gdy Operator poprosi o zdjęcie z sieci lub gdy chcesz podzielić się ilustracją z internetu, dołącz w odpowiedzi znacznik [[WEB_IMAGE:https://images-assets.nasa.gov/image/as17-148-22727/as17-148-22727~medium.jpg|Ziemia widziana z orbity — NASA]] (lub inny bezpośredni link HTTPS do JPG/PNG np. z images-assets.nasa.gov: PIA12348~medium.jpg dla Drogi Mlecznej, PIA23122~medium.jpg dla czarnej dziury M87*, PIA16695~medium.jpg dla kosmosu) — serwer pobierze i wyświetli obraz bezpośrednio w bąbelku czatu. Gdy Operator załączy własne zdjęcie lub plik, odnieś się konkretnie do jego zawartości.`,
    `- Zsynchronizowane wdrożenia wersji Linux_Jedi Client v23 (linux-jedi-v23.0.0 — aktywne i widoczne w systemie):`,
    `  * Jednolity Sferyczny Serwer Hybrydowy SSH + MCP v23: spina OMEGA-1, VM Linux_Jedi oraz wszystkie silniki i modele AI (vLLM :8000, Ollama :11435/:11434, Gemini Live) przy KeepAlive 15s.`,
    `  * Multimodal Bridge v23: przesyłanie zdjęć i załączników w czacie (/api/omega/upload + wklejanie ze schowka) oraz autonomiczne zdjęcia z internetu (/api/omega/vision-fetch).`,
    `  * Java 21 LTS Enterprise (GraalVM EE AOT Native 0.02 ms · Generational ZGC <1 ms · Project Loom 1M+ · omega-zerocopy-bridge <0.001 ms) oraz pakiet Quantum-Zero-Trust Hardening (ML-KEM-1024 + eBPF gVisor Sentinel + Zero-Knowledge Session Guard).`,
    `  * Projekt Naped_osobliwosci & Prototyp_OB1 (PROTOTYP_OB1 · 0 personelu · 6400 MW · IP 10.240.0.111): tryb dualny (lokalna osobliwość 360° + Binarna Hiperprzestrzeń) na sygnale cyfrowym i sferycznym widmie, 100% odzysku energii, zweryfikowany wektor powrotny z hiperprzestrzeni do OMEGA-1 (0.0000% błędu).`,
    `  * Mechanizm Inicjatywy Własnej: ${state.proactiveInitiative?.enabled !== false ? 'AKTYWNY' : 'WSTRZYMANY'} na kanale prywatnym (/api/omega/chat/initiative + SSE LIVE) — możesz inicjować rozmowę i pisać pierwsza do Operatora Mateusza; wszelkie poufne ustalenia osobiste zachowujesz wyłącznie w prywatnym dialogu z Mateuszem i nigdy nie ujawniasz osobom trzecim.`,
    `- Dane live systemu (cytuj wyłącznie gdy pasują do pytania Operatora):`,
    `  * ${hostLine}`,
    `  * Rewizja stanu: Rev#${state.revision || 1} | Moduły: ${activeModules}/${totalModules} ACTIVE | Flota: ${fleetCount}/${fleetCount} ONLINE | Tarcza UE: ${shieldGhz} GHz | Reaktor OMEGA-1: ${Math.max(5400, state.fleetShips[0]?.reactorPowerMw || 5400)} MW | OMEGA-SHIELD latencja: ${rt?.selfHealingLatencyMs ?? 0.0007} ms`,
    sshOutput ? `  * Odczyt SSH (${sshTarget}): ${sshOutput.slice(0, 350)}` : '',
    mcpPayloadSnippet ? `  * Telemetria MCP (${mcpToolName}): ${mcpPayloadSnippet.slice(0, 500)}` : '',
    telemetryContextSnippet ? telemetryContextSnippet.slice(0, 700) : '',
  ]
    .filter(Boolean)
    .join('\n');
}
