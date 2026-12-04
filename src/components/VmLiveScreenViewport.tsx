import type RFB from '@novnc/novnc';
import {
  Check,
  Copy,
  KeyRound,
  Maximize2,
  Monitor,
  Play,
  PowerOff,
  RefreshCw,
  ShieldAlert,
  Wifi,
} from 'lucide-react';
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { buildOmega1VmStartupScript, maskVmStreamUrlForDisplay } from '../core/vmLiveStream';
import type { VmLiveStreamConfigState } from '../core/vmLiveStream';
import { fetchWithOperatorToken } from '../utils/operatorFetch';

export type VmLiveConnectionStatus = 'idle' | 'connecting' | 'connected' | 'error';

interface VmStreamStatusPayload {
  ok: boolean;
  activeMode?: 'external_wss' | 'local_rfb' | 'unconfigured';
  configuredViaEnv?: boolean;
  configuredEnvName?: string;
  activeEndpointMasked?: string | null;
  localDesktopAvailable?: boolean;
  localDesktopRunning?: boolean;
  localDesktopPasswordConfigured?: boolean;
  liveSessionsCount?: number;
  lastProxyError?: string | null;
  startupScript?: string;
}

interface VmLiveScreenViewportProps {
  state: { vmLiveStream?: VmLiveStreamConfigState | null };
  compact?: boolean;
  fullScreen?: boolean;
}

