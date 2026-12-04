import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import {
  AriaSubagentDeck,
  type AriaSubagentExecutionOutput,
} from './components/AriaSubagentDeck';
import { ChatCockpitView } from './components/ChatCockpitView';
import { CockpitRootTerminalCard } from './components/CockpitRootTerminalCard';
import { EarthCommandHeader } from './components/EarthCommandHeader';
import type { CockpitTab } from './components/Ring0Header';
import { SystemCommandChatView } from './components/SystemCommandChatView';
import type { AriaClickBusEvent } from './components/ZenithFlightDeck';
import {
  type VirtualCursorState,
  ZenithModalsAndCursor,
  ZenithSidebarRail,
  ZenithTopbar,
} from './components/ZenithShellChrome';
import {
  applyDesignCssVariablesToDocument,
  VALID_WORKSPACE_TABS,
  type GlobalUiDesignPatch,
} from './core/globalDesignSync';
import type { AriaUiAction } from './core/ariaSubagent';
import type { InferenceEngineProbeResult } from './core/inferenceRouter';
import type { Omega1InteractiveAction } from './core/omega1Directives';
import type { UniversalCoreInteractiveAction } from './core/universalCoreEngine';
import { resolveActiveAiDisplayName } from './core/linuxJediDirectives';
import { resolveSyncedChatMessages } from './core/factoryReset';
import { Cpu, Globe2, KeyRound, Lock, Monitor, Network, Rocket, Server, ShieldCheck, Zap } from 'lucide-react';
import { APP_FRONTEND_BUILD_VERSION, type ProjectVersionId } from './core/projectVersions';
import {
  V22_AUTONOMOUS_SI_SUBSYSTEMS,
  V22_INTERNAL_NETWORK_PEERS,
  V22_MAJOR_UPGRADES,
} from './core/v22SiAutonomousMesh';
import {
  V23_AI_ENGINES_REGISTRY,
  V23_JAVA21_ENTERPRISE_CAPABILITIES,
  V23_QUANTUM_SECURITY_MODULES,
  V23_SPHERICAL_PILLARS,
} from './core/v23SphericalEnterprise';
import {
  OMEGA_STATION_FLEET_TOTAL_UNITS,
  OMEGA_STATION_HONEYPOT_CLUSTERS,
  OMEGA_STATION_INTERNET_UPLINKS,
  OMEGA_STATION_MIGRATED_SERVICES,
} from './core/omegaStationAndChatSync';
import { getAiResponderMeta } from './core/ultimaCore';
import { scrollPageToTop, shouldDefaultExpandVmStream } from './utils/mobileCompat';
import {
  clearStoredOperatorToken,
  fetchWithOperatorToken,
  getStoredOperatorToken,
  OPERATOR_TOKEN_MIN_LENGTH,
  setStoredOperatorToken,
} from './utils/operatorFetch';

const BioWareGalaxyDeckView = lazy(() =>
  import('./components/BioWareGalaxyDeckView').then((m) => ({ default: m.BioWareGalaxyDeckView }))
);
const BlueprintView = lazy(() =>
  import('./components/BlueprintView').then((m) => ({ default: m.BlueprintView }))
);
const ExoBiosphereView = lazy(() =>
  import('./components/ExoBiosphereView').then((m) => ({ default: m.ExoBiosphereView }))
);
const JynRenderEngineView = lazy(() =>
  import('./components/JynRenderEngineView').then((m) => ({ default: m.JynRenderEngineView }))
);
const LinuxHybridView = lazy(() =>
  import('./components/LinuxHybridView').then((m) => ({ default: m.LinuxHybridView }))
);
const ModulesVaultView = lazy(() =>
  import('./components/ModulesVaultView').then((m) => ({ default: m.ModulesVaultView }))
);
const DatabaseExplorerView = lazy(() =>
  import('./components/DatabaseExplorerView').then((m) => ({ default: m.DatabaseExplorerView }))
);
const OmegaRemoteLinkView = lazy(() =>
  import('./components/OmegaRemoteLinkView').then((m) => ({ default: m.OmegaRemoteLinkView }))
);
const SolarNetworkView = lazy(() =>
  import('./components/SolarNetworkView').then((m) => ({ default: m.SolarNetworkView }))
);
const SpaceFleetCommandView = lazy(() =>
  import('./components/SpaceFleetCommandView').then((m) => ({ default: m.SpaceFleetCommandView }))
);
const TerminalShellView = lazy(() =>
  import('./components/TerminalShellView').then((m) => ({ default: m.TerminalShellView }))
);
const Omega1HybridBridgeView = lazy(() =>
  import('./components/ZenithFlightDeck').then((m) => ({ default: m.Omega1HybridBridgeView }))
);
const VmLiveScreenViewport = lazy(() =>
  import('./components/VmLiveScreenViewport').then((m) => ({ default: m.VmLiveScreenViewport }))
);
import type {
  AiPromptConfig,
  AiResponderId,
  AriaBackgroundAutomationStatus,
  AriaSubagentStatus,
  ChatChannelId,
  ChatFileAttachment,
  ChatInteractiveAction,
  ChatTurnMessage,
  CustomAiAccentColor,
  CustomAiAgent,
  Delta9QueryKey,
  Delta9QueryResult,
  FleetCommandActionType,
  JynPersonaMode,
  KernelExecResult,
  OmegaSystemState,
  RemoteProtocolProfile,
  RemoteQualityMode,
  RenderArtifactRecord,
  RenderAspectRatio,
  RenderPipelineMode,
  RenderResolution,
  RenderStylePreset,
  SubsystemKey,
} from './core/types';

function isValidOmegaSystemState(candidate: unknown): candidate is OmegaSystemState {
  if (!candidate || typeof candidate !== 'object') return false;
  const s = candidate as Partial<OmegaSystemState>;
  return (
    typeof s.revision === 'number' &&
    typeof s.kernelVersion === 'string' &&
    Array.isArray(s.customAiAgents) &&
    Array.isArray(s.modules) &&
    Array.isArray(s.fleetShips)
  );
}

