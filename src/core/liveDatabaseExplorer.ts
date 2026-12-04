import {
  OMEGA_STATION_HONEYPOT_CLUSTERS,
  OMEGA_STATION_INTERNET_UPLINKS,
  OMEGA_STATION_MIGRATED_SERVICES,
} from './omegaStationAndChatSync';
import type { ChatTurnMessage, OmegaSystemState } from './types';

export type LiveDatabaseCategory = 'ALL' | 'INFRA' | 'NAV' | 'SOS' | 'SEC' | 'DELTA9' | 'LOGS';

export const LIVE_DATABASE_CATEGORIES: ReadonlyArray<{
  id: LiveDatabaseCategory;
  label: string;
  shortLabel: string;
  description: string;
}> = [
  {
    id: 'ALL',
    label: 'Wszystkie',
    shortLabel: 'Wszystkie',
    description: 'Pełny indeks rekordów bazy danych infrastruktury (LIVE)',
  },
  {
    id: 'INFRA',
    label: 'INFRA · Systemy & Flota',
    shortLabel: 'INFRA',
    description: 'Omega_station, 6 łączy, usługi suwerenne, flota 342 węzły i moduły Enterprise',
  },
  {
    id: 'NAV',
    label: 'NAV · Sektory & Badania',
    shortLabel: 'NAV',
    description: 'Ciała niebieskie SVL-640, placówki orbitalne oraz badania Phase-Shift Extraction',
  },
  {
    id: 'SOS',
    label: 'SOS · Alarm HX & Ratunek',
    shortLabel: 'SOS',
    description: 'Sygnały ratunkowe Alarm HX, CALLISTO-RELAY-9, ENCELADUS-LAB-1, VESTA-LOGISTICS',
  },
  {
    id: 'SEC',
    label: 'SEC · Bezpieczeństwo & eBPF',
    shortLabel: 'SEC',
    description: '64 honeypoty, poprawki Niebezpiecznik/Sekurak, tarcza 1200 GHz i blokada piratów',
  },
  {
    id: 'DELTA9',
    label: 'DELTA9 · Tablice & Migracje',
    shortLabel: 'DELTA9',
    description: 'Tablice persystencji Delta-9, migracje SHA-256 i projekty z czatu',
  },
  {
    id: 'LOGS',
    label: 'LOGS · Terminal & Zdarzenia',
    shortLabel: 'LOGS',
    description: 'Dziennik komend terminala ROOT, przetworzone dyrektywy i bieżące logi czatu',
  },
] as const;

export interface LiveDatabaseRecord {
  id: string;
  category: Exclude<LiveDatabaseCategory, 'ALL'>;
  sourceType: string;
  title: string;
  status: string;
  severity: 'ok' | 'info' | 'warn' | 'critical';
  endpointOrSector: string;
  summary: string;
  tags: string[];
  updatedAtIso: string;
  metricsText?: string;
}

export interface LiveInfrastructureDatabaseSnapshot {
  records: LiveDatabaseRecord[];
  totalRecords: number;
  categoryCounts: Record<LiveDatabaseCategory, number>;
  delta9TablesCount: number;
  delta9IntegrityPct: number;
  snapshotSha256: string;
  revision: number;
  lastUpdatedIso: string;
}

export interface ParsedJediDbCliQuery {
  isCliCommand: boolean;
  commandType: 'manager' | 'query' | 'none';
  category: LiveDatabaseCategory;
  filterText: string;
}

function normalizeCategoryToken(raw?: string): LiveDatabaseCategory {
  const token = String(raw || '').trim().toUpperCase();
  if (token === 'INFRA' || token === 'INFRASTRUCTURE') return 'INFRA';
  if (token === 'NAV' || token === 'NAVIGATION' || token === 'SOLAR') return 'NAV';
  if (token === 'SOS' || token === 'ALARM' || token === 'ALARM_HX' || token === 'RESCUE') return 'SOS';
  if (token === 'SEC' || token === 'SECURITY' || token === 'EBPF') return 'SEC';
  if (token === 'DELTA9' || token === 'DELTA-9' || token === 'DB' || token === 'TABLES') return 'DELTA9';
  if (token === 'LOGS' || token === 'LOG' || token === 'TERMINAL') return 'LOGS';
  return 'ALL';
}

export function parseJediDbCliCommand(input: string): ParsedJediDbCliQuery {
  const clean = String(input || '').trim();
  if (!clean) {
    return { isCliCommand: false, commandType: 'none', category: 'ALL', filterText: '' };
  }
  const lower = clean.toLowerCase();
  if (lower.startsWith('jedi-db-manager')) {
    const catMatch = clean.match(/--cat(?:egory)?=([^\s]+)/i);
    return {
      isCliCommand: true,
      commandType: 'manager',
      category: normalizeCategoryToken(catMatch?.[1]),
      filterText: '',
    };
  }
  if (lower.startsWith('jedi-db-query')) {
    const catMatch = clean.match(/--cat(?:egory)?=["']?([^\s"']+)["']?/i);
    const filterQuoted = clean.match(/--filter=["']([^"']+)["']/i);
    const filterBare = clean.match(/--filter=([^\s]+)/i);
    const rawFilter = filterQuoted?.[1] || filterBare?.[1] || '';
    return {
      isCliCommand: true,
      commandType: 'query',
      category: normalizeCategoryToken(catMatch?.[1]),
      filterText: rawFilter.trim(),
    };
  }
  return {
    isCliCommand: false,
    commandType: 'none',
    category: 'ALL',
    filterText: clean,
  };
}

