import { useMemo, useState } from 'react';
import {
  Activity,
  Database,
  Filter,
  Radio,
  RefreshCw,
  Search,
  ShieldCheck,
  Terminal,
  X,
} from 'lucide-react';
import {
  buildLiveInfrastructureDatabase,
  filterLiveDatabaseRecords,
  LIVE_DATABASE_CATEGORIES,
  parseJediDbCliCommand,
  type LiveDatabaseCategory,
  type LiveDatabaseRecord,
} from '../core/liveDatabaseExplorer';
import type {
  ChatTurnMessage,
  Delta9QueryKey,
  Delta9QueryResult,
  OmegaSystemState,
} from '../core/types';
import { Delta9ProjectCard } from './Delta9ProjectCard';

interface DatabaseExplorerViewProps {
  state: OmegaSystemState;
  messages: ChatTurnMessage[];
  busy: boolean;
  sseConnected: boolean;
  onSyncDelta9?: (postToChat?: boolean) => Promise<void>;
  onMigrateDelta9?: () => Promise<void>;
  onQueryDelta9?: (queryKey: Delta9QueryKey) => Promise<Delta9QueryResult | null>;
  onOpenAlarmHx?: () => void;
  onExecuteTerminalCommand?: (command: string) => Promise<void>;
  onAskChatAboutDb?: (prompt: string) => Promise<void>;
}

const QUICK_FILTER_CHIPS = [
  'CALLISTO',
  'O2_CRITICAL',
  'Omega_station',
  'VESTA-LOGISTICS',
  'HARD-KILL',
  'Phase-Shift',
] as const;

function getCategoryBadgeClasses(category: LiveDatabaseRecord['category']): string {
  switch (category) {
    case 'INFRA':
      return 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200';
    case 'NAV':
      return 'border-indigo-400/50 bg-indigo-500/15 text-indigo-200';
    case 'SOS':
      return 'border-rose-400/55 bg-rose-500/20 text-rose-200';
    case 'SEC':
      return 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200';
    case 'DELTA9':
      return 'border-amber-400/50 bg-amber-500/15 text-amber-200';
    case 'LOGS':
    default:
      return 'border-slate-500/50 bg-slate-500/15 text-slate-200';
  }
}

function getSeverityDotClasses(severity: LiveDatabaseRecord['severity']): string {
  switch (severity) {
    case 'critical':
      return 'bg-rose-400';
    case 'warn':
      return 'bg-amber-400';
    case 'ok':
      return 'bg-emerald-400';
    default:
      return 'bg-cyan-400';
  }
}

