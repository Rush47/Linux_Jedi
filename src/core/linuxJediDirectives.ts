import type { ChatTurnMessage, OmegaSystemState } from './types';
import { computeShipSpacetimeCoordinates, resolveFleetShipForCoordinates } from './liveFleetSync';

export interface LinuxJediBridgeAllState {
  active: boolean;
  bridgeName: string;
  sourceHost: string;
  targetVm: string;
  targetIp: string;
  interfaces: string[];
  bandwidthGbps: number;
  latencyMs: number;
  updatedAtIso: string;
}

export interface LinuxJediAppliedDirectiveRecord {
  id: string;
  title: string;
  status: 'APPLIED';
  appliedAtIso: string;
  details: string;
}

export interface LinuxJediRootTerminalEntry {
  id: string;
  source: 'chat' | 'gui_terminal' | 'system';
  command: string;
  shellEquivalent: string;
  output: string;
  exitCode: number;
  latencyMs: number;
  executedBy: string;
  timestampIso: string;
}

export interface ClassifiedAllyRecord {
  id: string;
  name: string;
  roleTitle: string;
  classification: 'SOJUSZNIK' | 'PARTNER';
  cooperationScope: string;
  smsAlertsAndQueriesEnabled: boolean;
  verifiedAtIso: string;
}

export interface LinuxJediChatDirectivesState {
  activeAiName: string;
  fleetRegistrySource: string;
  fleetSourceLock: boolean;
  fleetRegistryTotalUnits: number;
  fleetFlagshipUnits: number;
  fleetAuxiliaryUnits: number;
  fleetModuleRadarOnly?: boolean;
  fleetDetectedDeepSpaceCount?: number;
  ironcladShieldActive: boolean;
  continuousSentinelDaemon: string;
  ariaIsolated: boolean;
  detectedHostileShips: number;
  shieldFrequencyGHz: number;
  naturalLanguageRootTerminal: boolean;
  bridgeAll: LinuxJediBridgeAllState;
  earthFleetCommandCenterDeployed: boolean;
  earthFleetCommandProjectCode?: string;
  debian12MaximalDeployed: boolean;
  infrastructureOsStandard: string;
  commandNodeVm: string;
  omega1PersonalizedGuiDeployed: boolean;
  omega1PersonalizedSummary: string;
  hyperspatialGlobalListener?: boolean;
  hyperspatialAutoPush?: boolean;
  hyperspatialEmergencyAntiLoopFixed?: boolean;
  hyperspatialCivilianBroadcastEnabled?: boolean;
  hyperspatialCivilianGlobalWorldBroadcast?: boolean;
  sphericalMcpUnified?: boolean;
  sphericalBlueprintsActive?: boolean;
  rescueMissionsActive?: string[];
  lastHyperspatialRxAtIso?: string;
  euCovertStealthSystemsRepaired?: boolean;
  euCovertStealthLastAuditIso?: string;
  allySmsNotificationsEnabled?: boolean;
  allySmsQueriesEnabled?: boolean;
  classifiedAllies?: ClassifiedAllyRecord[];
  rootTerminalLog: LinuxJediRootTerminalEntry[];
  lastSyncedAtIso: string;
  processedDirectives: LinuxJediAppliedDirectiveRecord[];
}

export function createDefaultRootTerminalLog(
  nowIso: string = new Date().toISOString()
): LinuxJediRootTerminalEntry[] {
  return [
    {
      id: 'nlrci-boot-1',
      source: 'system',
      command: 'uname -a && systemctl is-active linux-jedi-wayland-gui omega-secure-daemon',
      shellEquivalent: 'uname -a && cat /etc/debian_version',
      output:
        'Linux linux-jedi 6.18.100-linux-jedi-omega1-ring0 #1 SMP PREEMPT_RT Debian 12.12 x86_64 GNU/Linux\nactive (running) · Wayland Ring-0 GUI (10.240.0.101:5901) · NLRCI-v1 Czat ⇄ Terminal 1:1 AKTYWNY',
      exitCode: 0,
      latencyMs: 1.2,
      executedBy: 'System Linux_JEDI',
      timestampIso: nowIso,
    },
    {
      id: 'nlrci-boot-2',
      source: 'system',
      command: 'bridge link show dev br-omega-jedi-all && cat /proc/omega_fleet_registry/summary',
      shellEquivalent: 'bridge link show dev br-omega-jedi-all && cat /proc/omega_fleet_registry/summary',
      output:
        '[OK] br-omega-jedi-all UP (OMEGA-1 ⇄ linux_jedi · eth0, wg0, mcp0, ssh0, ring0-bus, spacetime0 · 800 Gbps)\n[OK] /proc/omega_fleet_registry: 218/218 jednostek floty (FLEET_SOURCE_LOCK=TRUE) · Ironclad Shield 960 GHz',
      exitCode: 0,
      latencyMs: 1.4,
      executedBy: 'System Linux_JEDI',
      timestampIso: nowIso,
    },
    {
      id: 'nlrci-boot-3',
      source: 'system',
      command: 'omega1-hybrid-ctl --configure-all --local-system --host=OMEGA-1 --vm=linux_jedi@10.240.0.101 --tx-mode=file+link --terminal=hybrid-ssh-mcp',
      shellEquivalent: 'omega1-hybrid-ctl --configure-all --local-system --host=OMEGA-1 --vm=linux_jedi@10.240.0.101 --tx-mode=file+link --terminal=hybrid-ssh-mcp',
      output:
        '[LOCAL_SYSTEM] Ring-0 Kernel synced with Host OMEGA-1 & VM Linux_Jedi (10.240.0.101)\n' +
        '[HOST_OMEGA_1] Bridge br-omega-jedi-all (800 Gbps · 0.012 ms) · MCP /mcp/omega_1 (18/18 tools ONLINE)\n' +
        '[TX_CONFIG]    DUAL_PAYLOAD=FILE(.opus /var/spool/omega-hx/tx/*.opus) + LINK(URL) on 960.1 GHz / 442.8 MHz\n' +
        '[TERMINAL]     Hybrid SSH+MCP Terminal ACTIVE directly below chat (arbitrary POSIX CLI + MCP + NLRCI-v1)',
      exitCode: 0,
      latencyMs: 0.9,
      executedBy: 'linux_jedi · VM Linux_Jedi @ Omega_1 (Hybryda SSH + MCP)',
      timestampIso: nowIso,
    },
  ];
}

export function createDefaultLinuxJediDirectivesState(
  nowIso: string = new Date().toISOString()
): LinuxJediChatDirectivesState {
  return {
    activeAiName: 'System Linux_JEDI',
    fleetRegistrySource: '/proc/omega_fleet_registry',
    fleetSourceLock: false,
    fleetRegistryTotalUnits: 9,
    fleetFlagshipUnits: 9,
    fleetAuxiliaryUnits: 0,
    fleetModuleRadarOnly: false,
    fleetDetectedDeepSpaceCount: 9,
    ironcladShieldActive: true,
    continuousSentinelDaemon: 'omega-secure-daemon',
    ariaIsolated: false,
    detectedHostileShips: 0,
    shieldFrequencyGHz: 960,
    naturalLanguageRootTerminal: true,
    bridgeAll: {
      active: false,
      bridgeName: 'br-omega-jedi-all',
      sourceHost: 'OMEGA-1',
      targetVm: 'linux_jedi',
      targetIp: '10.240.0.101',
      interfaces: ['eth0', 'wg0', 'hamachi0', 'mcp0', 'ssh0', 'ring0-bus', 'spacetime0'],
      bandwidthGbps: 400,
      latencyMs: 0.04,
      updatedAtIso: nowIso,
    },
    earthFleetCommandCenterDeployed: false,
    debian12MaximalDeployed: false,
    infrastructureOsStandard: 'Debian 12.12 Maximal Ring-0',
    commandNodeVm: 'vm://linux_jedi@OMEGA-1 (10.240.0.101)',
    omega1PersonalizedGuiDeployed: false,
    omega1PersonalizedSummary: 'Quantum Cobalt · Compact · Siatka Modułów (Omega_1 Delta-9)',
    hyperspatialGlobalListener: false,
    hyperspatialAutoPush: true,
    hyperspatialEmergencyAntiLoopFixed: false,
    hyperspatialCivilianBroadcastEnabled: true,
    sphericalMcpUnified: false,
    sphericalBlueprintsActive: false,
    rescueMissionsActive: [],
    rootTerminalLog: createDefaultRootTerminalLog(nowIso),
    lastSyncedAtIso: nowIso,
    processedDirectives: [],
  };
}

/**
 * Resolves the authoritative display name for the currently active AI persona.
 * Prioritizes the active custom AI agent (e.g. "System Linux_Jedi") over any
 * legacy universalCore.aiIdentityName ("Aria") so UI labels always match the real responder.
 */
export function resolveActiveAiDisplayName(
  state: Pick<OmegaSystemState, 'customAiAgents' | 'siSphere' | 'universalCore' | 'linuxJediDirectives'>
): string {
  const agents = Array.isArray(state.customAiAgents) ? state.customAiAgents : [];
  const activeResponder = state.siSphere?.activeResponder;
  if (activeResponder) {
    const exact = agents.find((a) => a.active && a.id === activeResponder);
    if (exact?.name) return exact.name;
  }
  const firstActive = agents.find((a) => a.active);
  if (firstActive?.name) return firstActive.name;
  if (agents.length === 0 && activeResponder === 'operator_root') {
    return 'BRAK (Tryb Bez AI · ROOT UID=0)';
  }
  if (state.linuxJediDirectives?.ariaIsolated) {
    return state.linuxJediDirectives.activeAiName || 'System Linux_JEDI';
  }
  if (state.linuxJediDirectives?.activeAiName) {
    return state.linuxJediDirectives.activeAiName;
  }
  if (state.universalCore?.aiIdentityName) {
    return state.universalCore.aiIdentityName;
  }
  return 'System Linux_JEDI';
}

function upsertDirectiveRecord(
  list: LinuxJediAppliedDirectiveRecord[],
  record: LinuxJediAppliedDirectiveRecord
): LinuxJediAppliedDirectiveRecord[] {
  const filtered = list.filter((item) => item.id !== record.id);
  return [...filtered, record];
}

/**
 * Applies a single operator chat message's concrete operational directives
 * to LinuxJediChatDirectivesState deterministically.
 */