function isHxChannelMsg(msg: ChatTurnMessage): boolean {
  return (
    msg.channelId === 'monitor' ||
    msg.intentCategory === 'hyperspatial_emergency_broadcast' ||
    String(msg.id || '').startsWith('hyper-rx-') ||
    String(msg.id || '').startsWith('omega1-hx-')
  );
}

export function buildLiveInfrastructureDatabase(
  state: Partial<OmegaSystemState>,
  chatMessages: ChatTurnMessage[] = []
): LiveInfrastructureDatabaseSnapshot {
  const records: LiveDatabaseRecord[] = [];
  const nowIso = state.lastSyncedAt || new Date().toISOString();

  // 1. INFRA: Omega_station 6 Independent Internet Uplinks
  for (const uplink of OMEGA_STATION_INTERNET_UPLINKS) {
    records.push({
      id: uplink.id,
      category: 'INFRA',
      sourceType: 'OMEGA_STATION_UPLINK',
      title: uplink.namePl,
      status: uplink.status,
      severity: 'ok',
      endpointOrSector: uplink.endpoint,
      summary: `${uplink.protocol} · Przepustowość ${uplink.bandwidth} · Latencja ${uplink.latencyMs} ms`,
      tags: ['omega_station', 'internet', 'uplink', uplink.protocol],
      updatedAtIso: nowIso,
      metricsText: `${uplink.bandwidth} · ${uplink.latencyMs} ms`,
    });
  }

  // 2. INFRA / SEC: Omega_station 5 Sovereign Migrated Services
  for (const svc of OMEGA_STATION_MIGRATED_SERVICES) {
    records.push({
      id: svc.id,
      category: svc.id.includes('ARMOR') || svc.id.includes('HSM') ? 'SEC' : 'INFRA',
      sourceType: 'SOVEREIGN_SERVICE',
      title: svc.serviceNamePl,
      status: svc.independenceStatus,
      severity: 'ok',
      endpointOrSector: svc.stationEndpoint,
      summary: `${svc.replacedExternalProvider} · Warstwa: ${svc.securityLayer}`,
      tags: ['omega_station', 'sovereign', svc.securityLayer],
      updatedAtIso: nowIso,
      metricsText: '100% SOVEREIGN',
    });
  }

  // 3. SEC: 64 Honeypots & Glass Mirror
  for (const hp of OMEGA_STATION_HONEYPOT_CLUSTERS) {
    records.push({
      id: hp.id,
      category: 'SEC',
      sourceType: 'HONEYPOT_CLUSTER',
      title: `${hp.namePl} (${hp.nodesCount} węzłów)`,
      status: hp.status,
      severity: 'info',
      endpointOrSector: `Omega_station LEO · ${hp.type}`,
      summary: `${hp.decoyProfilePl} — ${hp.capturedIntelStatusPl}`,
      tags: ['honeypot', 'omega_station', 'glass_mirror', hp.type],
      updatedAtIso: nowIso,
      metricsText: `${hp.nodesCount} węzłów`,
    });
  }

  // 4. SEC: Security Hardening (Niebezpiecznik.pl & Sekurak.pl + Pirate Hard-Kill + 0 AI)
  records.push({
    id: 'SEC-PATCH-NIEBEZPIECZNIK-SEKURAK',
    category: 'SEC',
    sourceType: 'SECURITY_HARDENING',
    title: 'Poprawki Bezpieczeństwa Niebezpiecznik.pl & Sekurak.pl (jedi-sec-patch-deploy)',
    status: 'DEPLOYED_VERIFIED',
    severity: 'ok',
    endpointOrSector: 'Linux_Jedi Client v22 + OMEGA-1 + Omega_station',
    summary:
      'Whitelist JSON (__proto__/constructor/prototype blocked), brak X-Powered-By/Server, nosniff, JWT alg!=none, eBPF XDP anty-SSRF, SSH Chacha20-Poly1305/Curve25519.',
    tags: ['niebezpiecznik', 'sekurak', 'ebpf', 'ssrf', 'jwt', 'nosniff', 'pqc'],
    updatedAtIso: nowIso,
    metricsText: '0.0007 ms · Rev#2711',
  });

  records.push({
    id: 'SEC-PIRATE-HX-HARD-KILL',
    category: 'SEC',
    sourceType: 'SPECTRUM_DEFENSE',
    title: 'Blokada Nadajników Piratów (960.4 GHz · UWAGA JESTEŚMY PIRATAMI)',
    status: 'HARD_KILLED_0_DBM',
    severity: 'warn',
    endpointOrSector: 'Pasmo Piratów 960.4 GHz -> Omega_station 1200 GHz',
    summary:
      'Kontr-sygnatura wstrzyknięta w pasmo piratów wymusiła wyłączenie głównych nadajników pirackich (Hard-Kill 0.00 dBm).',
    tags: ['pirates', 'hard-kill', '960.4ghz', '0.00dbm', 'shield'],
    updatedAtIso: nowIso,
    metricsText: '0.00 dBm OFF',
  });

  // 4b. Linux_Jedi Client v23 Spherical Enterprise & Quantum Hardening Records
  records.push({
    id: 'INFRA-V23-SPHERICAL-SSH-MCP',
    category: 'INFRA',
    sourceType: 'V23_SPHERICAL_RELEASE',
    title: 'Linux_Jedi v23 — Jednolity Sferyczny Serwer Hybrydowy SSH + MCP (vLLM & Ollama OMEGA-1)',
    status: 'ONLINE_V23_UNIFIED',
    severity: 'ok',
    endpointOrSector: 'ssh+mcp://linux_jedi@10.240.0.101:2222 · vLLM :8000 · Ollama :11435',
    summary:
      'Jeden sferyczny serwer hybrydowy SSH+MCP łączący OMEGA-1, VM Linux_Jedi oraz wszystkie modele vLLM i Ollama z KeepAlive 15s i 18 narzędziami MCP.',
    tags: ['v23', 'spherical', 'ssh', 'mcp', 'vllm', 'ollama', 'omega_1'],
    updatedAtIso: nowIso,
    metricsText: 'v23.0.0 · 18 MCP · 0% Loss',
  });

  records.push({
    id: 'INFRA-V23-JAVA21-GRAALVM-ZEROCOPY',
    category: 'INFRA',
    sourceType: 'V23_JAVA21_ENTERPRISE',
    title: 'Linux_Jedi v23 — Java 21 LTS Enterprise (GraalVM EE · AOT · ZGC · Loom) & Zero-Copy Bridge',
    status: 'LICENSED_OPTIMIZED_V23',
    severity: 'ok',
    endpointOrSector: 'omega-zerocopy-bridge + OmegaLoomDaemon @ OMEGA-1',
    summary:
      'GraalVM EE AOT Native Images (start 0.02 ms), Generational ZGC (<1 ms pauz), Project Loom Virtual Threads (1M+ wątków) i mostek pamięci Zero-Copy między vLLM/Ollama a JVM (<0.001 ms).',
    tags: ['v23', 'java21', 'graalvm', 'aot', 'zgc', 'loom', 'zerocopy'],
    updatedAtIso: nowIso,
    metricsText: 'AOT 0.02 ms · ZGC <1 ms',
  });

  records.push({
    id: 'INFRA-V23-MULTIMODAL-VISION-BRIDGE',
    category: 'INFRA',
    sourceType: 'V23_MULTIMODAL_VISION',
    title: 'Linux_Jedi v23 — Multimodalne Zdjęcia, Załączniki & Proxy-Vision z Internetu',
    status: 'ACTIVE_MULTIMODAL_V23',
    severity: 'ok',
    endpointOrSector: '/api/omega/upload + /api/omega/vision-fetch (Czat Systemowy)',
    summary:
      'Przesyłanie i wklejanie zdjęć oraz dokumentów bezpośrednio w czacie (SHA-256 Zero-Trust) oraz autonomiczne pobieranie i wyświetlanie zdjęć z internetu przez bramkę Proxy-Vision AI.',
    tags: ['v23', 'multimodal', 'vision', 'zdjecia', 'zalaczniki', 'proxy-vision'],
    updatedAtIso: nowIso,
    metricsText: 'PNG/JPG/WebP/PDF · Web Vision',
  });

  records.push({
    id: 'SEC-V23-QUANTUM-ZEROTRUST-EBPF',
    category: 'SEC',
    sourceType: 'V23_QUANTUM_HARDENING',
    title: 'Linux_Jedi v23 — Quantum-Zero-Trust Hardening (PQC · eBPF gVisor Sentinel · ZK Guard)',
    status: 'LOCKED_QUANTUM_V23',
    severity: 'ok',
    endpointOrSector: 'Ring-0 Kernel · SSH+MCP Bridge · Rush47/Linux_Jedi@main',
    summary:
      'Sferyczna tarcza postkwantowa (ML-KEM-1024 + koniugacja kluczy), agent eBPF gVisor monitorujący syscalle w czasie rzeczywistym, Zero-Knowledge Session Guard oraz oczyszczony skaner sekretów repozytorium.',
    tags: ['v23', 'quantum', 'zero-trust', 'ebpf', 'pqc', 'sentinel', 'github'],
    updatedAtIso: nowIso,
    metricsText: 'ML-KEM-1024 · 0 Podatności',
  });

  records.push({
    id: 'NAV-V23-RETURN-VECTOR-SINGULARITY',
    category: 'NAV',
    sourceType: 'V23_SINGULARITY_PROOF',
    title: 'Wektor Powrotny v23 — Powrót z Binarnej Hiperprzestrzeni do OMEGA-1 przez Osobliwość',
    status: 'VERIFIED_RETURN_0_DRIFT',
    severity: 'ok',
    endpointOrSector: 'Binarna Hiperprzestrzeń ⇄ OMEGA-1 Base (Prototyp_OB1 / Naped_osobliwosci v23)',
    summary:
      'Zweryfikowana inwersja sferycznego widma częstotliwości i retranslacja tunelu binarnej hiperprzestrzeni z korekcją lokalną osobliwością: 100% odzysku energii i 0.0000% błędu koordynatów.',
    tags: ['v23', 'naped_osobliwosci', 'prototyp_ob1', 'return-vector', 'hiperprzestrzen'],
    updatedAtIso: nowIso,
    metricsText: '100% Odzysk · Drift 0.0000%',
  });

  // 5. INFRA: Infrastructure Nodes, Network Nodes & VPN Tunnels
  for (const node of state.infrastructure || []) {
    records.push({
      id: node.nodeId,
      category: 'INFRA',
      sourceType: 'INFRA_NODE',
      title: node.name,
      status: node.status,
      severity: node.integrityPct >= 95 ? 'ok' : 'warn',
      endpointOrSector: `${node.sector} · ${node.hostSync}`,
      summary: `Moc ${node.powerMw} MW · Obciążenie ${node.loadPct}% · Integralność ${node.integrityPct}%`,
      tags: ['infra', node.sector, node.hostSync],
      updatedAtIso: nowIso,
      metricsText: `${node.powerMw} MW · ${node.integrityPct}%`,
    });
  }

  for (const net of state.networkNodes || []) {
    records.push({
      id: net.nodeId,
      category: 'INFRA',
      sourceType: 'NETWORK_NODE',
      title: net.nodeName,
      status: net.status,
      severity: 'ok',
      endpointOrSector: `${net.internalVpcIp} ⇄ ${net.vpnTunnelIp} · ${net.dnsDomain}`,
      summary: `${net.vpnProtocol} · Anycast ${net.anycastIpv4} · Usługi: ${net.securityServices.join(', ')}`,
      tags: ['network', 'vpn', net.dnsDomain, net.vpnProtocol],
      updatedAtIso: nowIso,
      metricsText: net.internalVpcIp,
    });
  }

  for (const vpn of state.vpnTunnels || []) {
    records.push({
      id: vpn.tunnelId,
      category: 'SEC',
      sourceType: 'VPN_TUNNEL',
      title: `${vpn.localNode} ⇄ ${vpn.peerNode}`,
      status: vpn.status,
      severity: 'ok',
      endpointOrSector: `${vpn.localTunnelIp} ⇄ ${vpn.peerTunnelIp}`,
      summary: `Szyfr: ${vpn.cipher} · BGP: ${vpn.bgpSession} · SLA: ${vpn.sla}`,
      tags: ['vpn', 'tunnel', vpn.cipher, vpn.localNode, vpn.peerNode],
      updatedAtIso: nowIso,
      metricsText: vpn.sla,
    });
  }

  // 6. INFRA: Enterprise Modules (including DB-Explorer-Live)
  for (const mod of state.modules || []) {
    records.push({
      id: mod.serviceId,
      category: mod.category.toLowerCase().includes('sec') || mod.category.toLowerCase().includes('pqc') ? 'SEC' : 'INFRA',
      sourceType: 'ENTERPRISE_MODULE',
      title: `${mod.name} (#${mod.index})`,
      status: mod.status,
      severity: mod.status === 'ACTIVE' ? 'ok' : 'info',
      endpointOrSector: `Kanał: ${mod.channelId} · Kategoria: ${mod.category}`,
      summary: mod.description,
      tags: ['module', mod.category, mod.serviceId, ...mod.models],
      updatedAtIso: nowIso,
      metricsText: `$${mod.allocatedBudgetUsd}`,
    });
  }

  // 7. INFRA: Fleet Ships (Flagships & Commissioned) + VESTA-LOGISTICS Classified Ally
  for (const ship of state.fleetShips || []) {
    records.push({
      id: ship.shipId,
      category: 'INFRA',
      sourceType: 'FLEET_SHIP',
      title: `${ship.name} (${ship.classRole})`,
      status: ship.status,
      severity: ship.hullIntegrityPct >= 95 ? 'ok' : 'warn',
      endpointOrSector: `${ship.sector} (${ship.distanceAu} AU · IP ${ship.staticIp} / ${ship.vpnMeshIp})`,
      summary: `Reaktor ${ship.reactorPowerMw} MW · Tlen ${ship.o2ProductionKgDay} kg/d · Tarcza ${ship.shieldHarmonicGhz} GHz · OS ${ship.onboardOs}`,
      tags: ['fleet', 'ship', ship.sector, ship.classRole, ship.onboardOs],
      updatedAtIso: nowIso,
      metricsText: `${ship.reactorPowerMw} MW · ${ship.hullIntegrityPct}%`,
    });
  }

  for (const ally of state.linuxJediDirectives?.classifiedAllies || []) {
    records.push({
      id: ally.id,
      category: ally.id.includes('vesta') ? 'SOS' : 'SEC',
      sourceType: 'CLASSIFIED_ALLY',
      title: `${ally.name} [${ally.classification}]`,
      status: ally.smsAlertsAndQueriesEnabled ? 'ACTIVE_PQC_VERIFIED' : 'STANDBY',
      severity: 'ok',
      endpointOrSector: ally.roleTitle,
      summary: ally.cooperationScope,
      tags: ['ally', ally.id, ally.classification, 'vesta-logistics', 'o2'],
      updatedAtIso: ally.verifiedAtIso || nowIso,
      metricsText: ally.classification,
    });
  }

  // 8. NAV: Solar Bodies, Space Outposts & R&D Research Records on Omega_station
  records.push({
    id: 'RESEARCH-OMEGA-STATION-PHASE-SHIFT-100',
    category: 'NAV',
    sourceType: 'OMEGA_STATION_RESEARCH',
    title: 'Phase-Shift Extraction (Level-Omega Safety 100% · Bezpieczna Teleportacja Ratunkowa)',
    status: 'LEVEL_OMEGA_100_PCT',
    severity: 'ok',
    endpointOrSector: 'Omega_station LEO · Sandbox-Zero-Gravity (100,000 iteracji)',
    summary:
      'Trójstopniowa Klatka Kwantowego Odbicia (Triple-Mirror Quantum Shielding), kontrola biometryczna Bio-Lock v5 oraz bufor antydekompresyjny Zero-Pressure Buffer do bezinwazyjnej ekstrakcji z głębin/łodzi podwodnych i spod ciężkich skał.',
    tags: ['phase-shift', 'teleport', 'omega_station', 'bio-lock', 'zero-pressure', 'badania'],
    updatedAtIso: nowIso,
    metricsText: '100% SAFETY · 100k iter.',
  });

  records.push({
    id: 'RESEARCH-NAPED-OSOBLIWOSCI-DIGITAL-V22',
    category: 'NAV',
    sourceType: 'OMEGA_STATION_RESEARCH',
    title: 'Projekt Naped_osobliwosci — Dualny Napęd (Osobliwość 360° + Binarna Hiperprzestrzeń · Sygnał Cyfrowy · Sferyczne Widmo)',
    status: 'VERIFIED_DEPLOYED_V22',
    severity: 'ok',
    endpointOrSector: 'Omega_station LEO · Digital Singularity Core v22 · 360° Sfera',
    summary:
      'Skoki w dowolnym kierunku z centrum sfery poprzez lokalną osobliwość oraz tryb Binarnej Hiperprzestrzeni — oba zintegrowane na bazie sygnału cyfrowego i sferycznego widma częstotliwości. Zweryfikowane dowody pomiarowe + pakiety badawcze spoza Polski (0.0000% błędu koordynatów · 100% odzysku energii).',
    tags: ['naped_osobliwosci', 'osobliwosc', 'binarna_hiperprzestrzen', 'sygnal_cyfrowy', 'sferyczne_widmo', 'omega_station', 'poza_polska'],
    updatedAtIso: nowIso,
    metricsText: 'DUAL-MODE · 100% Odzysk · 0% Błąd',
  });

  records.push({
    id: 'RESEARCH-PROTOTYP-OB1-JUMP-PROOFS',
    category: 'NAV',
    sourceType: 'OMEGA_STATION_RESEARCH',
    title: 'Prototyp_OB1 — Testy Skoków (Binarna Hiperprzestrzeń + Osobliwość w Bezpiecznych Opuszczonych Strefach Ziemi)',
    status: 'PROTOTYPE_VERIFIED_ONLINE',
    severity: 'ok',
    endpointOrSector: 'Prototyp_OB1 (10.240.0.111) · Hangar Omega_station ⇄ Opuszczone Strefy Testowe',
    summary:
      'W pełni autonomiczny statek prototypowy bez personelu (0 załogi · 6400 MW · Dualny Naped_osobliwosci). Przetestowane skoki w binarnej hiperprzestrzeni (0.0004 s) i skoki lokalnej osobliwości w bezludnych, bezpiecznych strefach na Ziemi z pełną telemetrią i odzyskiem energii 100%.',
    tags: ['prototyp_ob1', 'statek', 'autonomiczny', 'skoki', 'binarna_hiperprzestrzen', 'osobliwosc', 'omega_station'],
    updatedAtIso: nowIso,
    metricsText: '0 Załogi · 0.0004s · 100% OK',
  });

  records.push({
    id: 'SEC-PROACTIVE-INITIATIVE-CHANNEL-V22',
    category: 'SEC',
    sourceType: 'PRIVATE_CHAT_MECHANISM',
    title: 'Mechanizm Inicjatywy Własnej w Czacie (Prywatny Kanał Operator-First · Poufna Tożsamość Ring-0)',
    status: state.proactiveInitiative?.enabled !== false ? 'ACTIVE_PRIVATE_DIRECT' : 'PAUSED_BY_OPERATOR',
    severity: 'ok',
    endpointOrSector: '/api/omega/chat/initiative · SSE global_sync · Kanał Prywatny',
    summary:
      'Wdrożony mechanizm umożliwiający systemowi samodzielne inicjowanie i wysyłanie wiadomości jako pierwszy w dowolnej chwili na prywatnym kanale Operatora Mateusza Mitka (z pełną poufnością tożsamości Ring-0).',
    tags: ['inicjatywa', 'proactive', 'czat', 'prywatny', 'poufny', 'sse'],
    updatedAtIso: state.proactiveInitiative?.lastInitiatedAtIso || nowIso,
    metricsText: state.proactiveInitiative?.enabled !== false ? 'INICJATYWA ON' : 'INICJATYWA OFF',
  });

  for (const body of state.solarBodies || []) {
    records.push({
      id: `SOLAR-${body.id}`,
      category: 'NAV',
      sourceType: 'SOLAR_BODY',
      title: `${body.name} (${body.distAu.toFixed(2)} AU)`,
      status: body.status,
      severity: body.status === 'PRIMARY_SHIP' ? 'ok' : 'info',
      endpointOrSector: `Układ Słoneczny · ${body.distAu.toFixed(2)} AU`,
      summary: body.telemetry,
      tags: ['solar', 'nav', body.name],
      updatedAtIso: nowIso,
      metricsText: `${body.distAu.toFixed(2)} AU`,
    });
  }

  for (const outpost of state.spaceOutposts || []) {
    records.push({
      id: outpost.outpostId,
      category: 'NAV',
      sourceType: 'SPACE_OUTPOST',
      title: `${outpost.name} (${outpost.celestialBody})`,
      status: outpost.status,
      severity: 'ok',
      endpointOrSector: `${outpost.celestialBody} · Okręt: ${outpost.pairedShip}`,
      summary: `${outpost.function} (${outpost.personnelAndDrones})`,
      tags: ['outpost', 'nav', outpost.celestialBody, outpost.pairedShip],
      updatedAtIso: nowIso,
      metricsText: `${outpost.powerMw} MW`,
    });
  }

  // 9. SOS: Live Alarm HX Distress Transmissions + Missions + Fleet Missions
  const hxMsgs = [...chatMessages]
    .filter((m) => m.role !== 'operator' && isHxChannelMsg(m))
    .slice(-30)
    .reverse();

  for (const msg of hxMsgs) {
    const cleanText = String(msg.text || '').replace(/\s+/g, ' ').trim();
    const isCriticalO2 = /o2|tlen|critical|med|szpital|callisto|enceladus|helios|mayday|sos/i.test(cleanText);
    const freqMatch = cleanText.match(/9\d{2}(?:\.\d)?\s*GHz/i);
    records.push({
      id: msg.id,
      category: 'SOS',
      sourceType: 'ALARM_HX_LIVE_TX',
      title: msg.author || 'Alarm HX Transmisja',
      status: isCriticalO2 ? 'O2_CRITICAL / RESCUE_ACTIVE' : 'ALARM_HX_ACTIVE',
      severity: isCriticalO2 ? 'critical' : 'warn',
      endpointOrSector: `Kanał Alarm HX · ${freqMatch ? freqMatch[0] : '957–968 GHz'}`,
      summary: cleanText.slice(0, 260) + (cleanText.length > 260 ? '…' : ''),
      tags: [
        'alarm_hx',
        'sos',
        'distress',
        isCriticalO2 ? 'o2_critical' : 'rescue',
        (msg.author || '').toLowerCase(),
      ],
      updatedAtIso: new Date(msg.timestamp || Date.now()).toISOString(),
      metricsText: freqMatch ? freqMatch[0] : '957–968 GHz',
    });
  }

  for (const m of state.missions || []) {
    records.push({
      id: m.missionId,
      category: 'SOS',
      sourceType: 'CORE_MISSION',
      title: `${m.codeName} (${m.priority})`,
      status: m.status,
      severity: m.priority === 'CRITICAL' ? 'warn' : 'ok',
      endpointOrSector: m.targetSector,
      summary: `${m.objective} · Dowódca: ${m.commander}`,
      tags: ['mission', 'sos', m.codeName, m.targetSector],
      updatedAtIso: nowIso,
      metricsText: `${m.progressPct}%`,
    });
  }

  for (const fm of state.fleetMissions || []) {
    records.push({
      id: fm.missionId,
      category: 'SOS',
      sourceType: 'FLEET_MISSION',
      title: `${fm.codeName} · ${fm.leadShip}`,
      status: fm.status,
      severity: 'info',
      endpointOrSector: fm.sector,
      summary: `${fm.objective} [${fm.executionMode}]`,
      tags: ['fleet_mission', 'sos', fm.codeName, fm.sector],
      updatedAtIso: nowIso,
      metricsText: `${fm.progressPct}%`,
    });
  }

  // 10. DELTA9: Delta-9 Tables, Migrations, Parameter Instructions & Chat Projects
  for (const tbl of state.delta9?.tables || []) {
    records.push({
      id: `D9-TBL-${tbl.tableName}`,
      category: 'DELTA9',
      sourceType: 'DELTA9_TABLE',
      title: tbl.tableName,
      status: tbl.ring0Consistency,
      severity: 'ok',
      endpointOrSector: `SQLite WAL · ${tbl.encrypted ? 'AES-256 + ML-KEM-1024' : 'PLAIN'}`,
      summary: `${tbl.label} · Wiersze: ${tbl.rowCount} · Ostatnia aktualizacja: ${tbl.lastUpdatedIso}`,
      tags: ['delta9', 'table', 'sqlite', tbl.tableName],
      updatedAtIso: tbl.lastUpdatedIso || nowIso,
      metricsText: `${tbl.rowCount} wierszy`,
    });
  }

  for (const mig of state.delta9?.migrations || []) {
    records.push({
      id: mig.migrationId,
      category: 'DELTA9',
      sourceType: 'DELTA9_MIGRATION',
      title: `Migracja ${mig.name} (${mig.schemaVersion})`,
      status: mig.status,
      severity: 'ok',
      endpointOrSector: `SHA-256: ${mig.checksum}`,
      summary: `Zastosowano: ${mig.appliedAtIso}`,
      tags: ['delta9', 'migration', mig.name],
      updatedAtIso: mig.appliedAtIso || nowIso,
      metricsText: mig.schemaVersion,
    });
  }

  for (const proj of state.chatProjects || []) {
    records.push({
      id: proj.codeName || proj.id,
      category: 'DELTA9',
      sourceType: 'CHAT_DEPLOYED_PROJECT',
      title: proj.title,
      status: proj.status,
      severity: 'ok',
      endpointOrSector: `${proj.codeName} · ${proj.assignedAiName || 'ROOT UID=0'}`,
      summary: proj.summary,
      tags: ['project', 'delta9', proj.codeName, ...proj.components],
      updatedAtIso: proj.lastSyncedAtIso || proj.deployedAtIso || nowIso,
      metricsText: proj.deployedVia.toUpperCase(),
    });
  }

  // 11. LOGS: Root Terminal Log + Processed Directives + Latest Non-HX Chat Events
  const terminalLogs = [...(state.linuxJediDirectives?.rootTerminalLog || [])].slice(-25).reverse();
  for (const entry of terminalLogs) {
    records.push({
      id: entry.id,
      category: 'LOGS',
      sourceType: 'ROOT_TERMINAL_LOG',
      title: entry.command,
      status: entry.exitCode === 0 ? 'EXIT_0' : `EXIT_${entry.exitCode}`,
      severity: entry.exitCode === 0 ? 'ok' : 'warn',
      endpointOrSector: `${entry.executedBy} (${entry.source})`,
      summary: String(entry.output || '').replace(/\s+/g, ' ').trim().slice(0, 260),
      tags: ['terminal', 'log', entry.command, entry.source],
      updatedAtIso: entry.timestampIso || nowIso,
      metricsText: `${entry.latencyMs.toFixed(1)} ms`,
    });
  }

  for (const dir of state.linuxJediDirectives?.processedDirectives || []) {
    records.push({
      id: `DIR-${dir.id}`,
      category: 'LOGS',
      sourceType: 'PROCESSED_DIRECTIVE',
      title: dir.title,
      status: dir.status,
      severity: 'ok',
      endpointOrSector: 'Ring-0 Directive Registry',
      summary: dir.details,
      tags: ['directive', 'sync', dir.id],
      updatedAtIso: dir.appliedAtIso || nowIso,
      metricsText: 'APPLIED',
    });
  }

  const recentGeneralChat = [...chatMessages]
    .filter((m) => !isHxChannelMsg(m))
    .slice(-15)
    .reverse();
  for (const msg of recentGeneralChat) {
    records.push({
      id: msg.id,
      category: 'LOGS',
      sourceType: msg.role === 'operator' ? 'CHAT_OPERATOR_CMD' : 'CHAT_SYSTEM_EVENT',
      title: `${msg.role === 'operator' ? 'Operator ROOT' : msg.author || 'System'} · ${msg.channelId || 'private'}`,
      status: msg.intentCategory || 'RECORDED',
      severity: 'info',
      endpointOrSector: `Kanał: ${msg.channelId || 'private'}`,
      summary: String(msg.text || '').replace(/\s+/g, ' ').trim().slice(0, 240),
      tags: ['chat', 'live', msg.role, msg.channelId || 'private'],
      updatedAtIso: new Date(msg.timestamp || Date.now()).toISOString(),
      metricsText: msg.role.toUpperCase(),
    });
  }

  const categoryCounts: Record<LiveDatabaseCategory, number> = {
    ALL: records.length,
    INFRA: 0,
    NAV: 0,
    SOS: 0,
    SEC: 0,
    DELTA9: 0,
    LOGS: 0,
  };
  for (const rec of records) {
    categoryCounts[rec.category] += 1;
  }

  return {
    records,
    totalRecords: records.length,
    categoryCounts,
    delta9TablesCount: state.delta9?.tables?.length || 0,
    delta9IntegrityPct: state.delta9?.integrityPct ?? 100,
    snapshotSha256: state.delta9?.snapshotSha256 || 'SHA256-DELTA9-LIVE',
    revision: state.revision || 1,
    lastUpdatedIso: nowIso,
  };
}