export function DatabaseExplorerView({
  state,
  messages,
  busy,
  sseConnected,
  onSyncDelta9,
  onMigrateDelta9,
  onQueryDelta9,
  onOpenAlarmHx,
  onExecuteTerminalCommand,
  onAskChatAboutDb,
}: DatabaseExplorerViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<LiveDatabaseCategory>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [cliFeedback, setCliFeedback] = useState<string | null>(null);

  const snapshot = useMemo(
    () => buildLiveInfrastructureDatabase(state, messages),
    [state, messages]
  );

  const parsedCli = useMemo(() => parseJediDbCliCommand(searchQuery), [searchQuery]);

  const filtered = useMemo(
    () =>
      filterLiveDatabaseRecords(snapshot.records, {
        category: selectedCategory,
        query: searchQuery,
      }),
    [snapshot.records, selectedCategory, searchQuery]
  );

  const activeCategory = filtered.category;

  const handleRunInTerminal = async () => {
    const cmd = parsedCli.isCliCommand
      ? searchQuery.trim()
      : `jedi-db-query --cat=${activeCategory}${
          filtered.effectiveQuery ? ` --filter="${filtered.effectiveQuery}"` : ''
        }`;
    if (onExecuteTerminalCommand) {
      await onExecuteTerminalCommand(cmd);
      setCliFeedback(`Wykonano w Terminalu ROOT: ${cmd}`);
    }
  };

  return (
    <div data-testid="database-explorer-view" className="space-y-4">
      {/* Header Banner */}
      <section className="rounded-2xl border border-cyan-500/35 bg-gradient-to-b from-[#071524] via-[#09111e] to-[#060a12] p-4 shadow-xl">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/[0.08] pb-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded border border-cyan-400/50 bg-cyan-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-cyan-100">
                <Database className="h-3 w-3 text-cyan-300" />
                DB-EXPLORER-LIVE · PROJECT-DELTA-9-DB
              </span>
              <span
                data-testid="db-live-stream-badge"
                className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-[10px] font-bold ${
                  sseConnected
                    ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                    : 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    sseConnected ? 'animate-pulse bg-emerald-400' : 'bg-amber-400'
                  }`}
                />
                {sseConnected ? 'LIVE SSE STREAM · AUTO-AKTUALIZACJA' : 'BUFOR LOKALNY · ŁĄCZENIE'}
              </span>
              <span className="rounded border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] text-slate-300">
                REKORDY: {snapshot.totalRecords} · REV #{snapshot.revision} · 0.0007 ms
              </span>
            </div>
            <h2 className="font-display text-base font-bold text-white sm:text-lg">
              Baza Danych Infrastruktury (<code className="text-cyan-300">LIVE</code> · Kategorie &amp; Wyszukiwanie)
            </h2>
            <p className="text-xs text-slate-300">
              Pełny indeks wszystkich węzłów infrastruktury, komunikacji <strong className="text-rose-200">Alarm HX</strong>, floty{' '}
              <strong className="text-sky-200">VESTA-LOGISTICS</strong>, badań <strong className="text-indigo-200">Phase-Shift</strong>,
              zabezpieczeń <strong className="text-emerald-200">eBPF / Niebezpiecznik / Sekurak</strong> oraz tablic{' '}
              <strong className="text-amber-200">Delta-9</strong> — odświeżany na żywo w miarę napływu nowych danych.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {onSyncDelta9 && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void onSyncDelta9(false)}
                data-testid="btn-db-refresh-sync"
                className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/50 bg-cyan-500/15 px-3 py-1.5 font-mono text-[11px] font-semibold text-cyan-100 transition hover:bg-cyan-500/25 disabled:opacity-50"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Odśwież &amp; Sync Delta-9
              </button>
            )}
            {onOpenAlarmHx && (
              <button
                type="button"
                onClick={onOpenAlarmHx}
                data-testid="btn-db-open-alarm-hx"
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-400/50 bg-rose-500/15 px-3 py-1.5 font-mono text-[11px] font-semibold text-rose-100 transition hover:bg-rose-500/25"
              >
                <Radio className="h-3.5 w-3.5" />
                Kanał Alarm HX ({snapshot.categoryCounts.SOS})
              </button>
            )}
          </div>
        </div>

        {/* Category Tabs */}
        <div
          data-testid="db-explorer-categories"
          className="mt-3 flex flex-wrap items-center gap-1.5"
        >
          {LIVE_DATABASE_CATEGORIES.map((cat) => {
            const count = snapshot.categoryCounts[cat.id] ?? 0;
            const active = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                data-testid={`btn-db-cat-${cat.id}`}
                onClick={() => setSelectedCategory(cat.id)}
                title={cat.description}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono text-[11px] font-semibold transition-colors ${
                  active
                    ? 'border-amber-400/65 bg-amber-500/20 text-amber-100 shadow-sm'
                    : 'border-white/[0.08] bg-white/[0.025] text-slate-300 hover:border-white/20 hover:text-white'
                }`}
              >
                <span>{cat.label}</span>
                <span
                  className={`rounded px-1.5 py-0.2 text-[10px] font-bold ${
                    active ? 'bg-amber-400/25 text-amber-100' : 'bg-white/[0.06] text-slate-300'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search + CLI Input */}
        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              data-testid="input-db-explorer-search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder='Wyszukaj na żywo (np. CALLISTO, O2_CRITICAL, Phase-Shift, jedi-db-query --cat=SOS --filter="CALLISTO")...'
              className="w-full rounded-lg border border-white/[0.12] bg-[#050912] py-2 pl-9 pr-9 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                data-testid="btn-db-clear-search"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-2 rounded p-0.5 text-slate-400 hover:bg-white/10 hover:text-white"
                aria-label="Wyczyść wyszukiwanie"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {onExecuteTerminalCommand && (
            <button
              type="button"
              disabled={busy}
              data-testid="btn-db-run-cli"
              onClick={() => void handleRunInTerminal()}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-emerald-400/50 bg-emerald-500/15 px-3 py-2 font-mono text-[11px] font-semibold text-emerald-200 transition hover:bg-emerald-500/25 disabled:opacity-50"
            >
              <Terminal className="h-3.5 w-3.5" />
              Wykonaj jedi-db-query
            </button>
          )}
        </div>

        {/* Quick Preset Chips + CLI Notice */}
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 font-mono text-[10px] text-slate-400">
            <Filter className="h-3 w-3" />
            Szybkie filtry:
          </span>
          {QUICK_FILTER_CHIPS.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => setSearchQuery(chip)}
              className="rounded border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 font-mono text-[10px] text-cyan-200 transition hover:border-cyan-400/60 hover:bg-cyan-500/20"
            >
              {chip}
            </button>
          ))}
          {cliFeedback && (
            <span className="ml-auto font-mono text-[10px] text-emerald-300">
              ✓ {cliFeedback}
            </span>
          )}
        </div>
      </section>

      {/* Main Grid: Records Table (Left) + Delta-9 Engine (Right) */}
      <div className="grid gap-4 lg:grid-cols-12">
        <section
          data-testid="db-explorer-results"
          className="space-y-2 rounded-2xl border border-white/[0.08] bg-[#080d17] p-3.5 shadow-lg lg:col-span-8 sm:p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] pb-2.5 font-mono text-[11px]">
            <div className="flex items-center gap-2 text-slate-200">
              <Activity className="h-3.5 w-3.5 text-emerald-400" />
              <span>
                Wyniki LIVE: <strong className="text-white">{filtered.items.length}</strong> z{' '}
                <strong className="text-cyan-300">{snapshot.totalRecords}</strong> rekordów
                {activeCategory !== 'ALL' && (
                  <>
                    {' '}
                    · Kategoria: <strong className="text-amber-300">{activeCategory}</strong>
                  </>
                )}
              </span>
            </div>
            <span className="text-[10px] text-slate-400">
              Ostatnia synchronizacja: {new Date(snapshot.lastUpdatedIso).toLocaleTimeString('pl-PL')}
            </span>
          </div>

          {filtered.items.length === 0 ? (
            <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-6 text-center font-mono text-xs text-slate-400">
              Brak rekordów pasujących do zapytania „{filtered.effectiveQuery || searchQuery}” w kategorii {activeCategory}.
            </div>
          ) : (
            <div className="max-h-[72vh] space-y-2 overflow-y-auto pr-1">
              {filtered.items.map((rec) => {
                const isExpanded = expandedId === rec.id;
                return (
                  <article
                    key={`${rec.category}-${rec.id}`}
                    data-testid={`db-record-${rec.category}`}
                    onClick={() => setExpandedId(isExpanded ? null : rec.id)}
                    className="cursor-pointer rounded-xl border border-white/[0.07] bg-[#0b1220] p-3 transition-colors hover:border-cyan-400/40 hover:bg-[#0e1729]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex min-w-0 flex-1 items-center gap-2">
                        <span
                          className={`h-2 w-2 shrink-0 rounded-full ${getSeverityDotClasses(rec.severity)}`}
                        />
                        <span
                          className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-[9px] font-bold ${getCategoryBadgeClasses(
                            rec.category
                          )}`}
                        >
                          {rec.category}
                        </span>
                        <span className="truncate font-mono text-[11px] font-semibold text-white">
                          {rec.title}
                        </span>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5 font-mono text-[10px]">
                        {rec.metricsText && (
                          <span className="rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-cyan-200">
                            {rec.metricsText}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 rounded border border-emerald-500/35 bg-emerald-500/10 px-1.5 py-0.5 font-bold text-emerald-300">
                          <ShieldCheck className="h-2.5 w-2.5" />
                          {rec.status}
                        </span>
                      </div>
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-cyan-300/90">
                      <span className="truncate">
                        {rec.id} · {rec.endpointOrSector}
                      </span>
                      <span className="shrink-0 text-slate-400">
                        {new Date(rec.updatedAtIso).toLocaleTimeString('pl-PL')}
                      </span>
                    </div>

                    <p className="mt-1 text-xs leading-relaxed text-slate-300">{rec.summary}</p>

                    {isExpanded && (
                      <div className="mt-2.5 space-y-2 border-t border-white/[0.07] pt-2 font-mono text-[10px]">
                        <div className="flex flex-wrap gap-1">
                          <span className="text-slate-400">Typ źródła:</span>
                          <span className="text-amber-300">{rec.sourceType}</span>
                          <span className="text-slate-500">|</span>
                          <span className="text-slate-400">Tagi:</span>
                          {rec.tags.slice(0, 6).map((tag) => (
                            <span
                              key={tag}
                              className="rounded border border-white/10 bg-white/[0.03] px-1.5 py-0.5 text-slate-300"
                            >
                              #{tag}
                            </span>
                          ))}
                        </div>
                        {rec.category === 'SOS' && onOpenAlarmHx && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenAlarmHx();
                            }}
                            className="inline-flex items-center gap-1 rounded border border-rose-400/50 bg-rose-500/20 px-2.5 py-1 text-[10px] font-semibold text-rose-100 hover:bg-rose-500/30"
                          >
                            <Radio className="h-3 w-3" />
                            Przejdź do kanału Alarm HX
                          </button>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Delta-9 Persistence Card */}
        <aside className="space-y-3 lg:col-span-4">
          <Delta9ProjectCard
            delta9={state.delta9}
            busy={busy}
            onSyncDelta9={onSyncDelta9}
            onMigrateDelta9={onMigrateDelta9}
            onQueryDelta9={onQueryDelta9}
            onAskAiAboutDelta9={onAskChatAboutDb}
          />
        </aside>
      </div>
    </div>
  );
}
