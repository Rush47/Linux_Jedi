import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Server, Shield, Terminal, Wifi } from 'lucide-react';
import type { OmegaSystemState } from '../core/types';
import { fetchWithOperatorToken } from '../utils/operatorFetch';

interface CockpitRootTerminalCardProps {
  state: OmegaSystemState;
}

export const CockpitRootTerminalCard = memo(function CockpitRootTerminalCard({
  state,
}: CockpitRootTerminalCardProps) {
  const directives = state.linuxJediDirectives;
  const [input, setInput] = useState('');
  const [running, setRunning] = useState(false);
  const [localEntries, setLocalEntries] = useState<
    Array<{
      id: string;
      source: 'chat' | 'gui_terminal' | 'system';
      command: string;
      shellEquivalent: string;
      output: string;
    }>
  >([]);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const bridgeGbps = Math.max(800, directives?.bridgeAll?.bandwidthGbps || 800);
  const shieldGhz = directives?.shieldFrequencyGHz || 960;

  const terminalLog = useMemo(() => {
    const fromKernel = Array.isArray(directives?.rootTerminalLog) ? directives.rootTerminalLog : [];
    const existingIds = new Set(fromKernel.map((item) => item.id));
    const merged = [
      ...fromKernel,
      ...localEntries.filter((e) => !existingIds.has(e.id)),
    ];
    if (merged.length > 0) {
      return merged;
    }
    return [
      {
        id: 'cockpit-term-boot',
        source: 'system' as const,
        command: 'omega1-hybrid-ctl --status --host=OMEGA-1 --vm=linux_jedi@10.240.0.101',
        shellEquivalent: 'ssh linux_jedi@10.240.0.101 && mcp-call /mcp/omega_1 omega1_telemetry',
        output:
          'Linux linux-jedi 6.18.100-linux-jedi-omega1-ring0 #1 SMP PREEMPT_RT Debian 12.12 x86_64 GNU/Linux\n' +
          'HYBRYDA SSH+MCP AKTYWNA: linux_jedi@vm-linux_jedi.omega_1 (Host OMEGA-1 · 800 Gbps · 19/19 narzędzi MCP ONLINE · Tryb TX: Plik .opus + Link URL).',
      },
    ];
  }, [directives?.rootTerminalLog, localEntries]);

  const latestEntryId = terminalLog[terminalLog.length - 1]?.id;

  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [terminalLog.length, latestEntryId]);

  const handleExecute = async (rawCmd: string) => {
    const clean = rawCmd.trim();
    if (!clean || running) return;
    setInput('');
    setRunning(true);
    try {
      const resp = await fetchWithOperatorToken('/api/omega/root-terminal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          command: clean,
          transport: 'hybrid_ssh_mcp',
          targetHost: 'OMEGA-1',
          targetVm: 'linux_jedi@10.240.0.101',
        }),
      });
      const data = await resp.json();
      const entryId = data?.entry?.id || `local-${Date.now()}`;
      setLocalEntries((prev) => [
        ...prev.filter((e) => e.id !== entryId).slice(-18),
        {
          id: entryId,
          source: 'gui_terminal',
          command: clean,
          shellEquivalent: data?.shellEquivalent || clean,
          output:
            data?.ok && data?.output
              ? data.output
              : `[linux_jedi@vm-linux_jedi.omega_1]# ${data?.error || 'Błąd wykonania polecenia.'}`,
        },
      ]);
    } catch (err) {
      setLocalEntries((prev) => [
        ...prev.slice(-18),
        {
          id: `err-${Date.now()}`,
          source: 'gui_terminal',
          command: clean,
          shellEquivalent: clean,
          output: `[linux_jedi@vm-linux_jedi.omega_1]# Błąd połączenia: ${err instanceof Error ? err.message : String(err)}`,
        },
      ]);
    } finally {
      setRunning(false);
    }
  };

  return (
    <section
      id="cockpit-root-terminal"
      data-testid="jedi-window-wayland-terminal"
      aria-label="Terminal Hybrydowy SSH + MCP Linux_Jedi VM @ OMEGA-1"
      className="rounded-xl border border-emerald-500/40 bg-[#071118] p-4 shadow-xl"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-emerald-500/20 pb-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/50 bg-emerald-500/20 px-2.5 py-1 font-mono text-[11px] font-bold text-emerald-200">
            <Terminal className="h-3.5 w-3.5 text-emerald-300" />
            TERMINAL HYBRYDOWY SSH + MCP · linux_jedi@VM_Linux_Jedi @ OMEGA-1
          </span>
          <span className="inline-flex items-center gap-1 rounded border border-cyan-400/35 bg-cyan-500/10 px-2 py-0.5 font-mono text-[10px] text-cyan-200">
            <Server className="h-3 w-3 text-cyan-300" />
            Host: OMEGA-1 ⇄ VM: 10.240.0.101 ({bridgeGbps} Gbps · 0.012 ms)
          </span>
          <span className="inline-flex items-center gap-1 rounded border border-violet-400/40 bg-violet-500/15 px-2 py-0.5 font-mono text-[10px] text-violet-200">
            <Wifi className="h-3 w-3 text-violet-300" />
            Hamachi Mesh: 25.240.0.1 ⇄ 25.240.0.10/101 (GCP Static IP 34.118.240.x)
          </span>
          <span className="inline-flex items-center gap-1 rounded border border-amber-400/35 bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] text-amber-200">
            <Wifi className="h-3 w-3 text-amber-300" />
            TX: PLIK .OPUS + LINK URL ({shieldGhz} GHz)
          </span>
        </div>
        <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-emerald-300">
          <Shield className="h-3 w-3 text-emerald-400" />
          DOWOLNE POLECENIE (CLI / SSH / MCP / JĘZYK NATURALNY) · SYNC 1:1 Z CZATEM
        </span>
      </div>

      <div className="mb-2.5 flex items-center gap-1.5 overflow-x-auto pb-1 omega-nav-scroll">
        <span className="shrink-0 font-mono text-[10px] font-bold uppercase text-emerald-300">
          SSH+MCP:
        </span>
        {[
          { label: 'Sieć Hamachi & GCP VPN', cmd: 'omega-hamachi-ctl --status --network="OMEGA-1-HAMACHI-MESH" --google-ip-vpn --peers=all' },
          { label: 'Dane SSH (Użytkownik+Hasło)', cmd: 'omega1-ssh-ctl --auth-mode=password-only --user=linux_jedi --hosts=local,OMEGA-1,vm-linux_jedi --show-credentials' },
          { label: 'uname -a && hostname -f', cmd: 'uname -a && hostname -f' },
          { label: 'ps aux | head -n 5', cmd: 'ps aux | head -n 5' },
          { label: 'ls -la', cmd: 'ls -la' },
          { label: 'free -h && df -h /', cmd: 'free -h && df -h /' },
          { label: 'Host OMEGA-1 & VM Status', cmd: 'omega1-hybrid-ctl --status --host=OMEGA-1 --vm=linux_jedi' },
          { label: 'Inspekcja TX (Plik+Link)', cmd: 'omega-hx-tx --inspect-payload --mode=dual-file-and-link' },
          { label: 'Skan Transmisji HX', cmd: 'omega-hx-scan --filter=synthetic --channels=monitor,broadcast,civilian --verify' },
        ].map((preset) => (
          <button
            key={preset.label}
            type="button"
            disabled={running}
            onClick={() => void handleExecute(preset.cmd)}
            className="shrink-0 whitespace-nowrap rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 font-mono text-[10px] text-emerald-100 transition-colors hover:border-emerald-400 hover:bg-emerald-500/20 hover:text-white disabled:opacity-45"
          >
            {preset.label}
          </button>
        ))}
      </div>

      <div
        ref={scrollRef}
        data-testid="jedi-window-wayland-terminal-log"
        className="max-h-72 space-y-2.5 overflow-y-auto rounded-lg border border-emerald-500/25 bg-[#04080e] p-3 font-mono text-[11px]"
      >
        {terminalLog.map((item) => (
          <div
            key={item.id}
            className="space-y-1 border-b border-white/[0.06] pb-2.5 last:border-b-0 last:pb-0"
          >
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide ${
                  item.source === 'chat'
                    ? 'bg-sky-500/20 text-sky-300'
                    : item.source === 'gui_terminal'
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-teal-500/20 text-teal-300'
                }`}
              >
                {item.source === 'chat'
                  ? 'CZAT ⇄ SSH+MCP'
                  : item.source === 'gui_terminal'
                  ? 'TERMINAL SSH+MCP · VM LINUX_JEDI'
                  : 'HOST OMEGA-1 · SYSTEM'}
              </span>
              <span className="text-emerald-400 font-semibold">
                linux_jedi@vm-linux_jedi.omega_1:~#
              </span>
              <span className="text-slate-100 font-semibold">{item.command}</span>
            </div>
            {item.shellEquivalent && item.shellEquivalent !== item.command && (
              <div className="text-[10px] text-cyan-400/90">$ {item.shellEquivalent}</div>
            )}
            <pre className="whitespace-pre-wrap break-words text-[11px] leading-relaxed text-slate-200">
              {item.output}
            </pre>
          </div>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleExecute(input);
        }}
        className="mt-2.5 flex gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          data-testid="jedi-gui-terminal-input"
          placeholder="Wpisz dowolne polecenie (Linux CLI, potoki bash, /mcp, omega1-*, lub polecenie po polsku dla VM Linux_Jedi @ OMEGA-1)..."
          className="min-w-0 flex-1 rounded-lg border border-emerald-500/35 bg-[#060c14] px-3.5 py-2 font-mono text-xs text-slate-100 placeholder:text-slate-400 outline-none transition-colors focus:border-emerald-400"
        />
        <button
          type="submit"
          disabled={running || !input.trim()}
          data-testid="jedi-gui-terminal-submit"
          className="rounded-lg bg-emerald-500 px-4 py-2 font-mono text-xs font-bold text-slate-950 transition-colors hover:bg-emerald-400 disabled:opacity-40"
        >
          {running ? 'SSH+MCP...' : 'Wykonaj (SSH+MCP)'}
        </button>
      </form>
    </section>
  );
});

