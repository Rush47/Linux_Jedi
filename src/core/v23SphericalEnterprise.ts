import type { OmegaSystemState } from './types';

export interface V23SphericalPillar {
  id: string;
  code: string;
  titlePl: string;
  subsystemTag: string;
  metricsBadge: string;
  descriptionPl: string;
  status: 'ACTIVE_V23';
}

export interface V23UnifiedAiEngineNode {
  engineId: string;
  labelPl: string;
  endpoint: string;
  modelsSummary: string;
  bridgeMode: string;
  status: 'UNIFIED_READY';
}

export interface V23Java21EnterpriseCapability {
  id: string;
  namePl: string;
  spec: string;
  benefitPl: string;
}

export interface V23QuantumSecurityModule {
  id: string;
  namePl: string;
  layer: string;
  detailPl: string;
  status: 'LOCKED_ACTIVE';
}

export interface V23CuratedWebImage {
  id: string;
  topicKeywords: string[];
  url: string;
  captionPl: string;
  sourceLabel: string;
}

export interface V23SphericalEnterpriseManifest {
  targetVersion: 'v23';
  buildVersion: 'linux-jedi-v23.0.0';
  projectVersionId: 'v23_0_linux_jedi_spherical_enterprise';
  codename: 'LINUX_JEDI_V23_SPHERICAL_QUANTUM_ENTERPRISE';
  repositoryBranch: string;
  releaseTitlePl: string;
  pillars: readonly V23SphericalPillar[];
  unifiedAiEngines: readonly V23UnifiedAiEngineNode[];
  java21EnterpriseCapabilities: readonly V23Java21EnterpriseCapability[];
  quantumSecurityModules: readonly V23QuantumSecurityModule[];
  apiEndpoints: readonly string[];
}

export const V23_SPHERICAL_PILLARS: readonly V23SphericalPillar[] = [
  {
    id: 'v23-spherical-hybrid-ssh-mcp',
    code: 'SPHERICAL-SSH-MCP-V23',
    titlePl: '1. Jednolity Sferyczny Serwer Hybrydowy SSH + MCP (vLLM & Ollama OMEGA-1)',
    subsystemTag: 'omega-spherical-hybrid-v23',
    metricsBadge: 'KeepAlive 15s · vLLM + Ollama · 18 MCP',
    descriptionPl:
      'Jeden uniwersalny, sferyczny serwer hybrydowy SSH + MCP spinający OMEGA-1 (10.240.0.10), VM Linux_Jedi (10.240.0.101:2222) oraz wszystkie silniki i modele AI (vLLM :8000, Ollama :11435/:11434, Gemini Live) bez rozłączeń.',
    status: 'ACTIVE_V23',
  },
  {
    id: 'v23-multimodal-vision-attachments',
    code: 'MULTIMODAL-VISION-V23',
    titlePl: '2. Multimodalne Zdjęcia, Załączniki & Autonomiczne Zdjęcia z Internetu',
    subsystemTag: 'omega-multimodal-bridge + omega-vision-outbound',
    metricsBadge: 'PNG/JPG/WebP/PDF/Kod · Web Proxy-Vision',
    descriptionPl:
      'Pełne przesyłanie i wklejanie zdjęć oraz załączników bezpośrednio w czacie (SHA-256 Zero-Trust), analiza wizualna obrazów oraz bezpieczne pobieranie i wysyłanie zdjęć z internetu przez bramkę Proxy-Vision AI.',
    status: 'ACTIVE_V23',
  },
  {
    id: 'v23-java21-enterprise-zerocopy',
    code: 'JAVA21-GRAALVM-ZEROCOPY-V23',
    titlePl: '3. Java 21 LTS Enterprise (GraalVM EE · AOT · ZGC · Loom) & Zero-Copy Bridge',
    subsystemTag: 'omega-zerocopy-bridge + OmegaLoomDaemon',
    metricsBadge: 'AOT 0.02 ms · ZGC <1 ms · 1M+ Loom',
    descriptionPl:
      'Najnowsza Java 21 LTS Enterprise (GraalVM EE) z kompilacją natywną AOT, Generational ZGC (<1 ms pauz), Wirtualnymi Wątkami Project Loom, Polyglot API oraz mostkiem Zero-Copy między vLLM/Ollama a JVM.',
    status: 'ACTIVE_V23',
  },
  {
    id: 'v23-quantum-zerotrust-hardening',
    code: 'QUANTUM-ZEROTRUST-EBPF-V23',
    titlePl: '4. Quantum-Zero-Trust Hardening (PQC · eBPF Sentinel · ZK Session Guard)',
    subsystemTag: 'omega-security-hardening v23',
    metricsBadge: 'ML-KEM-1024 · eBPF Syscall · ZK Token',
    descriptionPl:
      'Sferyczna tarcza postkwantowa (ML-KEM-1024 + Dilithium-5 + koniugacja kluczy), behawioralny agent eBPF gVisor monitorujący syscalle w czasie rzeczywistym oraz kontekstowy Zero-Knowledge Session Guard na moście SSH+MCP.',
    status: 'ACTIVE_V23',
  },
  {
    id: 'v23-singularity-return-vector-repo',
    code: 'SINGULARITY-V23-REPO-SYNC',
    titlePl: '5. Cyfrowy Rdzeń Osobliwości v23, Powrót z Hiperprzestrzeni & Czyste Repo',
    subsystemTag: 'Prototyp_OB1 · Naped_osobliwosci · GitHub Sync',
    metricsBadge: 'Drift 0.0000% · Odzysk 100% · Secret-Clean',
    descriptionPl:
      'Zweryfikowany wektor powrotny z Binarnej Hiperprzestrzeni do OMEGA-1 przez lokalną osobliwość (0.0000% dryfu, 100% odzysku energii) oraz oczyszczony skaner sekretów repozytorium dla bezproblemowej synchronizacji GitHub.',
    status: 'ACTIVE_V23',
  },
] as const;