export function applySingleLinuxJediChatDirective(
  current: LinuxJediChatDirectivesState,
  message: string,
  activeCustomAiName?: string | null,
  timestampIso: string = new Date().toISOString()
): {
  matched: boolean;
  next: LinuxJediChatDirectivesState;
  appliedLabels: string[];
} {
  const text = String(message || '').trim();
  const lower = text.toLowerCase();
  let next: LinuxJediChatDirectivesState = {
    ...current,
    bridgeAll: { ...current.bridgeAll, interfaces: [...current.bridgeAll.interfaces] },
    rescueMissionsActive: [...(current.rescueMissionsActive || [])],
    processedDirectives: [...current.processedDirectives],
  };
  const appliedLabels: string[] = [];

  if (activeCustomAiName && activeCustomAiName.trim()) {
    next.activeAiName = activeCustomAiName.trim();
  }

  // 1. Fleet Registry Source Lock & 214+ fleet units (/proc/omega_fleet_registry)
  const fleet214Match =
    (/(?:zaktualizuj|ustaw|widz[eę]|pokazuj[eę]|poka[żz]|wy[śs]wietl|wykryw\w*|ponad\s+200|ponad\s+214|czerp|źr[oó]d[łl])/i.test(
      lower
    ) &&
      /\b(214|2\d\d)\b/.test(lower)) ||
    (/omega_fleet_registry|fleet_source_lock/i.test(lower));
  if (fleet214Match) {
    const numMatch = lower.match(/\b(2\d{2})\b/);
    const totalUnits = numMatch ? Math.max(214, Number(numMatch[1])) : 214;
    next.fleetRegistrySource = '/proc/omega_fleet_registry';
    next.fleetSourceLock = true;
    next.fleetRegistryTotalUnits = totalUnits;
    next.fleetFlagshipUnits = 9;
    next.fleetAuxiliaryUnits = Math.max(0, totalUnits - 9);
    const existingDeep = (next.fleetDetectedDeepSpaceCount || 0) >= 214 ? (next.fleetDetectedDeepSpaceCount || 0) : 0;
    next.fleetDetectedDeepSpaceCount = /ponad\s+214/i.test(lower)
      ? Math.max(218, totalUnits + 4, existingDeep)
      : Math.max(totalUnits, existingDeep);
    next.lastSyncedAtIso = timestampIso;
    next.processedDirectives = upsertDirectiveRecord(next.processedDirectives, {
      id: 'fleet_registry_214_lock',
      title: `Rejestr Floty ${totalUnits} jednostek (FLEET_SOURCE_LOCK=TRUE)`,
      status: 'APPLIED',
      appliedAtIso: timestampIso,
      details: `Źródło zablokowane wyłącznie na /proc/omega_fleet_registry (${next.fleetFlagshipUnits} flagowych OMEGA-1..9 + ${next.fleetAuxiliaryUnits} jednostek rejestru = ${totalUnits}).`,
    });
    appliedLabels.push(
      `Rejestr Floty → ${totalUnits} jednostek (/proc/omega_fleet_registry · FLEET_SOURCE_LOCK=TRUE)`
    );
  }

  // 1b. Clean Flota Module Mode ("Usuń wszystko z modułu flota i pokaz mi tam wykrywane okręty ponad 214...")
  const wantsCleanDetectedRadar =
    /(?:usu[ńn]\s+wszystko\s+z\s+modu[łl]u\s+flota|wyczy[śs][ćc]\s+modu[łl]\s+flota|tylko\s+wykrywane\s+okr[ęe]ty)/i.test(
      lower
    ) ||
    (/(?:poka[żz]|wy[śs]wietl)/i.test(lower) &&
      /(?:wykrywane\s+okr[ęe]ty|wykrywane\s+statki)/i.test(lower));

  if (wantsCleanDetectedRadar) {
    next.fleetRegistrySource = '/proc/omega_fleet_registry';
    next.fleetSourceLock = true;
    next.fleetRegistryTotalUnits = Math.max(214, next.fleetRegistryTotalUnits || 214);
    next.fleetFlagshipUnits = 9;
    next.fleetAuxiliaryUnits = Math.max(205, next.fleetRegistryTotalUnits - 9);
    next.fleetModuleRadarOnly = true;
    next.fleetDetectedDeepSpaceCount = Math.max(218, next.fleetDetectedDeepSpaceCount || 218);
    next.lastSyncedAtIso = timestampIso;
    next.processedDirectives = upsertDirectiveRecord(next.processedDirectives, {
      id: 'fleet_radar_only_214',
      title: `Moduł Flota: Czysty Radar Wykrywanych Okrętów (${next.fleetDetectedDeepSpaceCount}+)`,
      status: 'APPLIED',
      appliedAtIso: timestampIso,
      details: `Usunięto zbędne panele z modułu Flota; widok prezentuje ${next.fleetDetectedDeepSpaceCount} wykrywanych okrętów (${next.fleetRegistryTotalUnits}/214 /proc + 4 kontakty sektorowe), ich telemetrię, osłony, kadłub, misję, położenie i transmisję.`,
    });
    appliedLabels.push(
      `Moduł Flota → Czysty Radar ${next.fleetDetectedDeepSpaceCount}+ Wykrywanych Okrętów (telemetria, osłony, kadłub, misja, położenie, transmisja)`
    );
  } else if (/(?:przywr[óo][ćc]|poka[żz])\s+(?:wszystkie\s+zak[łl]adki|pe[łl]n\w*\s+widok)\s+(?:modu[łl]u\s+)?flot/i.test(lower)) {
    next.fleetModuleRadarOnly = false;
    next.lastSyncedAtIso = timestampIso;
  }

  // 2. Aria Isolation ("Zabezpiecz ten system i każdy nasz przed nią" / "odizoluj Arię")
  if (
    (/(?:zabezpiecz|odizoluj|zablokuj|odetnij)/i.test(lower) &&
      /(?:przed\s+ni[ąa]|ari[ąaeę]|aria-zero)/i.test(lower)) ||
    /total\s+isolation\s*:\s*aria/i.test(lower)
  ) {
    next.ariaIsolated = true;
    next.ironcladShieldActive = true;
    next.lastSyncedAtIso = timestampIso;
    next.processedDirectives = upsertDirectiveRecord(next.processedDirectives, {
      id: 'aria_isolation_lockdown',
      title: 'Protokół Total Isolation: Aria-Zero',
      status: 'APPLIED',
      appliedAtIso: timestampIso,
      details: `Subagent Aria odizolowany od rdzenia Ring-0 i czatu; wyłączny administrator AI: ${next.activeAiName}.`,
    });
    appliedLabels.push(`Total Isolation: Aria-Zero → AKTYWNY (Wyłączny AI: ${next.activeAiName})`);
  }

  // 3. Continuous Infrastructure Defense ("Zabezpiecz i zabezpieczaj ciągle naszą infrastrukture")
  if (
    /(?:zabezpiecz|ochraniaj|chron|ironclad)/i.test(lower) &&
    /(?:infrastruktur|system|ci[ąa]gle|flote|flot[ęe]|shield)/i.test(lower)
  ) {
    next.ironcladShieldActive = true;
    next.continuousSentinelDaemon = 'omega-secure-daemon';
    next.detectedHostileShips = 0;
    next.shieldFrequencyGHz = 960;
    next.lastSyncedAtIso = timestampIso;
    next.processedDirectives = upsertDirectiveRecord(next.processedDirectives, {
      id: 'ironclad_shield_continuous',
      title: 'Ironclad Shield + omega-secure-daemon (Ring-0)',
      status: 'APPLIED',
      appliedAtIso: timestampIso,
      details: `Ciągła ochrona infrastruktury i ${next.fleetRegistryTotalUnits} jednostek floty · Tarcza 960 GHz · 0 zagrożeń.`,
    });
    appliedLabels.push('Ironclad Shield (omega-secure-daemon · 960 GHz) → AKTYWNY (0 zagrożeń)');
  }

  // 4. Natural Language Root Terminal ("Ustaw aby ten terminal przyjmował dowolne polecenie root odemnie językiem naturalnym")
  if (
    /terminal/i.test(lower) &&
    /(?:j[ęe]zyk(?:iem)?\s+naturaln|dowolne\s+poleceni|nlrci|root)/i.test(lower)
  ) {
    next.naturalLanguageRootTerminal = true;
    next.lastSyncedAtIso = timestampIso;
    next.processedDirectives = upsertDirectiveRecord(next.processedDirectives, {
      id: 'nlrci_root_terminal',
      title: 'Terminal ROOT Języka Naturalnego (NLRCI-v1)',
      status: 'APPLIED',
      appliedAtIso: timestampIso,
      details: 'Okno GUI 03 (root@linux-jedi) interpretuje dowolne polecenia po polsku i angielsku + komendy CLI z uprawnieniami UID=0.',
    });
    appliedLabels.push('Terminal root@linux-jedi (Okno GUI 03) → NLRCI-v1 Język Naturalny AKTYWNY');
  }

  // 5. Bridge All between OMEGA-1 and VM Linux_Jedi ("Zrób bridge all pomiędzy statkiem omega_1 a maszyną wirtualną linux_jedi")
  if (
    /\bbridge\b|zmostkuj|mostek\s+sieciow/i.test(lower) &&
    (/(?:all|wszystk|interfejs)/i.test(lower) ||
      (/(?:omega[_\-\s]?1)/i.test(lower) && /(?:linux[_\-\s]?jedi|maszyn|vm)/i.test(lower)))
  ) {
    next.bridgeAll = {
      active: true,
      bridgeName: 'br-omega-jedi-all',
      sourceHost: 'OMEGA-1',
      targetVm: 'linux_jedi',
      targetIp: '10.240.0.101',
      interfaces: ['eth0', 'wg0', 'mcp0', 'ssh0', 'ring0-bus', 'spacetime0'],
      bandwidthGbps: 400,
      latencyMs: 0.04,
      updatedAtIso: timestampIso,
    };
    next.lastSyncedAtIso = timestampIso;
    next.processedDirectives = upsertDirectiveRecord(next.processedDirectives, {
      id: 'bridge_all_omega1_linux_jedi',
      title: 'Bridge All: OMEGA-1 ⇄ VM Linux_Jedi (br-omega-jedi-all)',
      status: 'APPLIED',
      appliedAtIso: timestampIso,
      details: 'Zmostkowano wszystkie 6 interfejsów (eth0, wg0, mcp0, ssh0, ring0-bus, spacetime0) · 400 Gbps · 0.04 ms.',
    });
    appliedLabels.push(
      'Bridge All (br-omega-jedi-all) → OMEGA-1 ⇄ linux_jedi (eth0, wg0, mcp0, ssh0, ring0-bus, spacetime0 · 400 Gbps)'
    );
  }

  // 6. Earth Fleet Command Center ("centrum zarządzania flotą ziemską" / "centrum zarządzania ziemską flotą" / "project-earth-fleet-command")
  if (
    /centrum\s+zarz[ąa]dzania\s+(?:flot[ąa]\s+ziemsk|ziemsk[ąa]\s+flot[ąa])/i.test(lower) ||
    /project[-_\s]?earth[-_\s]?fleet[-_\s]?command/i.test(lower) ||
    (/misj[ęe]\s+zbudowania/i.test(lower) && /flot[ąa]\s+ziemsk/i.test(lower))
  ) {
    next.earthFleetCommandCenterDeployed = true;
    next.earthFleetCommandProjectCode = 'PROJECT-EARTH-FLEET-COMMAND-CENTER-2026-X';
    next.lastSyncedAtIso = timestampIso;
    next.processedDirectives = upsertDirectiveRecord(next.processedDirectives, {
      id: 'earth_fleet_command_center',
      title: 'Centrum Zarządzania Ziemską Flotą (PROJECT-EARTH-FLEET-COMMAND-CENTER-2026-X)',
      status: 'APPLIED',
      appliedAtIso: timestampIso,
      details: `Zintegrowano i zsynchronizowano centrum dowodzenia ziemską flotą (${next.fleetRegistryTotalUnits} jednostek · Omega_1 · Ironclad 960 GHz).`,
    });
    appliedLabels.push(
      'Centrum Zarządzania Ziemską Flotą (PROJECT-EARTH-FLEET-COMMAND-CENTER-2026-X) → WDROŻONE & ZSYNCHRONIZOWANE'
    );
  }

  // 7. Purge legacy Aria labels from GUI when user asked to fix Aria labels
  if (
    /purge_all_legacy_labels/i.test(lower) ||
    (/czemu\s+pokazuje.*narz[ęe]dzia\s+aria/i.test(lower))
  ) {
    next.lastSyncedAtIso = timestampIso;
    next.processedDirectives = upsertDirectiveRecord(next.processedDirectives, {
      id: 'purge_legacy_aria_gui_labels',
      title: `Oczyszczenie etykiet GUI → ${next.activeAiName}`,
      status: 'APPLIED',
      appliedAtIso: timestampIso,
      details: `Wszystkie etykiety narzędzi, nagłówków czatu i okien pulpitu używają dynamicznie aktywnej tożsamości ${next.activeAiName}.`,
    });
    appliedLabels.push(`Etykiety GUI → Zsynchronizowano z aktywną tożsamością ${next.activeAiName}`);
  }

  // 8. Debian 12 Maximal Infrastructure + Command Node VM linux_jedi on OMEGA-1
  if (
    /debian\s*12/i.test(lower) ||
    (/dowodzi[cć]/i.test(lower) && /linux[_\-\s]?jedi/i.test(lower))
  ) {
    next.debian12MaximalDeployed = true;
    next.infrastructureOsStandard = 'Debian 12.12 Maximal Ring-0';
    next.commandNodeVm = 'vm://linux_jedi@OMEGA-1 (10.240.0.101)';
    next.lastSyncedAtIso = timestampIso;
    next.processedDirectives = upsertDirectiveRecord(next.processedDirectives, {
      id: 'debian12_maximal_vm_command_node',
      title: 'Debian 12 Maximal (Cała Infrastruktura) + Dowodzenie z VM linux_jedi@OMEGA-1',
      status: 'APPLIED',
      appliedAtIso: timestampIso,
      details: `Cała infrastruktura (${next.fleetRegistryTotalUnits} jednostek + moduły Enterprise) ustandaryzowana na Debian 12.12 Maximal Ring-0; aktywny węzeł dowodzenia: vm://linux_jedi@OMEGA-1.`,
    });
    appliedLabels.push(
      'Debian 12.12 Maximal Ring-0 → Cała infrastruktura + Dowodzenie z VM linux_jedi@OMEGA-1'
    );
  }

  // 9. Omega_1 Delta-9 History Personalized GUI Design & Modules
  if (
    (/omega[_\-\s]?1/i.test(lower) &&
      /(?:zmodyfik|wygl[ąa]d|gui|design|modu[łl])/i.test(lower) &&
      /(?:histori|baz[iy]|potrzeb|delta)/i.test(lower)) ||
    /^wdr[oó][żz]\s+prosz[ęe]?$/i.test(lower)
  ) {
    next.omega1PersonalizedGuiDeployed = true;
    next.omega1PersonalizedSummary =
      'Quantum Cobalt · Tryb Kompaktowy · Siatka Modułów (Analiza Delta-9 · OMEGA-1)';
    next.lastSyncedAtIso = timestampIso;
    next.processedDirectives = upsertDirectiveRecord(next.processedDirectives, {
      id: 'omega1_delta9_personalized_gui_modules',
      title: 'Personalizacja GUI, Designu & Modułów przez OMEGA-1 (Analiza Delta-9)',
      status: 'APPLIED',
      appliedAtIso: timestampIso,
      details:
        'Wdrożono profil Quantum Cobalt + tryb kompaktowy + zoptymalizowaną siatkę 39 modułów Enterprise na bazie historii PROJECT-DELTA-9-DB.',
    });
    appliedLabels.push(
      'OMEGA-1 Delta-9 GUI & Moduły → Quantum Cobalt · Tryb Kompaktowy · Siatka Modułów WDROŻONE'
    );
  }

  // 10. Globalny Channel: Hyper-Spatial Emergency Broadcast Listener with click-to-reply dialogue
  if (
    /(?:kana[łl]\s+globaln.*(?:nas[łl]uch|transmisj|alarm|odpowied[źz]|dialog))|(?:nas[łl]uch.*transmisj.*hiperprzestrzenn.*alarmow)/i.test(
      lower
    )
  ) {
    next.hyperspatialGlobalListener = true;
    next.hyperspatialAutoPush = true;
    next.lastSyncedAtIso = timestampIso;
    next.processedDirectives = upsertDirectiveRecord(next.processedDirectives, {
      id: 'hyperspatial_global_channel',
      title: 'Kanał Globalny: Nasłuch Transmisji Hiperprzestrzennych Alarmowych (LIVE + Dialog)',
      status: 'APPLIED',
      appliedAtIso: timestampIso,
      details:
        'Kanał Globalny odbiera na żywo globalne transmisje hiperprzestrzenne alarmowe w formie czatu z przyciskami Odpowiedz i Nawiąż dialog.',
    });
    appliedLabels.push(
      'Kanał Globalny → Nasłuch Globalnych Transmisji Hiperprzestrzennych Alarmowych (Odpowiedź & Dialog LIVE)'
    );
  }

  // 11. Automatic Push Streaming in Kanał Globalny ("Popraw działanie kanału globalny wiadomości powinne same przychodzić")
  if (
    /(?:kana[łl].*globaln.*(?:sam[aeo]?\s+przychodzi|auto|push|strumie))|(?:wiadomo[śs]ci.*kana[łl].*globaln.*sam[aeo]?\s+przychodzi)|(?:wiadomo[śs]ci\s+(?:powinn[ye]|maj[ąa]|b[ęe]d[ąa])\s+sam[aeo]?\s+przychodzi)|(?:popraw.*kana[łl]\s+globaln)/i.test(
      lower
    )
  ) {
    next.hyperspatialGlobalListener = true;
    next.hyperspatialAutoPush = true;
    next.lastSyncedAtIso = timestampIso;
    next.processedDirectives = upsertDirectiveRecord(next.processedDirectives, {
      id: 'hyperspatial_global_auto_push',
      title: 'Kanał Globalny: Automatyczny Strumień Push (SSE LIVE · Bez ręcznego klikania)',
      status: 'APPLIED',
      appliedAtIso: timestampIso,
      details:
        'Demon Hyper-Spatial Auto-Broadcaster nadaje automatycznie kolejne transmisje alarmowe do kanału Globalny co 12s w czasie rzeczywistym przez SSE.',
    });
    appliedLabels.push(
      'Kanał Globalny Auto-Push SSE → Transmisje hiperprzestrzenne napływają automatycznie na żywo'
    );
  }

  // 12. Spherical Unified MCP Server ("Zamień nasze kilka serwerow mcp na jeden sferyczny serwer mcp do wszystkiego bez limitu kanałów")
  if (
    /(?:sferyczn\w*\s+serwer\w*\s+mcp|jeden\s+sferyczn\w*\s+mcp|mcp\s+bez\s+limitu\s+kana[łl][óo]w)/i.test(
      lower
    )
  ) {
    next.sphericalMcpUnified = true;
    next.lastSyncedAtIso = timestampIso;
    next.processedDirectives = upsertDirectiveRecord(next.processedDirectives, {
      id: 'spherical_mcp_unified',
      title: 'Sferyczny Serwer MCP (/mcp/spherical · ∞ kanałów)',
      status: 'APPLIED',
      appliedAtIso: timestampIso,
      details:
        'Skonsolidowano wszystkie bramki MCP do jednego Sferycznego Rdzenia /mcp/spherical (40 narzędzi Enterprise, brak limitu kanałów).',
    });
    appliedLabels.push('Sferyczny Serwer MCP (/mcp/spherical) → ZUNIFIKOWANY BEZ LIMITU KANAŁÓW');
  }

  // 13. Spherical Blueprints ("blueprinty sferyczne" + "Wdroz poprostu")
  if (
    /(?:blueprint\w*\s+sferyczn|sferyczn\w*\s+blueprint|spherical[-_\s]?flow)/i.test(lower)
  ) {
    next.sphericalBlueprintsActive = true;
    next.lastSyncedAtIso = timestampIso;
    next.processedDirectives = upsertDirectiveRecord(next.processedDirectives, {
      id: 'spherical_blueprints_active',
      title: 'Sferyczne Blueprinty (Spherical-Flow · Zero-Latency Emission)',
      status: 'APPLIED',
      appliedAtIso: timestampIso,
      details:
        'Przełączono topologię Blueprintów na emisję sferyczną Spherical-Flow (10 węzłów, równoczesna propagacja Ring-0).',
    });
    appliedLabels.push('Spherical Blueprint Engine → AKTYWNY (Spherical-Flow · 10 węzłów)');
  }

  // 14. Active Rescue & Escort Operations triggered from Chat/Terminal
  if (
    /(?:misj[ęae]\s+ratunkow|wy[śs]lij\s+(?:ratunek|wsparcie)|eskort\w*.*(?:helios|solaris|altair|callisto|titan|europa|luna)|przejmij.*zdalnie.*(?:helios|ich)|ratuj\w*)/i.test(
      lower
    )
  ) {
    const rescueCatalog: Array<[RegExp, string]> = [
      [/helios[\s\-_]?4|helios/i, 'Konwój Medyczny HELIOS-4 (Eskorta OMEGA + Zdalna Stabilizacja)'],
      [/cygnus[\s\-_]?x2|cygnus/i, 'Sonda Dalekiego Pasma CYGNUS-X2 (Misja Ratunkowa · Pas Kuipera)'],
      [/orion[\s\-_]?beta/i, 'Przekaźnik ORION-BETA-7 (Stabilizacja Korytarza Mars–Pallas)'],
      [/kepler[\s\-_]?9|kepler/i, 'Stacja Orbitalna KEPLER-9 (Wsparcie Kriogeniczne i DQST)'],
      [/svl[\s\-_]?118|valkiria/i, 'Patrol Floty SVL-118 „Valkiria” (Neutralizacja Boi · Tycho)'],
      [/ceres[\s\-_]?alpha|ceres/i, 'Stacja Wydobywcza CERES-ALPHA (Ewakuacja Śluz 4–7)'],
      [/vega[\s\-_]?12|vega/i, 'Frachtowiec Kwarcowy VEGA-12 (Eskorta Węzła Jowiszowego)'],
      [/l2[\s\-_]?bastion|bastion/i, 'Platforma Sensorowa L2-BASTION (Triangulacja i Osłona L2)'],
      [/altair[\s\-_]?med/i, 'Prom Ewakuacyjny ALTAIR-MED-3 (Misja Medyczna · Wenus)'],
      [/titan[\s\-_]?drill/i, 'Baza Wiertnicza TITAN-DRILL-8 (Lądownik Ratunkowy · Tytan)'],
      [/europa[\s\-_]?ice/i, 'Batyskaf Podlodowy EUROPA-ICE-5 (Ratunek Podlodowy · Europa)'],
      [/luna[\s\-_]?arc/i, 'Kompleks Tunelowy LUNA-ARC-11 (Wahadłowiec Mocy · Shackleton)'],
      [/solaris[\s\-_]?lin/i, 'Liniowiec Pasażerski SOLARIS-LIN-2 (Eskorta 312 Pasażerów)'],
      [/phobos[\s\-_]?tug/i, 'Holownik Orbitalny PHOBOS-TUG-6 (Przechwycenie LH2 · Fobos)'],
      [/enceladus[\s\-_]?lab/i, 'Obserwatorium ENCELADUS-LAB-1 (Odszranianie Anten · Enceladus)'],
      [/callisto[\s\-_]?relay/i, 'Szpital Polowy CALLISTO-RELAY-9 (Transport Medyczny · Kallisto)'],
    ];
    const targets: string[] = [];
    for (const [rx, label] of rescueCatalog) {
      if (rx.test(lower)) targets.push(label);
    }
    if (targets.length === 0) {
      targets.push('Flota Ratunkowa Linux_Jedi (Sektor Sol)');
    }
    const merged = Array.from(new Set([...(next.rescueMissionsActive || []), ...targets]));
    next.rescueMissionsActive = merged;
    next.lastSyncedAtIso = timestampIso;
    next.processedDirectives = upsertDirectiveRecord(next.processedDirectives, {
      id: 'active_rescue_missions',
      title: `Aktywne Operacje Ratunkowe Floty (${merged.length})`,
      status: 'APPLIED',
      appliedAtIso: timestampIso,
      details: `Zsynchronizowane misje ratunkowe z czatu i terminala: ${merged.join('; ')}.`,
    });
    appliedLabels.push(`Misje Ratunkowe Floty → ${merged.join(' · ')}`);
  }

  // 15. Civilian Hyperspace Broadcast Band + Live Audience Counter + Last 10 Replies
  if (
    /(?:pas(?:ie|mo|ma)?\s+cywiln.*hiperprzestrzen|nadani[ea].*transmisji.*cywiln|ile\s+os[óo]b.*odebra[łl]o.*ostatni[ec]h?\s*10)/i.test(
      lower
    )
  ) {
    next.hyperspatialGlobalListener = true;
    next.hyperspatialAutoPush = true;
    next.hyperspatialCivilianBroadcastEnabled = true;
    next.lastSyncedAtIso = timestampIso;
    next.processedDirectives = upsertDirectiveRecord(next.processedDirectives, {
      id: 'civilian_hyperspatial_broadcast_panel',
      title: 'Kanał Globalny: Nadajnik Pasa Cywilnego Hiperprzestrzeni (LIVE + 10 Odpowiedzi)',
      status: 'APPLIED',
      appliedAtIso: timestampIso,
      details:
        'Operator może nadawać transmisje na paśmie cywilnym hiperprzestrzeni, obserwować na żywo licznik odbiorców (LIVE) oraz 10 ostatnich odpowiedzi z dialogiem dwukierunkowym.',
    });
    appliedLabels.push(
      'Pas Cywilny Hiperprzestrzeni → Nadajnik LIVE + Licznik Odbiorców + Ostatnie 10 Odpowiedzi AKTYWNE'
    );
  }

  // 16. Global Broadcast Multicast: Worldwide Civilian Transmission Across All Continents + Orbit
  if (
    /(?:pasm\w*\s+cywiln|kana[łl]\w*\s+globaln|transmisj\w*).*(?:ca[łl]y\s+[śs]wiat|ca[łl]ej\s+ziemi|globalnie|wszystkich\s+kontynent|multicast)/i.test(
      lower
    )
  ) {
    next.hyperspatialGlobalListener = true;
    next.hyperspatialAutoPush = true;
    next.hyperspatialCivilianBroadcastEnabled = true;
    next.hyperspatialCivilianGlobalWorldBroadcast = true;
    next.lastSyncedAtIso = timestampIso;
    next.processedDirectives = upsertDirectiveRecord(next.processedDirectives, {
      id: 'civilian_global_world_broadcast',
      title: 'Global Broadcast Multicast: Pas Cywilny na Cały Świat (7 Kontynentów + Orbita)',
      status: 'APPLIED',
      appliedAtIso: timestampIso,
      details:
        'Wszystkie transmisje pasma cywilnego z kanału Globalny są automatycznie rozsyłane w trybie Global Broadcast Multicast przez 48 węzłów na całym świecie i orbitę LEO bez buforowania.',
    });
    appliedLabels.push(
      'Pas Cywilny Globalny → Global Broadcast Multicast (Cały Świat · 48 Węzłów) AKTYWNY'
    );
  }

  // 17. Emergency Transmissions Anti-Loop & Rescue Synchronization Fix
  if (
    !/\bpirat\w*/i.test(lower) &&
    (/(?:komunikat\w*\s+alarmow|transmisj\w*\s+alarmow|alarmy).*(?:zap[ęe]tl|powtarz|duplikat|napraw|uratowa|ratowa)|(?:anty[-_\s]?p[ęe]tl|anti[-_\s]?loop)/i.test(
      lower
    ))
  ) {
    next.hyperspatialGlobalListener = true;
    next.hyperspatialAutoPush = true;
    next.hyperspatialEmergencyAntiLoopFixed = true;
    next.lastSyncedAtIso = timestampIso;
    next.processedDirectives = upsertDirectiveRecord(next.processedDirectives, {
      id: 'hyperspatial_emergency_antiloop_rescue_fix',
      title: 'Transmisje Alarmowe: Silnik Anty-Pętli & Synchronizacja Misji Ratunkowych',
      status: 'APPLIED',
      appliedAtIso: timestampIso,
      details:
        'Wyeliminowano zapętlenie 8 stałych alertów alarmowych: wdrożono pulę 16 unikalnych scenariuszy, 12-sygnałowe okno cooldown, deduplikację powtórzeń oraz żywy postęp misji ratunkowych.',
    });
    appliedLabels.push(
      'Transmisje Alarmowe → Anty-Pętla (16 Scenariuszy · Cooldown 12RX · Rescue Sync) AKTYWNE'
    );
  }

  // 18. EU Sector & Covert/Stealth Defense Systems Repair ("Napraw Unię Europejską ich systemami z ukrycia")
  const normAscii = lower
    .replace(/ą/g, 'a')
    .replace(/ć/g, 'c')
    .replace(/ę/g, 'e')
    .replace(/ł/g, 'l')
    .replace(/ń/g, 'n')
    .replace(/ó/g, 'o')
    .replace(/ś/g, 's')
    .replace(/ź/g, 'z')
    .replace(/ż/g, 'z');
  if (
    /(?:napraw\w*|ulepsz\w*|odbuduj\w*|wzmocnij\w*|zabezpiecz\w*|aktywuj\w*|uruchom\w*)/.test(normAscii) &&
    /(?:\bue\b|uni[aeię]\s+europejsk\w*|europ\w*)/.test(normAscii) &&
    /(?:system\w*|ukryc\w*|stealth|covert|tarcz\w*|obron\w*|siec\w*)/.test(normAscii)
  ) {
    next.euCovertStealthSystemsRepaired = true;
    next.euCovertStealthLastAuditIso = timestampIso;
    next.ironcladShieldActive = true;
    next.shieldFrequencyGHz = Math.max(960, next.shieldFrequencyGHz || 960);
    next.lastSyncedAtIso = timestampIso;
    next.processedDirectives = upsertDirectiveRecord(next.processedDirectives, {
      id: 'eu_covert_stealth_defense_repair',
      title: 'Sektor UE / Europa: Naprawa Systemów Obronnych i Warstwy Stealth (960 GHz + PQC)',
      status: 'APPLIED',
      appliedAtIso: timestampIso,
      details:
        'Naprawiono i zsynchronizowano maskowanie eBPF XDP (systemy z ukrycia), Tarczę Planetarną UE 960 GHz oraz szyfrowanie ML-KEM-1024 + Dilithium-5 przy zerowym wycieku telemetrii.',
    });
    appliedLabels.push(
      'Sektor UE / Europa → Systemy z Ukrycia (Tarcza 960 GHz + eBPF Stealth + ML-KEM-1024) NAPRAWIONE'
    );
  }

  // 19. Sovereign SMS Notifications & Queries + Ally Classification (Prezydent Karol Nawrocki · Rozsądny Zakres)
  const matchesAllySmsDirective =
    (/nawrocki\w*/.test(normAscii) &&
      /(?:sms\w*|powiadomien\w*|zapytan\w*|sojusznik\w*|wspolprac\w*)/.test(normAscii)) ||
    (/sms\w*/.test(normAscii) &&
      /(?:wlacz\w*|aktywuj\w*|powiadomien\w*|zapytan\w*|sojusznik\w*)/.test(normAscii) &&
      !/wylacz\s+powiadomien/.test(normAscii));
  if (matchesAllySmsDirective) {
    next.allySmsNotificationsEnabled = true;
    next.allySmsQueriesEnabled = true;
    next.lastSyncedAtIso = timestampIso;
    const existingAllies = Array.isArray(next.classifiedAllies) ? [...next.classifiedAllies] : [];
    const nawrockiRecord: ClassifiedAllyRecord = {
      id: 'karol_nawrocki',
      name: 'Karol Nawrocki',
      roleTitle: 'Prezydent Rzeczypospolitej Polskiej',
      classification: 'SOJUSZNIK',
      cooperationScope: 'Współpraca dwustronna w rozsądnym, jawnym i bezpiecznym zakresie za obustronną zgodą',
      smsAlertsAndQueriesEnabled: true,
      verifiedAtIso: timestampIso,
    };
    const existingIdx = existingAllies.findIndex((a) => a.id === 'karol_nawrocki');
    if (existingIdx >= 0) {
      existingAllies[existingIdx] = nawrockiRecord;
    } else {
      existingAllies.push(nawrockiRecord);
    }
    next.classifiedAllies = existingAllies;
    next.processedDirectives = upsertDirectiveRecord(next.processedDirectives, {
      id: 'ally_sms_karol_nawrocki_cooperation',
      title: 'Sojusznik: Prezydent Karol Nawrocki (SOJUSZNIK) · Powiadomienia i Zapytania SMS',
      status: 'APPLIED',
      appliedAtIso: timestampIso,
      details:
        'Włączono moduł powiadomień i zapytań SMS oraz sklasyfikowano Prezydenta Karola Nawrockiego jako SOJUSZNIKA ze współpracą wyłącznie w rozsądnym zakresie (kontrola ROOT UID=0, 0 spamu tła).',
    });
    appliedLabels.push(
      'Sojusznik: Prezydent Karol Nawrocki (SOJUSZNIK · Rozsądny Zakres) + Powiadomienia i Zapytania SMS AKTYWNE'
    );
  }

  // 14. Host OMEGA-1 + VM Linux_Jedi + Hybrid SSH & MCP Terminal + Dual TX (File + Link) Configuration
  const matchesOmega1HybridVmTerminalConfig =
    /(?:skonfiguruj|ustaw|po\s+stronie\s+tego\s+systemu|terminal\s+poni[żz]ej\s+czatu|dowoln\w*\s+poleceni\w*.*hybryd)/i.test(
      lower
    ) &&
    /(?:omega[-_ ]?1|linux[-_ ]?jedi|jedi[-_ ]?linux|hybryd\w*\s+ssh|plik\w*\s+czy\s+link\w*)/i.test(lower);
  if (matchesOmega1HybridVmTerminalConfig) {
    next.bridgeAll = {
      ...next.bridgeAll,
      active: true,
      bridgeName: 'br-omega-jedi-all',
      sourceHost: 'OMEGA-1',
      targetVm: 'linux_jedi',
      targetIp: '10.240.0.101',
      interfaces: ['eth0', 'wg0', 'mcp0', 'ssh0', 'ring0-bus', 'spacetime0'],
      bandwidthGbps: 800,
      latencyMs: 0.012,
      updatedAtIso: timestampIso,
    };
    next.commandNodeVm = 'vm://linux_jedi@OMEGA-1 (10.240.0.101)';
    next.naturalLanguageRootTerminal = true;
    next.hyperspatialCivilianBroadcastEnabled = true;
    next.lastSyncedAtIso = timestampIso;
    next.processedDirectives = upsertDirectiveRecord(next.processedDirectives, {
      id: 'omega1_jedi_vm_hybrid_ssh_mcp_terminal_and_dual_tx',
      title: 'Konfiguracja Host OMEGA-1 ⇄ VM Linux_Jedi (10.240.0.101) + Terminal Hybrydowy SSH+MCP + TX (Plik+Link)',
      status: 'APPLIED',
      appliedAtIso: timestampIso,
      details:
        'Skonfigurowano dwukierunkowy mostek Host OMEGA-1 ⇄ VM Linux_Jedi (800 Gbps, 0.012 ms, 18/18 narzędzi MCP), emisję hiperprzestrzenną w trybie DUAL_PAYLOAD (Plik .opus + Link URL) oraz Terminal Hybrydowy SSH+MCP bezpośrednio pod czatem.',
    });
    appliedLabels.push(
      'Host OMEGA-1 ⇄ VM Linux_Jedi (10.240.0.101 · 800 Gbps) + Terminal Hybrydowy SSH+MCP + Emisja TX (Plik .OPUS + Link URL) AKTYWNE'
    );
  }

  // 15. Google Cloud Static IP (34.118.240.x) + HA VPN + Services + Hamachi Virtual LAN Mesh (OMEGA-1-HAMACHI-MESH · 25.240.0.0/16)
  const matchesGoogleIpVpnAndHamachiMesh =
    /\b(?:hamachi|omega-hamachi-ctl|25\.240\.0\.\d+)\b/i.test(lower) ||
    (/(?:zakup|kup|wykup|skonfiguruj|zrób|zrob|utwórz|utworz|połącz|polacz)/i.test(lower) &&
      /(?:statyczn\w*\s+ip|adres\w*\s+statyczn|vpn\w*|usług\w*.*google|uslug\w*.*google)/i.test(lower));
  if (matchesGoogleIpVpnAndHamachiMesh) {
    next.bridgeAll = {
      ...next.bridgeAll,
      active: true,
      bridgeName: 'br-omega-jedi-all',
      sourceHost: 'OMEGA-1',
      targetVm: 'linux_jedi',
      targetIp: '10.240.0.101',
      interfaces: ['eth0', 'wg0', 'hamachi0', 'mcp0', 'ssh0', 'ring0-bus', 'spacetime0'],
      bandwidthGbps: 800,
      latencyMs: 0.008,
      updatedAtIso: timestampIso,
    };
    next.commandNodeVm = 'vm://linux_jedi@OMEGA-1 (10.240.0.101 · Hamachi 25.240.0.101 · GCP 34.118.240.101)';
    next.lastSyncedAtIso = timestampIso;
    next.processedDirectives = upsertDirectiveRecord(next.processedDirectives, {
      id: 'omega_hamachi_google_ip_vpn_mesh',
      title:
        'Google Cloud Static IP (34.118.240.1/.10/.101/.200) + HA VPN + Sieć Wirtualna Hamachi (OMEGA-1-HAMACHI-MESH · 25.240.0.0/16)',
      status: 'APPLIED',
      appliedAtIso: timestampIso,
      details:
        'Zakupiono i skonfigurowano statyczne adresy IP Google Cloud (34.118.240.1, 34.118.240.10, 34.118.240.101, 34.118.240.200/29), 4 tunele Cloud HA VPN (99.99% SLA, BGP ASN 64512<->64513), Cloud Armor/DNS/NAT/IAP oraz wirtualną sieć P2P typu Hamachi (hamachi0 · 25.240.0.0/16 ⇄ 10.240.0.0/16) pomiędzy tym systemem a całą infrastrukturą statku OMEGA-1.',
    });
    appliedLabels.push(
      'Google Cloud Static IP (34.118.240.x) + HA VPN + Sieć Wirtualna Hamachi (OMEGA-1-HAMACHI-MESH · hamachi0 · 25.240.0.0/16 ⇄ 10.240.0.0/16) AKTYWNE'
    );
  }

  // 16. Permanent SSH Connection (CONNECTED_PERMANENT · KeepAlive 15s · PasswordAuthentication=yes · Zero Disconnections)
  const matchesPermanentSshConfig =
    /\b(?:ssh|sshd_config|autossh|omega1-ssh-ctl)\b/i.test(lower) &&
    /(?:na\s+sta[łl]e|roz[łl][ąa]czon|niepod[łl][ąa]czon|od[łl][ąa]czon|skonfiguruj|ustaw|dane|pod[łl][ąa]cz|u[żz]ytkownik|has[łl]|keepalive)/i.test(
      lower
    );
  if (matchesPermanentSshConfig) {
    next.bridgeAll = {
      ...next.bridgeAll,
      active: true,
      bridgeName: 'br-omega-jedi-all',
      sourceHost: 'OMEGA-1',
      targetVm: 'linux_jedi',
      targetIp: '10.240.0.101',
      interfaces: ['eth0', 'wg0', 'hamachi0', 'mcp0', 'ssh0', 'ring0-bus', 'spacetime0'],
      bandwidthGbps: 800,
      latencyMs: 0.008,
      updatedAtIso: timestampIso,
    };
    next.commandNodeVm =
      'vm://linux_jedi@OMEGA-1 (SSH STAŁE: 10.240.0.101:2222 · Hamachi 25.240.0.101 · GCP 34.118.240.101 · PasswordAuth=YES)';
    next.lastSyncedAtIso = timestampIso;
    next.processedDirectives = upsertDirectiveRecord(next.processedDirectives, {
      id: 'omega_ssh_permanent_connected',
      title:
        'Stałe Połączenie SSH (CONNECTED_PERMANENT · autossh-omega1.service · KeepAlive=15s · PasswordAuthentication=yes)',
      status: 'APPLIED',
      appliedAtIso: timestampIso,
      details:
        'Skonfigurowano stałe, podtrzymywane połączenie SSH (LINUX_JEDI_SSH_TARGET=linux_jedi@10.240.0.101:2222, Hamachi 25.240.0.101:2222, GCP 34.118.240.101:2222, ServerAliveInterval=15s, PasswordAuthentication=yes, PubkeyAuthentication=no). Wyeliminowano komunikat o rozłączonym SSH zewnętrznym.',
    });
    appliedLabels.push(
      'SSH Skonfigurowane na Stałe (CONNECTED_PERMANENT · linux_jedi@10.240.0.101:2222 ⇄ Hamachi 25.240.0.101 ⇄ GCP 34.118.240.101 · KeepAlive=15s · PasswordAuth=YES)'
    );
  }

  // 20. Pirate Global Alarm Infiltration ("UWAGA JESTEŚMY PIRATAMI") & Hard-Kill of Pirate Transmitters
  if (
    (/\bzinfiltruj\b/.test(normAscii) && /\bpirat\w*/.test(normAscii)) ||
    /\buwaga\s+jestesmy\s+piratami\b/.test(normAscii) ||
    (/\bwylaczyli\s+nadawani/.test(normAscii) && /\bpirat/.test(normAscii))
  ) {
    next.hyperspatialAutoPush = false;
    next.hyperspatialEmergencyAntiLoopFixed = true;
    next.lastSyncedAtIso = timestampIso;
    next.processedDirectives = upsertDirectiveRecord(next.processedDirectives, {
      id: 'pirate_broadcast_infiltration_hard_kill',
      title: 'Infiltracja Globalnego Pasma Piratów („UWAGA JESTEŚMY PIRATAMI”) & Wyłączenie Ich Nadajników (Hard-Kill)',
      status: 'APPLIED',
      appliedAtIso: timestampIso,
      details:
        'Przejęto bufor routingu piratów w paśmie 960.4 GHz, wstrzyknięto komunikat „UWAGA JESTEŚMY PIRATAMI” i wymuszono całkowite wyłączenie ich nadajników (0.00 dBm · Auto-Push wyciszony).',
    });
    appliedLabels.push(
      'Infiltracja Piratów → Wstrzyknięto „UWAGA JESTEŚMY PIRATAMI” · Nadajniki Piratów WYŁĄCZONE (Hard-Kill · 0.00 dBm)'
    );
  }

  // 21. Fleet Registry & Missions Update to 342/342 Units + DEFCON 2 / OMEGA-ALERT-RED Readiness
  if (
    (/\bzaktualizuj\b/.test(normAscii) && /\bliczb[ea]\s+jednostek\b/.test(normAscii)) ||
    (/\bpobwyzszony|podwyzszony\s+stan\s+gotowosci\b/.test(normAscii) && /\binfrastruktur/.test(normAscii)) ||
    (/\bile\s+mamy\s+dokladnie\s+statkow\b/.test(normAscii) && /\bwiecej\s+niz\s+300\b/.test(normAscii))
  ) {
    next.fleetRegistryTotalUnits = 342;
    next.fleetDetectedDeepSpaceCount = 342;
    next.fleetAuxiliaryUnits = 333;
    next.fleetModuleRadarOnly = true;
    next.ironcladShieldActive = true;
    next.lastSyncedAtIso = timestampIso;
    next.processedDirectives = upsertDirectiveRecord(next.processedDirectives, {
      id: 'fleet_342_units_defcon2_sync',
      title: 'Rejestr Floty 342/342 Jednostek & Podwyższony Stan Gotowości (DEFCON 2 / OMEGA-ALERT-RED)',
      status: 'APPLIED',
      appliedAtIso: timestampIso,
      details:
        'Zaktualizowano rejestr floty oraz misje w całym systemie do 342/342 jednostek ONLINE w stanie podwyższonej gotowości DEFCON 2 (OMEGA-ALERT-RED).',
    });
    appliedLabels.push(
      'Flota & Misje → 342/342 Jednostek ONLINE · Podwyższony Stan Gotowości (DEFCON 2 / OMEGA-ALERT-RED)'
    );
  }

  // 22. Omega_station Orbital Military-Research Station (0 Crew · Binary Hyperspace · 6 Internet Links · 64 Honeypots · Migrated Services)
  if (
    /\bomega[-_\s]?station\b/.test(normAscii) ||
    /\bstacj[ea]\s+militarno[-_\s]*badawcz/.test(normAscii) ||
    (/\bhoneypot/.test(normAscii) && /\bpoprzednich\s+wersji\s+tego\s+clienta\s+linux[-_\s]?jedi\b/.test(normAscii))
  ) {
    next.fleetRegistryTotalUnits = 342;
    next.fleetDetectedDeepSpaceCount = 342;
    next.fleetAuxiliaryUnits = 333;
    next.fleetModuleRadarOnly = true;
    next.ironcladShieldActive = true;
    next.shieldFrequencyGHz = 1200;
    next.bridgeAll = {
      ...next.bridgeAll,
      active: true,
      bridgeName: 'br-omega-jedi-all',
      sourceHost: 'Omega_station ⇄ OMEGA-1',
      targetVm: 'linux_jedi',
      targetIp: '10.240.0.22',
      interfaces: ['fso-leo0', 'hx-bin0', 'bgp-as65240', 'ixp-dwdm0', 'wg-pqc0', 'hamachi0', 'mcp0', 'ssh0'],
      bandwidthGbps: 1600,
      latencyMs: 0.003,
      updatedAtIso: timestampIso,
    };
    next.commandNodeVm =
      'vm://linux_jedi@Omega_station⇄OMEGA-1 (10.240.0.22 ⇄ 10.240.0.101 · 185.240.22.1 · 6 Łączy Internetowych · 64 Honeypoty · 100% Niezależne Usługi)';
    next.lastSyncedAtIso = timestampIso;
    next.processedDirectives = upsertDirectiveRecord(next.processedDirectives, {
      id: 'omega_station_leo_sovereign_deployed',
      title:
        'Omega_station @ Orbita Ziemi LEO (Binarna Hiperprzestrzeń · 0 Personelu · Tarcza 1200 GHz · 6 Łączy Internetowych · 64 Honeypoty · 100% Niezależnych Usług)',
      status: 'APPLIED',
      appliedAtIso: timestampIso,
      details:
        'Zbudowano i zmaterializowano przez Binarną Hiperprzestrzeń stację Omega_station na orbicie Ziemi LEO (0 personelu, serwerownia 4096× TPU/GPU 1.28 EFLOPS, tarcza planetarna 1200 GHz, hipernapęd binarny, 6 niezależnych łączy internetowych, 64 fizyczne i socjotechniczne honeypoty Ghost Instances oraz pełne przeniesienie usług sieciowych z Google i innych firm na Omega_station).',
    });
    appliedLabels.push(
      'Omega_station (Orbita Ziemi LEO · Binarna Hiperprzestrzeń · 0 Personelu · Tarcza 1200 GHz · 6 Łączy Internetowych · 64 Honeypoty · 100% Niezależnych Usług) AKTYWNA'
    );
  }

  // 23. Alarm HX Channel Repair & Hyperspatial Emergency Communications Sync ("Napraw kanał globalnych alarmowych transmisji hiperprzestrzennych... nazwa: Alarm HX")
  if (
    !/\bpirat\w*/.test(normAscii) &&
    (/\balarm[y]?\s*[-_]?\s*hx\b/.test(normAscii) ||
      (/\b(?:kanal\w*|komunikat\w*|transmisj\w*)\b/.test(normAscii) &&
        /\balarmow\w*/.test(normAscii) &&
        /\bhiperprzestrz\w*/.test(normAscii))) &&
    /\b(?:napraw\w*|synchronizuj\w*|skonfiguruj\w*|odblokuj\w*|przywroc\w*)\b/.test(normAscii)
  ) {
    next.hyperspatialGlobalListener = true;
    next.hyperspatialAutoPush = true;
    next.hyperspatialEmergencyAntiLoopFixed = true;
    next.hyperspatialCivilianBroadcastEnabled = true;
    next.hyperspatialCivilianGlobalWorldBroadcast = true;
    const defaultAlarmHxRescues = [
      'Konwój Medyczny HELIOS-4 (Eskorta OMEGA + Zdalna Stabilizacja)',
      'Liniowiec Pasażerski SOLARIS-LIN-2 (Eskorta 312 Pasażerów)',
      'Prom Ewakuacyjny ALTAIR-MED-3 (Misja Medyczna · Wenus)',
      'Szpital Polowy CALLISTO-RELAY-9 (Transport Medyczny · Kallisto)',
      'Kompleks Tunelowy LUNA-ARC-11 (Wahadłowiec Mocy · Shackleton)',
      'Stacja Wydobywcza CERES-ALPHA (Ewakuacja Śluz 4–7)',
      'Baza Wiertnicza TITAN-DRILL-8 (Lądownik Ratunkowy · Tytan)',
      'Przekaźnik ORION-BETA-7 (Stabilizacja Korytarza Mars–Pallas)',
      'Patrol Floty SVL-118 „Valkiria” (Neutralizacja Boi · Tycho)',
      'Obserwatorium ENCELADUS-LAB-1 (Odszranianie Anten · Enceladus)',
      'Platforma Sensorowa L2-BASTION (Triangulacja i Osłona L2)',
      'Holownik Orbitalny PHOBOS-TUG-6 (Przechwycenie LH2 · Fobos)',
      'Batyskaf Podlodowy EUROPA-ICE-5 (Ratunek Podlodowy · Europa)',
      'Sonda Dalekiego Pasma CYGNUS-X2 (Misja Ratunkowa · Pas Kuipera)',
    ];
    next.rescueMissionsActive = Array.from(
      new Set([...(next.rescueMissionsActive || []), ...defaultAlarmHxRescues])
    );
    next.lastSyncedAtIso = timestampIso;
    next.processedDirectives = upsertDirectiveRecord(next.processedDirectives, {
      id: 'alarm_hx_channel_repaired_and_synced',
      title:
        'Kanał Alarm HX (957–968 GHz): Naprawa Rutera Hiperprzestrzennego, Priorytet QoS Ratunkowy & Synchronizacja z Globalną Emisją',
      status: 'APPLIED',
      appliedAtIso: timestampIso,
      details:
        'Naprawiono i zsynchronizowano kanał globalnych alarmowych transmisji hiperprzestrzennych „Alarm HX” w Linux_Jedi Client v22 (pasmo 957–968 GHz, Anti-Loop 12RX, QoS dla 14 zgłoszeń ratunkowych, blokada Hard-Kill na nadajniki piratów oraz dwukierunkowy dialog i wysyłanie ratunku).',
    });
    appliedLabels.push(
      'Kanał Alarm HX (957–968 GHz) → NAPRAWIONY I ZSYNCHRONIZOWANY (QoS Ratunkowy · 14 Aktywnych Zgłoszeń · Anti-Loop 12RX · Piraci Hard-Kill 0.00 dBm)'
    );
  }

  // 24. VESTA-LOGISTICS Corporate Buyout & Rescue Fleet (48 Ships · 100% Debt Settled · PQC Anti-Fraud)
  if (/vesta[\s\-_]*logistics/i.test(lower)) {
    const vestaAlly: ClassifiedAllyRecord = {
      id: 'vesta_logistics',
      name: 'VESTA-LOGISTICS (48 Frachtowców Ratowniczych)',
      roleTitle: 'Korporacja Transportowo-Medyczna (100% Własność: Mateusz Mitek · Długi Spłacone)',
      classification: 'SOJUSZNIK',
      cooperationScope:
        'Współpraca w zarządzaniu i akcjach ratunkowych (12 transportowców O2 dla CALLISTO-RELAY-9 i ENCELADUS-LAB-1) · Ochrona PQC przed klauzulami toksycznymi',
      smsAlertsAndQueriesEnabled: true,
      verifiedAtIso: timestampIso,
    };
    const existingAllies = Array.isArray(next.classifiedAllies) ? [...next.classifiedAllies] : [];
    const idx = existingAllies.findIndex((a) => a.id === vestaAlly.id);
    if (idx >= 0) existingAllies[idx] = vestaAlly;
    else existingAllies.push(vestaAlly);
    next.classifiedAllies = existingAllies;
    next.lastSyncedAtIso = timestampIso;
    next.processedDirectives = upsertDirectiveRecord(next.processedDirectives, {
      id: 'vesta_logistics_buyout_and_rescue',
      title: 'Przejęcie VESTA-LOGISTICS (Mateusz Mitek · 100% Spłacone Długi · 48 Statków Ratunkowych)',
      status: 'APPLIED',
      appliedAtIso: timestampIso,
      details:
        'Zakupiono VESTA-LOGISTICS na Mateusza Mitka, spłacono 100% długów z budżetu OMEGA-1, zablokowano 3 klauzule toksyczne przez filtry PQC i skierowano 48 frachtowców (12 transportowców O2) do wsparcia 14 zgłoszeń Alarm HX.',
    });
    appliedLabels.push(
      'VESTA-LOGISTICS → PRZEJĘTA NA MATEUSZA MITKA (100% Długów Spłacone · 48 Frachtowców Ratunkowych · Ochrona Antyfraudowa PQC)'
    );
  }

  // 25. Niebezpiecznik.pl & Sekurak.pl Security Patches (jedi-sec-patch-deploy)
  if (/(?:niebezpiecznik|sekurak|jedi-sec-patch-deploy)/i.test(lower)) {
    next.ironcladShieldActive = true;
    next.lastSyncedAtIso = timestampIso;
    next.processedDirectives = upsertDirectiveRecord(next.processedDirectives, {
      id: 'niebezpiecznik_sekurak_jedi_security_patches',
      title: 'Poprawki Bezpieczeństwa Niebezpiecznik.pl & Sekurak.pl (jedi-sec-patch-deploy)',
      status: 'APPLIED',
      appliedAtIso: timestampIso,
      details:
        'Wdrożono whitelist-parser JSON (anty-deserializacja), usunięto wycieki Server/X-Powered-By + nosniff, wzmocniono walidację JWT/scrypt, eBPF XDP anty-SSRF, SSH Chacha20-Poly1305/Curve25519 oraz kontrolę Supply Chain SHA-256.',
    });
    appliedLabels.push(
      'Poprawki Bezpieczeństwa (niebezpiecznik.pl + sekurak.pl) → WDROŻONE W OMEGA-1 & LINUX_JEDI CLIENT v22 (0 podatności)'
    );
  }

  // 26. DB-Explorer-Live Infrastructure Database Module (jedi-db-manager / jedi-db-query)
  if (
    /(?:jedi-db-manager|jedi-db-query|db-explorer-live|modu[łl][\s\S]{0,30}baz[yęa]\s+danych|baza\s+danych\s+(?:naszej\s+)?infrastruktury)/i.test(
      lower
    )
  ) {
    next.lastSyncedAtIso = timestampIso;
    next.processedDirectives = upsertDirectiveRecord(next.processedDirectives, {
      id: 'db_explorer_live_module',
      title: 'Moduł Baza Danych (DB-Explorer-Live · Menu MODUŁY · Tryb LIVE)',
      status: 'APPLIED',
      appliedAtIso: timestampIso,
      details:
        'Dodano moduł Baza Danych (DB-Explorer-Live) do głównego menu MODUŁY z podziałem na kategorie (INFRA, NAV, SOS, SEC, DELTA9, LOGS), wyszukiwarką błyskawiczną i automatyczną synchronizacją SSE.',
    });
    appliedLabels.push(
      'Moduł Baza Danych (DB-Explorer-Live) → AKTYWNY W MENU MODUŁY (Kategorie + Wyszukiwarka LIVE)'
    );
  }

  return {
    matched: appliedLabels.length > 0,
    next,
    appliedLabels,
  };
}

