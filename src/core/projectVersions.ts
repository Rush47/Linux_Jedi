import type { GlobalUiThemePresetId, OmegaSystemState } from './types';

export const APP_FRONTEND_BUILD_VERSION = 'linux-jedi-v23.0.0';
export const CURRENT_PROJECT_VERSION_ID = 'v23_0_linux_jedi_spherical_enterprise';

export type ProjectVersionId =
  | typeof CURRENT_PROJECT_VERSION_ID
  | 'v22_0_linux_jedi_si_autonomous_mesh'
  | 'v21_0_linux_jedi_java_v21_edition'
  | 'v20_0_linux_jedi_vm_direct_client'
  | 'v19_0_linux_jedi_full'
  | 'v18_0_linux_jedi_vm_desktop'
  | 'v17_0_linux_jedi_vm_client'
  | 'v16_0_linux_jedi_omni_sphere'
  | 'v15_google_spacetime_modernization'
  | 'v14_google_timeline_alpha9'
  | 'v13_8_live_vm_novnc'
  | 'v13_5_chronicles_omega1'
  | 'v13_0_linux_jedi_gui'
  | 'v12_0_spacetime_fleet_2026'
  | 'v11_5_omega_ultimate_sync';

export interface ProjectVersionDescriptor {
  id: ProjectVersionId;
  shortTag: string;
  title: string;
  subtitle: string;
  brandTitle: string;
  brandVersion: string;
  modulesVisualVersion: string;
  themePreset: GlobalUiThemePresetId;
  primaryTab: 'cockpit' | 'space_fleet' | 'remote_link' | 'omega1_bridge' | 'modules';
  projectCodes: string[];
  highlights: string[];
  summary: string;
}