export default function App() {
  const [operatorTokenInput, setOperatorTokenInput] = useState<string>(() => getStoredOperatorToken());
  const [operatorAuthorized, setOperatorAuthorized] = useState<boolean>(
    () => getStoredOperatorToken().length >= OPERATOR_TOKEN_MIN_LENGTH
  );
  const [authChecking, setAuthChecking] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [buildLabel, setBuildLabel] = useState<string>(APP_FRONTEND_BUILD_VERSION);
  const [state, setState] = useState<OmegaSystemState | null>(null);
  const [activeTab, setActiveTab] = useState<CockpitTab>('cockpit');
  const [vmFullscreen, setVmFullscreen] = useState(false);
  const [v20DirectStreamOnly, setV20DirectStreamOnly] = useState(false);
  const [v20TopStreamExpanded, setV20TopStreamExpanded] = useState(() =>
    shouldDefaultExpandVmStream(typeof window !== 'undefined' ? window.innerWidth : 1024)
  );
  const [busy, setBusy] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [switchingVersion, setSwitchingVersion] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatTurnMessage[]>([]);
  const [inferenceResults, setInferenceResults] = useState<InferenceEngineProbeResult[]>([]);
  const [testingEngines, setTestingEngines] = useState(false);
  const [terminalHistory, setTerminalHistory] = useState<KernelExecResult[]>([]);
  const [linuxStreaming, setLinuxStreaming] = useState(true);
  const [sseConnected, setSseConnected] = useState(false);
  const [chatDockOpen, setChatDockOpen] = useState(true);
  const [mobileRailOpen, setMobileRailOpen] = useState(false);
  const [omniOpen, setOmniOpen] = useState(false);
  const [zenithAuditOpen, setZenithAuditOpen] = useState(false);
  const [githubSyncing, setGithubSyncing] = useState(false);
  const [githubLiveSignal, setGithubLiveSignal] = useState(0);
  const [lastGithubRepo, setLastGithubRepo] = useState<string | null>(null);
  const [lastGithubFolder, setLastGithubFolder] = useState<string | null>(null);
  const [ariaSubagentStatus, setAriaSubagentStatus] = useState<AriaSubagentStatus | null>(null);
  const [ariaRunningCommand, setAriaRunningCommand] = useState(false);
  const [lastAriaOutput, setLastAriaOutput] = useState<AriaSubagentExecutionOutput | null>(null);
  const [ariaBackgroundStatus, setAriaBackgroundStatus] = useState<AriaBackgroundAutomationStatus | null>(null);
  const [virtualCursor, setVirtualCursor] = useState<VirtualCursorState>({
    visible: false,
    x: 180,
    y: 120,
    clicking: false,
    label: 'System Linux_JEDI · AI Click',
  });
  const [, setClickEvents] = useState<AriaClickBusEvent[]>([
    {
      id: 'init-zenith-1',
      actor: 'System Linux_JEDI',
      actionLabel: 'Synchronizacja GitHub main (6a0e5c6f)',
      targetUiId: 'nav-omega1_bridge',
      latencyMs: 14.2,
      status: 'OK',
      timestampIso: new Date().toISOString(),
      detail: 'Zenith UX + 18 narzędzi MCP',
    },
    {
      id: 'init-zenith-2',
      actor: 'System Linux_JEDI',
      actionLabel: 'Kalibracja Radaru Orbitalnego (Omega_1..9)',
      targetUiId: 'kpi-fleet',
      latencyMs: 4.8,
      status: 'OK',
      timestampIso: new Date().toISOString(),
      detail: '9 unikalnych jednostek',
    },
  ]);
  const broadcastRef = useRef<BroadcastChannel | null>(null);
  const revisionRef = useRef<number>(0);
  const uiSyncRevisionRef = useRef<number>(0);
  const lastAriaActionRef = useRef<{ key: string; at: number }>({ key: '', at: 0 });

  const appendAriaClickEvent = useCallback((ev: Omit<AriaClickBusEvent, 'id' | 'timestampIso'>) => {
    setClickEvents((prev) => [
      {
        ...ev,
        id: `aria-click-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestampIso: new Date().toISOString(),
      },
      ...prev.slice(0, 19),
    ]);
  }, []);

  const activeAiNameRef = useRef<string>('System Linux_JEDI');
  const activeResponderRef = useRef<AiResponderId>('ai_system_linux_jedi');
  useEffect(() => {
    activeAiNameRef.current = state ? resolveActiveAiDisplayName(state) : 'System Linux_JEDI';
    activeResponderRef.current = state?.siSphere?.activeResponder || 'ai_system_linux_jedi';
  }, [state]);

  const applyAriaUiAction = useCallback(
    (action?: AriaUiAction | null, latencyMs: number = 8.4, detail?: string) => {
      if (!action) return;
      const actorName = activeAiNameRef.current || 'System Linux_JEDI';
      const dedupKey = `${action.type}:${action.targetUiId}:${action.tab || ''}:${action.modal || ''}`;
      const nowMs = Date.now();
      if (lastAriaActionRef.current.key === dedupKey && nowMs - lastAriaActionRef.current.at < 750) {
        return;
      }
      lastAriaActionRef.current = { key: dedupKey, at: nowMs };
      const el = document.querySelector(`[data-ui-id="${action.targetUiId}"]`) as HTMLElement | null;
      const rect = el?.getBoundingClientRect();
      const destX = rect ? Math.round(rect.left + rect.width * 0.5) : Math.round(window.innerWidth * 0.35);
      const destY = rect ? Math.round(rect.top + rect.height * 0.5) : 140;

      setVirtualCursor({
        visible: true,
        x: Math.max(40, destX - 110),
        y: Math.max(40, destY + 55),
        clicking: false,
        label: `${actorName} → ${action.label}`,
      });

      window.setTimeout(() => {
        setVirtualCursor({
          visible: true,
          x: destX,
          y: destY,
          clicking: true,
          label: `${actorName} · ${action.label}`,
        });
        if (
          action.type === 'navigate_tab' &&
          action.tab &&
          (VALID_WORKSPACE_TABS as readonly string[]).includes(action.tab)
        ) {
          setActiveTab(action.tab as CockpitTab);
          scrollPageToTop();
        } else if (action.type === 'open_modal') {
          if (action.modal === 'zenith_audit') setZenithAuditOpen(true);
          if (action.modal === 'omni_palette') setOmniOpen(true);
        }
      }, 90);

      window.setTimeout(() => {
        setVirtualCursor((prev) => ({ ...prev, visible: false, clicking: false }));
      }, 1150);

      appendAriaClickEvent({
        actor: actorName,
        actionLabel: action.label,
        targetUiId: action.targetUiId,
        latencyMs,
        status: 'OK',
        detail: detail || `Subagent ${actorName} AI · AI Studio`,
      });
    },
    [appendAriaClickEvent]
  );

  // Global Ctrl+K / Cmd+K Omni-Palette & Esc listener
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOmniOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setOmniOpen(false);
        setZenithAuditOpen(false);
        setMobileRailOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const notifySyncPeers = useCallback((nextState?: OmegaSystemState) => {
    if (nextState) revisionRef.current = nextState.revision;
    try {
      broadcastRef.current?.postMessage({ type: 'sync', revision: nextState?.revision ?? Date.now() });
    } catch {
      // BroadcastChannel unavailable in restricted contexts
    }
  }, []);

  const lastReloadedBuildRef = useRef<string | null>(null);

  const checkFrontendBuildMismatch = useCallback((incomingBuild?: string) => {
    if (!incomingBuild || incomingBuild === APP_FRONTEND_BUILD_VERSION) return;
    if (lastReloadedBuildRef.current === incomingBuild) return;
    lastReloadedBuildRef.current = incomingBuild;
  }, []);

  useEffect(() => {
    let active = true;
    void fetch('/api/omega/project-versions', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && typeof data?.frontendBuildVersion === 'string') {
          setBuildLabel(data.frontendBuildVersion);
        }
      })
      .catch(() => {
        // Non-fatal public metadata fetch
      });
    return () => {
      active = false;
    };
  }, []);

  const handleLockSession = useCallback(() => {
    void fetchWithOperatorToken('/api/omega/operator/logout', { method: 'POST' }).catch(() => {});
    clearStoredOperatorToken();
    setOperatorTokenInput('');
    setOperatorAuthorized(false);
    setState(null);
    setAuthError(null);
    setError(null);
    setVmFullscreen(false);
  }, []);

  const loadState = useCallback(
    async (
      forceApplyChat: boolean = false,
      explicitToken?: string,
      silentCheck: boolean = false,
    ): Promise<boolean> => {
      try {
        const res = await fetchWithOperatorToken('/api/omega/state', { cache: 'no-store' }, explicitToken);
        const data = await res.json().catch(() => null);
        if (res.status === 401 || res.status === 503 || res.status === 400) {
          setOperatorAuthorized(false);
          setState(null);
          if (!silentCheck) {
            setAuthError(
              typeof data?.error === 'string' && data.error.trim()
                ? data.error
                : 'Nieprawidłowy token operatora.',
            );
          }
          return false;
        }
        if (data?.ok && isValidOmegaSystemState(data?.state)) {
          checkFrontendBuildMismatch(data.state.frontendBuildVersion);
          revisionRef.current = data.state.revision;
          setOperatorAuthorized(true);
          setAuthError(null);
          setError(null);
          setState(data.state);
          if (Array.isArray(data.chatMessages)) {
            const allMsgs = data.chatMessages as ChatTurnMessage[];
            setMessages((prev) =>
              resolveSyncedChatMessages(prev, allMsgs, {
                busy: busyRef.current,
                forceReplace: Boolean(forceApplyChat || data.chatReset || allMsgs.length === 0),
              })
            );
          }
          return true;
        } else {
          if (!silentCheck) {
            setError(typeof data?.error === 'string' ? data.error : 'Nie udało się załadować stanu Kernela Ring-0.');
          }
          return false;
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Błąd połączenia z serwerem Omega_OS.';
        if (!silentCheck) {
          if (!operatorAuthorized) {
            setAuthError(msg);
          } else {
            setError(msg);
          }
        }
        return false;
      }
    },
    [checkFrontendBuildMismatch, operatorAuthorized],
  );

  const handleOperatorAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = operatorTokenInput.trim();
    if (trimmed.length < OPERATOR_TOKEN_MIN_LENGTH) {
      setAuthError(`Token operatora musi mieć co najmniej ${OPERATOR_TOKEN_MIN_LENGTH} znaki.`);
      return;
    }
    setAuthChecking(true);
    setAuthError(null);
    try {
      setStoredOperatorToken(trimmed);
      const sessionRes = await fetchWithOperatorToken(
        '/api/omega/operator/session',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token: trimmed }),
        },
        trimmed,
      );
      const sessionData = await sessionRes.json().catch(() => null);
      if (!sessionRes.ok || sessionData?.ok === false) {
        clearStoredOperatorToken();
        setOperatorAuthorized(false);
        setAuthError(
          typeof sessionData?.error === 'string' && sessionData.error.trim()
            ? sessionData.error
            : 'Nieprawidłowy token operatora.',
        );
        return;
      }
      if (typeof sessionData?.sessionToken === 'string' && sessionData.sessionToken.startsWith('v1.')) {
        setStoredOperatorToken(sessionData.sessionToken);
      }
      await loadState(true, sessionData?.sessionToken || trimmed);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Nieprawidłowy token operatora.');
    } finally {
      setAuthChecking(false);
    }
  };

  const handleSelectProjectVersion = useCallback(
    async (versionId: ProjectVersionId) => {
      setSwitchingVersion(true);
      setError(null);
      try {
        const res = await fetchWithOperatorToken('/api/omega/project-version', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          cache: 'no-store',
          body: JSON.stringify({
            versionId,
            navigateToPrimaryTab: true,
            reason: 'cockpit_version_switcher',
          }),
        });
        const data = await res.json();
        if (data?.ok && data?.state) {
          revisionRef.current = data.state.revision;
          setState(data.state);
          if (data.state.uiDesign) {
            applyDesignCssVariablesToDocument(data.state.uiDesign);
          }
          notifySyncPeers(data.state);
        } else if (data?.error) {
          setError(data.error);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Błąd przełączania wersji projektu.');
      } finally {
        setSwitchingVersion(false);
      }
    },
    [notifySyncPeers]
  );

  const loadInferenceStatus = useCallback(async () => {
    try {
      const res = await fetchWithOperatorToken('/api/omega/inference/status', { cache: 'no-store' });
      const data = await res.json();
      if (data?.ok && Array.isArray(data.results)) {
        setInferenceResults(data.results);
      }
    } catch {
      // Non-fatal probe failure
    }
  }, []);

  const handleTestInferenceEngines = useCallback(async () => {
    setTestingEngines(true);
    setError(null);
    try {
      const res = await fetchWithOperatorToken('/api/omega/inference/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          engines: ['vllm_omega1', 'llama_server', 'hybrid_ssh_mcp', 'gemini', 'openrouter', 'openai', 'ollama_local', 'ollama_omega1'],
        }),
      });
      const data = await res.json();
      if (data?.ok && Array.isArray(data.results)) {
        setInferenceResults(data.results);
      } else {
        setError(data?.error || 'Nie udało się przetestować silników wnioskowania.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Błąd połączenia podczas testu silników.');
    } finally {
      setTestingEngines(false);
    }
  }, []);

  const handleToggleZeroAiLock = useCallback(async (locked: boolean) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetchWithOperatorToken('/api/omega/zero-ai-lock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ locked }),
      });
      const data = await res.json();
      if (data?.ok && isValidOmegaSystemState(data.state)) {
        revisionRef.current = Math.max(revisionRef.current, data.state.revision || 0);
        setState(data.state);
        if (Array.isArray(data.chatMessages)) {
          setMessages(data.chatMessages);
        }
      } else {
        setError(data?.error || 'Nie udało się zmienić stanu blokady 0 AI.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Błąd zmiany trybu 0 AI.');
    } finally {
      setBusy(false);
    }
  }, []);

  const handleProcessAllChatCommandsAndSync = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetchWithOperatorToken('/api/omega/chat/process-all-and-sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enforceZeroAi: true }),
      });
      const data = await res.json();
      if (data?.ok && data.state) {
        setState(data.state);
        if (Array.isArray(data.chatMessages)) {
          setMessages(data.chatMessages);
        }
      } else {
        setError(data?.error || 'Nie udało się przetworzyć poleceń z czatu i zsynchronizować systemu.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Błąd synchronizacji poleceń z czatu.');
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    void loadState(true, undefined, !operatorAuthorized);
    if (!operatorAuthorized) return;
    fetchWithOperatorToken('/api/omega/aria/status')
      .then((r) => r.json())
      .then((d) => {
        if (d && d.ok) {
          setAriaSubagentStatus(d as AriaSubagentStatus);
        }
        if (d?.backgroundAutomation) {
          setAriaBackgroundStatus(d.backgroundAutomation);
        }
      })
      .catch(() => {
        // Non-fatal
      });
  }, [operatorAuthorized, loadState]);

  useEffect(() => {
    if (!state?.removedSubsystems) return;
    if (
      state.removedSubsystems.biosphere &&
      state.removedSubsystems.missions &&
      activeTab === 'biosphere'
    ) {
      setActiveTab('cockpit');
    }
  }, [state?.removedSubsystems, activeTab]);

  useEffect(() => {
    if (!operatorAuthorized) return undefined;
    if (typeof BroadcastChannel !== 'undefined') {
      const channel = new BroadcastChannel('jyn_omega_os_sync_v65');
      broadcastRef.current = channel;
      channel.onmessage = () => {
        void loadState(true);
      };
      return () => {
        channel.close();
        broadcastRef.current = null;
      };
    }
    return undefined;
  }, [operatorAuthorized, loadState]);

  useEffect(() => {
    if (!operatorAuthorized) return undefined;
    const timer = window.setInterval(async () => {
      if (busyRef.current || busy || document.visibilityState !== 'visible') return;
      try {
        const res = await fetchWithOperatorToken('/api/omega/state?live=1', { cache: 'no-store' });
        const data = await res.json();
        if (data?.ok && isValidOmegaSystemState(data?.state)) {
          checkFrontendBuildMismatch(data.state.frontendBuildVersion);
          const incomingRev = typeof data.state.revision === 'number' ? data.state.revision : 0;
          if (incomingRev <= revisionRef.current || busyRef.current) return;
          revisionRef.current = incomingRev;
          setState(data.state);
          if (Array.isArray(data.chatMessages)) {
            const incoming = data.chatMessages as ChatTurnMessage[];
            setMessages((prev) =>
              resolveSyncedChatMessages(prev, incoming, {
                busy: busyRef.current,
                forceReplace: Boolean(data.chatReset || incoming.length === 0),
              })
            );
          }
        }
      } catch {
        // Ignore transient sync polling errors
      }
    }, 5000);
    return () => window.clearInterval(timer);
  }, [operatorAuthorized, busy, checkFrontendBuildMismatch]);

  const lastServerWorkspaceTabRef = useRef<string | null>(null);

  // Immediately synchronize CSS design variables & workspace tab ONLY when activeWorkspaceTab explicitly changes
  useEffect(() => {
    if (!state?.uiDesign) return;
    applyDesignCssVariablesToDocument(state.uiDesign);
    const nextUiRev = state.uiDesign.syncRevision || 0;
    const targetTab = state.uiDesign.activeWorkspaceTab;
    if (lastServerWorkspaceTabRef.current === null) {
      // On initial hydration, record baseline without hijacking default Mostek (cockpit) view
      lastServerWorkspaceTabRef.current = targetTab || 'cockpit';
      uiSyncRevisionRef.current = nextUiRev;
      return;
    }
    if (nextUiRev > uiSyncRevisionRef.current) {
      uiSyncRevisionRef.current = nextUiRev;
      if (
        targetTab &&
        targetTab !== lastServerWorkspaceTabRef.current &&
        (VALID_WORKSPACE_TABS as readonly string[]).includes(targetTab)
      ) {
        lastServerWorkspaceTabRef.current = targetTab;
        setActiveTab(targetTab as CockpitTab);
      }
    }
  }, [state?.uiDesign]);

  // Real-time SSE listener for Global Sync (Chat -> GUI/Design/Modules/Services) + fleet notifications
  useEffect(() => {
    if (!operatorAuthorized) return undefined;
    const applySsePayload = (raw: string) => {
      try {
        const parsed = JSON.parse(raw);
        const candidateState = parsed?.state;
        const nextState: OmegaSystemState | undefined = isValidOmegaSystemState(candidateState)
          ? candidateState
          : undefined;
        if (nextState) {
          checkFrontendBuildMismatch(nextState.frontendBuildVersion);
          if (typeof nextState.revision === 'number' && nextState.revision < revisionRef.current) {
            return;
          }
          revisionRef.current = nextState.revision;
          setState(nextState);
          if (nextState.uiDesign) {
            applyDesignCssVariablesToDocument(nextState.uiDesign);
          }
        }
        if (parsed?.uiDesign) {
          applyDesignCssVariablesToDocument(parsed.uiDesign);
        }
        if (
          typeof parsed?.activeTab === 'string' &&
          (VALID_WORKSPACE_TABS as readonly string[]).includes(parsed.activeTab)
        ) {
          setActiveTab(parsed.activeTab as CockpitTab);
        }
        const singleMsg = parsed?.message as ChatTurnMessage | undefined;
        const incomingChat = Array.isArray(parsed?.chatMessages)
          ? (parsed.chatMessages as ChatTurnMessage[])
          : undefined;
        const forceReplaceChat = Boolean(
          parsed?.chatReset || parsed?.forceReplaceChat || (incomingChat && incomingChat.length === 0)
        );
        if (incomingChat !== undefined || singleMsg) {
          setMessages((prev) =>
            resolveSyncedChatMessages(prev, incomingChat, {
              busy: busyRef.current,
              forceReplace: forceReplaceChat,
              singleChannelMessage: singleMsg,
            })
          );
        }
      } catch {
        // Ignore malformed SSE payload
      }
    };
    let activeController: AbortController | null = null;
    let reconnectTimer: number | null = null;
    let stopped = false;
    let retryDelayMs = 3000;

    const waitReconnect = (ms: number) =>
      new Promise<void>((resolve) => {
        reconnectTimer = window.setTimeout(() => {
          reconnectTimer = null;
          resolve();
        }, ms);
      });

    void (async () => {
      while (!stopped) {
        const controller = new AbortController();
        activeController = controller;
        let buffer = '';
        try {
          const response = await fetchWithOperatorToken('/api/omega/fleet/stream', {
            method: 'GET',
            headers: { Accept: 'text/event-stream' },
            signal: controller.signal,
          });
          if (!response.ok || !response.body) throw new Error(`SSE HTTP ${response.status}`);
          setSseConnected(true);
          retryDelayMs = 3000;
          const reader = response.body.getReader();
          const decoder = new TextDecoder();
          while (!stopped) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            let boundary = buffer.indexOf('\n\n');
            while (boundary >= 0) {
              const block = buffer.slice(0, boundary);
              buffer = buffer.slice(boundary + 2);
              const eventLine = block.split('\n').find((line) => line.startsWith('event:'));
              const dataLine = block.split('\n').find((line) => line.startsWith('data:'));
              const eventName = eventLine?.slice(6).trim() || '';
              const rawData = dataLine?.slice(5).trim() || '';
              if (rawData) {
                applySsePayload(rawData);
                try {
                  const parsed = JSON.parse(rawData);
                  if (eventName === 'aria_ui_action' && parsed?.uiAction) {
                    applyAriaUiAction(parsed.uiAction as AriaUiAction, parsed.latencyMs || 6.5, parsed.command);
                  }
                  if (eventName === 'aria_background_tick' && parsed?.backgroundAutomation) {
                    setAriaBackgroundStatus(parsed.backgroundAutomation);
                  }
                  if (eventName === 'aria_subagent_event' && parsed?.subagentStatus) {
                    setAriaSubagentStatus(parsed.subagentStatus as AriaSubagentStatus);
                  }
                  if (eventName === 'github_live_update') {
                    if (typeof parsed?.repo === 'string') setLastGithubRepo(parsed.repo.trim());
                    if (typeof parsed?.folderName === 'string') setLastGithubFolder(parsed.folderName.trim());
                    setGithubLiveSignal((prev) => prev + 1);
                  }
                } catch {
                  // Ignore malformed live event payload
                }
              }
              boundary = buffer.indexOf('\n\n');
            }
          }
        } catch {
          if (!controller.signal.aborted) setSseConnected(false);
        }

        if (stopped) break;
        setSseConnected(false);
        await waitReconnect(retryDelayMs);
        retryDelayMs = Math.min(10000, Math.round(retryDelayMs * 1.5));
      }
    })();

    return () => {
      stopped = true;
      if (reconnectTimer !== null) {
        window.clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
      activeController?.abort();
      setSseConnected(false);
    };
  }, [operatorAuthorized, applyAriaUiAction, checkFrontendBuildMismatch]);

  useEffect(() => {
    if (activeTab !== 'linux_ai' || !linuxStreaming) return;
    const timer = window.setInterval(async () => {
      try {
        const res = await fetch('/api/omega/linux-ai?tick=1');
        const data = await res.json();
        if (data?.ok && data?.state) {
          revisionRef.current = data.state.revision;
          setState(data.state);
        }
      } catch {
        // Ignore transient polling interruptions
      }
    }, 3000);
    return () => window.clearInterval(timer);
  }, [activeTab, linuxStreaming]);

  const syncInfrastructureNotifications = useCallback(async (force: boolean = false) => {
    try {
      await fetchWithOperatorToken('/api/omega/fleet/notifications/infrastructure-sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ force }),
      });
    } catch {
      // SSE remains the primary live notification channel.
    }
  }, []);

  const emitOmega1HyperAlarm = useCallback(async () => {
    setBusy(true);
    setError(null);
    setActiveTab('system_chat');
    setState((prev) =>
      prev
        ? {
            ...prev,
            siSphere: {
              ...prev.siSphere,
              activeChannel: 'monitor',
            },
          }
        : prev
    );
    try {
      const response = await fetchWithOperatorToken('/api/omega/hyperspatial/omega1-alarm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ source: 'hybrid' }),
      });
      const payload = await response.json();
      if (payload?.state) setState(payload.state);
      if (Array.isArray(payload?.chatMessages)) setMessages(payload.chatMessages);
      if (!response.ok || payload?.ok === false) {
        setError(payload?.error || 'OMEGA-1 nie zwróciła alarmu hiperprzestrzennego.');
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Błąd alarmu OMEGA-1.');
    } finally {
      setBusy(false);
    }
  }, []);

  // Automatic infrastructure telemetry chat polling disabled per operator directive.

  const busyRef = useRef(false);
  useEffect(() => {
    busyRef.current = busy;
  }, [busy]);

  const handleSendMessageRef = useRef<
    (
      text: string,
      attachments?: ChatFileAttachment[],
      opts?: { channelId?: ChatChannelId; responder?: AiResponderId }
    ) => Promise<void>
  >(async () => {});

  const handleRightDockSend = useCallback(async (text: string) => {
    await handleSendMessageRef.current(text, undefined, {
      channelId: 'all',
      responder: activeResponderRef.current || 'ai_system_linux_jedi',
    });
  }, []);

  const handleSendMessage = async (
    text: string,
    attachments?: ChatFileAttachment[],
    opts?: { channelId?: ChatChannelId; responder?: AiResponderId }
  ) => {
    busyRef.current = true;
    setBusy(true);
    setError(null);
    const activeChannel: ChatChannelId = opts?.channelId || state?.siSphere?.activeChannel || 'private';
    const activeResponder: AiResponderId = opts?.responder || state?.siSphere?.activeResponder || 'aria';

    const historyPayload = messages
      .filter((m) => m.id !== 'boot-jyn-1' && !m.id.startsWith('err-'))
      .slice(-16)
      .map((m) => ({
        role: m.role === 'operator' ? ('user' as const) : ('model' as const),
        text: m.text,
      }));

    const safeAttachments = attachments && attachments.length > 0 ? attachments : undefined;
    const displayText =
      text.trim() ||
      (safeAttachments
        ? `Przeanalizuj załączone pliki (${safeAttachments.map((a) => a.filename).join(', ')}).`
        : '');

    const opMsg: ChatTurnMessage = {
      id: `op-${Date.now()}`,
      role: 'operator',
      author: 'Mateusz Mitek (Operator)',
      channelId: activeChannel,
      timestamp: new Date().toISOString(),
      text: displayText,
      attachments: safeAttachments,
    };
    setMessages((prev) => [...prev, opMsg]);

    try {
      const res = await fetchWithOperatorToken('/api/omega/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: displayText,
          attachments: safeAttachments,
          history: historyPayload,
          channelId: activeChannel,
          responder: activeResponder,
        }),
      });
      const data = await res.json();
      if (data.state) {
        setState(data.state);
        if (data.state.uiDesign) {
          applyDesignCssVariablesToDocument(data.state.uiDesign);
        }
      }

      const latestUltima = data.state?.ultimaCore || state?.ultimaCore;
      const latestAgents = data.state?.customAiAgents || state?.customAiAgents;
      const respMeta = getAiResponderMeta(activeResponder, latestUltima, latestAgents);
      if (!res.ok || (!data.ok && !data.reply && !Array.isArray(data.chatMessages))) {
        const errText = data.error || `Błąd serwera (${res.status})`;
        setError(errText);
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: 'jyn',
            author: respMeta.authorLabel,
            aiPersonaId: activeResponder,
            timestamp: new Date().toISOString(),
            text: `⚠ ${errText}`,
          },
        ]);
        return;
      }

      if (Array.isArray(data.chatMessages)) {
        setMessages(data.chatMessages);
      } else {
        const jynMsg: ChatTurnMessage = {
          id: `ai-${Date.now()}`,
          role: 'jyn',
          author: respMeta.authorLabel,
          aiPersonaId: activeResponder,
          timestamp: new Date().toISOString(),
          text: data.reply || 'Brak odpowiedzi z jądra.',
          intentCategory: data.intentCategory,
          model: data.model,
          executionMs: data.executionMs,
          execBlock: data.execBlock,
          codec: data.codec,
          solarBodies: data.solarBodies,
          images: data.images,
          attachments: data.attachments,
          appliedActions: data.appliedActions,
          interactiveActions: data.interactiveActions,
          inlineChart: data.inlineChart,
          fleetNotification: data.fleetNotification,
        };
        setMessages((prev) => [...prev, jynMsg]);
      }
      if (data.subagentStatus) {
        setAriaSubagentStatus(data.subagentStatus as AriaSubagentStatus);
        if (typeof data.reply === 'string') {
          setLastAriaOutput({
            command: displayText,
            reply: data.reply,
            model: data.model || 'Aria AI Subagent',
            kind: data.intentCategory || 'aria_subagent',
            executedTools: Array.isArray(data.appliedActions) ? data.appliedActions : [],
            images: Array.isArray(data.images) ? data.images : undefined,
            latencyMs: typeof data.executionMs === 'number' ? data.executionMs : 9.0,
            ok: Boolean(data.ok),
            timestampIso: new Date().toISOString(),
          });
        }
      }
      if (data.uiAction) {
        applyAriaUiAction(data.uiAction as AriaUiAction, data.executionMs || 9.0, displayText.slice(0, 44));
      }
      if (data.state) notifySyncPeers(data.state);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Błąd komunikacji z kanałem AI (ai-root).');
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };
  handleSendMessageRef.current = handleSendMessage;

  const handleRunModuleAction = async (moduleId: string, action: string) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/omega/module-action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ moduleId, action }),
      });
      const data: KernelExecResult & { chatMessages?: ChatTurnMessage[] } = await res.json();
      if (data.state) {
        setState(data.state);
        notifySyncPeers(data.state);
      }
      if (Array.isArray(data.chatMessages) && data.chatMessages.length > 0) {
        setMessages(data.chatMessages);
      } else {
        const activeAi = state?.customAiAgents?.find((a) => a.active);
        setMessages((prev) => [
          ...prev,
          {
            id: `mod-${Date.now()}`,
            role: 'jyn',
            author: activeAi
              ? `${activeAi.name} (${activeAi.codename} · ROOT UID=0)`
              : 'Omega_OS Ring-0 Kernel (ROOT UID=0 · Bez AI)',
            aiPersonaId: activeAi ? activeAi.id : 'operator_root',
            timestamp: new Date().toISOString(),
            text: data.output,
            intentCategory: data.intentCategory,
            executionMs: data.executionMs,
            codec: data.codec,
            solarBodies: data.solarBodies,
            images: data.images,
          },
        ]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Błąd wykonania akcji modułu.');
    } finally {
      setBusy(false);
    }
  };

  const handleExecuteTerminal = async (command: string) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetchWithOperatorToken('/api/omega/exec', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command }),
      });
      const data: KernelExecResult = await res.json();
      if (data.state) {
        setState(data.state);
        notifySyncPeers(data.state);
      }
      setTerminalHistory((prev) => [data, ...prev]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Błąd egzekucji polecenia terminala.');
    } finally {
      setBusy(false);
    }
  };

  const handleSelectModel = async (model: string) => {
    try {
      const res = await fetchWithOperatorToken('/api/omega/model', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model }),
      });
      const data = await res.json();
      if (data?.state) {
        setState(data.state);
        notifySyncPeers(data.state);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Błąd przełączania modelu.');
    }
  };

  const handleConnectLinuxJediVm = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetchWithOperatorToken('/api/omega/chat/connect-linux-jedi-vm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reason: 'ui_connect_linux_jedi_vm',
          channelId: state?.siSphere?.activeChannel || 'private',
        }),
      });
      const data = await res.json();
      if (data?.ok && data?.state) {
        setState(data.state);
        if (Array.isArray(data.chatMessages)) {
          setMessages(data.chatMessages);
        }
        notifySyncPeers(data.state);
      } else if (data?.error) {
        setError(data.error);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Błąd podłączania czatu do VM Linux_Jedi @ OMEGA-1.');
    } finally {
      setBusy(false);
    }
  };

  const handleRecalculateCodec = async (val: number) => {
    await handleSendMessage(`chroma ${val}`);
  };

  const handleRenderVisual = async (prompt: string, targetMessageId?: string, style?: RenderStylePreset) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/omega/render-visual', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, targetMessageId, style }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok || !data.image) {
        setError(data.error || 'Nie udało się wyrenderować grafiki.');
        return;
      }
      if (data.state) {
        setState(data.state);
        notifySyncPeers(data.state);
      }
      if (Array.isArray(data.chatMessages) && data.chatMessages.length > 0) {
        setMessages(data.chatMessages);
      } else if (targetMessageId) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === targetMessageId
              ? { ...m, images: [...(m.images || []), data.image] }
              : m
          )
        );
      } else {
        const activeAi = state?.customAiAgents?.find((a) => a.active);
        setMessages((prev) => [
          ...prev,
          {
            id: `vis-${Date.now()}`,
            role: 'jyn',
            author: activeAi
              ? `${activeAi.name} (${activeAi.codename} · ROOT UID=0)`
              : 'Omega_OS Ring-0 Kernel (ROOT UID=0 · Bez AI)',
            aiPersonaId: activeAi ? activeAi.id : 'operator_root',
            timestamp: new Date().toISOString(),
            text: `Wyrenderowano grafikę w OMEGA-RENDER-ENGINE dla: "${prompt}"`,
            model: data.model,
            images: [data.image],
          },
        ]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Błąd renderowania grafiki.');
    } finally {
      setBusy(false);
    }
  };

  const handleFleetAction = async (actionType: FleetCommandActionType, shipId?: string) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/omega/fleet/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ actionType, shipId, postToChat: true }),
      });
      const data = await res.json();
      if (data?.state) {
        setState(data.state);
        notifySyncPeers(data.state);
      }
      if (Array.isArray(data?.chatMessages) && data.chatMessages.length > 0) {
        setMessages(data.chatMessages);
      }
      if (!res.ok || data?.ok === false) {
        setError(data?.error || 'Nie udało się wykonać akcji floty Omega-Core.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Błąd wykonania akcji floty Omega-Core.');
    } finally {
      setBusy(false);
    }
  };

  const handleEmitHyperspatialAlert = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetchWithOperatorToken('/api/omega/hyperspatial/emit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json();
      if (data?.state) {
        setState(data.state);
        notifySyncPeers(data.state);
      }
      if (Array.isArray(data?.chatMessages) && data.chatMessages.length > 0) {
        setMessages(data.chatMessages);
      }
      if (!res.ok || data?.ok === false) {
        setError(data?.error || 'Nie udało się odebrać transmisji hiperprzestrzennej.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Błąd odbioru transmisji hiperprzestrzennej.');
    } finally {
      setBusy(false);
    }
  };

  const handleLaunchGlobalBroadcast = async (message: string, bandLabel?: string) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetchWithOperatorToken('/api/omega/hyperspatial/global-broadcast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, bandLabel }),
      });
      const data = await res.json();
      if (data?.state) {
        setState(data.state);
        notifySyncPeers(data.state);
      }
      if (Array.isArray(data?.chatMessages) && data.chatMessages.length > 0) {
        setMessages(data.chatMessages);
      }
      if (!res.ok || data?.ok === false) {
        setError(data?.error || 'Nie udało się nadać globalnej transmisji OMEGA-1.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Błąd globalnej transmisji OMEGA-1.');
    } finally {
      setBusy(false);
    }
  };

  const handleEmitFleetNotification = async (shipId?: string) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetchWithOperatorToken('/api/omega/fleet/notifications/emit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(shipId ? { shipId } : {}),
      });
      const data = await res.json();
      if (data?.state) {
        setState(data.state);
        notifySyncPeers(data.state);
      }
      if (Array.isArray(data?.chatMessages) && data.chatMessages.length > 0) {
        setMessages(data.chatMessages);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Błąd wysyłania powiadomienia z floty.');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleFleetNotifications = async () => {
    try {
      const res = await fetchWithOperatorToken('/api/omega/fleet/notifications/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (data?.ok && data.state) {
        setState(data.state);
        notifySyncPeers(data.state);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Błąd przełączania powiadomień floty.');
    }
  };

  const handleFetchWebImage = async (url: string, caption?: string) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetchWithOperatorToken('/api/omega/vision-fetch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url, caption }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        setError(data?.error || 'Nie udało się pobrać obrazu przez bramkę Proxy-Vision.');
        return;
      }
      if (data.state) {
        setState(data.state);
        notifySyncPeers(data.state);
      }
      if (Array.isArray(data.chatMessages) && data.chatMessages.length > 0) {
        setMessages(data.chatMessages);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Błąd bramki Proxy-Vision AI.');
    } finally {
      setBusy(false);
    }
  };

  const handleTriggerProactiveThought = async (manual: boolean = true) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/omega/aria/proactive', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ manual }),
      });
      const data = await res.json();
      if (data?.ok) {
        if (data.backgroundAutomation) {
          setAriaBackgroundStatus(data.backgroundAutomation);
        }
        if (data.state) {
          setState(data.state);
          notifySyncPeers(data.state);
        }
        if (Array.isArray(data.chatMessages) && data.chatMessages.length > 0) {
          setMessages(data.chatMessages);
        } else if (data.message) {
          setMessages((prev) => [...prev, data.message]);
        } else if (data.reply) {
          setMessages((prev) => [
            ...prev,
            {
              id: `aria-proactive-${Date.now()}`,
              role: 'jyn',
              author: 'Aria (ARIA-OMEGA-CORE · ROOT UID=0)',
              aiPersonaId: 'aria',
              timestamp: new Date().toISOString(),
              text: data.reply,
              intentCategory: data.intentCategory || 'aria_proactive_chat',
              model: data.model,
              executionMs: data.executionMs,
              isAutonomousProactive: true,
            },
          ]);
        }
      } else {
        setError(data?.error || 'Nie udało się wygenerować autonomicznej wiadomości Arii.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Błąd połączenia z autonomicznym czatem Arii.');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleAriaProactive = async (enabled: boolean) => {
    setError(null);
    try {
      const res = await fetch('/api/omega/aria/proactive', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled }),
      });
      const data = await res.json();
      if (data?.ok) {
        if (data.backgroundAutomation) setAriaBackgroundStatus(data.backgroundAutomation);
        if (data.state) {
          setState(data.state);
          notifySyncPeers(data.state);
        }
      } else if (data?.error) {
        setError(data.error);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Błąd przełączania proaktywnego czatu Arii.');
    }
  };

  const handleManageSubsystems = async (
    operation: 'purge' | 'restore',
    targets: SubsystemKey[] = ['fleet', 'missions', 'biosphere']
  ) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/omega/subsystems/${operation}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targets, postToChat: true }),
      });
      const data = await res.json();
      if (data?.ok && data.state) {
        setState(data.state);
        if (Array.isArray(data.chatMessages) && data.chatMessages.length > 0) {
          setMessages(data.chatMessages);
        }
        notifySyncPeers(data.state);
      } else if (data?.error) {
        setError(data.error);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Błąd zarządzania modułami Flota/Misje/Biosfera.');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleDuplex = async () => {
    try {
      const nextEnabled = !(state?.autonomousDuplexEnabled ?? false);
      const res = await fetchWithOperatorToken('/api/omega/chat/toggle-duplex', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: nextEnabled }),
      });
      const data = await res.json();
      if (data?.ok && data.state) {
        setState(data.state);
        notifySyncPeers(data.state);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Błąd przełączania czatu obustronnego.');
    }
  };

  const handleToggleProactiveInitiative = async (enabled: boolean) => {
    setError(null);
    try {
      const res = await fetchWithOperatorToken('/api/omega/chat/initiative', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled }),
      });
      const data = await res.json();
      if (data?.ok && data.state) {
        setState(data.state);
        if (Array.isArray(data.chatMessages)) {
          setMessages(data.chatMessages);
        }
        notifySyncPeers(data.state);
      } else if (data?.error) {
        setError(data.error);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Błąd przełączania Inicjatywy Własnej w czacie.');
    }
  };

  const handleTriggerProactiveInitiativeNow = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetchWithOperatorToken('/api/omega/chat/initiative', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ triggerNow: true }),
      });
      const data = await res.json();
      if (data?.ok) {
        if (data.state) {
          setState(data.state);
          notifySyncPeers(data.state);
        }
        if (Array.isArray(data.chatMessages)) {
          setMessages(data.chatMessages);
        } else if (data.message) {
          setMessages((prev) => [...prev, data.message]);
        }
      } else if (data?.error) {
        setError(data.error);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Błąd wywołania wiadomości z inicjatywy własnej.');
    } finally {
      setBusy(false);
    }
  };

  const handleUploadChatAttachment = async (file: File): Promise<ChatFileAttachment | null> => {
    setError(null);
    const contentBase64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = typeof reader.result === 'string' ? reader.result : '';
        const base64 = result.includes(',') ? result.split(',')[1] || '' : result;
        resolve(base64);
      };
      reader.onerror = () => reject(new Error('Nie udało się odczytać załącznika.'));
      reader.readAsDataURL(file);
    });
    const res = await fetchWithOperatorToken('/api/omega/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        filename: file.name || `upload-${Date.now()}.bin`,
        mimeType: file.type || 'application/octet-stream',
        contentBase64,
      }),
    });
    const data = await res.json();
    if (!res.ok || !data?.ok || !data?.attachment) {
      const msg = data?.error || 'Nie udało się wysłać załącznika na serwer.';
      setError(msg);
      throw new Error(msg);
    }
    return data.attachment as ChatFileAttachment;
  };

  const handleFetchWebImageInChat = async (url: string, caption?: string): Promise<void> => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetchWithOperatorToken('/api/omega/vision-fetch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url, caption }),
      });
      const data = await res.json();
      if (data?.ok) {
        if (data.state) {
          setState(data.state);
          notifySyncPeers(data.state);
        }
        if (Array.isArray(data.chatMessages)) {
          setMessages(data.chatMessages);
        } else if (data.message) {
          setMessages((prev) => [...prev, data.message]);
        }
      } else {
        setError(data?.error || 'Nie udało się pobrać zdjęcia z sieci (Proxy-Vision v23).');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Błąd pobierania zdjęcia przez Proxy-Vision v23.');
    } finally {
      setBusy(false);
    }
  };

  const handleRunAutonomousCycle = async (task?: string) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/omega/linux-ai/cycle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(task ? { task } : {}),
      });
      const data = await res.json();
      if (data?.ok && data?.state) {
        setState(data.state);
        notifySyncPeers(data.state);
      } else {
        setError(data?.error || 'Nie udało się uruchomić cyklu AI w Hybrid Linux.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Błąd wykonania cyklu autonomicznego AI.');
    } finally {
      setBusy(false);
    }
  };

  const handleManageVm = async (vmId: string, operation: string) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/omega/vm/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ vmId, operation }),
      });
      const data: KernelExecResult = await res.json();
      if (data?.state) {
        setState(data.state);
        notifySyncPeers(data.state);
      }
      if (!data?.ok) {
        setError(data?.output || 'Nie udało się wykonać operacji GCE VM.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Błąd zarządzania flotą GCE VM.');
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateRemoteConfig = async (patch: {
    activeTargetId?: string;
    qualityMode?: RemoteQualityMode;
    protocolProfile?: RemoteProtocolProfile;
    jynGuiMirrorActive?: boolean;
  }) => {
    try {
      const res = await fetch('/api/omega/remote-link/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (data?.ok && data?.state) {
        setState(data.state);
        notifySyncPeers(data.state);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Błąd aktualizacji konfiguracji OMEGA-REMOTE-LINK.');
    }
  };

  const handleUpdatePersona = async (patch: {
    mode?: JynPersonaMode;
    silentWatchAutopilot?: boolean;
    warmAmbiance?: boolean;
    unscriptedMode?: boolean;
    autonomyLevel?: 'MAX_UNRESTRICTED' | 'STANDARD';
  }) => {
    setError(null);
    try {
      const res = await fetch('/api/omega/persona', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (data?.state) {
        setState(data.state);
        notifySyncPeers(data.state);
      }
      if (!data?.ok && data?.error) {
        setError(data.error);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Zmiana zablokowana przez politykę jądra OMEGA.');
    }
  };

  const handleRenderEngineImage = async (params: {
    prompt: string;
    style: RenderStylePreset;
    aspectRatio: RenderAspectRatio;
    resolution: RenderResolution;
    pipeline: RenderPipelineMode;
    postToChat: boolean;
  }): Promise<RenderArtifactRecord | null> => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/omega/render-engine/render', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...params, triggeredBy: 'operator' }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        setError(data?.error || 'Błąd renderowania w JYN-RENDER-ENGINE-v1.');
        return null;
      }
      if (data.state) {
        setState(data.state);
        notifySyncPeers(data.state);
      }
      if (Array.isArray(data.chatMessages) && data.chatMessages.length > 0) {
        setMessages(data.chatMessages);
      }
      return (data.artifact as RenderArtifactRecord) || null;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Błąd komunikacji z silnikiem JYN-RENDER-ENGINE-v1.');
      return null;
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateRenderEngineConfig = async (patch: {
    activePipeline?: RenderPipelineMode;
    defaultStyle?: RenderStylePreset;
    defaultAspectRatio?: RenderAspectRatio;
    defaultResolution?: RenderResolution;
  }) => {
    try {
      const res = await fetch('/api/omega/render-engine/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (data?.ok && data?.state) {
        setState(data.state);
        notifySyncPeers(data.state);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Błąd konfiguracji JYN-RENDER-ENGINE-v1.');
    }
  };

  const handleAuditDesignerArchive = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/omega/render-engine/archive-audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (data?.ok && data?.state) {
        setState(data.state);
        notifySyncPeers(data.state);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Błąd audytu archiwum Microsoft Designer.');
    } finally {
      setBusy(false);
    }
  };

  const handleExecuteRemoteCommand = async (command: string): Promise<KernelExecResult | null> => {
    try {
      const res = await fetchWithOperatorToken('/api/omega/exec', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command }),
      });
      const data: KernelExecResult = await res.json();
      if (data?.state) {
        setState(data.state);
        notifySyncPeers(data.state);
      }
      return data;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Błąd autoryzacji terminala zdalnego.');
      return null;
    }
  };

  const handleSyncNow = async () => {
    setSyncing(true);
    setError(null);
    try {
      const res = await fetch('/api/omega/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: 'operator_manual_sync' }),
      });
      const data = await res.json();
      if (data?.ok && data?.state) {
        setState(data.state);
        if (Array.isArray(data.chatMessages)) {
          setMessages(data.chatMessages);
        }
        if (data.backgroundAutomation) {
          setAriaBackgroundStatus(data.backgroundAutomation);
        } else {
          fetch('/api/omega/aria/status')
            .then((r) => r.json())
            .then((d) => {
              if (d?.ok) setAriaSubagentStatus(d as AriaSubagentStatus);
              if (d?.backgroundAutomation) setAriaBackgroundStatus(d.backgroundAutomation);
            })
            .catch(() => {});
        }
        notifySyncPeers(data.state);
      } else {
        setError(data?.error || 'Nie udało się zsynchronizować aplikacji.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Błąd synchronizacji aplikacji.');
    } finally {
      setSyncing(false);
    }
  };

  const handleSyncProjectV9 = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/omega/project-v9/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: 'cockpit_project_v9_sync' }),
      });
      const data = await res.json();
      if (data?.ok && data?.state) {
        setState(data.state);
        if (Array.isArray(data.chatMessages)) {
          setMessages(data.chatMessages);
        }
        notifySyncPeers(data.state);
      } else {
        setError(data?.error || 'Nie udało się zsynchronizować projektu PROJECT-APEX-SYNC-v9.0.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Błąd synchronizacji PROJECT-APEX-SYNC-v9.0.');
    } finally {
      setBusy(false);
    }
  };

  const handleSwitchSiSphereChannel = async (patch: {
    activeChannel?: ChatChannelId;
    activeResponder?: AiResponderId;
  }) => {
    setError(null);
    if (patch.activeChannel) {
      const targetChannel = patch.activeChannel;
      setState((prev) =>
        prev
          ? {
              ...prev,
              siSphere: {
                ...prev.siSphere,
                activeChannel: targetChannel,
              },
            }
          : prev
      );
    }
    try {
      const res = await fetch('/api/omega/si-sphere/channel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (data?.ok && data?.state) {
        revisionRef.current = Math.max(revisionRef.current, data.state.revision || 0);
        setState(data.state);
        notifySyncPeers(data.state);
      } else if (data?.error) {
        setError(data.error);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Błąd przełączania kanału komunikacji.');
    }
  };

  const handleUpdatePromptConfig = async (patch: Partial<AiPromptConfig>) => {
    setError(null);
    try {
      const res = await fetch('/api/omega/ai/prompt-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (data?.ok && data?.state) {
        setState(data.state);
        notifySyncPeers(data.state);
      } else if (data?.error) {
        setError(data.error);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Błąd konfiguracji promptu SI.');
    }
  };

  const handleCreateCustomAi = async (input: {
    name: string;
    role?: string;
    personality?: string;
    rootAccess?: boolean;
    backgroundAutonomy?: boolean;
    accentColor?: CustomAiAccentColor;
    activateInChat?: boolean;
  }) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetchWithOperatorToken('/api/omega/ai/agents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      const data = await res.json();
      if (data?.ok && data?.state) {
        setState(data.state);
        if (Array.isArray(data.chatMessages) && data.chatMessages.length > 0) {
          setMessages(data.chatMessages);
        }
        notifySyncPeers(data.state);
      } else if (data?.error) {
        setError(data.error);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Błąd rejestracji nowego AI.');
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateCustomAi = async (id: string, patch: Partial<CustomAiAgent>) => {
    setError(null);
    try {
      const res = await fetchWithOperatorToken(`/api/omega/ai/agents/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (data?.ok && data?.state) {
        setState(data.state);
        notifySyncPeers(data.state);
      } else if (data?.error) {
        setError(data.error);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Błąd aktualizacji AI.');
    }
  };

  const handleDeleteCustomAi = async (id: string) => {
    setError(null);
    try {
      const res = await fetchWithOperatorToken(`/api/omega/ai/agents/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (data?.ok && data?.state) {
        setState(data.state);
        notifySyncPeers(data.state);
      } else if (data?.error) {
        setError(data.error);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Błąd usuwania AI.');
    }
  };

  const handleDeployChatProject = async (input: {
    codeName: string;
    title: string;
    summary: string;
    components?: string[];
  }) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetchWithOperatorToken('/api/omega/projects/deploy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      const data = await res.json();
      if (data?.ok && data?.state) {
        setState(data.state);
        if (Array.isArray(data.chatMessages) && data.chatMessages.length > 0) {
          setMessages(data.chatMessages);
        }
        notifySyncPeers(data.state);
      } else if (data?.error) {
        setError(data.error);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Błąd wdrażania projektu z czatu.');
    } finally {
      setBusy(false);
    }
  };

  const handleProvisionAiRoot = async (id: string) => {
    setError(null);
    try {
      const res = await fetchWithOperatorToken(`/api/omega/ai/agents/${encodeURIComponent(id)}/configure-root`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (data?.ok && data?.state) {
        setState(data.state);
        notifySyncPeers(data.state);
      } else if (data?.error) {
        setError(data.error);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Błąd nadawania uprawnień ROOT dla AI.');
    }
  };

  const handleSyncDelta9 = async (postToChat: boolean = false) => {
    setError(null);
    try {
      const res = await fetch('/api/omega/delta9/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: 'ui_delta9_sync', postToChat }),
      });
      const data = await res.json();
      if (data?.ok && data?.state) {
        setState(data.state);
        if (Array.isArray(data.chatMessages) && data.chatMessages.length > 0) {
          setMessages(data.chatMessages);
        }
        notifySyncPeers(data.state);
      } else if (data?.error) {
        setError(data.error);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Błąd synchronizacji Projektu Delta-9.');
    }
  };

  const handleMigrateDelta9 = async () => {
    setError(null);
    try {
      const res = await fetch('/api/omega/delta9/migrate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (data?.ok && data?.state) {
        setState(data.state);
        notifySyncPeers(data.state);
      } else if (data?.error) {
        setError(data.error);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Błąd migracji bazy Projektu Delta-9.');
    }
  };

  const handleQueryDelta9 = async (queryKey: Delta9QueryKey): Promise<Delta9QueryResult | null> => {
    try {
      const res = await fetch('/api/omega/delta9/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ queryKey }),
      });
      const data = await res.json();
      if (data?.ok && data?.result) {
        return data.result as Delta9QueryResult;
      }
    } catch {
      // Non-fatal query failure
    }
    return null;
  };

  const handleImportAiStudio = async (input: {
    packageName?: string;
    payloadText: string;
    applyToTarget?: 'full_auto' | 'modules' | 'ui_design' | 'delta9';
  }): Promise<{ ok: boolean; blocked: boolean; message: string; sha256?: string }> => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/omega/ai-studio/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      const data = await res.json();
      if (data?.state) {
        setState(data.state);
        notifySyncPeers(data.state);
      }
      if (!data?.ok) {
        const msg = data?.message || data?.error || 'Import AI Studio został odrzucony.';
        if (!data?.blocked) setError(msg);
        return { ok: false, blocked: Boolean(data?.blocked), message: msg, sha256: data?.sha256 };
      }
      return {
        ok: true,
        blocked: false,
        message: data.message || 'Zaimportowano pomyślnie.',
        sha256: data.sha256,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Błąd połączenia z mostem importu AI Studio.';
      setError(msg);
      return { ok: false, blocked: false, message: msg };
    } finally {
      setBusy(false);
    }
  };

  const handleRing0SelfModify = async (input: {
    targetKind: 'module' | 'fleet_ship' | 'ui_design' | 'system_optimization';
    targetId?: string;
    patch?: Record<string, unknown>;
    summary?: string;
  }): Promise<{ ok: boolean; message: string; sha256?: string }> => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/omega/ring0/self-modify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      const data = await res.json();
      if (data?.ok && data?.state) {
        setState(data.state);
        notifySyncPeers(data.state);
        return { ok: true, message: data.message || 'Samomodyfikacja wykonana.', sha256: data.sha256 };
      }
      const msg = data?.error || data?.message || 'Nie udało się wykonać samomodyfikacji Ring-0.';
      setError(msg);
      return { ok: false, message: msg };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Błąd silnika samomodyfikacji Ring-0.';
      setError(msg);
      return { ok: false, message: msg };
    } finally {
      setBusy(false);
    }
  };

  const handleRunBlueprintScan = async (postToChat: boolean = false) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/omega/blueprint/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ triggerReason: 'ui_blueprint_scan_repair', postToChat }),
      });
      const data = await res.json();
      if (data?.ok && data?.state) {
        setState(data.state);
        if (Array.isArray(data.chatMessages) && data.chatMessages.length > 0) {
          setMessages(data.chatMessages);
        }
        notifySyncPeers(data.state);
      } else {
        setError(data?.error || 'Nie udało się przeskanować grafu Blueprint.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Błąd diagnostyki Blueprint UE5.');
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateUiDesign = async (patch: GlobalUiDesignPatch) => {
    setError(null);
    try {
      const res = await fetch('/api/omega/ui-design', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (data?.ok && data?.state) {
        setState(data.state);
        applyDesignCssVariablesToDocument(data.state.uiDesign);
        notifySyncPeers(data.state);
      } else if (data?.error) {
        setError(data.error);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Błąd globalnej synchronizacji designu GUI.');
    }
  };

  const handleManageModule = async (
    moduleId: string,
    operation: 'toggle_status' | 'restart' | 'rebuild_all_visual' | 'activate_all'
  ) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/omega/modules/manage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ moduleId, operation }),
      });
      const data = await res.json();
      if (data?.state) {
        setState(data.state);
        applyDesignCssVariablesToDocument(data.state.uiDesign);
        notifySyncPeers(data.state);
      }
      if (!data?.ok && data?.output) {
        setError(data.output);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Błąd zarządzania usługą modułu.');
    } finally {
      setBusy(false);
    }
  };

  const handleOmega1Action = async (
    action: Omega1InteractiveAction,
    payload?: {
      assets?: Array<{
        filename: string;
        kind?: 'note' | 'photo' | 'other';
        sizeBytes?: number;
        previewText?: string;
      }>;
    }
  ) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/omega/omega1/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, payload }),
      });
      const data = await res.json();
      if (data?.state) {
        setState(data.state);
        applyDesignCssVariablesToDocument(data.state.uiDesign);
        notifySyncPeers(data.state);
      }
      if (!data?.ok) {
        setError(data?.error || data?.output || 'Nie udało się wykonać operacji Omega_1.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Błąd komunikacji z rdzeniem Omega_1.');
    } finally {
      setBusy(false);
    }
  };

  const handleUniversalCoreAction = async (
    action: UniversalCoreInteractiveAction,
    payload?: {
      inputData?: string;
      seed?: string;
      targetPercent?: number;
      equation?: string;
    }
  ) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/omega/universal-core/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, payload }),
      });
      const data = await res.json();
      if (data?.state) {
        setState(data.state);
        applyDesignCssVariablesToDocument(data.state.uiDesign);
        notifySyncPeers(data.state);
      }
      if (!data?.ok) {
        setError(data?.error || data?.output || 'Nie udało się wykonać akcji aktualizacji rdzenia.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Błąd komunikacji z silnikiem Universal Core.');
    } finally {
      setBusy(false);
    }
  };

  const handleExecuteInteractiveAction = async (action: ChatInteractiveAction) => {
    const kind = action.kind || 'fleet';
    const payload = (action.payload || '').trim();

    if (kind === 'tab') {
      if ((VALID_WORKSPACE_TABS as readonly string[]).includes(payload)) {
        setActiveTab(payload as CockpitTab);
        scrollPageToTop();
      }
      return;
    }

    if (kind === 'theme') {
      const validThemes = new Set([
        'cyber_emerald',
        'tactical_amber',
        'quantum_cobalt',
        'obsidian_mono',
        'clinical_light',
      ]);
      if (validThemes.has(payload)) {
        await handleUpdateUiDesign({
          themePreset: payload as GlobalUiDesignPatch['themePreset'],
          summary: `AI przycisk czatu → motyw ${payload}`,
        });
      }
      return;
    }

    if (kind === 'layout') {
      if (payload === 'grid' || payload === 'table' || payload === 'grouped') {
        await handleUpdateUiDesign({
          moduleLayout: payload,
          activeWorkspaceTab: 'modules',
          summary: `AI przycisk czatu → układ modułów ${payload}`,
        });
        setActiveTab('modules');
        scrollPageToTop();
      }
      return;
    }

    if (kind === 'sync') {
      await handleSyncNow();
      return;
    }

    if (kind === 'module') {
      if (payload === 'rebuild_all_visual' || payload === 'activate_all') {
        await handleManageModule('all', payload);
        return;
      }
      const [modId, rawOp] = payload.split(':').map((s) => s.trim());
      const op: 'toggle_status' | 'restart' | 'rebuild_all_visual' | 'activate_all' =
        rawOp === 'toggle_status' || rawOp === 'restart' || rawOp === 'rebuild_all_visual' || rawOp === 'activate_all'
          ? rawOp
          : 'restart';
      await handleManageModule(modId || 'all', op);
      return;
    }

    if (kind === 'terminal') {
      await handleExecuteTerminal(payload || action.label);
      return;
    }

    if (kind === 'chart') {
      const chartPromptMap: Record<string, string> = {
        resources: 'Pokaż aktualny wykres zasobów CPU, RAM i systemu',
        agents: 'Pokaż wykres i status wszystkich agentów AI',
        terminal: 'Pokaż wykres aktywności Terminala ROOT i komend',
        modules: 'Pokaż wykres modułów według kategorii',
        fleet: 'Pokaż wykres mocy reaktorów całej floty',
        delta9: 'Pokaż wykres tablic Projektu Delta-9',
        biodomes: 'Pokaż wykres produkcji tlenu O2 w biokopułach',
      };
      await handleSendMessage(chartPromptMap[payload] || 'Pokaż wykres telemetrii na żywo');
      return;
    }

    if (kind === 'prompt') {
      await handleSendMessage(payload || action.label);
      return;
    }

    await handleFleetAction(action.actionType, action.targetShipId);
  };

  const handlePullGitHubMain = async () => {
    setGithubSyncing(true);
    setError(null);
    const t0 = performance.now();
    try {
      const res = await fetchWithOperatorToken('/api/omega/github/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'pull', message: 'Omega_OS Zenith: pull latest main' }),
      });
      const data = await res.json();
      if (data?.state) {
        setState(data.state);
        notifySyncPeers(data.state);
      }
      if (Array.isArray(data?.chatMessages) && data.chatMessages.length > 0) {
        setMessages(data.chatMessages);
      }
      appendAriaClickEvent({
        actor: 'Operator',
        actionLabel: `GitHub Pull (${data?.sync?.headCommit || '6a0e5c6f'})`,
        targetUiId: 'rail-github-pull',
        latencyMs: performance.now() - t0,
        status: data?.ok ? 'OK' : 'WARN',
        detail: data?.sync?.latestSubject?.slice(0, 42) || 'Rush47/JYN_OMEGA_OS@main',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Błąd synchronizacji z GitHub main.');
    } finally {
      setGithubSyncing(false);
    }
  };

  const handleTriggerAriaDemoClick = async () => {
    const targetIds = ['kpi-mcp', 'btn-omega1-sync', 'nav-omega1_bridge', 'kpi-fleet'];
    const targetId = targetIds[Math.floor(Date.now() / 1000) % targetIds.length];
    const el = document.querySelector(`[data-ui-id="${targetId}"]`) as HTMLElement | null;
    const rect = el?.getBoundingClientRect();
    const destX = rect ? Math.round(rect.left + rect.width * 0.5) : Math.round(window.innerWidth * 0.45);
    const destY = rect ? Math.round(rect.top + rect.height * 0.5) : 140;

    setVirtualCursor({
      visible: true,
      x: Math.max(40, destX - 140),
      y: Math.max(40, destY + 70),
      clicking: false,
      label: `Aria → ${targetId}`,
    });

    await new Promise((r) => window.setTimeout(r, 80));
    setVirtualCursor({
      visible: true,
      x: destX,
      y: destY,
      clicking: true,
      label: `${activeAiNameRef.current} · Klik ${targetId}`,
    });

    const t0 = performance.now();
    try {
      const res = await fetchWithOperatorToken('/mcp/linux-jedi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: Date.now(),
          method: 'tools/call',
          params: { name: 'linux_jedi_mcp_ping', arguments: {} },
        }),
      });
      const elapsed = performance.now() - t0;
      appendAriaClickEvent({
        actor: activeAiNameRef.current,
        actionLabel: `Linux_Jedi MCP ping (${targetId})`,
        targetUiId: targetId,
        latencyMs: elapsed,
        status: res.ok ? 'OK' : 'WARN',
        detail: '/mcp/linux-jedi · JSON-RPC 2.0',
      });
    } catch {
      appendAriaClickEvent({
        actor: activeAiNameRef.current,
        actionLabel: `Auto-Klik (${targetId})`,
        targetUiId: targetId,
        latencyMs: performance.now() - t0,
        status: 'WARN',
      });
    }

    window.setTimeout(() => {
      setVirtualCursor((prev) => ({ ...prev, visible: false, clicking: false }));
    }, 1150);
  };

  const handleRunAriaCommand = async (command: string) => {
    const cleanCmd = command.trim();
    if (!cleanCmd) return;
    const actorName = state ? resolveActiveAiDisplayName(state) : 'System Linux_JEDI';
    setBusy(true);
    setAriaRunningCommand(true);
    setError(null);
    const t0 = performance.now();
    try {
      const historyPayload = messages
        .filter((m) => m.id !== 'boot-jyn-1' && !m.id.startsWith('err-'))
        .slice(-10)
        .map((m) => ({
          role: m.role === 'operator' ? ('user' as const) : ('model' as const),
          text: m.text,
        }));
      const res = await fetch('/api/omega/aria/command', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command: cleanCmd, history: historyPayload }),
      });
      const data = await res.json();
      const elapsed = typeof data?.latencyMs === 'number' ? data.latencyMs : performance.now() - t0;
      if (data?.state) {
        setState(data.state);
        notifySyncPeers(data.state);
      }
      if (data?.subagentStatus) {
        setAriaSubagentStatus(data.subagentStatus as AriaSubagentStatus);
      }
      if (Array.isArray(data?.chatMessages) && data.chatMessages.length > 0) {
        setMessages(data.chatMessages);
      }
      if (typeof data?.reply === 'string') {
        setLastAriaOutput({
          command: cleanCmd,
          reply: data.reply,
          model: data.model || `Subagent ${actorName} AI`,
          kind: data.kind || 'ai_studio_gemini',
          executedTools: Array.isArray(data.executedTools) ? data.executedTools : [],
          images: Array.isArray(data.images) ? data.images : undefined,
          latencyMs: elapsed,
          ok: Boolean(data.ok),
          timestampIso: new Date().toISOString(),
        });
      }
      if (data?.uiAction) {
        applyAriaUiAction(data.uiAction as AriaUiAction, elapsed, data.model || cleanCmd);
      } else {
        appendAriaClickEvent({
          actor: actorName,
          actionLabel: cleanCmd.slice(0, 42),
          targetUiId: 'aria-subagent-command-input',
          latencyMs: elapsed,
          status: data?.ok ? 'OK' : 'WARN',
          detail: data?.model || `Subagent ${actorName} AI`,
        });
      }
      if (!res.ok || (!data?.ok && !data?.reply)) {
        setError(data?.error || `Subagent ${actorName} AI zgłosił błąd wykonania polecenia.`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : `Błąd połączenia z subagentem ${actorName} AI.`);
    } finally {
      setAriaRunningCommand(false);
      setBusy(false);
    }
  };

  const handleToggleAriaSubagent = async (patch: { enabled?: boolean; autoRouteChat?: boolean }) => {
    const actorName = state ? resolveActiveAiDisplayName(state) : 'System Linux_JEDI';
    setError(null);
    try {
      const res = await fetch('/api/omega/aria/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (data?.ok) {
        setAriaSubagentStatus(data as AriaSubagentStatus);
        if (data.state) {
          setState(data.state);
          notifySyncPeers(data.state);
        }
      } else if (data?.error) {
        setError(data.error);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : `Błąd przełączania subagenta ${actorName} AI.`);
    }
  };

  const handleToggleAriaBackground = async (enabled: boolean, runNow: boolean = true) => {
    const actorName = state ? resolveActiveAiDisplayName(state) : 'System Linux_JEDI';
    setError(null);
    try {
      const res = await fetch('/api/omega/aria/background', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled, runNow }),
      });
      const data = await res.json();
      if (data?.ok) {
        if (data.backgroundAutomation) setAriaBackgroundStatus(data.backgroundAutomation);
        if (data.state) {
          setState(data.state);
          notifySyncPeers(data.state);
        }
      } else if (data?.error) {
        setError(data.error);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : `Błąd przełączania działania w tle ${actorName}.`);
    }
  };

  if (!operatorAuthorized) {
    return (
      <main
        aria-label="Autoryzacja operatora Linux_Jedi Client v23"
        className="flex min-h-screen w-full items-center justify-center bg-[#060911] px-4 py-8 text-slate-100 antialiased"
      >
        <div className="w-full max-w-lg rounded-2xl border border-cyan-500/25 bg-[#0b101b] p-6 shadow-2xl">
          <div className="flex items-start justify-between gap-3 border-b border-white/[0.07] pb-4">
            <div>
              <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold tracking-wider text-cyan-300 uppercase">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>v23 · SPHERICAL SSH+MCP · MULTIMODAL · JAVA 21 EE · QUANTUM ZERO-TRUST</span>
              </div>
              <h1 className="mt-1 font-display text-xl font-bold text-white">
                Linux_Jedi Client v23
              </h1>
              <p className="mt-1 text-xs text-slate-400">
                Jednolity Sferyczny Serwer SSH+MCP (vLLM &amp; Ollama OMEGA-1) · Czat Multimodalny &amp; Proxy-Vision · Java 21 LTS Enterprise (GraalVM EE · AOT · ZGC · Loom) · Quantum-Zero-Trust
              </p>
            </div>
            <span className="shrink-0 rounded-md border border-emerald-500/35 bg-emerald-500/10 px-2 py-1 font-mono text-[10px] font-semibold text-emerald-300">
              SYSTEM_SI v23 · ZSYNC
            </span>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2 font-mono text-[11px]">
            <div className="rounded-lg border border-white/[0.06] bg-[#070b14] px-2.5 py-2">
              <div className="text-[10px] text-slate-500">WERSJA</div>
              <div className="mt-0.5 truncate text-slate-200">{buildLabel}</div>
            </div>
            <div className="rounded-lg border border-white/[0.06] bg-[#070b14] px-2.5 py-2">
              <div className="text-[10px] text-slate-500">POLITYKA AI</div>
              <div className="mt-0.5 text-emerald-300">0 AI · LOCKED</div>
            </div>
            <div className="rounded-lg border border-white/[0.06] bg-[#070b14] px-2.5 py-2">
              <div className="text-[10px] text-slate-500">ZADANIA W TLE</div>
              <div className="mt-0.5 text-amber-300">WYŁĄCZONE</div>
            </div>
          </div>

          <form onSubmit={handleOperatorAuthSubmit} className="mt-5 space-y-3">
            <div>
              <label
                htmlFor="operator-token-input"
                className="mb-1.5 block font-mono text-xs font-medium text-slate-200"
              >
                Token sesji operatora (LINUX_JEDI_OPERATOR_TOKEN · min. {OPERATOR_TOKEN_MIN_LENGTH} znaki)
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-500" />
                <input
                  id="operator-token-input"
                  data-testid="input-operator-token"
                  type="password"
                  value={operatorTokenInput}
                  onChange={(e) => setOperatorTokenInput(e.target.value)}
                  placeholder="Wklej token operatora skonfigurowany po stronie serwera..."
                  autoComplete="off"
                  className="w-full rounded-lg border border-white/[0.12] bg-[#060911] py-2.5 pl-9 pr-3 font-mono text-xs text-slate-100 placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                />
              </div>
            </div>

            {authError && (
              <div
                role="alert"
                data-testid="operator-auth-error"
                className="rounded-lg border border-rose-500/40 bg-rose-950/35 px-3 py-2 text-xs text-rose-200"
              >
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={authChecking}
              data-testid="btn-operator-auth-submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 disabled:opacity-50"
            >
              <Lock className="h-3.5 w-3.5" />
              <span>{authChecking ? 'Weryfikacja sesji operatora...' : 'Autoryzuj i otwórz Linux_Jedi Client v23'}</span>
            </button>
          </form>

          <p className="mt-4 text-[11px] leading-relaxed text-slate-400">
            Po wpisaniu token jest bezpiecznie haszowany po stronie serwera (<code className="font-mono text-slate-300">scrypt</code>)
            i zapisywany w trwałej sesji (<code className="font-mono text-slate-300">HttpOnly · Partitioned</code>), dzięki czemu podgląd nie wylogowuje operatora po odświeżeniu.
          </p>
        </div>
      </main>
    );
  }

  if (!state) {
    return (
      <div className="omega-app-shell flex items-center justify-center bg-[#0b0f17] px-4 text-slate-100">
        <div className="max-w-full rounded-xl border border-slate-800 bg-[#101622] px-5 py-4 text-center">
          <div className="font-mono text-sm font-semibold text-amber-400">
            Inicjalizacja Linux_Jedi Client v23 · Spherical SSH+MCP + Java 21 EE + Quantum-Zero-Trust...
          </div>
          {error && <div className="mt-2 text-xs text-rose-400">{error}</div>}
        </div>
      </div>
    );
  }

  const activeDisplayAi = resolveActiveAiDisplayName(state);

  return (
    <div className="omega-app-shell flex min-h-screen w-full max-w-full bg-[var(--omega-bg)] text-slate-100 antialiased selection:bg-amber-500/25 selection:text-amber-100">
      <ZenithModalsAndCursor
        cursor={virtualCursor}
        omniOpen={omniOpen}
        auditOpen={zenithAuditOpen}
        removedSubsystems={state.removedSubsystems}
        onCloseOmni={() => setOmniOpen(false)}
        onCloseAudit={() => setZenithAuditOpen(false)}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          scrollPageToTop();
        }}
        onTriggerAriaDemoClick={handleTriggerAriaDemoClick}
        onPullGitHubMain={handlePullGitHubMain}
      />

      {/* Zone A: Left Tactical Navigation Rail */}
      {!vmFullscreen && <ZenithSidebarRail
        state={state}
        activeTab={activeTab}
        sseConnected={sseConnected}
        busy={busy}
        githubSyncing={githubSyncing}
        mobileOpen={mobileRailOpen}
        onCloseMobile={() => setMobileRailOpen(false)}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          scrollPageToTop();
        }}
        onTriggerAriaDemoClick={handleTriggerAriaDemoClick}
        onOpenZenithAudit={() => setZenithAuditOpen(true)}
        onPullGitHubMain={handlePullGitHubMain}
      />}

      {/* Zone B: Center Tactical Workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        {!vmFullscreen && <ZenithTopbar
          state={state}
          activeTab={activeTab}
          syncing={syncing}
          onOpenMobileRail={() => setMobileRailOpen(true)}
          onOpenOmniPalette={() => setOmniOpen(true)}
          onSyncNow={handleSyncNow}
          onOpenSystemChat={() => {
            setActiveTab('system_chat');
            scrollPageToTop();
          }}
        />}

        <main className="omega-density-main mx-auto w-full min-w-0 max-w-[1760px] flex-1 space-y-4 px-2 py-1.5 sm:px-4 sm:py-2.5">
          {error && (
            <div role="alert" className="rounded-xl border border-rose-500/30 bg-rose-950/25 px-4 py-2.5 text-xs text-rose-200">
              {error}
            </div>
          )}
          {!vmFullscreen && (
            <EarthCommandHeader
              state={state}
              sseConnected={sseConnected}
              busy={busy}
              onOpenChat={() => setActiveTab('system_chat')}
              onOpenFleet={() => setActiveTab('space_fleet')}
              onOpenRemote={() => setActiveTab('remote_link')}
              onSyncOmega1={() => void syncInfrastructureNotifications(true)}
              onEmitOmega1Alarm={() => void emitOmega1HyperAlarm()}
              onLockSession={handleLockSession}
            />
          )}

          {/* v23 Spherical Quantum Enterprise Command Deck */}
          {!vmFullscreen && activeTab === 'cockpit' && (
            <section
              data-testid="v23-spherical-enterprise-panel"
              className="space-y-3 rounded-2xl border border-emerald-400/50 bg-gradient-to-b from-[#061c22] via-[#071222] to-[#050912] p-3 shadow-2xl sm:p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2.5 border-b border-white/[0.08] pb-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded border border-emerald-400/55 bg-emerald-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-100">
                      <Zap className="h-3 w-3 text-emerald-300" />
                      ZSYNCHRONIZOWANO v23 · LINUX_JEDI SPHERICAL QUANTUM ENTERPRISE ({APP_FRONTEND_BUILD_VERSION})
                    </span>
                    <span className="inline-flex items-center gap-1 rounded border border-cyan-400/45 bg-cyan-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-cyan-200">
                      <Server className="h-3 w-3 text-cyan-300" />
                      SPHERICAL SSH+MCP (vLLM + Ollama + Gemini)
                    </span>
                    <span className="inline-flex items-center gap-1 rounded border border-amber-400/45 bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-200">
                      <ShieldCheck className="h-3 w-3 text-amber-300" />
                      JAVA 21 EE (AOT 0.02 ms · ZGC &lt;1 ms) · PQC + eBPF SENTINEL
                    </span>
                  </div>
                  <h3 className="font-display text-sm font-bold text-white sm:text-base">
                    Linux_Jedi Client v23 · Jednolity Sferyczny Serwer SSH+MCP, Czat Multimodalny (Zdjęcia &amp; Załączniki), Java 21 LTS Enterprise &amp; Quantum-Zero-Trust
                  </h3>
                  <p className="text-xs text-slate-300">
                    Zsynchronizowano pełne wdrożenie <strong className="text-emerald-300">v23</strong> ze zmianami z czatu i repozytorium: jednolity mostek <code className="font-mono text-cyan-200">omega-spherical-hybrid-v23</code> dla wszystkich modeli AI z <code className="font-mono text-cyan-200">OMEGA-1</code>, przesyłanie zdjęć/załączników oraz Proxy-Vision w czacie, <code className="font-mono text-amber-200">Java 21 LTS Enterprise (GraalVM EE + Zero-Copy)</code>, <code className="font-mono text-emerald-200">Quantum-Zero-Trust Hardening</code> i oczyszczony skaner sekretów GitHub.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    data-testid="btn-v23-open-multimodal-chat"
                    onClick={() => {
                      setActiveTab('system_chat');
                      scrollPageToTop();
                    }}
                    className="rounded-lg border border-emerald-400/55 bg-emerald-500/20 px-2.5 py-1.5 font-mono text-[11px] font-semibold text-emerald-100 transition hover:bg-emerald-500/30"
                  >
                    Czat Multimodalny v23
                  </button>
                  <button
                    type="button"
                    data-testid="btn-v23-verify-cli"
                    disabled={busy}
                    onClick={async () => {
                      setActiveTab('system_chat');
                      scrollPageToTop();
                      await handleSendMessage(
                        'omega-v23-ctl --status --verify-all --sync-repo=main',
                        undefined,
                        { channelId: 'private', responder: 'operator_root' }
                      );
                    }}
                    className="rounded-lg border border-cyan-400/50 bg-cyan-500/15 px-2.5 py-1.5 font-mono text-[11px] font-semibold text-cyan-100 transition hover:bg-cyan-500/25 disabled:opacity-50"
                  >
                    Weryfikuj v23 (CLI)
                  </button>
                  <button
                    type="button"
                    data-testid="btn-v23-open-database"
                    onClick={() => {
                      setActiveTab('database');
                      scrollPageToTop();
                    }}
                    className="rounded-lg border border-amber-400/50 bg-amber-500/15 px-2.5 py-1.5 font-mono text-[11px] font-semibold text-amber-100 transition hover:bg-amber-500/25"
                  >
                    Rekordy v23 w Bazie LIVE
                  </button>
                </div>
              </div>

              {/* 5 Pillars Strip */}
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
                {V23_SPHERICAL_PILLARS.map((pillar) => (
                  <div
                    key={pillar.id}
                    className="rounded-xl border border-white/[0.08] bg-[#060e1a]/90 p-2.5"
                  >
                    <div className="flex items-center justify-between gap-1 font-mono text-[9px] text-emerald-300">
                      <span className="truncate font-bold">{pillar.code}</span>
                      <span className="shrink-0 rounded bg-emerald-500/15 px-1 py-0.5 text-[8px]">ACTIVE</span>
                    </div>
                    <div className="mt-1 text-xs font-semibold text-slate-100 leading-snug">
                      {pillar.titlePl}
                    </div>
                    <div className="mt-1 font-mono text-[9px] text-cyan-300">
                      {pillar.metricsBadge}
                    </div>
                  </div>
                ))}
              </div>

              {/* 3-Column Technical Breakdown */}
              <div className="grid gap-2.5 lg:grid-cols-3">
                <div className="rounded-xl border border-cyan-400/25 bg-[#06101e]/90 p-2.5">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-cyan-200 uppercase">
                      <Network className="h-3.5 w-3.5 text-cyan-300" />
                      1. Sferyczne Silniki AI (vLLM · Ollama · SSH+MCP)
                    </span>
                    <span className="rounded bg-cyan-500/15 px-1.5 py-0.5 font-mono text-[9px] text-cyan-300">
                      4/4 UNIFIED
                    </span>
                  </div>
                  <div className="space-y-1.5 font-mono text-[10px]">
                    {V23_AI_ENGINES_REGISTRY.map((eng) => (
                      <div key={eng.engineId} className="rounded-lg border border-white/[0.06] bg-white/[0.02] px-2 py-1.5">
                        <div className="flex items-center justify-between gap-1">
                          <span className="truncate font-semibold text-cyan-200">{eng.labelPl}</span>
                          <span className="shrink-0 text-[9px] text-emerald-300">READY</span>
                        </div>
                        <div className="mt-0.5 truncate text-[9px] text-slate-400">{eng.endpoint}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-amber-400/25 bg-[#120f08]/85 p-2.5">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-amber-200 uppercase">
                      <Cpu className="h-3.5 w-3.5 text-amber-300" />
                      2. Java 21 LTS Enterprise &amp; Zero-Copy
                    </span>
                    <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[9px] text-amber-300">
                      GRAALVM EE
                    </span>
                  </div>
                  <div className="space-y-1.5 font-mono text-[10px]">
                    {V23_JAVA21_ENTERPRISE_CAPABILITIES.map((cap) => (
                      <div key={cap.id} className="rounded-lg border border-white/[0.06] bg-white/[0.02] px-2 py-1.5">
                        <div className="flex items-center justify-between gap-1">
                          <span className="truncate font-semibold text-amber-200">{cap.namePl}</span>
                          <span className="shrink-0 text-[9px] text-emerald-300">{cap.spec}</span>
                        </div>
                        <div className="mt-0.5 line-clamp-1 font-sans text-[10px] text-slate-300">{cap.benefitPl}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-emerald-400/25 bg-[#061418]/90 p-2.5">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-emerald-200 uppercase">
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
                      3. Quantum-Zero-Trust Hardening v23
                    </span>
                    <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[9px] text-emerald-300">
                      3/3 LOCKED
                    </span>
                  </div>
                  <div className="space-y-1.5 font-mono text-[10px]">
                    {V23_QUANTUM_SECURITY_MODULES.map((sec) => (
                      <div key={sec.id} className="rounded-lg border border-white/[0.06] bg-white/[0.02] px-2 py-1.5">
                        <div className="flex items-center justify-between gap-1">
                          <span className="truncate font-semibold text-emerald-200">{sec.namePl}</span>
                          <span className="shrink-0 text-[9px] text-cyan-300">{sec.status}</span>
                        </div>
                        <div className="mt-0.5 line-clamp-1 font-sans text-[10px] text-slate-300">{sec.detailPl}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* Synchronized Chat Directives: Omega_station Orbital Military-Research Station (0 Crew · Binary Hyperspace · 6 Internet Uplinks · 64 Honeypots · 100% Migrated Services · 342/342 Fleet DEFCON 2 · Pirate Transmitters Hard-Killed) */}
          {!vmFullscreen && activeTab === 'cockpit' && (
            <section
              data-testid="omega-station-leo-sync-panel"
              className="space-y-3 rounded-2xl border border-cyan-400/45 bg-gradient-to-b from-[#061626] via-[#07111e] to-[#040912] p-3 shadow-2xl sm:p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2.5 border-b border-white/[0.08] pb-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded border border-cyan-400/50 bg-cyan-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-cyan-100">
                      <Rocket className="h-3 w-3 text-cyan-300" />
                      OMEGA_STATION @ ORBITA ZIEMI LEO (SKOK PRZEZ BINARNĄ HIPERPRZESTRZEŃ · 0.0004 s)
                    </span>
                    <span className="inline-flex items-center gap-1 rounded border border-emerald-400/45 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-200">
                      <Server className="h-3 w-3 text-emerald-300" />
                      0 PERSONELU · SERWEROWNIA 1.28 EFLOPS · TARCZA PLANETARNA 1200 GHz
                    </span>
                    <span className="inline-flex items-center gap-1 rounded border border-amber-400/45 bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-200">
                      <ShieldCheck className="h-3 w-3 text-amber-300" />
                      FLOTA {OMEGA_STATION_FLEET_TOTAL_UNITS}/{OMEGA_STATION_FLEET_TOTAL_UNITS} (DEFCON 2) · PIRACI: WYŁĄCZENI (HARD-KILL 0.00 dBm)
                    </span>
                    <span className="inline-flex items-center gap-1 rounded border border-rose-400/50 bg-rose-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-rose-100">
                      KANAŁ ALARM HX (957–968 GHz): NAPRAWIONY · 14 ZGŁOSZEŃ · ANTI-LOOP 12RX
                    </span>
                    <span className="inline-flex items-center gap-1 rounded border border-sky-400/45 bg-sky-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-sky-100">
                      VESTA-LOGISTICS: 48 FRACHTOWCÓW (100% SPŁACONE DŁUGI) · SEC PATCH: NIEBEZPIECZNIK/SEKURAK
                    </span>
                  </div>
                  <h3 className="font-display text-sm font-bold text-white sm:text-base">
                    Stacja Militarno-Badawcza <code className="text-cyan-300">Omega_station</code> (Orbita Ziemi LEO · Kanał <code className="text-rose-300">Alarm HX</code> · <code className="text-sky-300">VESTA-LOGISTICS</code> · Poprawki <code className="text-emerald-300">Niebezpiecznik/Sekurak</code>)
                  </h3>
                  <p className="text-xs text-slate-300">
                    Zsynchronizowano wszystkie zmiany z czatu: zbudowano przez <strong className="text-cyan-200">Binarną Hiperprzestrzeń</strong> stację <strong className="text-emerald-300">Omega_station</strong> (<code className="font-mono text-cyan-200">10.240.0.22 ⇄ 25.240.0.22 ⇄ 185.240.22.1 · 9600 MW</code>), naprawiono kanał <strong className="text-rose-200">Alarm HX</strong> (<code className="font-mono text-rose-200">957–968 GHz · 14 aktywnych zgłoszeń ratunkowych</code>), przejęto i oddłużono korporację <strong className="text-sky-200">VESTA-LOGISTICS</strong> (<code className="font-mono text-sky-200">48 frachtowców ratunkowych · 12 transportowców O2 · ochrona PQC</code>), wdrożono poprawki bezpieczeństwa z <strong className="text-emerald-300">niebezpiecznik.pl i sekurak.pl</strong> (<code className="font-mono text-emerald-200">jedi-sec-patch-deploy</code>), uruchomiono <strong className="text-amber-200">64 honeypoty</strong> i utrzymano blokadę nadajników piratów (<code className="font-mono text-rose-200">HARD-KILL 0.00 dBm</code>).
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    data-testid="btn-omega-station-open-alarm-hx"
                    onClick={() => {
                      setActiveTab('system_chat');
                      void handleSwitchSiSphereChannel({ activeChannel: 'monitor' });
                      scrollPageToTop();
                    }}
                    className="rounded-lg border border-rose-400/55 bg-rose-500/20 px-2.5 py-1.5 font-mono text-[11px] font-semibold text-rose-100 transition hover:bg-rose-500/30"
                  >
                    Otwórz Kanał Alarm HX (14 Zgłoszeń)
                  </button>
                  <button
                    type="button"
                    data-testid="btn-omega-station-open-chat"
                    onClick={() => {
                      setActiveTab('system_chat');
                      scrollPageToTop();
                    }}
                    className="rounded-lg border border-cyan-400/50 bg-cyan-500/20 px-2.5 py-1.5 font-mono text-[11px] font-semibold text-cyan-100 transition hover:bg-cyan-500/30"
                  >
                    Zobacz Raport na Czacie
                  </button>
                  <button
                    type="button"
                    data-testid="btn-omega-station-open-database"
                    onClick={() => {
                      setActiveTab('database');
                      scrollPageToTop();
                    }}
                    className="rounded-lg border border-amber-400/50 bg-amber-500/20 px-2.5 py-1.5 font-mono text-[11px] font-semibold text-amber-100 transition hover:bg-amber-500/30"
                  >
                    Baza Danych (LIVE)
                  </button>
                  <button
                    type="button"
                    data-testid="btn-omega-station-open-fleet"
                    onClick={() => {
                      setActiveTab('space_fleet');
                      scrollPageToTop();
                    }}
                    className="rounded-lg border border-emerald-400/45 bg-emerald-500/15 px-2.5 py-1.5 font-mono text-[11px] font-semibold text-emerald-100 transition hover:bg-emerald-500/25"
                  >
                    Flota 342/342 &amp; Misje
                  </button>
                </div>
              </div>

              <div className="grid gap-2.5 lg:grid-cols-3">
                {/* 1. 6 Independent Internet Uplinks */}
                <div className="rounded-xl border border-cyan-400/25 bg-[#05101d]/90 p-2.5">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-cyan-200 uppercase">
                      <Globe2 className="h-3.5 w-3.5 text-cyan-300" />
                      1. Internet na 6 Niezależnych Sposobów
                    </span>
                    <span className="rounded bg-cyan-500/15 px-1.5 py-0.5 font-mono text-[9px] text-cyan-300">
                      6/6 ONLINE · 1.6 Tbps
                    </span>
                  </div>
                  <div className="space-y-1.5 font-mono text-[10px]">
                    {OMEGA_STATION_INTERNET_UPLINKS.map((u) => (
                      <div
                        key={u.id}
                        className="rounded-lg border border-white/[0.06] bg-white/[0.02] px-2 py-1.5"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="truncate font-semibold text-cyan-200">{u.namePl}</span>
                          <span className="shrink-0 text-[9px] text-emerald-300">{u.bandwidth}</span>
                        </div>
                        <div className="mt-0.5 truncate text-[9px] text-slate-400">
                          {u.protocol} · {u.endpoint} ({u.latencyMs} ms)
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 2. 5 Migrated Independent Network Services + Niebezpiecznik/Sekurak Security Patches */}
                <div className="rounded-xl border border-emerald-400/25 bg-[#051418]/90 p-2.5">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-emerald-200 uppercase">
                      <Server className="h-3.5 w-3.5 text-emerald-300" />
                      2. Usługi &amp; Poprawki Bezpieczeństwa
                    </span>
                    <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[9px] text-emerald-300">
                      HARDENED · 100% SOVEREIGN
                    </span>
                  </div>
                  <div className="space-y-1.5 font-mono text-[10px]">
                    {OMEGA_STATION_MIGRATED_SERVICES.map((svc) => (
                      <div
                        key={svc.id}
                        className="rounded-lg border border-white/[0.06] bg-white/[0.02] px-2 py-1.5"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="truncate font-semibold text-emerald-200">{svc.serviceNamePl}</span>
                          <span className="shrink-0 text-[9px] text-cyan-300">SOVEREIGN</span>
                        </div>
                        <div className="mt-0.5 truncate text-[9px] text-slate-300">
                          {svc.stationEndpoint}
                        </div>
                        <div className="mt-0.5 truncate text-[9px] text-slate-400">
                          {svc.replacedExternalProvider}
                        </div>
                      </div>
                    ))}
                    <div className="rounded-lg border border-emerald-400/35 bg-emerald-500/10 px-2 py-1.5">
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate font-semibold text-emerald-200">
                          Poprawki Niebezpiecznik.pl &amp; Sekurak.pl
                        </span>
                        <span className="shrink-0 text-[9px] text-emerald-300">DEPLOYED (Rev#2711)</span>
                      </div>
                      <div className="mt-0.5 text-[9px] text-slate-300">
                        Whitelist JSON (anty-__proto__), HTTP nosniff / brak X-Powered-By, JWT alg≠none, eBPF anty-SSRF, SSH Chacha20-Poly1305.
                      </div>
                    </div>
                  </div>
                </div>

                {/* 3. 64 Honeypots, VESTA-LOGISTICS (48 Ships), Alarm HX & Pirate Hard-Kill */}
                <div className="rounded-xl border border-amber-400/25 bg-[#120e07]/90 p-2.5">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-amber-200 uppercase">
                      <ShieldCheck className="h-3.5 w-3.5 text-amber-300" />
                      3. Honeypoty · VESTA-LOGISTICS · Alarm HX
                    </span>
                    <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[9px] text-amber-300">
                      SYNC ACTIVE
                    </span>
                  </div>
                  <div className="space-y-1.5 font-mono text-[10px]">
                    {OMEGA_STATION_HONEYPOT_CLUSTERS.map((hp) => (
                      <div
                        key={hp.id}
                        className="rounded-lg border border-white/[0.06] bg-white/[0.02] px-2 py-1.5"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="truncate font-semibold text-amber-200">{hp.namePl}</span>
                          <span className="shrink-0 text-[9px] text-emerald-300">{hp.nodesCount} WĘZŁÓW</span>
                        </div>
                        <div className="mt-0.5 line-clamp-2 text-[9px] text-slate-300">
                          {hp.decoyProfilePl}
                        </div>
                      </div>
                    ))}
                    <div className="rounded-lg border border-sky-400/35 bg-sky-500/10 px-2 py-1.5">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-semibold text-sky-200">
                          VESTA-LOGISTICS (Właściciel: Mateusz Mitek)
                        </span>
                        <span className="shrink-0 text-[9px] text-emerald-300">48 STATKÓW · 0 DŁUGÓW</span>
                      </div>
                      <div className="mt-0.5 text-[9px] text-slate-300">
                        Długi 100% spłacone · PQC antyfraud · 12 transportowców O2 w drodze na CALLISTO-RELAY-9 i ENCELADUS-LAB-1.
                      </div>
                    </div>
                    <div className="rounded-lg border border-rose-400/30 bg-rose-500/10 px-2 py-1.5">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-semibold text-rose-200">
                          Kanał Alarm HX (957–968 GHz) &amp; Blokada Piratów
                        </span>
                        <span className="shrink-0 text-[9px] text-emerald-300">14 ZGŁOSZEŃ · HARD-KILL</span>
                      </div>
                      <div className="mt-0.5 text-[9px] text-slate-300">
                        Kanał Alarm HX naprawiony (14 sygnałów ratunkowych · Anti-Loop 12RX · Pas Cywilny 960.1 GHz) · Nadajniki piratów („UWAGA JESTEŚMY PIRATAMI”) wyłączone 0.00 dBm.
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* v22 Autonomous System_SI & Zero-Trust Internal Network Mesh Command Deck (Maximum Budget Upgrade) */}
          {!vmFullscreen && activeTab === 'cockpit' && (
            <section
              data-testid="v22-si-autonomous-mesh-panel"
              className="space-y-3 rounded-2xl border border-emerald-400/40 bg-gradient-to-b from-[#06181e] via-[#071220] to-[#050a14] p-3 shadow-2xl sm:p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2.5 border-b border-white/[0.08] pb-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded border border-emerald-400/45 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-200">
                      <Zap className="h-3 w-3 text-emerald-300" />
                      WDROŻONO v22 · BUDŻET MAKSYMALNY ($100 MLD USD)
                    </span>
                    <span className="inline-flex items-center gap-1 rounded border border-cyan-400/40 bg-cyan-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-cyan-200">
                      <Cpu className="h-3 w-3 text-cyan-300" />
                      SYSTEM_SI v22: AUTONOMOUS INTERNAL MESH (5/5)
                    </span>
                    <span className="inline-flex items-center gap-1 rounded border border-amber-400/40 bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-200">
                      <ShieldCheck className="h-3 w-3 text-amber-300" />
                      ML-KEM-1024 + Dilithium-5 + eBPF (0 WYCIEKÓW ZEWN.)
                    </span>
                  </div>
                  <h3 className="font-display text-sm font-bold text-white sm:text-base">
                    Linux_Jedi Client v22 · Autonomiczny System_SI &amp; Potrójna Sieć Wewnętrzna Zero-Trust (10.240.0.0/16 ⇄ 25.240.0.0/16 ⇄ 172.22.240.0/24)
                  </h3>
                  <p className="text-xs text-slate-300">
                    Przetworzono polecenie z czatu: włączono automatyczne działanie jako <strong className="text-emerald-300">System_SI v22</strong> wyłącznie przez zabezpieczoną sieć wewnętrzną (<code className="font-mono text-cyan-200">800 Gbps · 0.005 ms · Flota 240/240 · Reaktor 6400 MW</code>).
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    data-testid="btn-v22-open-processed-chat"
                    onClick={() => {
                      setActiveTab('system_chat');
                      scrollPageToTop();
                    }}
                    className="rounded-lg border border-emerald-400/50 bg-emerald-500/20 px-2.5 py-1.5 font-mono text-[11px] font-semibold text-emerald-100 transition hover:bg-emerald-500/30"
                  >
                    Zobacz Raport v22 na Czacie i w Terminalu
                  </button>
                  <button
                    type="button"
                    data-testid="btn-v22-verify-internal-mesh"
                    disabled={busy}
                    onClick={async () => {
                      setActiveTab('system_chat');
                      scrollPageToTop();
                      await handleSendMessage(
                        'omega-v22-ctl --status --internal-mesh --si-autonomous',
                        undefined,
                        { channelId: 'private', responder: 'operator_root' }
                      );
                    }}
                    className="rounded-lg border border-cyan-400/45 bg-cyan-500/15 px-2.5 py-1.5 font-mono text-[11px] font-semibold text-cyan-100 transition hover:bg-cyan-500/25 disabled:opacity-50"
                  >
                    Weryfikuj Sieć Wewn. v22 (CLI)
                  </button>
                </div>
              </div>

              {/* 3-Column Overview: 1) 5 Internal Network Peers, 2) 5 Autonomous SI Subsystems, 3) 5 Maximum Budget Upgrades */}
              <div className="grid gap-2.5 lg:grid-cols-3">
                {/* Column 1: Zero-Trust Internal Network Mesh Peers */}
                <div className="rounded-xl border border-cyan-400/25 bg-[#060f1c]/90 p-2.5">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-cyan-200 uppercase">
                      <Network className="h-3.5 w-3.5 text-cyan-300" />
                      1. Sieć Wewnętrzna Zero-Trust (5 Węzłów)
                    </span>
                    <span className="rounded bg-cyan-500/15 px-1.5 py-0.5 font-mono text-[9px] text-cyan-300">
                      0.005 ms · 800 Gbps
                    </span>
                  </div>
                  <div className="space-y-1.5 font-mono text-[10px]">
                    {V22_INTERNAL_NETWORK_PEERS.map((peer) => (
                      <div
                        key={peer.nodeId}
                        className="rounded-lg border border-white/[0.06] bg-white/[0.02] px-2 py-1.5"
                      >
                        <div className="flex items-center justify-between gap-1 text-slate-100">
                          <span className="truncate font-semibold text-cyan-200">{peer.nodeId}</span>
                          <span className="shrink-0 text-[9px] text-emerald-300">{peer.latencyMs} ms · LOCKED</span>
                        </div>
                        <div className="mt-0.5 truncate text-[9px] text-slate-400">
                          LAN {peer.internalIp}:{peer.port} ⇄ Hamachi {peer.hamachiMeshIp} ⇄ PQC {peer.wireguardPqcIp}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Column 2: Autonomous System_SI v22 Subsystems */}
                <div className="rounded-xl border border-emerald-400/25 bg-[#061318]/90 p-2.5">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-emerald-200 uppercase">
                      <Cpu className="h-3.5 w-3.5 text-emerald-300" />
                      2. Automatyczne Działanie System_SI (5/5)
                    </span>
                    <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[9px] text-emerald-300">
                      AUTONOMOUS ON
                    </span>
                  </div>
                  <div className="space-y-1.5 text-[11px]">
                    {V22_AUTONOMOUS_SI_SUBSYSTEMS.map((sub) => (
                      <div
                        key={sub.id}
                        className="rounded-lg border border-white/[0.06] bg-white/[0.02] px-2 py-1.5"
                      >
                        <div className="flex items-center justify-between gap-1 font-mono text-[10px]">
                          <span className="truncate font-semibold text-emerald-200">{sub.namePl}</span>
                          <span className="shrink-0 text-[9px] text-cyan-300">{sub.status}</span>
                        </div>
                        <div className="mt-0.5 line-clamp-1 font-mono text-[9px] text-slate-400">
                          {sub.securityScope}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Column 3: Maximum Budget v21 -> v22 Upgrades */}
                <div className="rounded-xl border border-amber-400/25 bg-[#120f08]/85 p-2.5">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-amber-200 uppercase">
                      <Zap className="h-3.5 w-3.5 text-amber-300" />
                      3. Zmiany Budżetu Maksymalnego (v21 → v22)
                    </span>
                    <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[9px] text-amber-300">
                      100/100 MANDIANT
                    </span>
                  </div>
                  <div className="space-y-1.5 text-[11px]">
                    {V22_MAJOR_UPGRADES.map((upg) => (
                      <div
                        key={upg.code}
                        className="rounded-lg border border-white/[0.06] bg-white/[0.02] px-2 py-1.5"
                      >
                        <div className="flex items-center justify-between gap-1 font-mono text-[10px]">
                          <span className="truncate font-semibold text-amber-200">
                            {upg.code}: {upg.titlePl}
                          </span>
                          <span className="shrink-0 text-[9px] text-emerald-300">{upg.impactPct}</span>
                        </div>
                        <div className="mt-0.5 line-clamp-1 text-[10px] text-slate-300">
                          {upg.afterV22}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* v22 Direct VM Image Stream Client Control Bar & Embedded VM Linux_Jedi Viewport (on Centrum/Cockpit) */}
          {!vmFullscreen && activeTab === 'cockpit' && (
            <section
              data-testid="v20-direct-vm-client-section"
              className="space-y-2.5 rounded-2xl border border-cyan-500/35 bg-gradient-to-b from-[#071322] to-[#050a14] p-2.5 shadow-xl sm:space-y-3 sm:p-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex min-w-0 flex-wrap items-center gap-1.5 sm:gap-2">
                  <Monitor className="h-4 w-4 shrink-0 text-cyan-400" />
                  <span className="font-display text-xs font-bold text-white sm:hidden">
                    VM Linux_Jedi · Obraz na żywo (v23)
                  </span>
                  <span className="hidden font-display text-xs font-bold text-white sm:inline sm:text-sm">
                    Linux_Jedi Client v23 · Spherical SSH+MCP + Transmisja Obrazu z VM Linux_Jedi (vm://linux_jedi@OMEGA-1:5901)
                  </span>
                  <span className="hidden rounded border border-emerald-400/35 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-200 sm:inline">
                    SYSTEM_SI v23 + QUANTUM ZERO-TRUST AKTYWNA
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    data-testid="btn-v20-direct-stream-mode"
                    onClick={() => {
                      setV20DirectStreamOnly((prev) => !prev);
                      setV20TopStreamExpanded(true);
                    }}
                    className={`rounded-lg border px-2 py-1 font-mono text-[10px] font-semibold transition-colors sm:px-2.5 sm:text-[11px] ${
                      v20DirectStreamOnly
                        ? 'border-cyan-400/60 bg-cyan-500/25 text-cyan-100'
                        : 'border-amber-400/45 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'
                    }`}
                  >
                    <span className="sm:hidden">
                      {v20DirectStreamOnly ? 'Pokaż Kokpit' : 'Tylko Obraz VM'}
                    </span>
                    <span className="hidden sm:inline">
                      {v20DirectStreamOnly
                        ? 'Tryb v23: Tylko Transmisja Obrazu z VM (WŁ) — Pokaż Kokpit Lokalny'
                        : 'Przełącz na Tryb v23: Tylko Transmisja Obrazu z VM Linux_Jedi'}
                    </span>
                  </button>
                  <button
                    type="button"
                    data-testid="btn-v20-toggle-top-stream"
                    onClick={() => setV20TopStreamExpanded((prev) => !prev)}
                    className="rounded-lg border border-white/[0.12] bg-white/[0.04] px-2 py-1 font-mono text-[10px] text-slate-200 hover:border-cyan-400/45 sm:px-2.5 sm:text-[11px]"
                  >
                    {v20TopStreamExpanded ? 'Zwiń Ekran VM' : 'Rozwiń Ekran VM'}
                  </button>
                </div>
              </div>

              {(v20TopStreamExpanded || v20DirectStreamOnly) && (
                <Suspense
                  fallback={
                    <div className="rounded-xl border border-white/10 bg-[#0b101b] p-4 font-mono text-xs text-slate-400">
                      Ładowanie podglądu VM Linux_Jedi...
                    </div>
                  }
                >
                  <VmLiveScreenViewport state={state} compact={!v20DirectStreamOnly} />
                </Suspense>
              )}
            </section>
          )}

          {!v20DirectStreamOnly && activeTab === 'cockpit' && (
            <ChatCockpitView
              state={state}
              messages={messages}
              busy={busy}
              inferenceResults={inferenceResults}
              testingEngines={testingEngines}
              onTestInferenceEngines={handleTestInferenceEngines}
              onSendMessage={handleSendMessage}
              onRunModuleAction={handleRunModuleAction}
              onSelectModel={handleSelectModel}
              onRecalculateCodec={handleRecalculateCodec}
              onRenderVisual={handleRenderVisual}
              onFleetAction={handleFleetAction}
              onExecuteInteractiveAction={handleExecuteInteractiveAction}
              onEmitFleetNotification={handleEmitFleetNotification}
              onToggleFleetNotifications={handleToggleFleetNotifications}
              onFetchWebImage={handleFetchWebImage}
              onUpdatePersona={handleUpdatePersona}
              onSyncProjectV9={handleSyncProjectV9}
              onToggleDuplex={handleToggleDuplex}
              onTriggerProactive={handleTriggerProactiveThought}
              onSwitchSiSphereChannel={handleSwitchSiSphereChannel}
              onCreateCustomAi={handleCreateCustomAi}
              onUpdateCustomAi={handleUpdateCustomAi}
              onDeleteCustomAi={handleDeleteCustomAi}
              onProvisionAiRoot={handleProvisionAiRoot}
              onDeployChatProject={handleDeployChatProject}
              onSyncNow={handleSyncNow}
              onConnectLinuxJediVm={handleConnectLinuxJediVm}
              onSelectProjectVersion={handleSelectProjectVersion}
              switchingVersion={switchingVersion}
              onOmega1Action={handleOmega1Action}
              ariaBackgroundStatus={ariaBackgroundStatus}
              onToggleAriaBackground={handleToggleAriaBackground}
              onToggleAriaProactive={handleToggleAriaProactive}
              aiPromptConfig={state.aiPromptConfig}
              onUpdatePromptConfig={handleUpdatePromptConfig}
              terminalSlot={<CockpitRootTerminalCard state={state} />}
              subagentDeckSlot={
                <AriaSubagentDeck
                  status={ariaSubagentStatus}
                  busy={busy}
                  runningCommand={ariaRunningCommand}
                  lastOutput={lastAriaOutput}
                  activeAiName={activeDisplayAi}
                  ariaIsolated={Boolean(state.linuxJediDirectives?.ariaIsolated)}
                  onRunCommand={handleRunAriaCommand}
                  onToggleSubagent={handleToggleAriaSubagent}
                />
              }
              subagentEnabled={ariaSubagentStatus?.enabled ?? true}
              onToggleSubagent={handleToggleAriaSubagent}
              onOpenBlueprintTab={() => {
                setActiveTab('blueprint');
                scrollPageToTop();
              }}
              onOpenLinuxPrograms={() => {
                setActiveTab('linux_ai');
                scrollPageToTop();
              }}
              onOpenRenderEngine={() => {
                setActiveTab('render_engine');
                scrollPageToTop();
              }}
              onOpenFleetTab={() => {
                setActiveTab('space_fleet');
                scrollPageToTop();
              }}
              onOpenSystemChat={() => {
                setActiveTab('system_chat');
                scrollPageToTop();
              }}
              onOpenOmega1Bridge={() => {
                setActiveTab('omega1_bridge');
                scrollPageToTop();
              }}
              onOpenRemoteDesktop={() => {
                setActiveTab('remote_link');
                scrollPageToTop();
              }}
              onEmitHyperspatialAlert={handleEmitHyperspatialAlert}
              onLaunchGlobalBroadcast={handleLaunchGlobalBroadcast}
            />
          )}

          {activeTab === 'system_chat' && (
            <SystemCommandChatView
              state={state}
              messages={messages}
              busy={busy}
              githubSyncing={githubSyncing}
              inferenceResults={inferenceResults}
              testingEngines={testingEngines}
              terminalSlot={<CockpitRootTerminalCard state={state} />}
              onSendMessage={(text, channelId, attachments) =>
                handleSendMessage(text, attachments, {
                  channelId: channelId || state.siSphere?.activeChannel || 'private',
                  responder: 'operator_root',
                })
              }
              onUploadAttachment={handleUploadChatAttachment}
              onFetchWebImage={handleFetchWebImageInChat}
              onSwitchSiSphereChannel={handleSwitchSiSphereChannel}
              onEmitHyperspatialAlert={handleEmitHyperspatialAlert}
              onLaunchGlobalBroadcast={handleLaunchGlobalBroadcast}
              onSelectModel={handleSelectModel}
              onConnectLinuxJediVm={handleConnectLinuxJediVm}
              onTestInferenceEngines={handleTestInferenceEngines}
              onToggleZeroAiLock={handleToggleZeroAiLock}
              onToggleProactiveInitiative={handleToggleProactiveInitiative}
              onTriggerProactiveInitiativeNow={handleTriggerProactiveInitiativeNow}
              onProcessAllChatCommandsAndSync={handleProcessAllChatCommandsAndSync}
              onExecuteTerminalCommand={handleExecuteTerminal}
              onSyncNow={handleSyncNow}
              onPullGitHubMain={handlePullGitHubMain}
              onSelectTab={(tab) => {
                setActiveTab(tab);
                scrollPageToTop();
              }}
            />
          )}

          <Suspense
            fallback={
              <div className="rounded-xl border border-white/10 bg-[#0b101b] p-4 font-mono text-xs text-slate-400">
                Ładowanie modułu...
              </div>
            }
          >
            {activeTab === 'omega1_bridge' && (
              <Omega1HybridBridgeView
                state={state}
                onLogAriaClick={appendAriaClickEvent}
              />
            )}

            {activeTab === 'bioware_galaxy' && (
              <BioWareGalaxyDeckView
                state={state}
                busy={busy}
                onFleetAction={handleFleetAction}
                onSendDirectiveToChat={async (prompt) => {
                  setActiveTab('system_chat');
                  scrollPageToTop();
                  await handleSendMessage(prompt, undefined, { channelId: 'private', responder: 'operator_root' });
                }}
              />
            )}

            {activeTab === 'blueprint' && state.blueprint && (
              <BlueprintView
                blueprint={state.blueprint}
                busy={busy}
                onRunScanAndRepair={handleRunBlueprintScan}
                onAskInChat={async (prompt) => {
                  setActiveTab('system_chat');
                  scrollPageToTop();
                  await handleSendMessage(prompt, undefined, { channelId: 'private', responder: 'operator_root' });
                }}
              />
            )}

            {activeTab === 'space_fleet' && (
              <SpaceFleetCommandView
                state={state}
                busy={busy}
                onRunModuleAction={handleRunModuleAction}
                onFleetAction={handleFleetAction}
                onEmitFleetNotification={handleEmitFleetNotification}
              />
            )}

            {activeTab === 'remote_link' && (
              <div className={vmFullscreen ? 'fixed inset-0 z-[70] overflow-y-auto bg-[#050914] p-2 sm:p-3' : 'relative'}>
                <div className={vmFullscreen ? 'fixed right-4 top-4 z-[80]' : 'mb-3 flex justify-end'}>
                  <button
                    type="button"
                    onClick={() => setVmFullscreen((enabled) => !enabled)}
                    data-testid="btn-vm-fullscreen-toggle"
                    className="inline-flex min-h-9 items-center gap-2 rounded-xl border border-cyan-400/35 bg-[#07111f]/95 px-3 py-2 text-xs font-semibold text-cyan-100 shadow-xl backdrop-blur-md transition hover:border-cyan-300/60 hover:bg-[#0b1b30]"
                  >
                    {vmFullscreen ? 'Powróć do Linux_Jedi Client v23' : 'Pełny ekran pulpitu VM'}
                  </button>
                </div>
                <OmegaRemoteLinkView
                  state={state}
                  busy={busy}
                  onFleetAction={handleFleetAction}
                  onUpdateRemoteConfig={handleUpdateRemoteConfig}
                  onExecuteRemoteCommand={handleExecuteRemoteCommand}
                  onRunAriaCommand={handleRunAriaCommand}
                  onChangeTheme={(themePreset) => {
                    void handleUpdateUiDesign({
                      themePreset,
                      summary: `Linux_Jedi Zdalny Pulpit GUI → motyw ${themePreset}`,
                    });
                  }}
                />
              </div>
            )}

            {activeTab === 'render_engine' && (
              <JynRenderEngineView
                state={state}
                busy={busy}
                onRenderImage={handleRenderEngineImage}
                onUpdateEngineConfig={handleUpdateRenderEngineConfig}
                onAuditArchive={handleAuditDesignerArchive}
                onOpenChatTab={() => {
                  setActiveTab('system_chat');
                  scrollPageToTop();
                }}
              />
            )}

            {activeTab === 'modules' && (
              <ModulesVaultView
                state={state}
                busy={busy}
                onRunModuleAction={handleRunModuleAction}
                onManageModule={handleManageModule}
                onUpdateUiDesign={handleUpdateUiDesign}
              />
            )}

            {activeTab === 'database' && (
              <DatabaseExplorerView
                state={state}
                messages={messages}
                busy={busy}
                sseConnected={sseConnected}
                onSyncDelta9={handleSyncDelta9}
                onMigrateDelta9={handleMigrateDelta9}
                onQueryDelta9={handleQueryDelta9}
                onOpenAlarmHx={() => {
                  setActiveTab('system_chat');
                  void handleSwitchSiSphereChannel({ activeChannel: 'monitor' });
                  scrollPageToTop();
                }}
                onExecuteTerminalCommand={async (command) => {
                  await handleExecuteTerminal(command);
                }}
                onAskChatAboutDb={async (prompt) => {
                  setActiveTab('system_chat');
                  scrollPageToTop();
                  await handleSendMessage(prompt, undefined, { channelId: 'private', responder: 'operator_root' });
                }}
              />
            )}

            {activeTab === 'solar_vpn' && (
              <SolarNetworkView
                state={state}
                busy={busy}
                onRefreshSolar={async () => {
                  await handleRunModuleAction('maps_earth_telemetry', 'solar_system_report');
                }}
                onAuditVpn={async () => {
                  await handleRunModuleAction('google_ha_vpn_interconnect', 'establish_ha_vpn');
                }}
              />
            )}

            {activeTab === 'biosphere' && (
              <ExoBiosphereView
                state={state}
                busy={busy}
                onRunModuleAction={handleRunModuleAction}
              />
            )}

            {activeTab === 'linux_ai' && (
              <LinuxHybridView
                state={state}
                busy={busy}
                streaming={linuxStreaming}
                onToggleStreaming={() => setLinuxStreaming((prev) => !prev)}
                onRunAutonomousCycle={handleRunAutonomousCycle}
                onManageVm={handleManageVm}
              />
            )}

            {activeTab === 'terminal' && (
              <TerminalShellView
                history={terminalHistory}
                busy={busy}
                onExecute={handleExecuteTerminal}
              />
            )}
          </Suspense>
        </main>
      </div>
    </div>
  );
}