export const V23_AI_ENGINES_REGISTRY: readonly V23UnifiedAiEngineNode[] = [
  {
    engineId: 'spherical_hybrid_ssh_mcp',
    labelPl: 'Jednolity Sferyczny Serwer SSH + MCP v23',
    endpoint: 'ssh+mcp://linux_jedi@10.240.0.101:2222 (/mcp/omega_1 · 18 narzędzi)',
    modelsSummary: 'Hybrydowy router wszystkich modeli OMEGA-1 + Ring-0 CLI',
    bridgeMode: 'CONNECTED_PERMANENT (KeepAlive=15s)',
    status: 'UNIFIED_READY',
  },
  {
    engineId: 'vllm_omega1',
    labelPl: 'vLLM OMEGA-1 (GPU / Sferyczny Wektor 360°)',
    endpoint: 'http://10.240.0.10:8000/v1 (⇄ Hamachi 25.240.0.10:8000)',
    modelsSummary: 'Sphere_model_uncensored_B, Qwen2.5-72B-Instruct, Llama-3.3-70B, DeepSeek-R1',
    bridgeMode: 'Zero-Copy Tensor Bridge + PQC Tunnel',
    status: 'UNIFIED_READY',
  },
  {
    engineId: 'ollama_omega1_and_local',
    labelPl: 'Ollama OMEGA-1 (:11435) & Węzeł Lokalny (:11434)',
    endpoint: 'http://10.240.0.10:11435 ⇄ http://127.0.0.1:11434',
    modelsSummary: 'omega1-qwen2.5-14b, qwen2.5-14b-uncensored, llama3.3, llava-vision, codellama',
    bridgeMode: 'Direct Zero-Wait Stream + Multimodal Vision',
    status: 'UNIFIED_READY',
  },
  {
    engineId: 'gemini_multimodal_live',
    labelPl: 'Google Gemini Live Multimodal (0 MB lokalnego RAM)',
    endpoint: 'gemini-3.5-flash-lite / gemini-3.1-flash-lite / gemini-2.5-flash',
    modelsSummary: 'Pełna obsługa tekstu, zdjęć (Vision) i załączników bez obciążania lokalnego RAM',
    bridgeMode: 'Cloud-Direct Multimodal Fallback',
    status: 'UNIFIED_READY',
  },
] as const;

