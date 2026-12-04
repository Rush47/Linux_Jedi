import { useState } from 'react';
import { Globe, Layers, Lock, Radio, Send, Siren } from 'lucide-react';
import { HYPERSPATIAL_EMERGENCY_BAND_LABEL } from '../core/hyperspatialBroadcast';
import { OMEGA1_GLOBAL_HYPERSPATIAL_BAND_LABEL } from '../core/civilianHyperspatial';
import type { ChatChannelId, OmegaSystemState } from '../core/types';

interface ChatChannelsToolbarProps {
  state: OmegaSystemState;
  activeChannel: ChatChannelId;
  monitorCount: number;
  broadcastCount: number;
  busy: boolean;
  onSelectChannel: (channel: ChatChannelId) => void;
  onEmitHyperspatialAlert?: () => Promise<void>;
  onLaunchGlobalBroadcast?: (text: string, bandLabel?: string) => Promise<void>;
}

const CHAT_CHANNEL_TABS: ReadonlyArray<{
  id: ChatChannelId;
  label: string;
  shortLabel: string;
  icon: typeof Lock;
  activeTone: string;
}> = [
  {
    id: 'private',
    label: 'Prywatny',
    shortLabel: 'Prywatny',
    icon: Lock,
    activeTone: 'border-emerald-400/55 bg-emerald-500/20 text-emerald-100',
  },
  {
    id: 'monitor',
    label: 'Alarm HX',
    shortLabel: 'Alarm HX',
    icon: Radio,
    activeTone: 'border-rose-400/60 bg-rose-500/20 text-rose-100',
  },
  {
    id: 'broadcast',
    label: 'Globalny (OMEGA-1)',
    shortLabel: 'Globalny',
    icon: Globe,
    activeTone: 'border-cyan-400/60 bg-cyan-500/20 text-cyan-100',
  },
  {
    id: 'all',
    label: 'Wszystkie',
    shortLabel: 'Wszystkie',
    icon: Layers,
    activeTone: 'border-amber-400/55 bg-amber-500/20 text-amber-100',
  },
];

