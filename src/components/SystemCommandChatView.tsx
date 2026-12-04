import { useEffect, useMemo, useRef, useState, type ClipboardEvent, type ReactNode } from 'react';
import {
  Activity,
  ChevronDown,
  ChevronUp,
  Cpu,
  Database,
  Download,
  ExternalLink,
  FileText,
  GitBranch,
  Globe,
  Image as ImageIcon,
  Layers,
  Lock,
  Mail,
  Maximize2,
  MessageSquare,
  Minimize2,
  Monitor,
  Paperclip,
  RefreshCw,
  Rocket,
  RotateCcw,
  Send,
  ShieldCheck,
  Terminal,
  X,
  Zap,
} from 'lucide-react';
import {
  LOCALLY_UNCENSORED_BRIDGE_SPEC,
  SYSTEM_CHAT_AUTHOR,
  SYSTEM_CHAT_BUS_CHANNELS,
  SYSTEM_CONVERSATION_STARTERS,
  filterChatMessagesByChannel,
  isHyperspatialAlarmChannelMessage,
  rewindSystemChatMessages,
  type SystemChatBusChannelId,
} from '../core/systemCommandChat';
import { ChatChannelsToolbar } from './ChatChannelsToolbar';
import { filterSlashCommands } from '../core/ariaInteractiveChat';
import { AriaMarkdownMessage } from './AriaInteractiveChatPrimitives';
import { SpacetimeModernizationCommandCenter } from './SpacetimeModernizationCommandCenter';
import { RadialSphereV16Panel } from './RadialSphereV16Panel';
import { buildOfficialGoogleSiCollaborationDraft } from '../core/googleCollaborationProposal';
import { buildDefaultRadialSphereV16State } from '../core/linuxJediRadialSphere';
import {
  GEMINI_MODELS,
  HYBRID_SSH_MCP_MODELS,
  LLAMA_SERVER_MODELS,
  LOCAL_OLLAMA_MODELS,
  normalizeSelectedModelId,
  OMEGA1_OLLAMA_MODELS,
  OPENAI_MODELS,
  OPENROUTER_MODELS,
  resolveInferenceTarget,
  VLLM_OMEGA1_MODELS,
  type InferenceEngineProbeResult,
} from '../core/inferenceRouter';
import { V23_CURATED_WEB_IMAGES } from '../core/v23SphericalEnterprise';
import type { ChatChannelId, ChatFileAttachment, ChatTurnMessage, OmegaSystemState } from '../core/types';
import type { CockpitTab } from './Ring0Header';

interface SystemCommandChatViewProps {
  state: OmegaSystemState;
  messages: ChatTurnMessage[];
  busy: boolean;
  githubSyncing?: boolean;
  inferenceResults?: InferenceEngineProbeResult[];
  testingEngines?: boolean;
  terminalSlot?: ReactNode;
  onSendMessage: (
    text: string,
    channelId?: ChatChannelId,
    attachments?: ChatFileAttachment[]
  ) => Promise<void>;
  onUploadAttachment?: (file: File) => Promise<ChatFileAttachment | null>;
  onFetchWebImage?: (url: string, caption?: string) => Promise<void>;
  onSwitchSiSphereChannel?: (patch: { activeChannel?: ChatChannelId }) => Promise<void>;
  onEmitHyperspatialAlert?: () => Promise<void>;
  onLaunchGlobalBroadcast?: (text: string, bandLabel?: string) => Promise<void>;
  onSelectModel?: (model: string) => Promise<void>;
  onConnectLinuxJediVm?: () => Promise<void>;
  onTestInferenceEngines?: () => Promise<void>;
  onToggleZeroAiLock?: (locked: boolean) => Promise<void>;
  onToggleProactiveInitiative?: (enabled: boolean) => Promise<void>;
  onTriggerProactiveInitiativeNow?: () => Promise<void>;
  onProcessAllChatCommandsAndSync?: () => Promise<void>;
  onExecuteTerminalCommand?: (command: string) => Promise<void>;
  onInvokeMcpTool?: (toolName: string, args?: Record<string, unknown>) => Promise<unknown>;
  onSyncNow?: () => Promise<void>;
  onPullGitHubMain?: () => Promise<void>;
  onSelectTab: (tab: CockpitTab) => void;
}