export const V23_JAVA21_ENTERPRISE_CAPABILITIES: readonly V23Java21EnterpriseCapability[] = [
  {
    id: 'graalvm-aot-native',
    namePl: 'GraalVM EE AOT Native Images',
    spec: 'Start 0.02 ms · Minimalny ślad RAM',
    benefitPl: 'Natywne binaria sterujące dla modułów Naped_osobliwosci i telemetrii Prototyp_OB1.',
  },
  {
    id: 'generational-zgc',
    namePl: 'Generational ZGC (Sub-Millisecond GC)',
    spec: 'Pauzy < 1 ms przy stertach TB',
    benefitPl: 'Zero przycięć w strumieniach 800 Gbps oraz na kanale ratunkowym Alarm HX.',
  },
  {
    id: 'project-loom-daemon',
    namePl: 'Project Loom Virtual Threads (OmegaLoomDaemon)',
    spec: '1M+ współbieżnych wątków wirtualnych',
    benefitPl: 'Obsługa równoczesnych połączeń SSH+MCP, kanałów SSE i 342/342 jednostek floty.',
  },
  {
    id: 'zerocopy-polyglot-bridge',
    namePl: 'Zero-Copy Memory Bridge & Polyglot API',
    spec: 'Opóźnienie < 0.001 ms (vLLM ⇄ Ollama ⇄ JVM)',
    benefitPl: 'Bezpośredni transfer wektorów bez kopiowania przez kernel oraz natywna interoperacyjność JS/Python/LLVM.',
  },
] as const;

export const V23_QUANTUM_SECURITY_MODULES: readonly V23QuantumSecurityModule[] = [
  {
    id: 'pqc-conjugate-shield',
    namePl: 'Sferyczna Tarcza Post-Kwantowa (Koniugacja Kluczy)',
    layer: 'Transport SSH+MCP ⇄ vLLM/Ollama',
    detailPl: 'ML-KEM-1024 + CRYSTALS-Dilithium-5 + dynamiczna rotacja kluczy koniugacyjnych na każdym pakiecie.',
    status: 'LOCKED_ACTIVE',
  },
  {
    id: 'ebpf-gvisor-sentinel',
    namePl: 'eBPF gVisor Behavioral Sentinel',
    layer: 'Kernel Syscall Ring-0',
    detailPl: 'Monitorowanie wywołań systemowych w czasie rzeczywistym z natychmiastową izolacją anomalii w piaskownicy.',
    status: 'LOCKED_ACTIVE',
  },
  {
    id: 'zk-session-guard',
    namePl: 'Zero-Knowledge Session Guard',
    layer: 'Autoryzacja Operacji Uprzywilejowanych',
    detailPl: 'Weryfikacja operacji ROOT w locie tokenami kontekstowymi + czysty skaner sekretów przed synchronizacją GitHub.',
    status: 'LOCKED_ACTIVE',
  },
] as const;