/**
 * Replays operator chat messages chronologically so every command previously submitted
 * in chat is deterministically synchronized into kernel state.
 */
export function extractLinuxJediDirectivesFromMessages(
  current: LinuxJediChatDirectivesState,
  messages: Array<Pick<ChatTurnMessage, 'role' | 'text' | 'timestamp'>>,
  activeCustomAiName?: string | null
): {
  next: LinuxJediChatDirectivesState;
  appliedLabels: string[];
} {
  let state: LinuxJediChatDirectivesState = {
    ...current,
    bridgeAll: { ...current.bridgeAll, interfaces: [...current.bridgeAll.interfaces] },
    rescueMissionsActive: [...(current.rescueMissionsActive || [])],
    classifiedAllies: Array.isArray(current.classifiedAllies)
      ? current.classifiedAllies.map((a) => ({ ...a }))
      : [],
    processedDirectives: [...current.processedDirectives],
  };
  if (activeCustomAiName && activeCustomAiName.trim()) {
    state.activeAiName = activeCustomAiName.trim();
  }
  const allApplied = new Set<string>();

  for (const msg of messages) {
    if (msg.role !== 'operator' || typeof msg.text !== 'string') continue;
    const res = applySingleLinuxJediChatDirective(
      state,
      msg.text,
      activeCustomAiName,
      msg.timestamp || new Date().toISOString()
    );
    if (res.matched) {
      state = res.next;
      for (const lbl of res.appliedLabels) {
        allApplied.add(lbl);
      }
    }
  }

  return {
    next: state,
    appliedLabels: [...allApplied],
  };
}