export function SystemCommandChatView({
  state,
  messages,
  busy,
  githubSyncing = false,
  inferenceResults = [],
  testingEngines = false,
  terminalSlot,
  onSendMessage,
  onUploadAttachment,
  onFetchWebImage,
  onSwitchSiSphereChannel,
  onEmitHyperspatialAlert,
  onLaunchGlobalBroadcast,
  onSelectModel,
  onConnectLinuxJediVm,
  onTestInferenceEngines,
  onToggleZeroAiLock,
  onToggleProactiveInitiative,
  onTriggerProactiveInitiativeNow,
  onProcessAllChatCommandsAndSync,
  onExecuteTerminalCommand,
  onInvokeMcpTool,
  onSyncNow,
  onPullGitHubMain,
  onSelectTab,
}: SystemCommandChatViewProps) {
  const [selectedChannel, setSelectedChannel] = useState<SystemChatBusChannelId>('ring0_kernel');
  const [input, setInput] = useState('');
  const [rewoundMessageId, setRewoundMessageId] = useState<string | null>(null);
  const [mcpRunningTool, setMcpRunningTool] = useState<string | null>(null);
  const [isTrueFullscreen, setIsTrueFullscreen] = useState<boolean>(false);
  const [showAuxiliaryDeck, setShowAuxiliaryDeck] = useState<boolean>(false);
  const [showEngineDiagnostics, setShowEngineDiagnostics] = useState<boolean>(false);
  const [showRadialSpherePanel, setShowRadialSpherePanel] = useState<boolean>(false);
  const [showMobileChatControls, setShowMobileChatControls] = useState<boolean>(false);
  const [pendingAttachments, setPendingAttachments] = useState<ChatFileAttachment[]>([]);
  const [uploadingAttachment, setUploadingAttachment] = useState<boolean>(false);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);
  const [webImagePopoverOpen, setWebImagePopoverOpen] = useState<boolean>(false);
  const [webImageUrl, setWebImageUrl] = useState<string>('');
  const [webImageCaption, setWebImageCaption] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const feedRef = useRef<HTMLDivElement | null>(null);

  const radialSphere = useMemo(
    () => state.radialSphereV16 || buildDefaultRadialSphereV16State(true),
    [state.radialSphereV16]
  );
  const isStrictZeroAi = radialSphere.strictLinuxJediOnly;
  const proactiveInitiativeEnabled = state.proactiveInitiative?.enabled !== false;
  const proactiveTotalInitiated = state.proactiveInitiative?.totalInitiated || 0;

  const activeInferenceTarget = useMemo(
    () => resolveInferenceTarget(state.activeModel),
    [state.activeModel]
  );
  const onlineEnginesCount = useMemo(
    () => inferenceResults.filter((r) => r.ok || r.status === 'ONLINE').length,
    [inferenceResults]
  );

  const fleetTotal = state.linuxJediDirectives?.fleetModuleRadarOnly
    ? Math.max(218, state.linuxJediDirectives.fleetDetectedDeepSpaceCount || 218)
    : state.linuxJediDirectives?.fleetRegistryTotalUnits || state.fleetShips.length || 218;
  const delta9TablesCount = state.delta9?.tables?.length || 5;
  const reactorMw = Math.max(5400, state.fleetShips[0]?.reactorPowerMw || 5400);
  const shieldGhz = state.linuxJediDirectives?.shieldFrequencyGHz || 960;
  const ghHead = '7e13d1c0';
  const officialCollabDraft = useMemo(
    () => buildOfficialGoogleSiCollaborationDraft(state),
    [state]
  );

  const activeChannelSpec = useMemo(
    () =>
      SYSTEM_CHAT_BUS_CHANNELS.find((c) => c.id === selectedChannel) ||
      SYSTEM_CHAT_BUS_CHANNELS[0],
    [selectedChannel]
  );

  const activeChatChannel: ChatChannelId = state.siSphere?.activeChannel || 'private';

  const monitorCount = useMemo(
    () => messages.filter((m) => isHyperspatialAlarmChannelMessage(m)).length,
    [messages]
  );

  const broadcastCount = useMemo(
    () => messages.filter((m) => m.channelId === 'broadcast').length,
    [messages]
  );

  const pureSystemMessages = useMemo(
    () => filterChatMessagesByChannel(messages, activeChatChannel),
    [messages, activeChatChannel]
  );

  const displayedMessages = useMemo(() => {
    const base = rewoundMessageId
      ? rewindSystemChatMessages(pureSystemMessages, rewoundMessageId)
      : pureSystemMessages;
    return base.slice(-45);
  }, [pureSystemMessages, rewoundMessageId]);

  const slashMatches = useMemo(() => filterSlashCommands(input), [input]);
  const slashOpen = slashMatches.length > 0 && !input.includes(' ');

  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight;
    }
  }, [displayedMessages.length, activeChatChannel, busy]);

  const handleFilesSelected = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList || []).slice(0, 6);
    if (files.length === 0 || !onUploadAttachment) return;
    setUploadingAttachment(true);
    setAttachmentError(null);
    try {
      for (const file of files) {
        const uploaded = await onUploadAttachment(file);
        if (uploaded) {
          setPendingAttachments((prev) => [...prev, uploaded].slice(0, 6));
        }
      }
    } catch (err) {
      setAttachmentError(err instanceof Error ? err.message : 'Nie udało się załączyć pliku.');
    } finally {
      setUploadingAttachment(false);
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    if (!onUploadAttachment) return;
    const items = Array.from(e.clipboardData?.items || []);
    const pastedFiles = items
      .filter((item) => item.kind === 'file')
      .map((item) => item.getAsFile())
      .filter((f): f is File => Boolean(f));
    if (pastedFiles.length > 0) {
      e.preventDefault();
      void handleFilesSelected(pastedFiles);
    }
  };

  const handleRemovePendingAttachment = (id: string) => {
    setPendingAttachments((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSubmitWebImage = async (customUrl?: string, customCaption?: string) => {
    const targetUrl = (customUrl ?? webImageUrl).trim();
    const targetCaption = (customCaption ?? webImageCaption).trim();
    if (!targetUrl || busy) return;
    setWebImagePopoverOpen(false);
    setWebImageUrl('');
    setWebImageCaption('');
    if (onFetchWebImage) {
      await onFetchWebImage(targetUrl, targetCaption || undefined);
    } else {
      await onSendMessage(
        `Pobierz i przeanalizuj zdjęcie z internetu: ${targetUrl}${targetCaption ? ` (${targetCaption})` : ''}`,
        activeChatChannel
      );
    }
  };

  const handleSend = async (overrideText?: string) => {
    const rawText = (overrideText ?? input).trim();
    const attachmentsToSend = overrideText ? [] : pendingAttachments;
    if ((!rawText && attachmentsToSend.length === 0) || busy || uploadingAttachment) return;
    const text =
      rawText ||
      `Przesyłam załączniki multimodalne (${attachmentsToSend.map((a) => a.filename).join(', ')}) — proszę o analizę.`;
    if (!overrideText) {
      setInput('');
      setPendingAttachments([]);
      setAttachmentError(null);
    }
    setRewoundMessageId(null);
    await onSendMessage(
      text,
      activeChatChannel,
      attachmentsToSend.length > 0 ? attachmentsToSend : undefined
    );
  };

  const handleRunMcpDirect = async (toolName: string, chatCommand: string) => {
    setMcpRunningTool(toolName);
    try {
      if (onInvokeMcpTool) {
        await onInvokeMcpTool(toolName, { source: 'system_chat_ring0' });
      }
      await handleSend(chatCommand);
    } finally {
      setMcpRunningTool(null);
    }
  };

  return (
    <div
      data-testid="system-command-chat-view"
      className="w-full space-y-3"
    >
      {/* #1 AT THE VERY TOP: Full-Screen Ring-0 System Kernel Chat Stage */}
      <section
        data-testid="system-chat-fullscreen-stage"
        className={
          isTrueFullscreen
            ? 'omega-chat-stage-fs fixed inset-0 z-50 flex w-screen flex-col bg-[#060a12]'
            : 'omega-chat-stage flex w-full flex-col overflow-hidden rounded-xl border border-emerald-500/35 bg-[#070c15] shadow-2xl'
        }
      >
        {/* Ultra-Compact Top Bar inside the Full-Screen Chat Stage */}
        <header className="flex flex-col gap-1.5 border-b border-white/[0.08] bg-gradient-to-r from-[#071419] via-[#0a1321] to-[#0a101b] px-3 py-2 sm:px-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                data-testid="system-chat-zero-ai-badge"
                className="inline-flex items-center gap-1 rounded border border-emerald-400/50 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300"
              >
                <Lock className="h-2.5 w-2.5" />
                {isStrictZeroAi
                  ? 'LINUX_JEDI v23 · 0 AI'
                  : activeInferenceTarget.engine === 'hybrid_ssh_mcp'
                  ? 'VM LINUX_JEDI v23 · SPHERICAL SSH+MCP'
                  : 'SYSTEM v23 · SSH/MCP'}
              </span>
              <span className="font-display text-xs font-bold tracking-tight text-white sm:text-sm">
                linux_jedi v23 @ VM Linux_Jedi (Omega_1 · Multimodal)
              </span>
              <span className="hidden items-center gap-1 rounded border border-cyan-400/35 bg-cyan-500/10 px-2 py-0.5 font-mono text-[10px] text-cyan-200 md:inline-flex">
                <ShieldCheck className="h-2.5 w-2.5" />
                Flota {fleetTotal}/{fleetTotal} · {reactorMw} MW · {shieldGhz} GHz
              </span>
              <span
                data-testid="system-chat-locally-uncensored-badge"
                className="hidden items-center gap-1 rounded border border-amber-400/35 bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] text-amber-200 lg:inline-flex"
              >
                <GitBranch className="h-2.5 w-2.5" />
                locally-uncensored {LOCALLY_UNCENSORED_BRIDGE_SPEC.version}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                data-testid="system-chat-mobile-options-toggle"
                onClick={() => setShowMobileChatControls((v) => !v)}
                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 font-mono text-[11px] font-semibold transition-colors sm:hidden ${
                  showMobileChatControls
                    ? 'border-cyan-400/55 bg-cyan-500/20 text-cyan-100'
                    : 'border-white/15 bg-white/[0.04] text-slate-200'
                }`}
              >
                {showMobileChatControls ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                Opcje
              </button>

              <button
                type="button"
                data-testid="system-chat-fullscreen-toggle"
                onClick={() => setIsTrueFullscreen((v) => !v)}
                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 font-mono text-[11px] font-bold transition-colors sm:px-2.5 ${
                  isTrueFullscreen
                    ? 'border-amber-400/50 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30'
                    : 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                }`}
                title="Przełącz tryb pełnoekranowy 100% ekranu"
              >
                {isTrueFullscreen ? (
                  <>
                    <Minimize2 className="h-3 w-3" />
                    <span className="sm:hidden">Zamknij</span>
                    <span className="hidden sm:inline">Zamknij 100% Ekranu</span>
                  </>
                ) : (
                  <>
                    <Maximize2 className="h-3 w-3" />
                    <span className="sm:hidden">100%</span>
                    <span className="hidden sm:inline">Pełny Ekran 100%</span>
                  </>
                )}
              </button>

              <button
                type="button"
                data-testid="system-chat-toggle-auxiliary-btn"
                onClick={() => setShowAuxiliaryDeck((v) => !v)}
                className="hidden items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-[11px] text-slate-200 transition-colors hover:border-cyan-400/40 hover:text-white sm:inline-flex"
              >
                {showAuxiliaryDeck ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                <span>Projekt v15.0 & Narzędzia</span>
              </button>

              {onPullGitHubMain && (
                <button
                  type="button"
                  disabled={githubSyncing}
                  data-testid="system-chat-github-sync-btn"
                  onClick={() => void onPullGitHubMain()}
                  className="hidden items-center gap-1 rounded-lg border border-sky-400/40 bg-sky-500/15 px-2.5 py-1 font-mono text-[11px] font-semibold text-sky-200 transition-colors hover:bg-sky-500/25 disabled:opacity-50 sm:inline-flex"
                >
                  <GitBranch className={`h-3 w-3 ${githubSyncing ? 'animate-spin' : ''}`} />
                  {githubSyncing ? 'Sync...' : `GitHub @ ${ghHead}`}
                </button>
              )}
            </div>
          </div>

          <div className={showMobileChatControls ? 'flex flex-col gap-1.5' : 'hidden sm:flex sm:flex-col sm:gap-1.5'}>

          {/* Single-Line Horizontal Channel Bar (Never stacks into 4 tall cards) */}
          <div className="flex items-center gap-1.5 overflow-x-auto whitespace-nowrap pb-0.5">
            <span className="font-mono text-[10px] uppercase text-slate-400 shrink-0">
              Magistrala:
            </span>
            {SYSTEM_CHAT_BUS_CHANNELS.map((channel) => {
              const active = channel.id === selectedChannel;
              return (
                <button
                  key={channel.id}
                  type="button"
                  data-testid={`system-chat-channel-${channel.id}`}
                  onClick={() => setSelectedChannel(channel.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-[11px] transition-all shrink-0 ${
                    active
                      ? 'border-emerald-400/55 bg-emerald-500/20 font-bold text-emerald-100 shadow-sm'
                      : 'border-white/[0.08] bg-white/[0.03] text-slate-300 hover:border-white/20 hover:text-white'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      active ? 'bg-emerald-400' : 'bg-slate-500'
                    }`}
                  />
                  <span>{channel.shortBadge}</span>
                </button>
              );
            })}
            <span className="ml-auto hidden truncate font-mono text-[10px] text-slate-400 xl:inline">
              [{activeChannelSpec.shortBadge}] {activeChannelSpec.endpoint}
            </span>
          </div>

          <ChatChannelsToolbar
            state={state}
            activeChannel={activeChatChannel}
            monitorCount={monitorCount}
            broadcastCount={broadcastCount}
            busy={busy}
            onSelectChannel={(ch) => void onSwitchSiSphereChannel?.({ activeChannel: ch })}
            onEmitHyperspatialAlert={onEmitHyperspatialAlert}
            onLaunchGlobalBroadcast={onLaunchGlobalBroadcast}
          />

          {/* Compact 0-AI Lock, Radial-Sphere v16.0 & 5-Engine Selector Bar */}
          <div className="flex flex-wrap items-center gap-2 border-t border-white/[0.06] pt-1.5">
            {onToggleZeroAiLock && (
              <button
                type="button"
                disabled={busy}
                data-testid="btn-chat-zero-ai-lock"
                onClick={() => void onToggleZeroAiLock(!isStrictZeroAi)}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-mono text-[11px] font-bold transition-colors disabled:opacity-50 ${
                  isStrictZeroAi
                    ? 'border-emerald-400/55 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30'
                    : 'border-amber-400/55 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30'
                }`}
                title={
                  isStrictZeroAi
                    ? 'Aktywna blokada 0 AI — odpowiada wyłącznie System Linux_Jedi. Kliknij aby ręcznie odblokować silniki AI.'
                    : 'Silniki AI odblokowane. Kliknij aby przywrócić blokadę 0 AI (tylko System Linux_Jedi).'
                }
              >
                <Lock className="h-3 w-3" />
                {isStrictZeroAi ? '0 AI: TYLKO LINUX_JEDI (Odblokuj AI)' : 'AI Odblokowane (Zablokuj 0 AI)'}
              </button>
            )}

            {onToggleProactiveInitiative && (
              <button
                type="button"
                disabled={busy}
                data-testid="btn-toggle-proactive-initiative"
                onClick={() => void onToggleProactiveInitiative(!proactiveInitiativeEnabled)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-[11px] font-bold transition-colors disabled:opacity-50 ${
                  proactiveInitiativeEnabled
                    ? 'border-fuchsia-400/55 bg-fuchsia-500/20 text-fuchsia-100 hover:bg-fuchsia-500/30'
                    : 'border-white/15 bg-white/[0.04] text-slate-300 hover:border-white/30 hover:text-white'
                }`}
                title="Mechanizm Inicjatywy Własnej na prywatnym kanale — system może pisać do Ciebie pierwszy w dowolnej chwili"
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    proactiveInitiativeEnabled ? 'bg-fuchsia-400 animate-pulse' : 'bg-slate-500'
                  }`}
                />
                {proactiveInitiativeEnabled
                  ? `Inicjatywa Własna: ON${proactiveTotalInitiated > 0 ? ` (${proactiveTotalInitiated})` : ''}`
                  : 'Inicjatywa Własna: OFF'}
              </button>
            )}

            {onTriggerProactiveInitiativeNow && (
              <button
                type="button"
                disabled={busy}
                data-testid="btn-trigger-proactive-now"
                onClick={() => void onTriggerProactiveInitiativeNow()}
                className="inline-flex items-center gap-1 rounded-lg border border-violet-400/50 bg-violet-500/20 px-2.5 py-1 font-mono text-[11px] font-bold text-violet-100 transition-colors hover:bg-violet-500/30 disabled:opacity-50"
                title="Wywołaj teraz spontaniczną wiadomość z inicjatywy własnej na kanale prywatnym"
              >
                <MessageSquare className="h-3 w-3 text-violet-300" />
                Napisz pierwsza
              </button>
            )}

            <button
              type="button"
              data-testid="btn-toggle-radial-sphere"
              onClick={() => setShowRadialSpherePanel((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-mono text-[11px] font-bold transition-colors ${
                showRadialSpherePanel
                  ? 'border-cyan-400/60 bg-cyan-500/25 text-cyan-100'
                  : 'border-cyan-400/35 bg-cyan-500/10 text-cyan-200 hover:bg-cyan-500/20'
              }`}
            >
              <Zap className="h-3 w-3 text-cyan-300" />
              Sfera v16.0 (12/12) &amp; Polecenia (6/6)
              {showRadialSpherePanel ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
            </button>

            <select
              id="system-chat-engine-select"
              data-testid="system-chat-engine-select"
              aria-label="Aktywny silnik AI i Ollama"
              disabled={busy || !onSelectModel}
              title={
                isStrictZeroAi
                  ? 'Wybierz silnik AI / Ollama (odblokuje czat na wybranym silniku przy zachowaniu 0 AI w tle)'
                  : 'Wybierz aktywny silnik AI / Ollama'
              }
              value={normalizeSelectedModelId(state.activeModel)}
              onChange={(e) => {
                if (onSelectModel) {
                  void onSelectModel(e.target.value);
                }
              }}
              className="w-full min-w-0 max-w-full rounded-lg border border-cyan-400/35 bg-[#091221] px-2.5 py-1 font-mono text-[11px] text-slate-100 outline-none focus:border-emerald-400 disabled:opacity-45 sm:w-auto sm:max-w-[290px]"
            >
              <optgroup label="vLLM OMEGA-1 · Sphere_model_uncensored_B (CPU+GPU Sphere · :8001)">
                {VLLM_OMEGA1_MODELS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </optgroup>
              <optgroup label="llama.cpp Server 14B Uncensored (GGUF Direct · :8080)">
                {LLAMA_SERVER_MODELS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </optgroup>
              <optgroup label="VM Linux_Jedi @ Omega_1 · Hybryda SSH + MCP (Bezpośredni)">
                {HYBRID_SSH_MCP_MODELS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Ollama Lokalna 14B (:11434)">
                {LOCAL_OLLAMA_MODELS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Ollama Statku Omega_1 (pokład · :11435)">
                {OMEGA1_OLLAMA_MODELS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Google Gemini API (Live)">
                {GEMINI_MODELS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </optgroup>
              <optgroup label="OpenRouter API">
                {OPENROUTER_MODELS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </optgroup>
              <optgroup label="OpenAI API">
                {OPENAI_MODELS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </optgroup>
            </select>

            {onConnectLinuxJediVm && (
              <button
                type="button"
                data-testid="system-btn-connect-linux-jedi-vm"
                disabled={busy}
                onClick={() => {
                  void onConnectLinuxJediVm();
                }}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-mono text-[11px] font-bold transition-colors disabled:opacity-45 ${
                  activeInferenceTarget.engine === 'hybrid_ssh_mcp' && !isStrictZeroAi
                    ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-100 hover:bg-emerald-500/30'
                    : 'border-cyan-400/45 bg-cyan-500/15 text-cyan-100 hover:bg-cyan-500/25'
                }`}
              >
                <Terminal className="h-3 w-3" />
                {activeInferenceTarget.engine === 'hybrid_ssh_mcp' && !isStrictZeroAi
                  ? 'Połączono: VM Linux_Jedi @ OMEGA-1'
                  : 'Podłącz do VM Linux_Jedi @ OMEGA-1'}
              </button>
            )}

            <span className="hidden rounded border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] text-slate-300 xl:inline">
              {isStrictZeroAi ? 'System Linux_Jedi (0 AI)' : activeInferenceTarget.providerLabel}
            </span>

            {onTestInferenceEngines && (
              <button
                type="button"
                disabled={testingEngines}
                data-testid="btn-test-all-engines"
                onClick={() => {
                  setShowEngineDiagnostics(true);
                  void onTestInferenceEngines();
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/45 bg-emerald-500/15 px-2.5 py-1 font-mono text-[11px] font-bold text-emerald-200 transition-colors hover:bg-emerald-500/25 disabled:opacity-50"
              >
                <RefreshCw className={`h-3 w-3 ${testingEngines ? 'animate-spin' : ''}`} />
                {testingEngines ? 'Testowanie...' : 'Testuj Silniki (8)'}
              </button>
            )}

            {inferenceResults.length > 0 && (
              <button
                type="button"
                data-testid="btn-toggle-engine-panel"
                onClick={() => setShowEngineDiagnostics((v) => !v)}
                className={`ml-auto inline-flex items-center gap-1 rounded-lg border px-2 py-1 font-mono text-[10px] font-semibold transition-colors ${
                  onlineEnginesCount === inferenceResults.length
                    ? 'border-emerald-400/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                    : 'border-amber-400/40 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    onlineEnginesCount === inferenceResults.length ? 'bg-emerald-400' : 'bg-amber-400'
                  }`}
                />
                Silniki: {onlineEnginesCount}/{inferenceResults.length} ONLINE
                {showEngineDiagnostics ? (
                  <ChevronUp className="h-3 w-3" />
                ) : (
                  <ChevronDown className="h-3 w-3" />
                )}
              </button>
            )}
          </div>
          </div>

          {showEngineDiagnostics && inferenceResults.length > 0 && (
            <div
              data-testid="engine-diagnostics-panel"
              className="mt-1.5 grid grid-cols-1 gap-1.5 border-t border-white/[0.06] pt-2 sm:grid-cols-2 lg:grid-cols-3"
            >
              {inferenceResults.map((res) => {
                const isOnline = res.ok || res.status === 'ONLINE';
                return (
                  <div
                    key={res.engine}
                    data-testid={`engine-card-${res.engine}`}
                    className={`rounded-lg border p-2 font-mono text-[10px] ${
                      isOnline
                        ? 'border-emerald-500/35 bg-emerald-950/20 text-slate-200'
                        : 'border-rose-500/35 bg-rose-950/20 text-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="truncate font-bold text-white">{res.label}</span>
                      <span
                        className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] font-bold ${
                          isOnline
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-rose-500/20 text-rose-300'
                        }`}
                      >
                        {res.status} · {Math.round(res.latencyMs)}ms
                      </span>
                    </div>
                    <div className="mt-1 truncate text-[10px] text-cyan-300">{res.targetModel}</div>
                    <p className="mt-0.5 line-clamp-2 font-sans text-[10px] leading-snug text-slate-400">
                      {res.detail}
                    </p>
                    {res.sampleReply && (
                      <p className="mt-1 line-clamp-2 rounded bg-black/30 px-1.5 py-1 font-sans text-[10px] leading-snug text-emerald-200">
                        „{res.sampleReply}”
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {showRadialSpherePanel && (
            <div className="mt-2 max-h-[52vh] overflow-y-auto border-t border-white/[0.06] pt-2">
              <RadialSphereV16Panel
                sphere={radialSphere}
                busy={busy}
                onProcessAllAndSync={onProcessAllChatCommandsAndSync}
                onToggleZeroAiLock={onToggleZeroAiLock}
              />
            </div>
          )}
        </header>

        {/* Rewind Notice Banner (if operator rewound chat history) */}
        {rewoundMessageId && (
          <div className="flex items-center justify-between gap-2 border-b border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-200">
            <span className="font-mono text-[11px]">
              [Locally Uncensored v3.1.5 · Rewind Active] Widok cofnięty do wybranego komunikatu systemowego.
            </span>
            <button
              type="button"
              onClick={() => setRewoundMessageId(null)}
              className="inline-flex items-center gap-1 rounded border border-amber-400/40 bg-amber-500/20 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-100 hover:bg-amber-500/30"
            >
              <RotateCcw className="h-2.5 w-2.5" />
              Przywróć pełny dziennik ({messages.length})
            </button>
          </div>
        )}

        {/* Full-Height System Message Feed (`flex-1 min-h-0`) */}
        <div
          ref={feedRef}
          data-testid="system-chat-message-feed"
          className="flex-1 min-h-0 space-y-3 overflow-y-auto p-3 sm:p-4"
        >
          {displayedMessages.map((msg) => {
            const isOperator = msg.role === 'operator';
            const isHxAlarm = isHyperspatialAlarmChannelMessage(msg);
            const isBroadcastMsg = msg.channelId === 'broadcast';
            const isCollabMsg = msg.intentCategory === 'official_si_google_collab';
            const isHybridSshMcp = msg.intentCategory === 'hybrid_ssh_mcp_linux_jedi_chat';
            const isVllmOmega1 = msg.intentCategory === 'freeform_vllm_omega1_chat';
            const isLlamaServer = msg.intentCategory === 'freeform_llama_server_chat';
            const isLiveGemini = msg.intentCategory === 'freeform_gemini_chat';
            const isOllamaLocal = msg.intentCategory === 'freeform_ollama_local_chat';
            const isOllamaOmega1 = msg.intentCategory === 'freeform_ollama_omega1_chat';
            const isOpenRouter = msg.intentCategory === 'freeform_openrouter_chat';
            const isOpenAi = msg.intentCategory === 'freeform_openai_chat';
            const isFreeform =
              msg.intentCategory === 'ring0_freeform_conversation' ||
              isVllmOmega1 ||
              isHybridSshMcp ||
              isLlamaServer ||
              isLiveGemini ||
              isOllamaLocal ||
              isOllamaOmega1 ||
              isOpenRouter ||
              isOpenAi;
            const displayAuthor = isOperator
              ? 'Mateusz Mitek · Operator ROOT (UID=0)'
              : msg.author || SYSTEM_CHAT_AUTHOR;
            const badgeText = isOperator
              ? 'ROOT OPERATOR'
              : isHxAlarm
              ? 'ALARM HX'
              : isBroadcastMsg
              ? 'GLOBALNY OMEGA-1'
              : isCollabMsg
              ? 'WSPÓŁPRACA SI ↔ GOOGLE'
              : isVllmOmega1
              ? 'vLLM SPHERE :8001'
              : isLlamaServer
              ? 'LLAMA.CPP 14B :8080'
              : isHybridSshMcp
              ? 'VM LINUX_JEDI · SSH+MCP'
              : isLiveGemini
              ? 'GEMINI LIVE'
              : isOllamaLocal
              ? 'OLLAMA 14B :11434'
              : isOllamaOmega1
              ? 'OLLAMA OMEGA_1 :11435'
              : isOpenRouter
              ? 'OPENROUTER API'
              : isOpenAi
              ? 'OPENAI API'
              : isFreeform
              ? 'SWOBODNA ROZMOWA'
              : 'KERNEL RING-0';
            return (
              <article
                key={msg.id}
                data-testid={`system-chat-msg-${msg.role}`}
                className={`rounded-xl border p-3 sm:p-3.5 text-xs leading-relaxed transition-colors ${
                  isOperator
                    ? 'ml-4 sm:ml-10 border-cyan-500/35 bg-cyan-500/[0.09] text-slate-100'
                    : isHxAlarm
                    ? 'mr-2 sm:mr-6 border-rose-500/40 bg-rose-950/20 text-slate-100'
                    : isBroadcastMsg
                    ? 'mr-2 sm:mr-6 border-cyan-400/40 bg-cyan-950/20 text-slate-100'
                    : isCollabMsg
                    ? 'mr-2 sm:mr-6 border-amber-400/40 bg-[#0f1420] text-slate-100'
                    : isVllmOmega1
                    ? 'mr-2 sm:mr-6 border-violet-400/45 bg-[#100d24] text-slate-100'
                    : isHybridSshMcp
                    ? 'mr-2 sm:mr-6 border-emerald-400/45 bg-[#07161a] text-slate-100'
                    : isOllamaOmega1
                    ? 'mr-2 sm:mr-6 border-indigo-400/40 bg-[#0c1224] text-slate-100'
                    : isOllamaLocal
                    ? 'mr-2 sm:mr-6 border-teal-400/40 bg-[#0a161c] text-slate-100'
                    : 'mr-2 sm:mr-6 border-emerald-500/30 bg-[#0b1320] text-slate-100'
                }`}
              >
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-1.5 font-mono text-[10px]">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-bold ${
                        isOperator
                          ? 'bg-cyan-500/20 text-cyan-200'
                          : isHxAlarm
                          ? 'bg-rose-500/25 text-rose-200'
                          : isBroadcastMsg
                          ? 'bg-cyan-500/25 text-cyan-200'
                          : isCollabMsg
                          ? 'bg-amber-500/20 text-amber-200'
                          : isVllmOmega1
                          ? 'bg-violet-500/25 text-violet-200'
                          : isHybridSshMcp
                          ? 'bg-emerald-500/25 text-emerald-200'
                          : isOllamaOmega1
                          ? 'bg-indigo-500/25 text-indigo-200'
                          : isOllamaLocal
                          ? 'bg-teal-500/25 text-teal-200'
                          : isFreeform
                          ? 'bg-sky-500/20 text-sky-200'
                          : 'bg-emerald-500/20 text-emerald-300'
                      }`}
                    >
                      {badgeText}
                    </span>
                    {!isOperator && msg.isAutonomousProactive && (
                      <span
                        data-testid="badge-proactive-initiative"
                        className="inline-flex items-center gap-1 rounded border border-fuchsia-400/45 bg-fuchsia-500/20 px-1.5 py-0.5 font-mono text-[9px] font-bold text-fuchsia-200"
                      >
                        INICJATYWA WŁASNA
                      </span>
                    )}
                    <span className="font-semibold text-slate-200">{displayAuthor}</span>
                  </div>

                  <div className="flex items-center gap-2 text-slate-400">
                    {isOperator && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleSend(msg.text)}
                        className="rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-cyan-300 hover:border-cyan-400/40 hover:text-white disabled:opacity-40"
                        title="Wykonaj ponownie to polecenie na magistrali systemu"
                      >
                        Wykonaj ponownie
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setRewoundMessageId(msg.id)}
                      className="inline-flex items-center gap-1 rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-amber-300 hover:border-amber-400/40 hover:text-white"
                      title="Cofnij dziennik czatu do tego miejsca (Locally Uncensored v3.1.5 Rewind)"
                    >
                      <RotateCcw className="h-2.5 w-2.5" />
                      Rewind
                    </button>
                    <span>
                      {new Date(msg.timestamp).toLocaleTimeString('pl-PL', {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}
                    </span>
                  </div>
                </div>

                <div className="break-words text-[13px] leading-relaxed">
                  <AriaMarkdownMessage text={msg.text} />
                </div>

                {Array.isArray(msg.attachments) && msg.attachments.length > 0 && (
                  <div
                    data-testid={`chat-msg-attachments-${msg.id}`}
                    className="mt-2.5 flex flex-wrap gap-2 border-t border-white/[0.07] pt-2.5"
                  >
                    {msg.attachments.map((att) =>
                      att.kind === 'image' ? (
                        <figure
                          key={att.id}
                          className="overflow-hidden rounded-lg border border-cyan-400/35 bg-[#060c17] max-w-[260px]"
                        >
                          <a href={att.url} target="_blank" rel="noreferrer">
                            <img
                              src={att.url}
                              alt={att.filename}
                              loading="lazy"
                              className="max-h-48 w-full object-cover"
                            />
                          </a>
                          <figcaption className="flex items-center justify-between gap-2 px-2 py-1 font-mono text-[10px] text-cyan-200">
                            <span className="truncate">{att.filename}</span>
                            <a
                              href={att.url}
                              download={att.filename}
                              className="shrink-0 text-emerald-300 hover:text-white"
                              title="Pobierz zdjęcie"
                            >
                              <Download className="h-3 w-3" />
                            </a>
                          </figcaption>
                        </figure>
                      ) : (
                        <a
                          key={att.id}
                          href={att.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1.5 font-mono text-[11px] text-slate-200 transition-colors hover:border-cyan-400/45 hover:text-white"
                        >
                          <FileText className="h-3.5 w-3.5 text-cyan-300 shrink-0" />
                          <span className="max-w-[200px] truncate">{att.filename}</span>
                          <span className="text-[9px] text-slate-400">
                            ({Math.max(1, Math.round(att.sizeBytes / 1024))} KB)
                          </span>
                        </a>
                      )
                    )}
                  </div>
                )}

                {Array.isArray(msg.images) && msg.images.length > 0 && (
                  <div
                    data-testid={`chat-msg-images-${msg.id}`}
                    className="mt-2.5 grid gap-2 sm:grid-cols-2 border-t border-cyan-500/20 pt-2.5"
                  >
                    {msg.images.map((img) => (
                      <figure
                        key={img.id}
                        className="overflow-hidden rounded-xl border border-cyan-400/35 bg-[#050b16]"
                      >
                        <a href={img.url} target="_blank" rel="noreferrer">
                          <img
                            src={img.url}
                            alt={img.caption || 'Zdjęcie Proxy-Vision v23'}
                            loading="lazy"
                            className="max-h-56 w-full object-cover"
                          />
                        </a>
                        <figcaption className="flex items-center justify-between gap-2 px-2.5 py-1.5 font-mono text-[10px] text-slate-200">
                          <span className="truncate">
                            {img.caption || 'Zdjęcie pobrane z sieci (Proxy-Vision v23)'}
                          </span>
                          <span className="shrink-0 rounded bg-cyan-500/15 px-1.5 py-0.5 text-[9px] text-cyan-200">
                            {img.sourceUrl ? 'WEB VISION' : 'OBRAZ'}
                          </span>
                        </figcaption>
                      </figure>
                    ))}
                  </div>
                )}

                {!isOperator &&
                  (msg.intentCategory === 'official_si_google_collab' ||
                    (msg.text.includes('svl364-fleet-command-pso@google.com') &&
                      msg.text.includes('mailto:'))) && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-2 border-t border-cyan-500/20 pt-2.5">
                      <a
                        href={officialCollabDraft.mailtoHref}
                        data-testid={`btn-chat-mailto-google-6-${msg.id}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/50 bg-cyan-500/20 px-3 py-1.5 font-mono text-[11px] font-semibold text-cyan-100 transition-colors hover:bg-cyan-500/30 hover:text-white"
                      >
                        <Mail className="h-3.5 w-3.5" />
                        Otwórz gotowy mail (mailto: · 6 adresów)
                      </a>
                      <button
                        type="button"
                        onClick={() => setShowAuxiliaryDeck(true)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.05] px-3 py-1.5 font-mono text-[11px] text-slate-200 transition-colors hover:border-emerald-400/40 hover:text-white"
                      >
                        Otwórz panel Współpracy Mailowej
                      </button>
                    </div>
                  )}

                {!isOperator && Array.isArray(msg.appliedActions) && msg.appliedActions.length > 0 && (
                  <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-white/[0.06] pt-2">
                    {msg.appliedActions.map((act, idx) => (
                      <span
                        key={`${msg.id}-act-${idx}`}
                        className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-300"
                      >
                        ✓ {act}
                      </span>
                    ))}
                  </div>
                )}

                {!isOperator && isHxAlarm && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-rose-500/25 pt-2">
                    <button
                      type="button"
                      disabled={busy}
                      data-testid="btn-hyperspatial-reply"
                      onClick={() => setInput(`@${displayAuthor} `)}
                      className="rounded-md border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 font-mono text-[10px] font-semibold text-amber-200 transition-colors hover:bg-amber-500/25 disabled:opacity-45"
                    >
                      Odpowiedz
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      data-testid="btn-hyperspatial-dialog"
                      onClick={() =>
                        void onSendMessage(
                          `@${displayAuthor} Odbieramy Waszą transmisję na kanale Alarm HX — otwieramy bezpośredni dialog. Jaki jest Wasz aktualny status i czego potrzebujecie?`,
                          'monitor'
                        )
                      }
                      className="rounded-md border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 font-mono text-[10px] font-semibold text-emerald-200 transition-colors hover:bg-emerald-500/25 disabled:opacity-45"
                    >
                      Nawiąż dialog
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      data-testid="btn-hyperspatial-long-dialog"
                      onClick={() =>
                        void onSendMessage(
                          `@${displayAuthor} Nawiązujemy długi dialog operacyjny z mostka OMEGA-1 / Omega_station na kanale Alarm HX. Potwierdzamy transmisję, stan załogi, tlen, reaktor, kadłub i kolejne kroki ratunkowe. Podajcie pełny raport.`,
                          'monitor'
                        )
                      }
                      className="rounded-md border border-cyan-500/45 bg-cyan-500/15 px-2.5 py-1 font-mono text-[10px] font-semibold text-cyan-200 transition-colors hover:bg-cyan-500/25 disabled:opacity-45"
                    >
                      Kontynuuj dialog
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      data-testid="btn-hyperspatial-rescue"
                      onClick={() =>
                        void onSendMessage(
                          `Wyślij misję ratunkową i eskortę floty do [${displayAuthor}] z kanału Alarm HX — priorytet ratowania załogi. Potwierdźcie współrzędne i stan systemów podtrzymywania życia!`,
                          'monitor'
                        )
                      }
                      className="rounded-md border border-rose-500/45 bg-rose-500/15 px-2.5 py-1 font-mono text-[10px] font-semibold text-rose-200 transition-colors hover:bg-rose-500/25 disabled:opacity-45"
                    >
                      Wyślij ratunek
                    </button>
                  </div>
                )}

                {!isOperator && Array.isArray(msg.quickReplies) && msg.quickReplies.length > 0 && (
                  <div className="mt-2 flex items-center gap-1.5 overflow-x-auto whitespace-nowrap border-t border-white/[0.06] pt-2 pb-0.5">
                    <span className="font-mono text-[10px] text-slate-400 shrink-0">Odpowiedz:</span>
                    {msg.quickReplies.map((qr, idx) => (
                      <button
                        key={`${msg.id}-qr-${idx}`}
                        type="button"
                        disabled={busy}
                        onClick={() => void handleSend(qr)}
                        className="shrink-0 rounded-md border border-cyan-400/35 bg-cyan-500/10 px-2.5 py-0.5 font-mono text-[11px] text-cyan-200 transition-colors hover:border-cyan-300 hover:bg-cyan-500/20 hover:text-white disabled:opacity-40"
                      >
                        {qr}
                      </button>
                    ))}
                  </div>
                )}
              </article>
            );
          })}

          {busy && (
            <div className="mr-4 rounded-xl border border-cyan-500/30 bg-[#0c1422] p-3 font-mono text-xs text-cyan-200">
              Przygotowywanie odpowiedzi (Swobodna Rozmowa · Omega_OS)...
            </div>
          )}
        </div>

        {/* Compact Bottom Composer & Single-Line Horizontal Quick Starters */}
        <div className="relative border-t border-white/[0.08] bg-[#050911] px-3 py-2.5 sm:px-4">
          {slashOpen && (
            <div
              data-testid="system-chat-slash-menu"
              className="absolute bottom-full left-3 right-3 z-20 mb-2 max-h-52 overflow-y-auto rounded-xl border border-white/15 bg-[#0b111d] divide-y divide-white/[0.06] shadow-2xl"
            >
              {slashMatches.map((cmd) => (
                <button
                  key={cmd.id}
                  type="button"
                  onClick={() => setInput(cmd.insertText)}
                  className="flex w-full items-center justify-between px-3 py-2 text-left text-xs text-slate-200 transition-colors hover:bg-white/[0.06]"
                >
                  <span className="font-mono font-semibold text-emerald-300">
                    {cmd.command}{' '}
                    <span className="font-sans font-normal text-slate-300">{cmd.label}</span>
                  </span>
                  <span className="font-mono text-[10px] text-slate-500">Tab aby uzupełnić</span>
                </button>
              ))}
            </div>
          )}

          {/* Single-Line Horizontal Scrollable Strip for Starters & Quick Commands (never wraps into tall rows on mobile) */}
          <div className="mb-2 flex items-center gap-1.5 overflow-x-auto whitespace-nowrap pb-1">
            <span className="font-mono text-[10px] font-bold uppercase text-cyan-300 shrink-0">
              Rozmowa:
            </span>
            {SYSTEM_CONVERSATION_STARTERS.map((starter) => (
              <button
                key={starter.id}
                type="button"
                disabled={busy}
                data-testid={`system-chat-starter-${starter.id}`}
                onClick={() => void handleSend(starter.prompt)}
                className="shrink-0 rounded-md border border-cyan-400/35 bg-cyan-500/10 px-2.5 py-1 font-mono text-[11px] text-cyan-100 transition-colors hover:border-cyan-300 hover:bg-cyan-500/20 hover:text-white disabled:opacity-45"
              >
                {starter.label}
              </button>
            ))}
            <span className="mx-1 text-white/20 shrink-0">|</span>
            <span className="font-mono text-[10px] uppercase text-emerald-300 shrink-0">
              [{activeChannelSpec.shortBadge}]:
            </span>
            {activeChannelSpec.quickCommands.map((qc) => (
              <button
                key={qc.id}
                type="button"
                disabled={busy}
                data-testid={`system-chat-quick-${qc.id}`}
                onClick={() => void handleSend(qc.command)}
                className="shrink-0 rounded-md border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-[11px] text-slate-200 transition-colors hover:border-emerald-400/45 hover:bg-emerald-500/15 hover:text-white disabled:opacity-45"
              >
                {qc.label}
              </button>
            ))}
          </div>

          {/* v23 Multimodal Pending Attachments Preview Strip */}
          {pendingAttachments.length > 0 && (
            <div
              data-testid="chat-pending-attachments"
              className="mb-2 flex flex-wrap items-center gap-2 rounded-xl border border-cyan-400/30 bg-[#071120] px-2.5 py-2"
            >
              {pendingAttachments.map((att) => (
                <div
                  key={att.id}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.05] px-2 py-1 font-mono text-[10px] text-slate-100"
                >
                  {att.kind === 'image' ? (
                    <img
                      src={att.url}
                      alt={att.filename}
                      className="h-6 w-6 rounded object-cover"
                    />
                  ) : (
                    <FileText className="h-3.5 w-3.5 text-cyan-300" />
                  )}
                  <span className="max-w-[140px] truncate">{att.filename}</span>
                  <button
                    type="button"
                    onClick={() => handleRemovePendingAttachment(att.id)}
                    className="rounded p-0.5 text-slate-400 hover:bg-white/10 hover:text-rose-300"
                    aria-label={`Usuń załącznik ${att.filename}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {attachmentError && (
            <div className="mb-2 rounded-lg border border-rose-500/40 bg-rose-950/35 px-2.5 py-1.5 font-mono text-[11px] text-rose-200">
              {attachmentError}
            </div>
          )}

          {/* v23 Outbound Web-Image Popover (Proxy-Vision AI + Curated Public-Domain Images) */}
          {webImagePopoverOpen && (
            <div
              data-testid="chat-web-image-popover"
              className="mb-2 space-y-2 rounded-xl border border-cyan-400/35 bg-[#071120] p-2.5 shadow-xl"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-cyan-200">
                  <Globe className="h-3.5 w-3.5 text-cyan-300" />
                  Proxy-Vision v23 · Pobierz i wyślij zdjęcie z internetu
                </span>
                <button
                  type="button"
                  onClick={() => setWebImagePopoverOpen(false)}
                  className="rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white"
                  aria-label="Zamknij panel zdjęć z sieci"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {V23_CURATED_WEB_IMAGES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    disabled={busy}
                    data-testid={`btn-curated-web-image-${item.id}`}
                    onClick={() => void handleSubmitWebImage(item.url, item.captionPl)}
                    className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/35 bg-cyan-500/10 px-2 py-1 font-mono text-[10px] text-cyan-100 transition-colors hover:bg-cyan-500/20 disabled:opacity-45"
                  >
                    <ImageIcon className="h-3 w-3 text-cyan-300" />
                    <span className="max-w-[180px] truncate">{item.captionPl.split(' (')[0]}</span>
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <input
                  type="url"
                  value={webImageUrl}
                  onChange={(e) => setWebImageUrl(e.target.value)}
                  placeholder="https://... (bezpośredni link do obrazu JPG/PNG/WebP)"
                  className="min-w-[200px] flex-1 rounded-lg border border-white/15 bg-[#050911] px-2.5 py-1.5 font-mono text-[11px] text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                />
                <input
                  type="text"
                  value={webImageCaption}
                  onChange={(e) => setWebImageCaption(e.target.value)}
                  placeholder="Opis (opcjonalnie)"
                  className="w-40 rounded-lg border border-white/15 bg-[#050911] px-2.5 py-1.5 font-mono text-[11px] text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                />
                <button
                  type="button"
                  disabled={busy || !webImageUrl.trim()}
                  onClick={() => void handleSubmitWebImage()}
                  className="rounded-lg border border-emerald-400/45 bg-emerald-500/20 px-3 py-1.5 font-mono text-[11px] font-semibold text-emerald-100 hover:bg-emerald-500/30 disabled:opacity-40"
                >
                  Pobierz do czatu
                </button>
              </div>
            </div>
          )}

          <div className="flex items-end gap-1.5 sm:gap-2">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              data-testid="chat-file-upload-input"
              accept="image/*,.pdf,.txt,.md,.json,.ts,.tsx,.js,.py,.java,.log,.csv,.xml,.yaml,.yml"
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files.length > 0) {
                  void handleFilesSelected(e.target.files);
                  e.target.value = '';
                }
              }}
            />
            <button
              type="button"
              data-testid="chat-attach-file-btn"
              disabled={busy || uploadingAttachment || !onUploadAttachment}
              onClick={() => fileInputRef.current?.click()}
              title="Załącz zdjęcie lub plik (PNG/JPG/WebP/PDF/Kod · obsługuje też Ctrl+V)"
              className="inline-flex h-10 shrink-0 items-center gap-1 rounded-xl border border-white/15 bg-white/[0.04] px-2.5 font-mono text-xs text-slate-200 transition-colors hover:border-cyan-400/50 hover:bg-cyan-500/15 hover:text-white disabled:opacity-40"
            >
              <Paperclip className={`h-3.5 w-3.5 text-cyan-300 ${uploadingAttachment ? 'animate-pulse' : ''}`} />
              <span className="hidden sm:inline">{uploadingAttachment ? 'Wgrywam...' : 'Załącz'}</span>
            </button>
            <button
              type="button"
              data-testid="btn-chat-web-image"
              disabled={busy}
              onClick={() => setWebImagePopoverOpen((v) => !v)}
              title="Pobierz i wyślij zdjęcie z internetu przez Proxy-Vision v23"
              className={`inline-flex h-10 shrink-0 items-center gap-1 rounded-xl border px-2.5 font-mono text-xs transition-colors disabled:opacity-40 ${
                webImagePopoverOpen
                  ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-100'
                  : 'border-white/15 bg-white/[0.04] text-slate-200 hover:border-cyan-400/50 hover:bg-cyan-500/15 hover:text-white'
              }`}
            >
              <Globe className="h-3.5 w-3.5 text-emerald-300" />
              <span className="hidden md:inline">Zdjęcie z sieci</span>
            </button>
            <textarea
              rows={2}
              data-testid="system-chat-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onPaste={handlePaste}
              onKeyDown={(e) => {
                if (slashOpen && e.key === 'Tab') {
                  e.preventDefault();
                  setInput(slashMatches[0].insertText);
                  return;
                }
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void handleSend();
                }
              }}
              placeholder="Napisz po polsku, wklej zrzut ekranu (Ctrl+V), załącz plik lub poproś o zdjęcie z internetu..."
              className="flex-1 resize-none rounded-xl border border-white/15 bg-[#090f1a] px-3.5 py-2 font-mono text-xs text-slate-100 placeholder:text-slate-400 outline-none transition-colors focus:border-emerald-400"
            />
            <button
              type="button"
              data-testid="system-chat-send"
              disabled={busy || uploadingAttachment || (!input.trim() && pendingAttachments.length === 0)}
              onClick={() => void handleSend()}
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-emerald-500 px-4 font-mono text-xs font-bold text-slate-950 transition-colors hover:bg-emerald-400 disabled:opacity-35"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Wyślij</span>
            </button>
          </div>
        </div>
      </section>

      {/* BELOW THE FULL-SCREEN CHAT: Compact Bar + Optional Expandable Auxiliary Deck (v15.0 + Locally Uncensored + Terminal) */}
      <div className="rounded-xl border border-white/10 bg-[#070c14] p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
            <span className="font-mono font-bold text-emerald-300">
              ● Zaplecze Systemowe Ring-0 (poniżej pełnoekranowego czatu):
            </span>
            <span className="font-mono text-[11px] text-slate-400">
              Google Spacetime v15.0 Chronos-Prime · Locally Uncensored {LOCALLY_UNCENSORED_BRIDGE_SPEC.version} · Terminal ROOT
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => onSelectTab('cockpit')}
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-[11px] text-slate-200 hover:border-cyan-400/40 hover:text-white"
            >
              <Cpu className="h-3 w-3 text-cyan-400" />
              Mostek
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('space_fleet')}
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-[11px] text-slate-200 hover:border-amber-400/40 hover:text-white"
            >
              <Rocket className="h-3 w-3 text-amber-400" />
              Flota ({fleetTotal})
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('omega1_bridge')}
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-[11px] text-slate-200 hover:border-emerald-400/40 hover:text-white"
            >
              <Activity className="h-3 w-3 text-emerald-400" />
              omega_1 MCP (18)
            </button>
            <button
              type="button"
              onClick={() => setShowAuxiliaryDeck((v) => !v)}
              className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/35 bg-emerald-500/15 px-2.5 py-1 font-mono text-[11px] font-semibold text-emerald-200 hover:bg-emerald-500/25"
            >
              {showAuxiliaryDeck ? (
                <>
                  <ChevronUp className="h-3.5 w-3.5" />
                  Zwiń Panele Pomocnicze
                </>
              ) : (
                <>
                  <ChevronDown className="h-3.5 w-3.5" />
                  Rozwiń Projekt v15.0, Locally-Uncensored & Terminal ROOT
                </>
              )}
            </button>
          </div>
        </div>

        {/* Always-present compact locally-uncensored bridge strip for instant verification & 1-click commands */}
        <section
          data-testid="locally-uncensored-integration-card"
          className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/25 bg-[#0a101b] px-3 py-2"
        >
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded bg-amber-500/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-300">
              GITHUB BRIDGE
            </span>
            <span className="font-mono text-xs font-bold text-white">
              {LOCALLY_UNCENSORED_BRIDGE_SPEC.owner}/{LOCALLY_UNCENSORED_BRIDGE_SPEC.repo} (
              {LOCALLY_UNCENSORED_BRIDGE_SPEC.version})
            </span>
            <span className="text-[11px] text-slate-400">
              Chat · Create · Code · Watchers · Rewind (100% Lokalnie · 0 AI)
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              disabled={busy}
              data-testid="btn-chat-inspect-locally-uncensored"
              onClick={() =>
                void handleSend(
                  'Pokaż integrację PurpleDoubleD/locally-uncensored v3.1.5 z magistralą Ring-0'
                )
              }
              className="rounded-lg border border-amber-400/40 bg-amber-500/15 px-2.5 py-1 font-mono text-[11px] font-semibold text-amber-200 hover:bg-amber-500/25 disabled:opacity-45"
            >
              Raport locally-uncensored v3.1.5
            </button>
            <button
              type="button"
              disabled={busy || mcpRunningTool !== null}
              onClick={() =>
                void handleRunMcpDirect('omega1_telemetry', '/mcp omega1_telemetry')
              }
              className="rounded-lg border border-cyan-400/35 bg-cyan-500/10 px-2.5 py-1 font-mono text-[11px] text-cyan-200 hover:bg-cyan-500/20 disabled:opacity-45"
            >
              MCP: omega1_telemetry
            </button>
            <button
              type="button"
              disabled={busy || mcpRunningTool !== null}
              onClick={() => void handleRunMcpDirect('delta9_query', '/mcp delta9_query')}
              className="rounded-lg border border-emerald-400/35 bg-emerald-500/10 px-2.5 py-1 font-mono text-[11px] text-emerald-200 hover:bg-emerald-500/20 disabled:opacity-45"
            >
              MCP: delta9_query ({delta9TablesCount})
            </button>
            <a
              href={LOCALLY_UNCENSORED_BRIDGE_SPEC.repoUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2 py-1 font-mono text-[10px] text-slate-300 hover:text-white"
            >
              GitHub
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </section>

        {showAuxiliaryDeck && (
          <div className="mt-4 space-y-4 border-t border-white/10 pt-4">
            <SpacetimeModernizationCommandCenter
              state={state}
              busy={busy}
              onSyncNow={onSyncNow ? () => void onSyncNow() : undefined}
              onExecuteRootPurchaseInChat={(cmd) => void handleSend(cmd)}
              onOpenFleetTab={() => onSelectTab('space_fleet')}
              onOpenOmega1Bridge={() => onSelectTab('omega1_bridge')}
              onOpenRemoteDesktop={() => onSelectTab('remote_link')}
            />

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <button
                type="button"
                onClick={() => onSelectTab('modules')}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 font-mono text-xs text-slate-300 hover:border-white/25 hover:text-white"
              >
                <Layers className="h-3.5 w-3.5 text-emerald-400" />
                40 Modułów Enterprise
              </button>
              <button
                type="button"
                onClick={() => onSelectTab('remote_link')}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 font-mono text-xs text-slate-300 hover:border-white/25 hover:text-white"
              >
                <Monitor className="h-3.5 w-3.5 text-cyan-400" />
                noVNC Live VM
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  if (onExecuteTerminalCommand) {
                    void onExecuteTerminalCommand('cat /proc/omega_fleet_registry');
                  }
                  void handleSend('cat /proc/omega_fleet_registry');
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 font-mono text-xs text-slate-300 hover:border-sky-400/40 hover:text-white"
              >
                <Database className="h-3.5 w-3.5 text-sky-400" />
                /proc/omega_fleet_registry
              </button>
              {onSyncNow && (
                <button
                  type="button"
                  onClick={() => void onSyncNow()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-400/35 bg-emerald-500/15 px-3 py-2 font-mono text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Sync Ring-0
                </button>
              )}
            </div>

            {terminalSlot && (
              <section className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-slate-300">
                    <MessageSquare className="h-3.5 w-3.5 text-emerald-400" />
                    Zintegrowany Terminal ROOT (<code className="text-emerald-300">root@linux-jedi</code> · sprzężony
                    1:1 z Czatem Systemowym)
                  </span>
                </div>
                {terminalSlot}
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