export function ChatChannelsToolbar({
  state,
  activeChannel,
  monitorCount,
  broadcastCount,
  busy,
  onSelectChannel,
  onEmitHyperspatialAlert,
  onLaunchGlobalBroadcast,
}: ChatChannelsToolbarProps) {
  const [globalDraft, setGlobalDraft] = useState('');
  const [sendingGlobal, setSendingGlobal] = useState(false);

  const handleGlobalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = globalDraft.trim();
    if (!clean || !onLaunchGlobalBroadcast || sendingGlobal || busy) return;
    setSendingGlobal(true);
    try {
      await onLaunchGlobalBroadcast(clean, OMEGA1_GLOBAL_HYPERSPATIAL_BAND_LABEL);
      setGlobalDraft('');
    } finally {
      setSendingGlobal(false);
    }
  };

  return (
    <div className="space-y-1.5">
      <div
        data-testid="chat-channels-bar"
        className="flex flex-wrap items-center gap-1.5 border-t border-white/[0.06] pt-1.5"
      >
        <span className="shrink-0 font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          Kanały:
        </span>
        {CHAT_CHANNEL_TABS.map((tab) => {
          const Icon = tab.icon;
          const isSelected = activeChannel === tab.id;
          const badgeCount =
            tab.id === 'monitor'
              ? monitorCount
              : tab.id === 'broadcast'
              ? broadcastCount
              : 0;
          return (
            <button
              key={tab.id}
              type="button"
              disabled={busy}
              data-testid={`chat-channel-tab-${tab.id}`}
              onClick={() => onSelectChannel(tab.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors disabled:opacity-45 ${
                isSelected
                  ? `${tab.activeTone} shadow-sm`
                  : 'border-white/[0.08] bg-white/[0.025] text-slate-300 hover:border-white/20 hover:bg-white/[0.05] hover:text-white'
              }`}
            >
              <Icon className="h-3 w-3 shrink-0" />
              <span className="hidden sm:inline">{tab.label}</span>
              <span className="sm:hidden">{tab.shortLabel}</span>
              {badgeCount > 0 && (
                <span
                  data-testid={`chat-channel-count-${tab.id}`}
                  className={`rounded px-1 py-0.2 font-mono text-[9px] font-bold ${
                    tab.id === 'monitor'
                      ? 'bg-rose-500/25 text-rose-200'
                      : 'bg-cyan-500/25 text-cyan-200'
                  }`}
                >
                  {badgeCount}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {activeChannel === 'monitor' && (
        <div
          data-testid="chat-channel-hx-banner"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-500/35 bg-rose-950/25 px-3 py-2"
        >
          <div className="flex min-w-0 flex-wrap items-center gap-2 font-mono text-[10px] text-rose-200">
            <Siren className="h-3.5 w-3.5 shrink-0 text-rose-400" />
            <span className="font-bold uppercase tracking-wider text-rose-300">
              Kanał Alarm HX (NAPRAWIONY · QoS RATUNKOWY)
            </span>
            <span className="text-slate-300">{HYPERSPATIAL_EMERGENCY_BAND_LABEL}</span>
            <span className="rounded border border-emerald-400/40 bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-bold text-emerald-200">
              ZGŁOSZEŃ: {monitorCount}
            </span>
            {state.linuxJediDirectives?.hyperspatialEmergencyAntiLoopFixed && (
              <span className="rounded border border-amber-400/40 bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-bold text-amber-200">
                ANTI-LOOP 12RX AKTYWNY
              </span>
            )}
            <span className="rounded border border-cyan-400/40 bg-cyan-500/15 px-1.5 py-0.5 text-[9px] font-bold text-cyan-200">
              PIRACI (960.4 GHz): HARD-KILL 0.00 dBm
            </span>
          </div>
          {onEmitHyperspatialAlert && (
            <button
              type="button"
              disabled={busy}
              data-testid="btn-emit-hx-alarm-bar"
              onClick={() => void onEmitHyperspatialAlert()}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-rose-400/55 bg-rose-500/25 px-2.5 py-1 font-mono text-[10px] font-bold text-rose-100 transition-colors hover:bg-rose-500/35 disabled:opacity-45"
            >
              <Radio className="h-3 w-3" />
              Emituj alarm HX
            </button>
          )}
        </div>
      )}

      {activeChannel === 'broadcast' && (
        <form
          onSubmit={(e) => void handleGlobalSubmit(e)}
          data-testid="chat-channel-global-panel"
          className="flex flex-col gap-2 rounded-lg border border-cyan-500/35 bg-cyan-950/20 px-3 py-2 sm:flex-row sm:items-center"
        >
          <div className="flex shrink-0 items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-cyan-300">
            <Globe className="h-3.5 w-3.5 text-cyan-400" />
            <span>Globalna Emisja OMEGA-1</span>
            <span className="hidden text-slate-400 xl:inline">
              · {OMEGA1_GLOBAL_HYPERSPATIAL_BAND_LABEL}
            </span>
          </div>
          {onLaunchGlobalBroadcast && (
            <div className="flex min-w-0 flex-1 items-center gap-1.5">
              <input
                type="text"
                data-testid="input-global-broadcast-bar"
                value={globalDraft}
                onChange={(e) => setGlobalDraft(e.target.value)}
                disabled={busy || sendingGlobal}
                placeholder="Wpisz komunikat do globalnej emisji OMEGA-1..."
                className="min-w-0 flex-1 rounded-lg border border-cyan-400/35 bg-[#07111e] px-2.5 py-1 font-mono text-[11px] text-slate-100 placeholder:text-slate-400 outline-none focus:border-cyan-300"
              />
              <button
                type="submit"
                data-testid="btn-send-global-broadcast-bar"
                disabled={busy || sendingGlobal || !globalDraft.trim()}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-cyan-400/55 bg-cyan-500/25 px-2.5 py-1 font-mono text-[10px] font-bold text-cyan-100 transition-colors hover:bg-cyan-500/35 disabled:opacity-40"
              >
                <Send className="h-3 w-3" />
                Wyślij globalnie
              </button>
            </div>
          )}
        </form>
      )}
    </div>
  );
}