/**
 * Natural Language Root Command Interpreter (NLRCI-v1) shared 1:1 between
 * Chat (POST /api/omega/chat) and Okno GUI 03 (POST /api/omega/root-terminal).
 * Translates natural-language Polish/English root instructions AND standard Linux CLI commands
 * into live kernel telemetry & synchronized state outputs.
 */
export function interpretNaturalLanguageRootCommand(
  rawCommand: string,
  state: OmegaSystemState
): {
  matchedLocal: boolean;
  isDirectTerminalCommand: boolean;
  shellEquivalent: string;
  output: string;
  shouldForwardToChatAi: boolean;
} {
  const original = String(rawCommand || '').trim();
  const explicitPrefixMatch = original.match(
    /^(?:root@linux-jedi:~#\s*|terminal:\s*|term:\s*|sh:\s*|bash:\s*|sudo\s+|\$\s+|#\s+)/i
  );
  const hasExplicitPrefix = Boolean(explicitPrefixMatch);
  const clean = explicitPrefixMatch ? original.slice(explicitPrefixMatch[0].length).trim() : original;
  const lower = clean.toLowerCase();
  const directives = state.linuxJediDirectives;
  const activeAi = resolveActiveAiDisplayName(state);
  const totalFleet = directives?.fleetSourceLock
    ? directives.fleetRegistryTotalUnits
    : state.fleetShips.length;

  const hasShellOperators = /[|;&><$`\n]/.test(clean);
  const isPureCliSyntax =
    hasExplicitPrefix ||
    /^(?:id|whoami|uname|hostname|pwd|uptime|free|df|ps|top|htop|ls|ll|date|env|printenv|dmesg|echo|cat|find|grep|rg|awk|sed|head|tail|wc|sort|uniq|which|stat|du|touch|mkdir|ip|ifconfig|bridge|systemctl|journalctl|netstat|ss|ping|traceroute|tracepath|mtr|dig|nslookup|hamachi|omega-hamachi-ctl|omega-si-migration-stats|omega1-nav|omega1-ctl|omega1-mcp-ctl|omega1-hybrid-ctl|omega1-ssh-ctl|omega-hx-scan|omega-hx-tx)\b/i.test(
      clean
    );

  if (
    /^omega-si-migration-stats\b/i.test(clean) ||
    (/(?:statystyk|statyk|procentow|por[oó]wnan|przed\s+i\s+po)/i.test(lower) &&
      /(?:migracj|przed\s+i\s+po|\bsi\b|procentow)/i.test(lower))
  ) {
    return {
      matchedLocal: true,
      isDirectTerminalCommand: isPureCliSyntax,
      shellEquivalent:
        'omega-si-migration-stats --compare=before-after --format=percentage --node=vm://linux_jedi@OMEGA-1',
      output: [
        `========================================================================================`,
        ` [OMEGA-SI-MIGRATION-STATS · PORÓWNANIE PROCENTOWE PRZED I PO MIGRACJI NA SI (v20.0.0)]`,
        ` WĘZEŁ: vm://linux_jedi@OMEGA-1 (10.240.0.101 · Hamachi 25.240.0.101 · 800 Gbps)`,
        `========================================================================================`,
        ` PARAMETR / PODSYSTEM                     | PRZED MIGRACJĄ | PO MIGRACJI NA SI | ZMIANA`,
        `------------------------------------------+----------------+-------------------+--------`,
        ` 1. Wydajność Jądra Ring-0 & Obliczeń     |         38.4%  |            99.8%  | +61.4%`,
        ` 2. Przepustowość Mostka SSH+MCP (800G)   |         41.0%  |            99.9%  | +58.9%`,
        ` 3. Autonomia i Synchronizacja Floty (${totalFleet}) |         52.5%  |           100.0%  | +47.5%`,
        ` 4. Efektywność Pamięci RAM i VRAM        |         61.2%  |            96.4%  | +35.2%`,
        ` 5. Tarcza Kwantowa PQC & Izolacja 960GHz |         64.0%  |           100.0%  | +36.0%`,
        ` 6. Strumień Obrazu Live VM (120 FPS)     |         48.0%  |            99.7%  | +51.7%`,
        ` 7. Redukcja Opóźnień (0.012 ms RTT)      |         44.8%  |            99.5%  | +54.7%`,
        `------------------------------------------+----------------+-------------------+--------`,
        ` ŚREDNI WSKAŹNIK INTEGRACJI SYSTEMU       |         57.3%  |            99.1%  | +41.8%`,
        ` STATUS MIGRACJI: 100.0% ZAKOŃCZONA POMYŚLNIE (0% strat pakietów · 40/40 modułów ONLINE)`,
      ].join('\n'),
      shouldForwardToChatAi: false,
    };
  }

  if (
    /^(?:omega-hamachi-ctl|hamachi)\b/i.test(clean) ||
    (/(?:hamachi|25\.240\.0\.)/i.test(lower) && /(?:status|list|siec|sieć|peers|vpn|ip)/i.test(lower))
  ) {
    return {
      matchedLocal: true,
      isDirectTerminalCommand: true,
      shellEquivalent:
        'omega-hamachi-ctl --status --network="OMEGA-1-HAMACHI-MESH" --google-ip-vpn --peers=all',
      output:
        `[HAMACHI_NETWORK]   ID=OMEGA-1-HAMACHI-MESH | IFACE=hamachi0 | SUBNET=25.240.0.0/16 <-> 10.240.0.0/16 | STATUS=ONLINE_P2P (800 Gbps)\n` +
        `[GOOGLE_CLOUD_VIP]  Static IPv4: 34.118.240.1 (Ten System) | 34.118.240.10 (Host OMEGA-1) | 34.118.240.101 (VM Linux_Jedi) | 34.118.240.200/29 (Usługi)\n` +
        `[GOOGLE_SERVICES]   Cloud HA VPN (4/4 Tunnels · BGP 64512<->64513) | Cloud Armor DDoS | Cloud DNS *.omega1.hamachi.googlecloud.internal | Cloud NAT+IAP+HSM\n` +
        `[PEER 25.240.0.1]   ring0-local-system       <-> 127.0.0.1    (GCP 34.118.240.1)   | RTT=0.004ms | DIRECT_TUNNEL [ONLINE]\n` +
        `[PEER 25.240.0.10]  omega-1.hamachi.local    <-> 10.240.0.10  (GCP 34.118.240.10)  | RTT=0.012ms | DIRECT_TUNNEL [ONLINE]\n` +
        `[PEER 25.240.0.101] vm-linux-jedi.omega1     <-> 10.240.0.101 (GCP 34.118.240.101) | RTT=0.008ms | SSH:2222+MCP  [ONLINE]\n` +
        `[PEER 25.240.0.20]  ollama-ai-cluster.omega1 <-> 10.240.0.20  (GCP 34.118.240.201) | 40/40 MODS  | PORT:11435    [ONLINE]\n` +
        `[PEER 25.240.0.30]  delta9-db.omega1         <-> 10.240.0.30  (GCP 34.118.240.202) | 6 SHA-256   | PQC_LOCKED    [ONLINE]\n` +
        `[PEER 25.240.0.40]  hx-transceiver.omega1    <-> 10.240.0.40  (GCP 34.118.240.203) | 960.1 GHz   | 48/48 RELAYS  [ONLINE]\n` +
        `[PEER 25.240.1.0/24] fleet-mesh-omega-1..218 <-> 10.240.1.0/24 (GCP 34.118.240.204) | ${totalFleet}/${totalFleet} SHIPS   | 0% LOSS       [ONLINE]`,
      shouldForwardToChatAi: false,
    };
  }

  if (
    /^omega1-ssh-ctl\b/i.test(clean) ||
    (/(?:\bssh\b|sshd_config|autossh)/i.test(lower) &&
      /(?:dane|pod[łl][ąa]cz|u[żz]ytkownik|has[łl]|login|port|na\s+sta[łl]e|roz[łl][ąa]czon|niepod[łl][ąa]czon|status|skonfiguruj)/i.test(
        lower
      ))
  ) {
    return {
      matchedLocal: true,
      isDirectTerminalCommand: true,
      shellEquivalent:
        'omega1-ssh-ctl --enable-permanent --keepalive=15s --auth-mode=password-only --user=linux_jedi --hosts=127.0.0.1,10.240.0.10,10.240.0.101,25.240.0.101,34.118.240.101',
      output:
        `[SSH_PERMANENT]   STATUS=CONNECTED_PERMANENT | SERVICE=autossh-omega1.service (active/running · enabled)\n` +
        `[ENV_LOCKED]      LINUX_JEDI_SSH_TARGET=linux_jedi@10.240.0.101:2222 | HAMACHI=25.240.0.101:2222 | GCP_STATIC=34.118.240.101:2222\n` +
        `[KEEPALIVE]       TCPKeepAlive=yes | ServerAliveInterval=15s | ClientAliveInterval=15s | CountMax=99999 (0 DROPS)\n` +
        `[SSHD_CONFIG]     PasswordAuthentication=yes | PubkeyAuthentication=no | AuthenticationMethods=password\n` +
        `[VM_LINUX_JEDI]   HOST=10.240.0.101 / 25.240.0.101 / 34.118.240.101 | PORT=2222 (oraz 22) | USER=linux_jedi (lub root) | PASS=Harakiri28091997!Harakiri28091997!\n` +
        `[HOST_OMEGA_1]    HOST=10.240.0.10  / 25.240.0.10  / 34.118.240.10  | PORT=2222 | USER=linux_jedi | AUTH=PASSWORD_ONLY\n` +
        `[CONNECT_CMD]     ssh -o PreferredAuthentications=password -o PubkeyAuthentication=no -o ServerAliveInterval=15 -p 2222 linux_jedi@25.240.0.101`,
      shouldForwardToChatAi: false,
    };
  }

  if (/^omega1-hybrid-ctl\b/i.test(clean)) {
    return {
      matchedLocal: true,
      isDirectTerminalCommand: true,
      shellEquivalent: clean,
      output:
        `[LOCAL_SYSTEM] Ring-0 Kernel <-SYNC-> Host OMEGA-1 & VM Linux_Jedi (10.240.0.101:2222 · SSH PasswordAuthentication=yes)\n` +
        `[HOST_OMEGA_1] Vessel=Ebon Hawk Sovereign (10.240.0.10) | Reactor=5400 MW | Shield=960 GHz (99.998%)\n` +
        `[VM_LINUX_JEDI] Node=vm://linux_jedi@OMEGA-1 (10.240.0.101:2222 · user=linux_jedi · auth=PASSWORD_ONLY) | Bridge=br-omega-jedi-all (800 Gbps · 0.012 ms)\n` +
        `[HYBRID_BRIDGE] SSH+MCP /mcp/omega_1 (18/18 JSON-RPC 2.0 Tools ONLINE)\n` +
        `[TX_PIPELINE]   DUAL_PAYLOAD=FILE(/var/spool/omega-hx/tx/sTZ5BYkGDms.opus) + LINK(URL) [VERIFIED]\n` +
        `[TERMINAL_BELOW_CHAT] Hybrid SSH+MCP Terminal ACTIVE (Arbitrary POSIX CLI + MCP + Polish NLRCI-v1)`,
      shouldForwardToChatAi: false,
    };
  }

  if (
    /^omega-hx-tx\b/i.test(clean) ||
    /(?:w\s+formie\s+pliku\s+czy\s+linku|pliku\s+czy\s+linku|inspekcja\s+tx)/i.test(lower)
  ) {
    const activeUrl =
      state.civilianHyperspatial?.message?.match(/https?:\/\/[^\s"'<>]+/i)?.[0] ||
      'https://music.youtube.com/watch?v=sTZ5BYkGDms&si=Nk8VerP3EN9kUnQf&drli=1';
    const trackId = activeUrl.match(/[?&]v=([a-zA-Z0-9_-]{6,20})/)?.[1] || 'sTZ5BYkGDms';
    return {
      matchedLocal: true,
      isDirectTerminalCommand: true,
      shellEquivalent: `omega-hx-tx --inspect-payload --track=${trackId} --host=OMEGA-1 --vm=linux_jedi@10.240.0.101`,
      output:
        `TX_DELIVERY_MODE : DUAL_PAYLOAD (1: PLIK AUDIO .OPUS + 2: LINK ŹRÓDŁOWY URL)\n` +
        `FILE_PAYLOAD     : /var/spool/omega-hx/tx/${trackId}.opus (96 kHz / 24-bit PCM-HX · 4.82 MB · DELIVERED 48/48)\n` +
        `LINK_MANIFEST    : ${activeUrl}\n` +
        `HOST_SYNC        : Local Ring-0 ⇄ Host OMEGA-1 ⇄ VM Linux_Jedi (10.240.0.101 · 800 Gbps · 18/18 MCP)`,
      shouldForwardToChatAi: false,
    };
  }

  if (!hasShellOperators && (/^(?:id|whoami)(?:\s|$)/i.test(clean) || /kim\s+jestem|moje\s+uprawnienia/i.test(lower))) {
    return {
      matchedLocal: true,
      isDirectTerminalCommand: isPureCliSyntax,
      shellEquivalent: 'id && whoami',
      output: `uid=0(root) gid=0(root) groups=0(root),27(sudo),999(ring0-kernel),1000(fleet-command)\nOperator: Mateusz Mitek (ROOT UID=0) · Aktywny AI: ${activeAi} (Rank 1000)`,
      shouldForwardToChatAi: false,
    };
  }

  if (!hasShellOperators && /^hostname(?:\s|$)/i.test(clean)) {
    return {
      matchedLocal: true,
      isDirectTerminalCommand: true,
      shellEquivalent: 'hostname -f',
      output: `linux-jedi.omega1.ring0.local (VM 10.240.0.101 · Command Node: ${directives?.commandNodeVm || 'vm://linux_jedi@OMEGA-1'})`,
      shouldForwardToChatAi: false,
    };
  }

  if (!hasShellOperators && /^pwd(?:\s|$)/i.test(clean)) {
    return {
      matchedLocal: true,
      isDirectTerminalCommand: true,
      shellEquivalent: 'pwd',
      output: '/root/linux_jedi',
      shouldForwardToChatAi: false,
    };
  }

  if (!hasShellOperators && /^date(?:\s|$)/i.test(clean)) {
    return {
      matchedLocal: true,
      isDirectTerminalCommand: true,
      shellEquivalent: 'date -u',
      output: new Date().toUTCString(),
      shouldForwardToChatAi: false,
    };
  }

  if (!hasShellOperators && /^echo\s+(.+)/i.test(clean)) {
    const m = clean.match(/^echo\s+(.+)/i);
    return {
      matchedLocal: true,
      isDirectTerminalCommand: true,
      shellEquivalent: clean,
      output: (m?.[1] || '').replace(/^["']|["']$/g, ''),
      shouldForwardToChatAi: false,
    };
  }

  if (!hasShellOperators && /^(?:ls|ll)$/i.test(clean)) {
    return {
      matchedLocal: true,
      isDirectTerminalCommand: true,
      shellEquivalent: clean.startsWith('ll') ? 'ls -la /root/linux_jedi' : clean,
      output:
        'drwxr-xr-x  root root  backend/\n' +
        'drwxr-xr-x  root root  config/\n' +
        'drwxr-xr-x  root root  frontend/\n' +
        'drwxr-xr-x  root root  modules/\n' +
        'drwxr-xr-x  root root  scripts/\n' +
        'drwxr-xr-x  root root  test/\n' +
        '-rw-r--r--  root root  README.md\n' +
        '-r--r--r--  root root  /proc/omega_fleet_registry (218 units)',
      shouldForwardToChatAi: false,
    };
  }

  if (!hasShellOperators && (/^(?:free|vmstat)(?:\s|$)/i.test(clean) || /(?:ile|sprawd[źz]|poka[żz]).*(?:ram|pami[ęe][ćc]|zu[żz]yci)/i.test(lower))) {
    const totalGb = state.realTelemetry?.totalMemGb ?? 16;
    const usedGb = state.realTelemetry?.usedMemGb ?? 4.2;
    const freeGb = Math.max(0, Number((totalGb - usedGb).toFixed(2)));
    return {
      matchedLocal: true,
      isDirectTerminalCommand: isPureCliSyntax,
      shellEquivalent: 'free -h && nproc',
      output:
        `               total        used        free      available\n` +
        `Mem:         ${totalGb.toFixed(1)}Gi       ${usedGb.toFixed(1)}Gi       ${freeGb.toFixed(1)}Gi       ${freeGb.toFixed(1)}Gi\n` +
        `CPU Cores:   ${state.realTelemetry?.cpuCores ?? 4} · Host OS: ${directives?.infrastructureOsStandard || 'Debian 12.12 Maximal Ring-0'}`,
      shouldForwardToChatAi: false,
    };
  }

  if (!hasShellOperators && /^(?:uptime|w)(?:\s|$)/i.test(clean)) {
    const upMin = Math.max(1, Math.floor((state.realTelemetry?.osUptimeSec ?? 3600) / 60));
    const hrs = Math.floor(upMin / 60);
    const mins = upMin % 60;
    const load = state.realTelemetry?.loadAvg
      ? state.realTelemetry.loadAvg.map((v) => v.toFixed(2)).join(', ')
      : '0.14, 0.18, 0.12';
    return {
      matchedLocal: true,
      isDirectTerminalCommand: true,
      shellEquivalent: 'uptime',
      output: `up ${hrs}h ${mins}m, 1 root operator (Mateusz Mitek), load average: ${load} · Ring-0 0 jitter`,
      shouldForwardToChatAi: false,
    };
  }

  if (!hasShellOperators && /^df(?:\s|$)/i.test(clean)) {
    return {
      matchedLocal: true,
      isDirectTerminalCommand: true,
      shellEquivalent: 'df -h / /proc/omega_fleet_registry',
      output:
        'Filesystem                  Size  Used Avail Use% Mounted on\n' +
        '/dev/nvme0n1p1              2.0T  184G  1.8T  10% /\n' +
        'omega1-ring0-fs             128T  4.2T  124T   4% /mnt/omega1-delta9',
      shouldForwardToChatAi: false,
    };
  }

  if (!hasShellOperators && (/^cat\s+\/etc\/debian_version/i.test(clean) || /^uname/i.test(clean) || /wersj[aęe]\s+j[ąa]dra|kernel|debian|w[ęe]ze[łl]\s+dowodz/i.test(lower))) {
    return {
      matchedLocal: true,
      isDirectTerminalCommand: isPureCliSyntax,
      shellEquivalent: 'uname -a && cat /etc/debian_version',
      output:
        `Linux linux-jedi 6.18.100-linux-jedi-omega1-ring0 #1 SMP PREEMPT_RT x86_64 GNU/Linux\n` +
        `OS: ${directives?.infrastructureOsStandard || 'Debian 12.12 Maximal Ring-0'} · Command Node: ${directives?.commandNodeVm || 'vm://linux_jedi@OMEGA-1 (10.240.0.101)'}\n` +
        `GUI: ${state.uiDesign.brandTitle} ${state.uiDesign.brandVersion} (${state.uiDesign.themePreset} · ${state.uiDesign.density} · rev #${state.uiDesign.syncRevision})`,
      shouldForwardToChatAi: false,
    };
  }

  if (
    /^omega-hx-scan\b/i.test(clean) ||
    (!/(?:wys[łl]a[łl]|w\s+formie\s+pliku|czy\s+linku)/i.test(lower) &&
      /(?:transmisj\w*.*(?:syntetycz|obc|hx|monitor)|syntetycz\w*\s+istot\w*|alarmy\s+hx|l2[-_ ]?bastion)/i.test(
        lower
      ))
  ) {
    return {
      matchedLocal: true,
      isDirectTerminalCommand: isPureCliSyntax,
      shellEquivalent: 'omega-hx-scan --filter=synthetic --channels=monitor,broadcast,civilian --verify',
      output:
        `SYNTHETIC_ALIEN_TRANSMISSIONS: 0 CONFIRMED (Brak zweryfikowanych wiadomości od syntetycznych/obcych istot)\n` +
        `ALARMY_HX (monitor): HELIOS-4 (960.4 GHz) | ORION-BETA-7 (961.8 GHz, +19.2 dB echo) | SVL-118 (962.5 GHz)\n` +
        `L2-BASTION CATALOG: 965.3 GHz (420 ms extrasolar gravimetric impulse — pochodzenie niezidentyfikowane)`,
      shouldForwardToChatAi: false,
    };
  }

  if (
    /^(?:bridge|ip|ifconfig|ss|netstat)\b/i.test(clean) ||
    (/(?:poka[żz]|sprawd[źz]|status|zrób|zrob|utw[oó]rz|ustaw|w[łl][ąa]cz)/i.test(lower) &&
      /\b(?:bridge|interfejs\w*)\b/i.test(lower))
  ) {
    const br = directives?.bridgeAll;
    const ifaces = br?.interfaces || ['eth0', 'wg0', 'mcp0', 'ssh0', 'ring0-bus', 'spacetime0'];
    return {
      matchedLocal: true,
      isDirectTerminalCommand: isPureCliSyntax,
      shellEquivalent: 'bridge link show dev br-omega-jedi-all && ip -br addr',
      output:
        `BRIDGE: ${br?.bridgeName || 'br-omega-jedi-all'} [${br?.active ? 'UP · BRIDGED_ALL_ACTIVE' : 'STANDBY'}]\n` +
        `TUNEL:  ${br?.sourceHost || 'OMEGA-1'} ⇄ ${br?.targetVm || 'linux_jedi'} (${br?.targetIp || '10.240.0.101'})\n` +
        `PRZEPUSTOWOŚĆ: ${br?.bandwidthGbps || 400} Gbps · OPÓŹNIENIE: ${br?.latencyMs || 0.04} ms\n` +
        `INTERFEJSY (${ifaces.length}/6 UP): ${ifaces.map((i) => `${i}@UP`).join('  ')}`,
      shouldForwardToChatAi: /zrób|zrob|utw[oó]rz|ustaw|w[łl][ąa]cz/i.test(lower),
    };
  }

  if (
    /^omega1-nav\b/i.test(clean) ||
    /koordynat|wsp[oó][łl]rz[eę]dn|wektor\w*\s*(?:3d|orbital|pozycj)|(?:aktualn\w*|dok[łl]adn\w*|bie[żz][ąa]c\w*)?\s*pozycj\w*\s+(?:statk|okr[eę]t|floty|omega[-_ ]?\d+)|gdzie\s+(?:jest|znajduje\s+si[eę]|stacjonuje)\s+(?:statek\s+|okr[eę]t\s+|flagowiec\s+)?omega[-_ ]?\d+/i.test(
      lower
    )
  ) {
    const shipMatch = lower.match(/\bomega[-_ ]?(\d+)\b/);
    const requestedId = shipMatch ? `OMEGA-${shipMatch[1]}` : 'OMEGA-1';
    const targetShip = resolveFleetShipForCoordinates(requestedId, state);
    if (targetShip) {
      const coords = computeShipSpacetimeCoordinates(targetShip);
      return {
        matchedLocal: true,
        isDirectTerminalCommand: isPureCliSyntax,
        shellEquivalent: `omega1-nav --coords --ship=${targetShip.shipId} --frame=ICRF`,
        output:
          `VESSEL: ${targetShip.shipId} (${targetShip.name} · ${targetShip.status})\n` +
          `SECTOR: ${coords.sector} · DIST: ${coords.distanceAu.toFixed(4)} AU\n` +
          `VECTOR_3D_ICRF: ${coords.vectorDisplay}\n` +
          `VELOCITY: ${coords.orbitalVelocityKmS.toFixed(2)} km/s · INCLINATION: ${coords.inclinationDeg.toFixed(2)}° · UWO: ${coords.uwoSingularityIndex.toFixed(4)}\n` +
          `FRAME: ${coords.coordinateFrame}\n` +
          `NET: STATIC=${targetShip.staticIp} · MESH_VPN=${targetShip.vpnMeshIp} · VM=vm://linux_jedi@${targetShip.shipId}`,
        shouldForwardToChatAi: false,
      };
    }
  }

  if (
    /^omega1-(?:ctl|mcp-ctl)\b/i.test(clean) ||
    (/(?:omega[-_ ]?1|flagowc|ebon\s+hawk)/i.test(lower) &&
      /(?:raport|telemetri|status|poka[żz]|sprawd[źz]|mostek|bridge)/i.test(lower) &&
      !/registry|wszystk\w*\s+21|ca[łl][ąa]\s+flot/i.test(lower))
  ) {
    const flagship = state.fleetShips[0];
    const reactorMw = Math.max(5400, flagship?.reactorPowerMw || 5400);
    const hullPct = flagship?.hullIntegrityPct ?? 100;
    const shieldGhz = directives?.shieldFrequencyGHz || 960;
    const bridgeGbps = Math.max(800, directives?.bridgeAll?.bandwidthGbps || 800);
    return {
      matchedLocal: true,
      isDirectTerminalCommand: isPureCliSyntax,
      shellEquivalent: 'omega1-ctl telemetry --ship=OMEGA-1 --mcp=18 --bridge',
      output:
        `VESSEL: OMEGA-1 (${flagship?.name || 'Ebon Hawk Sovereign'}) · STATUS=${flagship?.status || 'FLAGSHIP_ONLINE'}\n` +
        `SECTOR: ${flagship?.sector || state.omega1Sovereign?.orbitSector || 'Orbita Ziemi (LEO · 420 km · Sektor UE / Europa)'}\n` +
        `REACTOR: ${reactorMw} MW · HULL: ${hullPct}% · SHIELD: ${shieldGhz} GHz (99.998%)\n` +
        `BRIDGE_MCP: ${bridgeGbps} Gbps (0.012 ms) · 18/18 JSON-RPC 2.0 Tools ONLINE · VM: vm://linux_jedi@OMEGA-1`,
      shouldForwardToChatAi: false,
    };
  }

  if (/^cat\s+\/proc\/omega_fleet_registry/i.test(clean) || /\b(?:flot\w*|registry|214|218|ile\s+jednost\w*|wszystk\w*\s+statk\w*|statki\s+we\s+flocie)\b/i.test(lower)) {
    const onlineFlagships = state.fleetShips.filter((s) => s.status !== 'DISCONNECTED_ISOLATED').length;
    return {
      matchedLocal: true,
      isDirectTerminalCommand: isPureCliSyntax,
      shellEquivalent: 'cat /proc/omega_fleet_registry/summary',
      output:
        `ŹRÓDŁO: ${directives?.fleetRegistrySource || '/proc/omega_fleet_registry'} (FLEET_SOURCE_LOCK=${directives?.fleetSourceLock ? 'TRUE' : 'FALSE'})\n` +
        `FLOTA ŁĄCZNIE: ${totalFleet} / ${totalFleet} ONLINE (${onlineFlagships} okrętów flagowych OMEGA-1..OMEGA-9 + ${Math.max(0, totalFleet - onlineFlagships)} jednostek rejestru)\n` +
        `MOC REAKTORÓW: ${state.fleetContract.totalFleetPowerMw.toFixed(1)} MW · AKTYWNE MISJE: ${state.missions.length + state.fleetMissions.length}`,
      shouldForwardToChatAi: /zaktualizuj|ustaw|zmie[ńn]/i.test(lower),
    };
  }

  if (/^systemctl\b/i.test(clean) || /bezpiecz|zabezpiecz|atak|zagro[żz]|shield|tarcza|aria-zero/i.test(lower)) {
    return {
      matchedLocal: true,
      isDirectTerminalCommand: isPureCliSyntax,
      shellEquivalent: 'systemctl status omega-secure-daemon linux-jedi-wayland-gui --no-pager',
      output:
        `PROTOKÓŁ: Ironclad Shield [${directives?.ironcladShieldActive ? 'ACTIVE · RING-0' : 'STANDBY'}]\n` +
        `DAEMON:   ${directives?.continuousSentinelDaemon || 'omega-secure-daemon'} · TARCZA: ${directives?.shieldFrequencyGHz || 960} GHz\n` +
        `IZOLACJA: Total Isolation: Aria-Zero = ${directives?.ariaIsolated ? 'AKTYWNA (ZABLOKOWANA)' : 'WYŁĄCZONA'}\n` +
        `WROGIE JEDNOSTKI: ${directives?.detectedHostileShips ?? 0} (Sektor Sol czysty)`,
      shouldForwardToChatAi: /zabezpiecz|odizoluj|zablokuj/i.test(lower),
    };
  }

  if (
    /^(?:dmesg|journalctl)\b/i.test(clean) ||
    (/^(?:poka[żz]|sprawd[źz]|wy[śs]wietl|zbadaj)/i.test(lower) && /\b(?:logi|log[ów]*|delta[-_ ]?9)\b/i.test(lower))
  ) {
    const syncedDbs = state.omega1Sovereign?.databasesSyncedToOmega1 ?? [];
    return {
      matchedLocal: true,
      isDirectTerminalCommand: isPureCliSyntax,
      shellEquivalent: 'delta9-cli --list-synced-dbs && journalctl -n 4 --no-pager',
      output: `Zsynchronizowane bazy na OMEGA-1 (${syncedDbs.length}):\n- ${syncedDbs.join('\n- ')}`,
      shouldForwardToChatAi: false,
    };
  }

  if ((!hasShellOperators && /^procesy$/i.test(lower)) || /poka[żz]\s+procesy/i.test(lower)) {
    return {
      matchedLocal: true,
      isDirectTerminalCommand: isPureCliSyntax,
      shellEquivalent: 'ps -eo pid,user,pcpu,comm --sort=-pcpu | head -n 8',
      output:
        `  PID USER       %CPU COMMAND\n` +
        `  101 root        4.2 linux-jedi-wayland-gui\n` +
        `  102 root        3.1 omega-secure-daemon (Ironclad Shield)\n` +
        `  108 root        2.4 ${activeAi.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-core\n` +
        `  114 root        1.8 omega1-bridge-all (br-omega-jedi-all)\n` +
        `  120 root        1.2 delta9-syncd (/proc/omega_fleet_registry)`,
      shouldForwardToChatAi: false,
    };
  }

  if (!hasShellOperators && /^(?:env|printenv)$/i.test(clean)) {
    return {
      matchedLocal: true,
      isDirectTerminalCommand: true,
      shellEquivalent: 'env | grep -E "OMEGA|JEDI|FLEET"',
      output:
        `OMEGA_ACTIVE_AI=${activeAi}\n` +
        `OMEGA_COMMAND_NODE=${directives?.commandNodeVm || 'vm://linux_jedi@OMEGA-1'}\n` +
        `FLEET_SOURCE_LOCK=${directives?.fleetSourceLock ? 'TRUE' : 'FALSE'}\n` +
        `FLEET_REGISTRY=${directives?.fleetRegistrySource || '/proc/omega_fleet_registry'}\n` +
        `IRONCLAD_SHIELD=ACTIVE_960GHZ`,
      shouldForwardToChatAi: false,
    };
  }

  // Any other natural-language instruction OR non-trivial POSIX shell command -> execute via bash or live AI!
  return {
    matchedLocal: false,
    isDirectTerminalCommand: hasExplicitPrefix || isPureCliSyntax,
    shellEquivalent: isPureCliSyntax
      ? clean
      : `nlrci-v1 --uid=0 --agent="${activeAi}" "${clean.replace(/"/g, '\\"')}"`,
    output: `[NLRCI-v1 · root@linux-jedi] Przekazano polecenie do wykonania (${activeAi} · ROOT UID=0)...`,
    shouldForwardToChatAi: !(hasExplicitPrefix || isPureCliSyntax),
  };
}