export function filterLiveDatabaseRecords(
  records: LiveDatabaseRecord[],
  options: { category?: LiveDatabaseCategory; query?: string } = {}
): {
  category: LiveDatabaseCategory;
  effectiveQuery: string;
  items: LiveDatabaseRecord[];
} {
  const rawQuery = String(options.query || '').trim();
  const parsed = parseJediDbCliCommand(rawQuery);

  const effectiveCategory: LiveDatabaseCategory =
    parsed.isCliCommand && parsed.category !== 'ALL'
      ? parsed.category
      : options.category || 'ALL';

  const effectiveQuery = parsed.isCliCommand ? parsed.filterText : rawQuery;
  const qLower = effectiveQuery.toLowerCase();

  const items = records.filter((rec) => {
    if (effectiveCategory !== 'ALL' && rec.category !== effectiveCategory) {
      return false;
    }
    if (!qLower) return true;
    const haystack = [
      rec.id,
      rec.category,
      rec.sourceType,
      rec.title,
      rec.status,
      rec.endpointOrSector,
      rec.summary,
      rec.metricsText || '',
      ...rec.tags,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(qLower);
  });

  return {
    category: effectiveCategory,
    effectiveQuery,
    items,
  };
}

export function isDatabaseExplorerModuleDirective(payload: string): boolean {
  const clean = String(payload || '').trim();
  if (!clean) return false;
  if (/\b(?:jedi-db-manager|jedi-db-query|db-explorer-live)\b/i.test(clean)) {
    return true;
  }
  const textWithoutUrls = clean.replace(/https?:\/\/\S+/gi, '').trim();
  const looksLikeQuestion =
    /^(?:czy|co|jak|dlaczego|czemu|kiedy|gdzie|ile|kt[oó]ry|jaki)\b/i.test(clean) ||
    textWithoutUrls.endsWith('?');
  if (looksLikeQuestion) {
    return false;
  }
  return (
    /(?:dodaj|utw[óo]rz|wdr[óo][żz]|poka[żz]|otw[óo]rz|synchronizuj)[\s\S]{0,60}(?:modu[łl][\s\S]{0,30}baz[yęa]\s+danych|db-explorer)/i.test(
      clean
    ) ||
    /baza\s+danych\s+(?:naszej\s+)?infrastruktury[\s\S]{0,60}kategor/i.test(clean)
  );
}

export function buildDatabaseExplorerTerminalOutput(
  state?: Partial<OmegaSystemState>,
  rawCommand?: string,
  chatMessages: ChatTurnMessage[] = []
): string {
  const snapshot = buildLiveInfrastructureDatabase(state || {}, chatMessages);
  const parsed = parseJediDbCliCommand(rawCommand || '');
  const filtered = filterLiveDatabaseRecords(snapshot.records, {
    category: parsed.isCliCommand ? parsed.category : 'ALL',
    query: parsed.isCliCommand ? parsed.filterText : '',
  });
  const rev = state?.revision || 1;
  const headerLines = [
    `=== OMEGA-1 | DB-EXPLORER-LIVE (PROJECT-DELTA-9-DB · Rev#${rev}) ===`,
    `STATUS        : SYNC_ACTIVE · LIVE_SSE_STREAMING · DELTA-9 ${snapshot.delta9IntegrityPct}% OK`,
    `REKORDY LIVE  : ${snapshot.totalRecords} (INFRA=${snapshot.categoryCounts.INFRA} | NAV=${snapshot.categoryCounts.NAV} | SOS=${snapshot.categoryCounts.SOS} | SEC=${snapshot.categoryCounts.SEC} | DELTA9=${snapshot.categoryCounts.DELTA9} | LOGS=${snapshot.categoryCounts.LOGS})`,
    `FILTR AKTYWNY : CAT=${filtered.category}${filtered.effectiveQuery ? ` | FILTER="${filtered.effectiveQuery}"` : ''} -> WYNIKI=${filtered.items.length}`,
    `--------------------------------------------------------------------------------`,
  ];
  const sampleRows = filtered.items.slice(0, 8).map(
    (item, idx) =>
      `${idx + 1}. [${item.category}] ${item.id} | ${item.title} | ${item.status} | ${item.endpointOrSector}`
  );
  if (sampleRows.length === 0) {
    sampleRows.push('(Brak rekordów pasujących do podanego filtra — wpisz frazę ogólną lub CAT=ALL)');
  }
  return [
    ...headerLines,
    ...sampleRows,
    `--------------------------------------------------------------------------------`,
    `Lokalizacja w GUI: MODUŁY -> Baza Danych (LIVE) | CLI: jedi-db-query --cat=SOS --filter="CALLISTO" | EXIT_CODE=0`,
  ].join('\n');
}

export function buildDatabaseExplorerMarkdownReport(
  state?: Partial<OmegaSystemState>,
  rawCommand?: string,
  chatMessages: ChatTurnMessage[] = []
): string {
  const snapshot = buildLiveInfrastructureDatabase(state || {}, chatMessages);
  const termOut = buildDatabaseExplorerTerminalOutput(state, rawCommand, chatMessages);
  const cmdDisplay =
    parseJediDbCliCommand(rawCommand || '').commandType === 'query'
      ? String(rawCommand || '').trim()
      : 'jedi-db-manager --init --view=main-menu --live';
  return [
    `### 🗄️⚡ MODUŁ \`Baza Danych\` (\`DB-Explorer-Live · PROJECT-DELTA-9-DB\`) ZSYNCHRONIZOWANY W GŁÓWNYM MENU \`MODUŁY\``,
    `• **Status przetworzenia i synchronizacji:** ✅ **MODUŁ \`Baza Danych\` DODANY DO MENU GŁÓWNEGO \`MODUŁY\` I ZASILANY NA ŻYWO** (\`Rev#${snapshot.revision}\` · \`${snapshot.totalRecords}\` rekordów · \`exit=0\`)`,
    ...(rawCommand ? [`• **Zrealizowana dyrektywa:** \`${rawCommand}\``] : []),
    `• **Kategorie bazy danych infrastruktury (Live SSE Stream):**`,
    `  1. **\`INFRA\` (${snapshot.categoryCounts.INFRA} rekordów):** \`Omega_station\`, 6 łączy internetowych, 5 usług suwerennych, flota, moduły Enterprise i węzły sieciowe.`,
    `  2. **\`NAV\` (${snapshot.categoryCounts.NAV} rekordów):** Ciała niebieskie \`SVL-640\`, bazy orbitalne oraz badania **\`Phase-Shift Extraction\` (\`Level-Omega Safety 100%\`)**.`,
    `  3. **\`SOS\` (${snapshot.categoryCounts.SOS} rekordów):** Aktywne alarmy \`Alarm HX\` (\`CALLISTO-RELAY-9\`, \`ENCELADUS-LAB-1\`, \`HELIOS-4\`), misje ratunkowe i \`VESTA-LOGISTICS\`.`,
    `  4. **\`SEC\` (${snapshot.categoryCounts.SEC} rekordów):** 64 honeypoty & *Glass Mirror*, poprawki \`niebezpiecznik.pl\`/\`sekurak.pl\`, tarcza \`1200 GHz\` i blokada piratów \`0.00 dBm\`.`,
    `  5. **\`DELTA9\` (${snapshot.categoryCounts.DELTA9} rekordów) & \`LOGS\` (${snapshot.categoryCounts.LOGS} rekordów):** Tablice persystencji Delta-9, migracje \`SHA-256\`, projekty z czatu, logi terminala i zdarzenia czatu.`,
    ``,
    `\`\`\`bash`,
    `root@linux-jedi:~# ${cmdDisplay}`,
    termOut,
    `\`\`\``,
  ].join('\n');
}