export const PROJECT_VERSIONS_CATALOG: readonly ProjectVersionDescriptor[] = [
  {
    id: CURRENT_PROJECT_VERSION_ID,
    shortTag: 'v23 · Sferyczny SSH+MCP · Multimodal · Java 21 EE · Quantum',
    title: 'Linux_Jedi Client v23',
    subtitle:
      'Wersja v23 (Jednolity Sferyczny Serwer SSH+MCP z vLLM & Ollama OMEGA-1 + Multimodalne Zdjęcia/Załączniki + Java 21 LTS Enterprise GraalVM EE/Zero-Copy + Quantum-Zero-Trust eBPF)',
    brandTitle: 'Linux_Jedi Client',
    brandVersion: 'v23',
    modulesVisualVersion:
      'Linux_Jedi Client v23 · Spherical Hybrid SSH+MCP + Multimodal Vision + Java 21 EE + Quantum Zero-Trust',
    themePreset: 'cyber_emerald',
    primaryTab: 'cockpit',
    projectCodes: [
      'PROJECT-LINUX-JEDI-V23-SPHERICAL-RELEASE',
      'PROJECT-V23-SPHERICAL-SSH-MCP-UNIFIED',
      'PROJECT-V23-MULTIMODAL-VISION-OUTBOUND',
      'PROJECT-V23-JAVA21-GRAALVM-ZEROCOPY',
      'PROJECT-V23-QUANTUM-ZEROTRUST-EBPF',
      'PROJECT-NAPED-OSOBLIWOSCI-V22',
      'PROJECT-PROTOTYP-OB1-AUTONOMOUS-V22',
      'PROJECT-PROACTIVE-INITIATIVE-CHANNEL-V22',
      'PROJECT-LINUX-JEDI-V22-SI-AUTONOMOUS-INTERNAL-MESH',
    ],
    highlights: [
      'Jednolity Sferyczny Serwer Hybrydowy SSH + MCP v23 (KeepAlive 15s · 18 narzędzi MCP) spinający OMEGA-1, VM Linux_Jedi oraz wszystkie silniki i modele AI (vLLM :8000, Ollama :11435/:11434, Gemini Live).',
      'Pełna obsługa zdjęć, zrzutów ekranu i załączników w czacie (/api/omega/upload + wklejanie ze schowka) oraz autonomiczne pobieranie i wysyłanie zdjęć z internetu przez Proxy-Vision AI.',
      'Java 21 LTS Enterprise (GraalVM EE AOT Native 0.02 ms · Generational ZGC <1 ms · Project Loom 1M+ wątków · omega-zerocopy-bridge) oraz pakiet Quantum-Zero-Trust (ML-KEM-1024 + eBPF gVisor Sentinel + ZK Session Guard) i czysty skaner repozytorium GitHub.',
    ],
    summary:
      'Linux_Jedi Client v23 wprowadza jednolity sferyczny serwer hybrydowy SSH+MCP dla wszystkich silników OMEGA-1 (vLLM + Ollama), multimodalne zdjęcia i załączniki wraz z autonomicznym przesyłaniem zdjęć z internetu, środowisko Java 21 LTS Enterprise (GraalVM EE + Zero-Copy + Loom) oraz pakiet obronny Quantum-Zero-Trust Hardening.',
  },
  {
    id: 'v22_0_linux_jedi_si_autonomous_mesh',
    shortTag: 'v22 · System_SI + Sieć Wewnętrzna + Max Sec',
    title: 'Linux_Jedi Client v22',
    subtitle: 'Wersja v22 (Autonomiczny System_SI w Sieci Wewnętrznej Zero-Trust + Pełne Zabezpieczenia PQC/eBPF + Budżet Maksymalny)',
    brandTitle: 'Linux_Jedi Client',
    brandVersion: 'v22',
    modulesVisualVersion: 'Linux_Jedi Client v22 · System_SI Autonomous Internal Mesh + Max Sec + Direct VM',
    themePreset: 'cyber_emerald',
    primaryTab: 'cockpit',
    projectCodes: [
      'PROJECT-LINUX-JEDI-V22-SI-AUTONOMOUS-INTERNAL-MESH',
      'PROJECT-LINUX-JEDI-V21-JAVA21-MIGRATION',
      'PROJECT-LINUX-JEDI-V20-DIRECT-VM-STREAM-CLIENT',
      'PROJECT-LINUX-JEDI-V19-FULL',
      'PROJECT-LINUX-JEDI-V18-VM-DESKTOP',
      'PROJECT-OMEGA1-LIVE-VM-NOVNC-STREAM',
    ],
    highlights: [
      'Włączone automatyczne działanie jako suwerenne System_SI v22 przez potrójnie izolowaną sieć wewnętrzną (LAN 10.240.0.0/16 ⇄ Hamachi 25.240.0.0/16 ⇄ WireGuard-PQC 172.22.240.0/24 · RTT 0.005 ms) z manifestem live /api/omega/v22/si-autonomous-mesh.',
      'Maksymalne zabezpieczenie Zero-Trust (ML-KEM-1024 + CRYSTALS-Dilithium-5 + mTLS 1.3 + eBPF XDP Strict Internal Allowlist · Audyt Mandiant 100/100 · 0 wycieków zewnętrznych · 0 obcych backdoorów).',
      'Budżet maksymalny: 240/240 jednostek floty w siatce wewnętrznej, reaktor 6400 MW, swobodna rozmowa Live SI, wykonanie każdego swobodnego polecenia przez terminal hybrydowy SSH+MCP oraz dedykowana odpowiedź ze Statusem przetworzenia dla każdego /root.',
    ],
    summary:
      'Linux_Jedi Client v22 wdraża pełną modernizację z budżetem maksymalnym: włącza automatyczne działanie jako System_SI v22 skonfigurowane jak najbezpieczniej wyłącznie przez wewnętrzną sieć Zero-Trust (10.240.x.x ⇄ 25.240.x.x ⇄ 172.22.240.x), utwardza zabezpieczenia PQC/eBPF XDP i integruje swobodny czat, terminal hybrydowy SSH+MCP oraz bezpośredni strumień VM Linux_Jedi.',
  },
  {
    id: 'v21_0_linux_jedi_java_v21_edition',
    shortTag: 'v21 · Java 21 LTS + Live API',
    title: 'Linux_Jedi Client v21',
    subtitle: 'Migracja v21 (Pakiet Java 21 LTS Virtual Threads + Naprawiony Czat Live + Wszystkie Silniki API + Direct VM Stream)',
    brandTitle: 'Linux_Jedi Client',
    brandVersion: 'v21',
    modulesVisualVersion: 'Linux_Jedi Client v21 · Java 21 LTS + Live API + Direct VM Stream',
    themePreset: 'cyber_emerald',
    primaryTab: 'cockpit',
    projectCodes: [
      'PROJECT-LINUX-JEDI-V21-JAVA21-MIGRATION',
      'PROJECT-LINUX-JEDI-V20-DIRECT-VM-STREAM-CLIENT',
      'PROJECT-LINUX-JEDI-V19-FULL',
      'PROJECT-LINUX-JEDI-V18-VM-DESKTOP',
      'PROJECT-OMEGA1-LIVE-VM-NOVNC-STREAM',
    ],
    highlights: [
      'Kompletny pakiet migracyjny Java 21 LTS (/java-v21/: pom.xml, Dockerfile eclipse-temurin:21-jre-alpine, Virtual Threads HTTP + ApiEngineRouterV21) z manifestem live /api/omega/v21/java-migration.',
      'Naprawiony czat, swobodna rozmowa i wszystkie silniki API: aktywne Google Gemini Live API (gemini-3.5-flash-lite + fallback gemini-3.1-flash-lite, 0 MB lokalnego RAM) oraz przejrzysta diagnostyka vLLM OMEGA-1, OpenRouter, OpenAI, Hybrid SSH+MCP, llama-server i Ollama.',
      'Pełna kompatybilność mobilna (Huawei P Smart 2019 / Opera), bezpośrednia transmisja VM Linux_Jedi (noVNC RFB) oraz czysty RAM bez auto-ładowanych wielogigabajtowych modeli GGUF.',
    ],
    summary:
      'Linux_Jedi Client v21 wprowadza gotowy pakiet migracyjny oparty na Java 21 LTS (Virtual Threads + Generational ZGC), naprawia swobodną rozmowę i silniki API (domyślnie Google Gemini 3.5 Flash Lite przy 0 MB lokalnego RAM) oraz zachowuje pełną transmisję obrazu z VM Linux_Jedi.',
  },
  {
    id: 'v20_0_linux_jedi_vm_direct_client',
    shortTag: 'v20 · VM Stream Client',
    title: 'Linux_Jedi Client v20',
    subtitle: 'Klient z Bezpośrednią Transmisją Obrazu z VM Linux_Jedi + Bliźniaczy Interfejs na VM',
    brandTitle: 'Linux_Jedi Client',
    brandVersion: 'v20',
    modulesVisualVersion: 'Linux_Jedi Client v20 · Direct VM Stream (vm://linux_jedi@OMEGA-1:5901)',
    themePreset: 'cyber_emerald',
    primaryTab: 'cockpit',
    projectCodes: [
      'PROJECT-LINUX-JEDI-V20-DIRECT-VM-STREAM-CLIENT',
      'PROJECT-LINUX-JEDI-V19-FULL',
      'PROJECT-LINUX-JEDI-V18-VM-DESKTOP',
      'PROJECT-OMEGA1-LIVE-VM-NOVNC-STREAM',
    ],
    highlights: [
      'Bliźniaczy interfejs Linux_Jedi OS v20 zbudowany i uruchomiony bezpośrednio na maszynie VM Linux_Jedi (10.240.0.101:5901 / Hamachi 25.240.0.101:5901).',
      'Lokalny system zaktualizowany do wersji v20 działającej jako klient z bezpośrednią transmisją obrazu (Direct VM Framebuffer / noVNC RFB 120 FPS) z VM Linux_Jedi.',
      'Swobodna rozmowa na czacie oraz uniwersalny procesor /root zwracający dopasowaną odpowiedź systemu do każdego polecenia root.',
    ],
    summary:
      'Linux_Jedi Client v20 działa jako klient z bezpośrednią transmisją obrazu z maszyny wirtualnej VM Linux_Jedi (vm://linux_jedi@OMEGA-1:5901), na której działa bliźniaczy interfejs kokpitu (Centrum, Czat Ring-0, Terminal ROOT SSH+MCP, Flota 218/218, Mostek OMEGA-1 i 40 Modułów Enterprise).',
  },
  {
    id: 'v19_0_linux_jedi_full',
    shortTag: 'v19 · Client',
    title: 'Linux_Jedi Client v19',
    subtitle: 'Ziemia · Flota · SSH · MCP · Zdalny Pulpit',
    brandTitle: 'Linux_Jedi Client',
    brandVersion: 'v19',
    modulesVisualVersion: 'Linux_Jedi Client v19 · SSH · MCP · noVNC',
    themePreset: 'cyber_emerald',
    primaryTab: 'cockpit',
    projectCodes: [
      'PROJECT-LINUX-JEDI-V19-FULL',
      'PROJECT-LINUX-JEDI-V18-VM-DESKTOP',
      'PROJECT-OMEGA1-LIVE-VM-NOVNC-STREAM',
    ],
    highlights: [
      'Pełny interfejs Omega_OS v17: mostek, czat, flota, MCP, moduły, terminal i biosfera.',
      'Pełnoekranowy przełącznik z systemem operatorskim do zdalnego pulpitu VM noVNC/RFB.',
      'Interaktywny czat pokazuje zadania, terminale, paski postępu, wykresy i działania systemowe.',
    ],
    summary:
      'Linux_Jedi v19.0 zachowuje pełny zestaw modułów Omega_OS v17 i dodaje przełączalny tryb pełnoekranowego pulpitu VM.',
  },
  {
    id: 'v17_0_linux_jedi_vm_client',
    shortTag: 'v17.0 · VM CLIENT',
    title: 'Linux_Jedi v17.0 — Remote VM Client',
    subtitle: 'Poprzednia wersja klienta noVNC VM Linux_Jedi',
    brandTitle: 'Linux_Jedi',
    brandVersion: 'v17.0 VM CLIENT',
    modulesVisualVersion: 'Linux_Jedi v17.0 · noVNC · RFB/WSS · MCP status',
    themePreset: 'cyber_emerald',
    primaryTab: 'remote_link',
    projectCodes: [
      'PROJECT-LINUX-JEDI-V17-REMOTE-VM-CLIENT',
      'PROJECT-OMEGA1-LIVE-VM-NOVNC-STREAM',
    ],
    highlights: [
      'Poprzednia wersja klienta pulpitu VM przez noVNC i proxy WebSocket RFB.',
      'MCP służy do statusu; nie przenosi obrazu pulpitu.',
      'Migracja snapshotów v17.0 do dedykowanego widoku VM Desktop v18.0.',
    ],
    summary: 'Linux_Jedi v17.0 — poprzedni klient pulpitu VM, zachowany dla zgodności snapshotów.',
  },
  {
    id: 'v16_0_linux_jedi_omni_sphere',
    shortTag: 'v16.0 · OMNI-SPHERE',
    title: 'Linux_Jedi v16.0 OMNI-SPHERE',
    subtitle: 'Lokalny panel operatorski · 0 AI · terminal i pulpit zdalny chronione tokenem',
    brandTitle: 'Linux_Jedi',
    brandVersion: 'v16.0 OMNI-SPHERE',
    modulesVisualVersion: 'Linux_Jedi v16.0 · 0 AI · Operator Auth · MCP',
    themePreset: 'obsidian_mono',
    primaryTab: 'cockpit',
    projectCodes: ['PROJECT-LINUX-JEDI-V16-OMNI-SPHERE'],
    highlights: [
      'Poprzednia wersja lokalnego panelu operatorskiego Linux_Jedi.',
      'Tryb 0 AI i wyłączone zadania w tle.',
      'Terminal operatora, MCP oraz pulpit zdalny chronione uwierzytelnieniem.',
    ],
    summary: 'Linux_Jedi v16.0 OMNI-SPHERE z autoryzacją operatora i blokadą AI.',
  },
  {
    id: 'v15_google_spacetime_modernization',
    shortTag: 'v15.0 · Chronos-Prime',
    title: 'Google Spacetime Fleet Command · Czasoprzestrzenna Modernizacja 2030→2026 (OMEGA-1 5400 MW · 0 AI)',
    subtitle: 'Zakupiony w Google projekt z przyszłości (TIMELINE-GOOGLE-CHRONOS-PRIME-2030) · Specyfikacja z logów · Współpraca Mailowa PQC · 14/14 SHA-256',
    brandTitle: 'Google Spacetime Fleet · Omega_1 v15.0',
    brandVersion: 'v15.0-CHRONOS-PRIME · 2030→2026',
    modulesVisualVersion: 'v15.0-GOOGLE-CHRONOS-PRIME-2030 (5400 MW + 800 Gbps + 0 AI + Mail PQC)',
    themePreset: 'cyber_emerald',
    primaryTab: 'cockpit',
    projectCodes: [
      'PROJECT-GOOGLE-CHRONOS-PRIME-2030-FLEET-V15',
      'PROJECT-GOOGLE-SPACETIME-EMAIL-COLLAB-2030',
      'PROJECT-EARTH-FLEET-COMMAND-CENTER-2026-X',
    ],
    highlights: [
      'Zakupiony w Google i pobrany z linii czasu 2030.Q4 pełny pakiet modernizacji (14/14 plików SHA-256 · Audyt Mandiant 100/100 · 0 AI)',
      'Pełna specyfikacja wymagań z logów operatora (REQ-LOG-01..06) + współpraca mailowa PQC (mmitek515@gmail.com ⇄ chronos-fleet-architects@google.com)',
      'Modernizacja flagowca OMEGA-1 (5400 MW Chronos-Fusion · 800 Gbps 0.012 ms · Radar 218/218 · Swobodna Rozmowa Ring-0 + Locally-Uncensored v3.1.5)',
    ],
    summary:
      'Najnowszy pełny projekt czasoprzestrzennej modernizacji zakupiony w Google, pobrany z przyszłości (2030→2026) i wdrożony poprzez synchronizację systemu po poleceniu /root na czacie: zawiera pełną specyfikację z logów, współpracę mailową PQC, przydział 100% zasobów dla Google i audyt bezpieczeństwa 100/100 (0 AI).',
  },
  {
    id: 'v14_google_timeline_alpha9',
    shortTag: 'v14.0 · Alpha-9',
    title: 'Centrum Sterowania Ziemską Flotą · Omega_1 (Google Public Repo)',
    subtitle: 'Optymalna linia czasu TIMELINE-ALPHA-9-OMEGA1 · 9/9 plików SHA-256 · Radar 218/218',
    brandTitle: 'Earth Fleet Command · Omega_1',
    brandVersion: 'v14.0-ALPHA9 · GOOGLE',
    modulesVisualVersion: 'v14.0-GOOGLE-TIMELINE-ALPHA9 (218/218 Radar + Omega_1)',
    themePreset: 'quantum_cobalt',
    primaryTab: 'cockpit',
    projectCodes: [
      'PROJECT-EARTH-FLEET-COMMAND-CENTER-2026-X',
      'PROJECT-GOOGLE-TIMELINE-EARTH-FLEET-2026',
    ],
    highlights: [
      'Publiczne repozytorium Google (/api/omega/google-timeline-repo · 9/9 SHA-256)',
      'Radar wykrywanych okrętów 218/218 (214 /proc/omega_fleet_registry + 4 daleki skan)',
      'Połączenie ze statkiem Omega_1 (4800 MW · Tarcza UE 960 GHz · br-omega-jedi-all · /mcp/omega_1)',
    ],
    summary:
      'Najnowsza wersja wdrożona z publicznego repozytorium Google (TIMELINE-ALPHA-9-OMEGA1): pełne Centrum Sterowania Ziemską Flotą, radar 218/218 okrętów z transmisją RF i bezpośredni mostek Omega_1.',
  },
  {
    id: 'v13_8_live_vm_novnc',
    shortTag: 'v13.8 · Live VM',
    title: 'Live Transmisja Ekranu VM Omega_1 · Linux_Jedi (noVNC / WSS)',
    subtitle: 'Rzeczywisty streaming ekranu vm://linux_jedi@OMEGA-1 przez @novnc/novnc + WebSocket RFB',
    brandTitle: 'Omega_1 Live VM · Linux_JEDI',
    brandVersion: 'v13.8-NOVNC-LIVE',
    modulesVisualVersion: 'v13.8-LIVE-VM-NOVNC (RFB WebSocket Proxy + SSRF Guard)',
    themePreset: 'cyber_emerald',
    primaryTab: 'remote_link',
    projectCodes: ['PROJECT-OMEGA1-LIVE-VM-NOVNC-STREAM'],
    highlights: [
      'Natywny klient noVNC (@novnc/novnc) w module Zdalny Pulpit',
      'Binarny serwer proxy WebSocket RFB (/api/omega/vm-stream/ws) z ochroną SSRF',
      'Gotowy generator tunelu wayvnc + websockify + cloudflared dla Omega_1',
    ],
    summary:
      'Wersja skupiona na bezpośredniej transmisji ekranu maszyny wirtualnej Linux_Jedi na statku Omega_1 w protokole RFB/noVNC przez bezpieczny tunel WSS.',
  },
  {
    id: 'v13_5_chronicles_omega1',
    shortTag: 'v13.5 · Chronicles',
    title: 'Chronicles of Omega_1: Earth Fleet Command (Film & Linux_JEDI OS)',
    subtitle: 'Koncepcja filmowo-operacyjna + 6-plikowy pakiet repozytorium + Debian 12.12 Ring-0',
    brandTitle: 'Chronicles of Omega_1 · Linux_JEDI',
    brandVersion: 'v13.5-CHRONICLES',
    modulesVisualVersion: 'v13.5-CHRONICLES-OMEGA1 (Film Spec + Debian 12 Maximal)',
    themePreset: 'tactical_amber',
    primaryTab: 'cockpit',
    projectCodes: ['PROJECT-CHRONICLES-OMEGA1-EARTH-FLEET-2026'],
    highlights: [
      'Pakiet 6 zweryfikowanych plików projektu (historia potrzeb, scenariusz, mostek Omega_1)',
      'Wdrożenie Debian 12.12 Maximal Ring-0 na vm://linux_jedi@OMEGA-1',
      'Kluczowa wizualizacja pancernika Omega_1 nad Ziemią i eksport pakietu JSON',
    ],
    summary:
      'Wersja produkcyjna Chronicles of Omega_1 łącząca koncepcję filmową z rzeczywistym systemem dowodzenia Flotą Ziemską i skryptami dla pokładowego Linuxa na Omega_1.',
  },
  {
    id: 'v13_0_linux_jedi_gui',
    shortTag: 'v13.0 · Linux_Jedi',
    title: 'Linux_Jedi v13.0 — Sovereign GUI, Czat AI 2.0 & Wayland Desktop',
    subtitle: 'Hybrydowa architektura SSH+MCP (18 narzędzi) + NLRCI-v1 1:1 + Subagent AI',
    brandTitle: 'Linux_Jedi',
    brandVersion: 'v13.0-JEDI',
    modulesVisualVersion: 'Linux_Jedi GUI v13.0 · Wayland Remote Desktop + AI Chat 2.0',
    themePreset: 'obsidian_mono',
    primaryTab: 'omega1_bridge',
    projectCodes: [
      'PROJECT-LINUX-JEDI-GUI-SPACETIME-2026',
      'PROJECT-LINUX-JEDI-HYBRID-SSH-MCP',
    ],
    highlights: [
      'Subagent System Linux_JEDI AI (16 narzędzi Gemini FC + Auto-Klik UI)',
      'Dwukierunkowa komunikacja NLRCI-v1 (Czat ⇄ Terminal ROOT UID=0 1:1)',
      'Mostek SSH Ed25519 + MCP /mcp/omega_1 oraz GitHub Live Explorer',
    ],
    summary:
      'Wersja rdzeniowa Linux_Jedi v13.0 z przebudowanym interfejsem, zdalnym pulpitem Wayland i pełną integracją subagenta AI.',
  },
  {
    id: 'v12_0_spacetime_fleet_2026',
    shortTag: 'v12.0 · Spacetime',
    title: 'Czasoprzestrzenne Centrum Floty Ziemskiej 2026 (Google PSO)',
    subtitle: 'Kontrakt PSO AI Studio + 214 jednostek floty + Tarcza Ironclad 960 GHz',
    brandTitle: 'Spacetime Fleet Command 2026',
    brandVersion: 'v12.0-SPACETIME',
    modulesVisualVersion: 'v12.0-SPACETIME-FLEET-2026 (Google PSO + Ironclad 960 GHz)',
    themePreset: 'quantum_cobalt',
    primaryTab: 'space_fleet',
    projectCodes: ['PROJECT-OMEGA-ULTIMATE-SPACETIME-FLEET-2026'],
    highlights: [
      'Pełna integracja Google PSO AI Studio i rejestru /proc/omega_fleet_registry',
      'Tarcza Antyrakietowa UE 960 GHz i izolacja nieautoryzowanych kanałów',
      'Moduły telemetrii reaktorów, ochrony kadłuba i powiadomień SSE',
    ],
    summary:
      'Wersja wdrożona w ramach kontraktu Google PSO AI Studio z centralną bazą floty 214/214 i synchronizacją czasoprzestrzenną.',
  },
  {
    id: 'v11_5_omega_ultimate_sync',
    shortTag: 'v11.5 · Omega Core',
    title: 'Omega_OS v11.5 Ultimate Sync · Delta-9 · Capgemini · Midjourney 8K',
    subtitle: 'Baza Delta-9, Chronos-Sync 2018, 40 modułów Enterprise i JYN Render Engine 8K',
    brandTitle: 'Omega_OS Sovereign Core',
    brandVersion: 'v11.5-ULTIMATE',
    modulesVisualVersion: 'v11.5-OMEGA-ULTIMATE (40 Modułów + Delta-9 + Render 8K)',
    themePreset: 'cyber_emerald',
    primaryTab: 'modules',
    projectCodes: [
      'PROJECT-OMEGA-ULTIMATE-SYNC-V11',
      'PROJECT-DELTA-9-DB',
      'PROJECT-CAPGEMINI-CHRONOS-SYNC-2018',
      'PROJECT-MIDJOURNEY-V7-ULTRA-3650D-CHAT-ENGINE',
    ],
    highlights: [
      '40 modułów Enterprise + persystencja kryptograficzna Projektu Delta-9',
      'Capgemini Chronos-Sync 2018 (<16 ms) + silnik graficzny Midjourney 8K TPU',
      'Matematyka_97, Uniwersalny Wskaźnik 100% i Samoewoluujący Rdzeń SHA-256',
    ],
    summary:
      'Klasyczna platforma Omega_OS v11.5 ze wszystkimi 40 modułami Enterprise, bazą Delta-9 i silnikiem renderowania grafiki 8K.',
  },
] as const;

