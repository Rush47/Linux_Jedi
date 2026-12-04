import { Activity, Globe2, Radio, ShieldCheck } from 'lucide-react';
import type { OmegaSystemState } from '../core/types';

interface EarthCommandHeaderProps {
  state: OmegaSystemState;
  sseConnected: boolean;
  busy: boolean;
  onOpenFleet: () => void;
  onOpenChat: () => void;
  onOpenRemote: () => void;
  onSyncOmega1: () => void;
  onEmitOmega1Alarm: () => void;
  onLockSession?: () => void;
}

export function EarthCommandHeader({
  state,
  sseConnected,
  busy,
  onOpenFleet,
  onOpenChat,
  onOpenRemote,
  onSyncOmega1,
  onEmitOmega1Alarm,
  onLockSession,
}: EarthCommandHeaderProps) {
  const telemetry = state.realTelemetry;
  const fleetCount = Math.max(
    342,
    state.linuxJediDirectives?.fleetDetectedDeepSpaceCount ||
      state.linuxJediDirectives?.fleetRegistryTotalUnits ||
      state.fleetShips?.length ||
      342
  );

  return (
    <section
      data-testid="earth-command-header"
      className="grid gap-2 rounded-xl border border-cyan-400/20 bg-[#09111d] p-2.5 sm:grid-cols-[minmax(0,1fr)_auto] sm:p-3"
    >
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <Globe2 className="h-4 w-4 shrink-0 text-cyan-300" />
          <h2 className="min-w-0 flex-1 truncate font-display text-xs font-bold text-white sm:flex-none sm:text-sm">
            Linux_Jedi Client v23
            <span className="hidden sm:inline"> · Spherical SSH+MCP (vLLM/Ollama) · Multimodal · Java 21 EE · Flota {fleetCount}/{fleetCount}</span>
          </h2>
          <span className="hidden rounded border border-cyan-400/35 bg-cyan-400/10 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-cyan-200 sm:inline">
            v23 · SPHERICAL SSH+MCP · JAVA 21 EE · QUANTUM ZERO-TRUST
          </span>
          <span className="shrink-0 rounded border border-emerald-400/30 bg-emerald-400/10 px-1.5 py-0.5 font-mono text-[9px] text-emerald-300">
            <span className="sm:hidden">{sseConnected ? 'LIVE · v23' : 'OFFLINE'}</span>
            <span className="hidden sm:inline">{sseConnected ? 'LIVE · v23 (Omega_1 ⇄ Omega_station · 0.003 ms)' : 'OFFLINE'}</span>
          </span>
        </div>
        <div className="mt-1.5 hidden flex-wrap gap-x-4 gap-y-1 font-mono text-[10px] text-slate-400 sm:flex">
          <span className="inline-flex items-center gap-1.5">
            <Radio className="h-3 w-3 text-cyan-400" />
            Flota: {fleetCount}/{fleetCount} (DEFCON 2 · OMEGA-ALERT-RED)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Activity className="h-3 w-3 text-emerald-400" />
            CPU: {telemetry?.processCpuPct != null ? `${telemetry.processCpuPct}%` : 'SSH/MCP'} · Omega_station 10.240.0.22 ⇄ 25.240.0.22 ⇄ 185.240.22.1 (6/6 Łączy ONLINE)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3 w-3 text-amber-400" />
            Kanał Alarm HX (957–968 GHz): NAPRAWIONY (14 Zgłoszeń Ratunkowych · Anti-Loop 12RX) · Piraci: HARD-KILL (0.00 dBm)
          </span>
        </div>
      </div>
      <div className="omega-nav-scroll flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0">
        <button type="button" onClick={onOpenChat} disabled={busy} className="earth-command-action shrink-0">
          Czat
        </button>
        <button type="button" onClick={onOpenFleet} className="earth-command-action shrink-0">
          Flota
        </button>
        <button type="button" onClick={onOpenRemote} className="earth-command-action shrink-0">
          Pulpit VM
        </button>
        <button type="button" onClick={onSyncOmega1} className="earth-command-action shrink-0">
          INFRA
        </button>
        <button type="button" onClick={onEmitOmega1Alarm} className="earth-command-action shrink-0 border-rose-400/30 text-rose-200">
          ALARM HX
        </button>
        {onLockSession && (
          <button
            type="button"
            onClick={onLockSession}
            data-testid="btn-lock-operator-session"
            className="earth-command-action shrink-0 border-slate-600/50 text-slate-300"
          >
            Zablokuj
          </button>
        )}
      </div>
    </section>
  );
}