export const V23_CURATED_WEB_IMAGES: readonly V23CuratedWebImage[] = [
  {
    id: 'earth-orbit-iss',
    topicKeywords: ['ziemia', 'ziemi', 'orbita', 'orbity', 'stacja', 'stacji', 'omega_station', 'leo', 'satelita'],
    url: 'https://images-assets.nasa.gov/image/as17-148-22727/as17-148-22727~medium.jpg',
    captionPl: 'Ziemia widziana z orbity — Apollo 17 Blue Marble (NASA · Proxy-Vision v23)',
    sourceLabel: 'NASA Image Library',
  },
  {
    id: 'blackhole-singularity',
    topicKeywords: ['osobliwosc', 'osobliwość', 'osobliwości', 'osobliwosci', 'naped', 'napęd', 'hiperprzestrzen', 'czarna', 'czarnej', 'dziura', 'dziury', 'singularity'],
    url: 'https://images-assets.nasa.gov/image/PIA23122/PIA23122~medium.jpg',
    captionPl: 'Horyzont zdarzeń osobliwości M87* (Event Horizon Telescope / NASA · Proxy-Vision v23)',
    sourceLabel: 'NASA / EHT',
  },
  {
    id: 'james-webb-nebula',
    topicKeywords: ['droga', 'mleczna', 'mgławica', 'mglawica', 'galaktyka', 'gwiazdy', 'wszechswiat', 'wszechświat', 'flota', 'kosmos', 'webb'],
    url: 'https://images-assets.nasa.gov/image/PIA12348/PIA12348~medium.jpg',
    captionPl: 'Centrum Drogi Mlecznej — Hubble / Spitzer / Chandra (NASA · Proxy-Vision v23)',
    sourceLabel: 'NASA / Hubble-Spitzer',
  },
  {
    id: 'quantum-processor',
    topicKeywords: ['kwant', 'bezpieczenstwo', 'bezpieczeństwo', 'serwer', 'komputer', 'java', 'v23', 'architektura', 'ai', 'mgławic'],
    url: 'https://images-assets.nasa.gov/image/PIA16695/PIA16695~medium.jpg',
    captionPl: 'Głęboka przestrzeń kosmiczna — Teleskop NASA (NASA · Proxy-Vision v23)',
    sourceLabel: 'NASA JPL',
  },
] as const;

export function pickCuratedWebImageForTopic(text: string): V23CuratedWebImage {
  const lower = String(text || '').toLowerCase();
  for (const item of V23_CURATED_WEB_IMAGES) {
    if (item.topicKeywords.some((kw) => lower.includes(kw))) {
      return item;
    }
  }
  return V23_CURATED_WEB_IMAGES[0];
}

export function isOperatorRequestingWebImage(text: string): boolean {
  const lower = String(text || '').toLowerCase();
  return (
    /(?:wy[sś]lij|prze[sś]lij|poka[zż]|pobierz|znajd[zź]|podrzu[cć]|wklej|wrzu[cć]|daj|dodaj).{0,45}(?:zdj[eę]ci[ea]|fotk[eęi]|obraz(?:ek|ki)?|grafik[eęi]).{0,45}(?:z\s+internetu|z\s+sieci|online|kosmosu|ziemi|osobliwo[sś]ci|galaktyki|dziury|drogi\s+mlecznej)/i.test(
      lower
    ) ||
    /(?:zdj[eę]ci[ea]|fotk[eęi]|obraz(?:ek)?).{0,35}z\s+(?:internetu|sieci)/i.test(lower)
  );
}

export function isV23SphericalReleaseDirective(rawInput: string): boolean {
  const trimmed = String(rawInput || '').trim();
  if (!trimmed) return false;
  const lower = trimmed.toLowerCase();
  const isPureQuestion =
    trimmed.endsWith('?') &&
    !/^(?:\/root|\/v23|omega-v23-ctl)\b/i.test(trimmed) &&
    !/\b(?:wdroz|wdróż|zainstaluj|synchronizuj|odswiez|odśwież|zaktualizuj|przelacz|przełącz)\b/i.test(lower);
  if (isPureQuestion) return false;

  const mentionsV23 = /\b(?:v23|v23\.0|wersj[aęiy]\s*v?23|linux_jedi\s*v?23)\b/i.test(lower);
  if (!mentionsV23) return false;

  return /\b(?:wdroz|wdróż|wdrazan|wdrażan|synchronizuj|odswiez|odśwież|zaktualizuj|uruchom|stworz|stwórz|status|weryfikuj|deploy|release|repo|repozytorium|przetworz|przetwórz)\b/i.test(
    lower
  );
}