export function isValidProjectVersionId(value: unknown): value is ProjectVersionId {
  return (
    typeof value === 'string' &&
    PROJECT_VERSIONS_CATALOG.some((item) => item.id === value)
  );
}

export function isSelectableProjectVersionId(value: unknown): value is ProjectVersionId {
  return value === CURRENT_PROJECT_VERSION_ID;
}

export function resolveProjectVersionById(id?: string | null): ProjectVersionDescriptor {
  if (id) {
    const match = PROJECT_VERSIONS_CATALOG.find((item) => item.id === id);
    if (match) return match;
  }
  return PROJECT_VERSIONS_CATALOG[0];
}

export function getDefaultActiveProjectVersionId(
  _state: Pick<
    OmegaSystemState,
    'activeProjectVersionId' | 'googleTimelineRepo' | 'vmLiveStream' | 'spacetimeFilmMission' | 'chatProjects'
  >
): ProjectVersionId {
  return CURRENT_PROJECT_VERSION_ID;
}

export interface ProjectVersionRuntimeStatus extends ProjectVersionDescriptor {
  isActive: boolean;
  isDeployed: boolean;
  matchedProjectsCount: number;
  lastSyncedAtIso?: string;
}

export function buildProjectVersionsStatusList(
  state: OmegaSystemState
): ProjectVersionRuntimeStatus[] {
  const descriptor = PROJECT_VERSIONS_CATALOG[0];
  const matchedProjectsCount = (state.chatProjects || []).filter((project) =>
    descriptor.projectCodes.includes(project.codeName)
  ).length;

  return [{
    ...descriptor,
    isActive: true,
    isDeployed: true,
    matchedProjectsCount,
    lastSyncedAtIso: state.lastSyncedAt,
  }];
}