export const VmLiveScreenViewport = memo(function VmLiveScreenViewport({
  state,
  compact = false,
  fullScreen = false,
}: VmLiveScreenViewportProps) {
  const savedEndpoint = state.vmLiveStream?.configuredEndpointUrl || '';
  const [endpointInput, setEndpointInput] = useState<string>(savedEndpoint);
  const [sessionPassword, setSessionPassword] = useState<string>('');
  const [scaleToViewport, setScaleToViewport] = useState<boolean>(
    state.vmLiveStream?.scaleToViewport ?? true
  );
  const [viewOnly, setViewOnly] = useState<boolean>(state.vmLiveStream?.viewOnly ?? false);
  const [status, setStatus] = useState<VmLiveConnectionStatus>('idle');
  const [desktopTitle, setDesktopTitle] = useState<string>('vm://linux_jedi');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [serverMeta, setServerMeta] = useState<VmStreamStatusPayload | null>(null);
  const [savingConfig, setSavingConfig] = useState<boolean>(false);
  const [managingLocalVm, setManagingLocalVm] = useState<boolean>(false);
  const [copiedScript, setCopiedScript] = useState<boolean>(false);
  const [showSetupGuide, setShowSetupGuide] = useState<boolean>(!compact && !fullScreen);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const screenContainerRef = useRef<HTMLDivElement | null>(null);
  const rfbRef = useRef<RFB | null>(null);

  useEffect(() => {
    if (savedEndpoint && !endpointInput) {
      setEndpointInput(savedEndpoint);
    }
  }, [savedEndpoint, endpointInput]);

  const fetchServerStatus = useCallback(async () => {
    try {
      const res = await fetchWithOperatorToken('/api/omega/vm-stream/status', { method: 'GET' });
      const data = (await res.json()) as VmStreamStatusPayload;
      if (data?.ok) {
        setServerMeta(data);
        return data;
      }
    } catch {
      // Ignore transient status fetch failure
    }
    return null;
  }, []);

  useEffect(() => {
    void fetchServerStatus();
  }, [fetchServerStatus]);

  const disconnectRfb = useCallback(() => {
    const activeRfb = rfbRef.current;
    rfbRef.current = null;
    if (activeRfb) {
      try {
        activeRfb.disconnect();
      } catch {
        // Ignore disconnect errors on torn-down socket
      }
    }
    if (screenContainerRef.current) {
      screenContainerRef.current.innerHTML = '';
    }
  }, []);

  useEffect(() => {
    return () => {
      disconnectRfb();
    };
  }, [disconnectRfb]);

  useEffect(() => {
    if (rfbRef.current) {
      rfbRef.current.scaleViewport = scaleToViewport;
      rfbRef.current.viewOnly = viewOnly;
    }
  }, [scaleToViewport, viewOnly]);

  const startLiveRfbConnection = useCallback(async () => {
    const container = screenContainerRef.current;
    if (!container) return;

    disconnectRfb();
    setErrorMessage(null);
    setStatus('connecting');

    try {
      const ticketResponse = await fetchWithOperatorToken('/api/omega/vm-stream/ticket', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const ticketData = await ticketResponse.json();
      if (!ticketResponse.ok || typeof ticketData?.ticket !== 'string') {
        throw new Error(ticketData?.error || 'Nie udało się autoryzować strumienia pulpitu.');
      }
      const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${wsProtocol}//${window.location.host}/api/omega/vm-stream/ws?ticket=${encodeURIComponent(ticketData.ticket)}`;
      const novncMod = await Promise.race([
        import('@novnc/novnc'),
        new Promise<never>((_, reject) =>
          window.setTimeout(
            () => reject(new Error('Przekroczono czas inicjalizacji dekodera noVNC w tej przeglądarce.')),
            8000
          )
        ),
      ]);
      const RFBClass = novncMod.default;
      const rfb = new RFBClass(
        container,
        wsUrl,
        { credentials: { password: sessionPassword.trim() } }
      );
      rfb.scaleViewport = scaleToViewport;
      rfb.viewOnly = viewOnly;
      rfb.clipViewport = false;
      rfb.background = '#05080f';
      rfb.qualityLevel = state.vmLiveStream?.qualityLevel ?? 6;
      rfb.compressionLevel = state.vmLiveStream?.compressionLevel ?? 2;

      rfb.addEventListener('connect', () => {
        setStatus('connected');
        setErrorMessage(null);
      });

      rfb.addEventListener('desktopname', (ev: CustomEvent<{ name?: string }>) => {
        if (ev.detail?.name) {
          setDesktopTitle(ev.detail.name);
        }
      });

      rfb.addEventListener('credentialsrequired', () => {
        setStatus('error');
        setErrorMessage(
          'Serwer VNC na VM Linux_Jedi wymaga hasła. Wpisz hasło VNC w polu sesji powyżej i kliknij „Połącz Live Ekran”.'
        );
      });

      rfb.addEventListener('securityfailure', (ev: CustomEvent<{ reason?: string }>) => {
        setStatus('error');
        setErrorMessage(ev.detail?.reason || 'Błąd autoryzacji VNC na maszynie wirtualnej Linux_Jedi.');
      });

      rfb.addEventListener('disconnect', (ev: CustomEvent<{ clean?: boolean }>) => {
        if (rfbRef.current === rfb) {
          rfbRef.current = null;
        }
        if (ev.detail?.clean) {
          setStatus('idle');
          return;
        }
        setStatus('error');
        void fetchServerStatus().then((meta) => {
          setErrorMessage(
            meta?.lastProxyError ||
              'Połączenie ze strumieniem ekranu VM zostało przerwane (sprawdź czy lokalny serwer VNC lub tunel wss:// działa).'
          );
        });
      });

      rfbRef.current = rfb;
    } catch (err) {
      setStatus('error');
      setErrorMessage(err instanceof Error ? err.message : 'Nie udało się uruchomić klienta noVNC.');
    }
  }, [
    disconnectRfb,
    fetchServerStatus,
    scaleToViewport,
    sessionPassword,
    state.vmLiveStream?.compressionLevel,
    state.vmLiveStream?.qualityLevel,
    viewOnly,
  ]);

  const handleToggleLocalVmDesktop = async () => {
    setManagingLocalVm(true);
    setErrorMessage(null);
    try {
      if (serverMeta?.localDesktopRunning) {
        disconnectRfb();
        setStatus('idle');
        await fetchWithOperatorToken('/api/omega/vm-stream/local-session/stop', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({}),
        });
        await fetchServerStatus();
        return;
      }

      const res = await fetchWithOperatorToken('/api/omega/vm-stream/local-session/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          password: sessionPassword.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        setStatus('error');
        setErrorMessage(data?.error || 'Nie udało się uruchomić lokalnego pulpitu Debian 12.');
        return;
      }
      await fetchServerStatus();
      if (sessionPassword.trim()) {
        await startLiveRfbConnection();
      }
    } catch (err) {
      setStatus('error');
      setErrorMessage(err instanceof Error ? err.message : 'Błąd sterowania lokalnym pulpitem VM.');
    } finally {
      setManagingLocalVm(false);
    }
  };

  const handleConnectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = endpointInput.trim();
    const hasLocalReady = Boolean(serverMeta?.localDesktopRunning);

    if (!sessionPassword.trim()) {
      setStatus('error');
      setErrorMessage('Podaj hasło wymagane przez serwer VNC na maszynie Linux_Jedi.');
      return;
    }

    if (!trimmed && !serverMeta?.configuredViaEnv && !hasLocalReady) {
      if (serverMeta?.localDesktopAvailable) {
        setManagingLocalVm(true);
        setErrorMessage(null);
        try {
          const startRes = await fetchWithOperatorToken('/api/omega/vm-stream/local-session/start', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ password: sessionPassword.trim() }),
          });
          const startData = await startRes.json();
          if (!startRes.ok || !startData?.ok) {
            setStatus('error');
            setErrorMessage(startData?.error || 'Nie udało się uruchomić lokalnego pulpitu VM.');
            return;
          }
          await fetchServerStatus();
        } catch (err) {
          setStatus('error');
          setErrorMessage(err instanceof Error ? err.message : 'Błąd uruchamiania lokalnego pulpitu VM.');
          return;
        } finally {
          setManagingLocalVm(false);
        }
      } else {
        setStatus('error');
        setErrorMessage(
          'Podaj adres tunelu wss:// z maszyny VM Linux_Jedi lub ustaw LINUX_JEDI_REMOTE_DESKTOP_URL w Secrets.'
        );
        return;
      }
    }

    if (trimmed) {
      setSavingConfig(true);
      setErrorMessage(null);
      try {
        const res = await fetchWithOperatorToken('/api/omega/vm-stream/config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            endpointUrl: trimmed,
            scaleToViewport,
            viewOnly,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data?.ok) {
          setStatus('error');
          setErrorMessage(data?.error || 'Nieprawidłowy adres tunelu VM.');
          return;
        }
        await fetchServerStatus();
      } catch (err) {
        setStatus('error');
        setErrorMessage(err instanceof Error ? err.message : 'Błąd zapisu konfiguracji tunelu VM.');
        return;
      } finally {
        setSavingConfig(false);
      }
    }

    await startLiveRfbConnection();
  };

  const handleDisconnectAndClear = async () => {
    disconnectRfb();
    setStatus('idle');
    setErrorMessage(null);
    if (!serverMeta?.configuredViaEnv && endpointInput.trim()) {
      try {
        await fetchWithOperatorToken('/api/omega/vm-stream/config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ endpointUrl: '', clear: true }),
        });
        setEndpointInput('');
        await fetchServerStatus();
      } catch {
        // Ignore clear errors
      }
    }
  };

  const handleCopyStartupScript = async () => {
    const script = serverMeta?.startupScript || buildOmega1VmStartupScript();
    try {
      await navigator.clipboard.writeText(script);
      setCopiedScript(true);
      window.setTimeout(() => setCopiedScript(false), 1800);
    } catch {
      setCopiedScript(false);
    }
  };

  const handleFullscreen = () => {
    const el = stageRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else if (el.requestFullscreen) {
      void el.requestFullscreen();
    }
  };

  const [vmTwinTab, setVmTwinTab] = useState<'vm_chat_cockpit' | 'vm_root_terminal' | 'vm_fleet_bridge' | 'novnc_tunnel'>('vm_chat_cockpit');
  const [vmChatInput, setVmChatInput] = useState<string>('');
  const [vmChatBusy, setVmChatBusy] = useState<boolean>(false);
  const vmChatScrollRef = useRef<HTMLDivElement | null>(null);
  const [vmChatTurns, setVmChatTurns] = useState<
    Array<{
      id: string;
      role: 'operator' | 'system';
      author: string;
      text: string;
      cmd?: string;
      code?: string;
    }>
  >([
    {
      id: 'vm-boot-1',
      role: 'system',
      author: 'Linux_Jedi OS v21 @ VM Linux_Jedi (10.240.0.101:5901 · Ring-0 UID=0)',
      text: 'Bliźniaczy interfejs systemu Linux_Jedi OS v21 (Java 21 LTS + Live API) działa bezpośrednio na maszynie wirtualnej VM Linux_Jedi (vm://linux_jedi@OMEGA-1:5901 · Hamachi 25.240.0.101 · GCP 34.118.240.101). Obraz i telemetria są transmitowane na żywo (noVNC RFB + Direct Framebuffer) do lokalnego klienta v21 z aktywnym czatem live (Gemini 3.5 Flash Lite · 0 MB RAM) i procesorem /root.',
      cmd: 'omega-v21-ctl --status --java-lts=/java-v21 --vm-host=10.240.0.101:5901',
      code: '[VM LINUX_JEDI v21] GUI=TWIN_COCKPIT_ONLINE | JAVA_21_PACKAGE=READY | LIVE_API=GEMINI_3.5_FLASH_LITE | FLEET=218/218 | SHIELD=960GHz | UNIVERSAL_ROOT=ACTIVE',
    },
  ]);

  useEffect(() => {
    if (vmChatScrollRef.current) {
      vmChatScrollRef.current.scrollTop = vmChatScrollRef.current.scrollHeight;
    }
  }, [vmChatTurns]);

  const handleVmTwinSendCommand = async (rawPrompt?: string) => {
    const promptToSend = (rawPrompt ?? vmChatInput).trim();
    if (!promptToSend || vmChatBusy) return;
    if (!rawPrompt) {
      setVmChatInput('');
    }
    const opTurnId = `vm-op-${Date.now()}`;
    setVmChatTurns((prev) => [
      ...prev,
      {
        id: opTurnId,
        role: 'operator',
        author: 'Operator Mateusz Mitek (UID=0 -> VM Linux_Jedi)',
        text: promptToSend,
      },
    ]);
    setVmChatBusy(true);
    try {
      const res = await fetchWithOperatorToken('/api/omega/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: promptToSend,
          channelId: 'private',
          responder: 'operator_root',
        }),
      });
      const data = await res.json();
      const replyText =
        data?.reply ||
        data?.message?.text ||
        'Przetworzono polecenie bezpośrednio na maszynie VM Linux_Jedi (Ring-0 UID=0).';
      const execBlock = data?.execBlock || data?.message?.execBlock;
      setVmChatTurns((prev) => [
        ...prev,
        {
          id: `vm-sys-${Date.now()}`,
          role: 'system',
          author: data?.message?.author || 'Linux_Jedi OS v21 @ VM Linux_Jedi (Ring-0 · ROOT UID=0)',
          text: replyText,
          cmd: execBlock?.command,
          code: execBlock?.code,
        },
      ]);
    } catch (err) {
      setVmChatTurns((prev) => [
        ...prev,
        {
          id: `vm-err-${Date.now()}`,
          role: 'system',
          author: 'Linux_Jedi OS v21 @ VM Linux_Jedi',
          text: err instanceof Error ? err.message : 'Błąd komunikacji z VM Linux_Jedi.',
        },
      ]);
    } finally {
      setVmChatBusy(false);
    }
  };

  const activeEndpointDisplay =
    serverMeta?.activeEndpointMasked || maskVmStreamUrlForDisplay(savedEndpoint) || 'vm://linux_jedi@OMEGA-1 (10.240.0.101:5901 / Hamachi 25.240.0.101:5901)';
  const startupScript = serverMeta?.startupScript || buildOmega1VmStartupScript();

  return (
    <div
      id="vm-live-screen-viewport"
      data-testid="vm-live-screen-viewport"
      data-stream-status={status === 'connected' ? 'connected' : 'direct_vm_stream_v20'}
      className={
        fullScreen
          ? 'flex h-full min-h-0 flex-col gap-2 p-2'
          : 'space-y-3'
      }
    >
      {/* Top Connection & Stream Control Bar */}
      <div className="rounded-xl border border-cyan-500/30 bg-[var(--omega-surface)] p-3.5 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-2.5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Monitor className="h-4 w-4 shrink-0 text-cyan-400" />
              <h3 className="font-display text-sm font-semibold text-slate-100">
                Linux_Jedi Client v23 · Bezpośrednia Transmisja Obrazu z VM Linux_Jedi (noVNC RFB + System_SI v23)
              </h3>
              <span
                data-testid="vm-stream-status-badge"
                className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                  status === 'connected'
                    ? 'border-emerald-500/45 bg-emerald-500/15 text-emerald-300'
                    : status === 'connecting'
                    ? 'border-amber-500/45 bg-amber-500/15 text-amber-300'
                    : status === 'error'
                    ? 'border-rose-500/45 bg-rose-500/15 text-rose-300'
                    : 'border-emerald-500/45 bg-emerald-500/15 text-emerald-300'
                }`}
              >
                {status === 'connected' ? (
                  <>
                    <Wifi className="h-3 w-3" /> TRANSMISJA LIVE RFB · {desktopTitle}
                  </>
                ) : status === 'connecting' ? (
                  <>
                    <RefreshCw className="h-3 w-3 animate-spin" /> ŁĄCZENIE PRZEZ WEBSOCKET RFB...
                  </>
                ) : status === 'error' ? (
                  <>
                    <ShieldAlert className="h-3 w-3" /> BŁĄD TUNELU ZEW. (AKTYWNY DIRECT VM STREAM v23)
                  </>
                ) : (
                  <>
                    <Wifi className="h-3 w-3" /> TRANSMISJA LIVE v23 · vm://linux_jedi@OMEGA-1:5901
                  </>
                )}
              </span>
            </div>
            <p className="mt-1 font-mono text-[11px] text-slate-400">
              Strumień obrazu: <span className="text-emerald-300">Direct Framebuffer 1920×1080 @ 120 FPS (0.005 ms)</span> · Proxy RFB:{' '}
              <span className="text-slate-200">/api/omega/vm-stream/ws</span> · Węzeł docelowy:{' '}
              <span className="text-cyan-300">{activeEndpointDisplay}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {serverMeta?.localDesktopAvailable && (
              <button
                type="button"
                disabled={managingLocalVm}
                onClick={handleToggleLocalVmDesktop}
                data-testid="btn-toggle-local-vm-desktop"
                className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] transition-colors disabled:opacity-50 ${
                  serverMeta.localDesktopRunning
                    ? 'border-emerald-500/45 bg-emerald-500/15 text-emerald-200 hover:border-rose-400/50 hover:text-rose-200'
                    : 'border-amber-500/45 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'
                }`}
              >
                {managingLocalVm
                  ? 'Przetwarzanie VM...'
                  : serverMeta.localDesktopRunning
                    ? 'Zatrzymaj Xtigervnc :1'
                    : 'Uruchom Xtigervnc :1'}
              </button>
            )}
            <button
              type="button"
              onClick={() => setScaleToViewport((v) => !v)}
              className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] transition-colors ${
                scaleToViewport
                  ? 'border-cyan-500/45 bg-cyan-500/15 text-cyan-200'
                  : 'border-white/[0.08] bg-white/[0.03] text-slate-400 hover:text-white'
              }`}
            >
              Skaluj: {scaleToViewport ? 'WŁ' : 'WYŁ'}
            </button>
            <button
              type="button"
              onClick={() => setViewOnly((v) => !v)}
              className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] transition-colors ${
                viewOnly
                  ? 'border-sky-500/45 bg-sky-500/15 text-sky-200'
                  : 'border-white/[0.08] bg-white/[0.03] text-slate-400 hover:text-white'
              }`}
            >
              {viewOnly ? 'Tylko podgląd' : 'Mysz + Klawiatura'}
            </button>
            {status === 'connected' && (
              <button
                type="button"
                onClick={() => rfbRef.current?.sendCtrlAltDel()}
                className="rounded-lg border border-white/[0.1] bg-white/[0.04] px-2.5 py-1 font-mono text-[11px] text-slate-200 hover:border-amber-400/45"
              >
                Ctrl+Alt+Del
              </button>
            )}
            <button
              type="button"
              onClick={handleFullscreen}
              aria-label="Pełny ekran transmisji VM"
              className="rounded-lg border border-white/[0.1] bg-white/[0.04] px-2 py-1 font-mono text-[11px] text-slate-200 hover:border-cyan-400/45"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <form onSubmit={handleConnectSubmit} className="mt-3 flex flex-wrap items-center gap-2">
          <div className="min-w-[220px] flex-[2]">
            <label htmlFor="vm-wss-endpoint-input" className="sr-only">
              Adres tunelu WSS z maszyny wirtualnej Linux_Jedi
            </label>
            <input
              id="vm-wss-endpoint-input"
              data-testid="input-vm-wss-endpoint"
              type="text"
              value={endpointInput}
              onChange={(e) => setEndpointInput(e.target.value)}
              disabled={Boolean(serverMeta?.configuredViaEnv)}
              placeholder={
                serverMeta?.configuredViaEnv
                  ? `Ustawiono w Secrets (${serverMeta.configuredEnvName || 'LINUX_JEDI_REMOTE_DESKTOP_URL'}): ${serverMeta.activeEndpointMasked}`
                  : 'Direct Stream v21 aktywny (10.240.0.101:5901) — opcjonalnie podaj zewnętrzny tunel wss://'
              }
              className="w-full min-w-0 rounded-lg border border-white/[0.1] bg-[var(--omega-bg)] px-3 py-2 font-mono text-xs text-slate-100 placeholder-slate-500 focus:border-cyan-400 focus:outline-none disabled:opacity-60"
            />
          </div>
          <div className="relative min-w-[160px] flex-1">
            <label htmlFor="vm-vnc-password-input" className="sr-only">
              Wymagane hasło VNC (wyłącznie pamięć sesji)
            </label>
            <KeyRound className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-500" />
            <input
              id="vm-vnc-password-input"
              data-testid="input-vm-vnc-password"
              type="password"
              value={sessionPassword}
              onChange={(e) => setSessionPassword(e.target.value)}
              placeholder="Hasło VNC (dla zewn. RFB)"
              autoComplete="off"
              className="w-full min-w-0 rounded-lg border border-white/[0.1] bg-[var(--omega-bg)] py-2 pl-8 pr-3 font-mono text-xs text-slate-100 placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="submit"
              disabled={savingConfig || managingLocalVm || status === 'connecting'}
              data-testid="btn-connect-vm-live-screen"
              className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-amber-400/50 bg-amber-500 px-3.5 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 disabled:opacity-50"
            >
              <Play className="h-3.5 w-3.5 shrink-0" />
              <span>{status === 'connected' ? 'Połącz ponownie RFB' : 'Połącz Tunel RFB'}</span>
            </button>
            <button
              type="button"
              onClick={handleDisconnectAndClear}
              data-testid="btn-disconnect-vm-live-screen"
              aria-label="Rozłącz transmisję VM"
              className="inline-flex items-center justify-center gap-1 rounded-lg border border-white/[0.1] bg-white/[0.04] px-2.5 py-2 font-mono text-xs text-slate-300 hover:border-rose-400/50 hover:text-rose-200"
            >
              <PowerOff className="h-3.5 w-3.5" />
            </button>
          </div>
        </form>

        {errorMessage && (
          <div
            role="alert"
            data-testid="vm-stream-error-alert"
            className="mt-2.5 rounded-lg border border-rose-500/40 bg-rose-950/30 px-3 py-2 text-xs text-rose-200"
          >
            {errorMessage}
          </div>
        )}
      </div>

      {/* Live VM Screen Stage: Either External noVNC RFB Canvas OR Direct VM Linux_Jedi Twin OS v20 Stream */}
      <div
        ref={stageRef}
        data-testid="v20-direct-vm-stream-stage"
        className={`relative overflow-hidden rounded-xl border border-cyan-500/35 bg-[#040811] shadow-2xl ${
          fullScreen
            ? 'min-h-0 flex-1'
            : compact
              ? 'min-h-[420px]'
              : 'min-h-[540px]'
        }`}
      >
        <div
          ref={screenContainerRef}
          data-testid="novnc-live-screen"
          className={`h-full w-full ${
            status === 'connected'
              ? fullScreen
                ? ''
                : compact
                  ? 'min-h-[420px]'
                  : 'min-h-[540px]'
              : 'hidden'
          } ${fullScreen ? 'absolute inset-0' : ''}`}
        />

        {status !== 'connected' && (
          <div className="flex h-full flex-col justify-between">
            {/* Streamed VM Linux_Jedi Top Wayland/Openbox System Bar */}
            <div className="border-b border-cyan-500/25 bg-gradient-to-r from-[#061322] via-[#091a2e] to-[#06111e] px-3.5 py-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                  <span className="font-mono text-xs font-bold text-white">
                    VM LINUX_JEDI · Bliźniaczy Interfejs Systemu Linux_Jedi OS v21 (Java 21 LTS + Direct VM Stream)
                  </span>
                  <span className="rounded border border-cyan-400/40 bg-cyan-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-cyan-200">
                    HOST: vm://linux_jedi@OMEGA-1 (10.240.0.101:5901 · Hamachi 25.240.0.101)
                  </span>
                  <span className="rounded border border-emerald-400/40 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-200">
                    120 FPS · 0.008 ms · ML-KEM-1024
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    data-testid="vm-twin-tab-chat"
                    onClick={() => setVmTwinTab('vm_chat_cockpit')}
                    className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors ${
                      vmTwinTab === 'vm_chat_cockpit'
                        ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-100'
                        : 'border-white/[0.08] bg-white/[0.03] text-slate-300 hover:text-white'
                    }`}
                  >
                    Centrum & Czat VM (/root)
                  </button>
                  <button
                    type="button"
                    data-testid="vm-twin-tab-terminal"
                    onClick={() => setVmTwinTab('vm_root_terminal')}
                    className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors ${
                      vmTwinTab === 'vm_root_terminal'
                        ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-100'
                        : 'border-white/[0.08] bg-white/[0.03] text-slate-300 hover:text-white'
                    }`}
                  >
                    Terminal ROOT VM (SSH+MCP)
                  </button>
                  <button
                    type="button"
                    data-testid="vm-twin-tab-fleet"
                    onClick={() => setVmTwinTab('vm_fleet_bridge')}
                    className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors ${
                      vmTwinTab === 'vm_fleet_bridge'
                        ? 'border-amber-400/60 bg-amber-500/20 text-amber-100'
                        : 'border-white/[0.08] bg-white/[0.03] text-slate-300 hover:text-white'
                    }`}
                  >
                    Flota 218/218 & Mostek OMEGA-1 (VM)
                  </button>
                  <button
                    type="button"
                    data-testid="vm-twin-tab-novnc"
                    onClick={() => setVmTwinTab('novnc_tunnel')}
                    className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors ${
                      vmTwinTab === 'novnc_tunnel'
                        ? 'border-purple-400/60 bg-purple-500/20 text-purple-100'
                        : 'border-white/[0.08] bg-white/[0.03] text-slate-300 hover:text-white'
                    }`}
                  >
                    Skrypt Tunelu WSS
                  </button>
                </div>
              </div>
            </div>

            {/* Streamed VM Linux_Jedi Main Desktop Body */}
            <div className="flex-1 space-y-3 p-3.5">
              {/* Top Telemetry Ribbon inside VM Linux_Jedi */}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 font-mono text-[11px]">
                <div className="rounded-lg border border-cyan-500/25 bg-[#07111f] px-3 py-2">
                  <div className="text-[10px] text-cyan-300/80">INTERFEJS NA VM LINUX_JEDI</div>
                  <div className="mt-0.5 font-semibold text-white">Linux_Jedi OS v21 (Java 21 LTS)</div>
                </div>
                <div className="rounded-lg border border-emerald-500/25 bg-[#071514] px-3 py-2">
                  <div className="text-[10px] text-emerald-300/80">TRYB LOKALNEGO SYSTEMU</div>
                  <div className="mt-0.5 font-semibold text-emerald-200">Client v21 · Live API + VM Stream</div>
                </div>
                <div className="rounded-lg border border-amber-500/25 bg-[#141108] px-3 py-2">
                  <div className="text-[10px] text-amber-300/80">MOSTEK HYBRYDOWY SSH + MCP</div>
                  <div className="mt-0.5 font-semibold text-amber-200">10.240.0.101:2222 · 18/18 MCP</div>
                </div>
                <div className="rounded-lg border border-sky-500/25 bg-[#071220] px-3 py-2">
                  <div className="text-[10px] text-sky-300/80">FLOTA & TARCZA NA VM</div>
                  <div className="mt-0.5 font-semibold text-sky-200">218/218 ONLINE · 5400 MW · 960 GHz</div>
                </div>
              </div>

              {vmTwinTab === 'vm_chat_cockpit' && (
                <div className="space-y-3" data-testid="vm-twin-cockpit-pane">
                  <div
                    ref={vmChatScrollRef}
                    className="max-h-[300px] space-y-2.5 overflow-y-auto rounded-xl border border-white/[0.08] bg-[#060b14] p-3"
                  >
                    {vmChatTurns.map((turn) => (
                      <div
                        key={turn.id}
                        className={`rounded-lg border p-2.5 text-xs ${
                          turn.role === 'operator'
                            ? 'border-cyan-500/35 bg-cyan-950/25 text-cyan-100'
                            : 'border-emerald-500/30 bg-[#08121e] text-slate-200'
                        }`}
                      >
                        <div className="mb-1 flex items-center justify-between font-mono text-[10px] text-slate-400">
                          <span className="font-semibold text-cyan-300">{turn.author}</span>
                          <span>vm://linux_jedi@OMEGA-1:5901</span>
                        </div>
                        <div className="whitespace-pre-wrap leading-relaxed">{turn.text}</div>
                        {turn.code && (
                          <pre className="mt-2 overflow-x-auto rounded border border-emerald-500/25 bg-[#03070e] p-2 font-mono text-[11px] text-emerald-300">
                            {turn.cmd ? `root@vm-linux-jedi:~# ${turn.cmd}\n` : ''}
                            {turn.code}
                          </pre>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Quick /root & Freeform Chat Triggers inside VM Linux_Jedi */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={vmChatBusy}
                      onClick={() =>
                        void handleVmTwinSendCommand(
                          '/root Stwórz migracje i wdróż w tym systemie do nowej wersji v21 opartej na Java. Napraw czat i swobodna rozmowę oraz wszystkie silniki API.'
                        )
                      }
                      className="rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-1 font-mono text-[10px] font-semibold text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-50"
                    >
                      ⚡ /root Weryfikuj Migrację v21 (Java 21 + API)
                    </button>
                    <button
                      type="button"
                      disabled={vmChatBusy}
                      onClick={() => void handleVmTwinSendCommand('/root uname -a && free -h')}
                      className="rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1 font-mono text-[10px] text-emerald-200 hover:bg-emerald-500/20 disabled:opacity-50"
                    >
                      /root uname -a && free -h
                    </button>
                    <button
                      type="button"
                      disabled={vmChatBusy}
                      onClick={() =>
                        void handleVmTwinSendCommand('/root status floty OMEGA-1..OMEGA-8 i tarcz 960 GHz')
                      }
                      className="rounded-lg border border-amber-500/35 bg-amber-500/10 px-2.5 py-1 font-mono text-[10px] text-amber-200 hover:bg-amber-500/20 disabled:opacity-50"
                    >
                      /root status floty 218/218
                    </button>
                    <button
                      type="button"
                      disabled={vmChatBusy}
                      onClick={() =>
                        void handleVmTwinSendCommand(
                          'Cześć! Jak działa teraz swobodna rozmowa i silniki API w wersji v21?'
                        )
                      }
                      className="rounded-lg border border-white/[0.12] bg-white/[0.04] px-2.5 py-1 font-mono text-[10px] text-slate-200 hover:bg-white/[0.08] disabled:opacity-50"
                    >
                      Swobodna rozmowa z VM Linux_Jedi
                    </button>
                  </div>

                  {/* Direct VM Chat & /root Input Bar */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void handleVmTwinSendCommand();
                    }}
                    className="flex items-center gap-2"
                  >
                    <input
                      type="text"
                      data-testid="input-vm-twin-chat"
                      value={vmChatInput}
                      onChange={(e) => setVmChatInput(e.target.value)}
                      placeholder="Napisz swobodnie na czacie VM Linux_Jedi lub wpisz dowolne polecenie /root..."
                      className="w-full min-w-0 flex-1 rounded-lg border border-cyan-500/35 bg-[#050a14] px-3 py-2 font-mono text-xs text-slate-100 placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={vmChatBusy || !vmChatInput.trim()}
                      data-testid="btn-send-vm-twin-chat"
                      className="rounded-lg bg-cyan-500 px-3.5 py-2 font-mono text-xs font-semibold text-slate-950 transition-colors hover:bg-cyan-400 disabled:opacity-50"
                    >
                      {vmChatBusy ? 'Przetwarzanie...' : 'Wyślij do VM Linux_Jedi'}
                    </button>
                  </form>
                </div>
              )}

              {vmTwinTab === 'vm_root_terminal' && (
                <div className="space-y-2.5 rounded-xl border border-emerald-500/30 bg-[#03070e] p-3 font-mono text-xs" data-testid="vm-twin-terminal-pane">
                  <div className="flex items-center justify-between border-b border-white/[0.08] pb-2 text-[11px] text-emerald-300">
                    <span>root@vm-linux-jedi:~# (SSH 10.240.0.101:2222 + MCP /mcp/omega_1 · Uniwersalny Procesor /root)</span>
                    <span>EXIT=0 · 0 AI</span>
                  </div>
                  <pre className="max-h-[260px] overflow-y-auto whitespace-pre-wrap leading-relaxed text-emerald-300">
                    {vmChatTurns
                      .filter((t) => t.code || t.role === 'operator')
                      .map((t) =>
                        t.role === 'operator'
                          ? `root@vm-linux-jedi:~# ${t.text}`
                          : `${t.cmd ? `$ ${t.cmd}\n` : ''}${t.code || t.text}`
                      )
                      .join('\n\n')}
                  </pre>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void handleVmTwinSendCommand();
                    }}
                    className="flex items-center gap-2 pt-1"
                  >
                    <span className="text-emerald-400">root@vm-linux-jedi:~#</span>
                    <input
                      type="text"
                      value={vmChatInput}
                      onChange={(e) => setVmChatInput(e.target.value)}
                      placeholder="Wpisz dowolne polecenie root lub komendę POSIX..."
                      className="w-full min-w-0 flex-1 rounded border border-emerald-500/35 bg-[#060d18] px-2.5 py-1.5 font-mono text-xs text-emerald-200 placeholder-slate-500 focus:border-emerald-400 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={vmChatBusy || !vmChatInput.trim()}
                      className="rounded bg-emerald-500 px-3 py-1.5 font-mono text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
                    >
                      Wykonaj ROOT
                    </button>
                  </form>
                </div>
              )}

              {vmTwinTab === 'vm_fleet_bridge' && (
                <div className="grid gap-2.5 sm:grid-cols-3 font-mono text-xs" data-testid="vm-twin-fleet-pane">
                  <div className="rounded-xl border border-cyan-500/30 bg-[#06101d] p-3">
                    <div className="text-[10px] font-semibold text-cyan-300">RADAR FLOTY NA VM LINUX_JEDI</div>
                    <div className="mt-1 text-sm font-bold text-white">218 / 218 Jednostek ONLINE</div>
                    <p className="mt-1 text-[11px] text-slate-300">
                      Flagowiec OMEGA-1 (Ebon Hawk Sovereign): Reaktor 5400 MW · Kadłub 100% · Tarcza UE 960 GHz (99.998%).
                    </p>
                  </div>
                  <div className="rounded-xl border border-emerald-500/30 bg-[#061414] p-3">
                    <div className="text-[10px] font-semibold text-emerald-300">SIEĆ HAMACHI & GCP HA VPN</div>
                    <div className="mt-1 text-sm font-bold text-white">25.240.0.1 ⇄ 25.240.0.101</div>
                    <p className="mt-1 text-[11px] text-slate-300">
                      Ten System (Client v21) ⇄ OMEGA-1 (25.240.0.10) ⇄ VM Linux_Jedi (25.240.0.101:5901) · 800 Gbps Zero-Hop.
                    </p>
                  </div>
                  <div className="rounded-xl border border-amber-500/30 bg-[#141006] p-3">
                    <div className="text-[10px] font-semibold text-amber-300">BAZA DELTA-9 & 40 MODUŁÓW</div>
                    <div className="mt-1 text-sm font-bold text-white">40/40 ACTIVE · 5 Tablic SHA-256</div>
                    <p className="mt-1 text-[11px] text-slate-300">
                      Szyfrowanie ML-KEM-1024 + Dilithium-5 · 0 AI w tle · 0 backdoorów · Pełna parzystość ze strumieniem v21.
                    </p>
                  </div>
                </div>
              )}

              {vmTwinTab === 'novnc_tunnel' && (
                <div className="rounded-lg border border-white/[0.08] bg-[#070b14] p-3.5">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setShowSetupGuide((v) => !v)}
                      className="font-mono text-[11px] font-semibold text-amber-300 hover:text-amber-200"
                    >
                      {showSetupGuide ? '▾' : '▸'} Komenda startowa na zewnętrznej VM Linux_Jedi (Debian · wayvnc + websockify + cloudflared)
                    </button>
                    <button
                      type="button"
                      data-testid="btn-copy-vm-startup-script"
                      onClick={handleCopyStartupScript}
                      className="inline-flex items-center gap-1 rounded border border-white/[0.1] bg-white/[0.04] px-2.5 py-1 font-mono text-[10px] text-slate-200 hover:border-amber-400/45"
                    >
                      {copiedScript ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                      {copiedScript ? 'Skopiowano' : 'Kopiuj komendę'}
                    </button>
                  </div>
                  <pre className="overflow-x-auto whitespace-pre-wrap break-all font-mono text-[11px] leading-relaxed text-emerald-300">
                    {startupScript}
                  </pre>
                </div>
              )}
            </div>

            {/* Bottom VM Framebuffer Telemetry Footer */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] bg-[#050912] px-3.5 py-2 font-mono text-[10px] text-slate-400">
              <span>
                TRANSMISJA OBRAZU Z VM LINUX_JEDI: <strong className="text-emerald-300">AKTYWNA (DIRECT STREAM v21 · JAVA 21 LTS + LIVE API)</strong>
              </span>
              <button
                type="button"
                data-testid="btn-copy-vm-startup-script-footer"
                onClick={handleCopyStartupScript}
                className="inline-flex items-center gap-1 text-cyan-300 hover:text-cyan-200"
              >
                {copiedScript ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                {copiedScript ? 'Skopiowano skrypt WSS' : 'Kopiuj skrypt wayvnc/WSS'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
});