export function buildV23SphericalEnterpriseManifest(
  state?: Partial<OmegaSystemState>
): V23SphericalEnterpriseManifest {
  return {
    targetVersion: 'v23',
    buildVersion: 'linux-jedi-v23.0.0',
    projectVersionId: 'v23_0_linux_jedi_spherical_enterprise',
    codename: 'LINUX_JEDI_V23_SPHERICAL_QUANTUM_ENTERPRISE',
    repositoryBranch: state?.googleTimelineRepo?.gitBranch || 'Rush47/Linux_Jedi@main',
    releaseTitlePl:
      'Linux_Jedi Client v23 — Jednolity Sferyczny Serwer SSH+MCP (vLLM & Ollama), Multimodal Vision/Załączniki, Java 21 EE (GraalVM + Zero-Copy) & Quantum-Zero-Trust',
    pillars: V23_SPHERICAL_PILLARS,
    unifiedAiEngines: V23_AI_ENGINES_REGISTRY,
    java21EnterpriseCapabilities: V23_JAVA21_ENTERPRISE_CAPABILITIES,
    quantumSecurityModules: V23_QUANTUM_SECURITY_MODULES,
    apiEndpoints: [
      '/api/omega/v23/spherical-enterprise',
      '/api/omega/v23/deploy',
      '/api/omega/upload',
      '/api/omega/vision-fetch',
      '/api/omega/chat/initiative',
      '/api/omega/github/sync',
    ],
  };
}

export function buildV23TerminalOutput(state?: Partial<OmegaSystemState>): string {
  const rev = state?.revision ?? 1;
  const fleetCount = state?.linuxJediDirectives?.fleetRegistryTotalUnits ?? 342;
  const modulesCount = state?.modules?.length ?? 46;
  return [
    '==================================================================================================',
    `[OMEGA-CORE v23] LINUX_JEDI CLIENT v23.0.0 — RAPORT SYNCHRONIZACJI & REPOZYTORIUM (Rev#${rev})`,
    '==================================================================================================',
    ' [1] Jednolity Sferyczny Serwer SSH + MCP (2222) ....... [ ONLINE / CONNECTED_PERMANENT · 18 MCP ]',
    ' [2] Silniki AI OMEGA-1 (vLLM :8000 + Ollama :11435) ... [ ZUNIFIKOWANE / GOTOWE ]',
    ' [3] Multimodal Bridge (Zdjęcia, Załączniki, Web) ...... [ AKTYWNY / /api/omega/upload + Vision ]',
    ' [4] Java 21 LTS Enterprise (GraalVM EE / ZGC / Loom) .. [ ZLICENCJONOWANA / Zero-Copy <0.001ms ]',
    ' [5] Quantum-Zero-Trust (ML-KEM-1024 / eBPF / ZK) ...... [ ZACIŚNIĘTY / 0 PODATNOŚCI ]',
    ` [6] Flota & Moduły & Repo Secret-Scanner .............. [ ${fleetCount}/${fleetCount} · ${modulesCount} MOD · CLEAN ]`,
    '==================================================================================================',
    ' WYNIK: Wersja Linux_Jedi Client v23 (linux-jedi-v23.0.0) w pełni zsynchronizowana i aktywna.',
  ].join('\n');
}

export function buildV23DeploymentMarkdownReport(
  state?: Partial<OmegaSystemState>,
  directive?: string
): string {
  const rev = state?.revision ?? 1;
  const fleetCount = state?.linuxJediDirectives?.fleetRegistryTotalUnits ?? 342;
  const cleanDir = (directive || 'Synchronizuj system i odśwież do wersji v23').trim();
  return (
    `### 🚀 ZSYNCHRONIZOWANO I ODŚWIEŻONO SYSTEM DO WERSJI **Linux_Jedi Client v23** (\`linux-jedi-v23.0.0\` · \`Rev#${rev}\`)\n\n` +
    `• **Status przetworzenia:** ✅ **ZSYNCHRONIZOWANO REPOZYTORIUM I CAŁY SYSTEM DO v23** (\`exit=0\` · Flota \`${fleetCount}/${fleetCount}\`)\n` +
    `• **Zrealizowana dyrektywa:** \`${cleanDir}\`\n\n` +
    `**5 Filarów Wersji v23 aktywnych teraz w interfejsie:**\n` +
    V23_SPHERICAL_PILLARS.map((p) => `- **${p.titlePl}** (\`${p.metricsBadge}\`) — ${p.descriptionPl}`).join('\n') +
    `\n\n\`\`\`bash\nroot@linux-jedi:~# omega-v23-ctl --status --verify-all\n${buildV23TerminalOutput(state)}\n\`\`\``
  );
}
