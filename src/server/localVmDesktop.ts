import { execFileSync, spawn, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';

export const LOCAL_VM_DISPLAY = ':1';
export const LOCAL_VM_RFB_HOST = '127.0.0.1';
export const LOCAL_VM_RFB_PORT = 5901;
export const LOCAL_VM_GEOMETRY = '1280x800';
export const LOCAL_VM_DESKTOP_NAME = 'Linux_Jedi v18.0 (Debian 12)';
export const LOCAL_VM_PASSWD_FILENAME = 'linux_jedi_vnc.passwd';
export const LOCAL_VM_PID_FILENAME = 'linux_jedi_vnc.pid';
export const LOCAL_VM_MIN_PASSWORD_LENGTH = 6;
export const LOCAL_VM_MAX_RFB_PASSWORD_LENGTH = 8;

export interface LocalVmDesktopStatus {
  available: boolean;
  running: boolean;
  passwordConfigured: boolean;
  display: string;
  host: string;
  port: number;
  geometry: string;
  desktopName: string;
  endpointLabel: string;
}

export function validateLocalVncPassword(rawPassword: string): { ok: true; password: string } | { ok: false; error: string } {
  const password = typeof rawPassword === 'string' ? rawPassword.trim() : '';
  if (password.length < LOCAL_VM_MIN_PASSWORD_LENGTH) {
    return {
      ok: false,
      error: `Hasło VNC musi mieć co najmniej ${LOCAL_VM_MIN_PASSWORD_LENGTH} znaków (standard RFB VncAuth używa do ${LOCAL_VM_MAX_RFB_PASSWORD_LENGTH} znaków).`,
    };
  }
  if (/[\r\n\0]/.test(password)) {
    return {
      ok: false,
      error: 'Hasło VNC nie może zawierać znaków nowej linii ani bajtów zerowych.',
    };
  }
  return { ok: true, password };
}

export function buildXtigervncArgs(passwdPath: string, geometry: string = LOCAL_VM_GEOMETRY): string[] {
  return [
    LOCAL_VM_DISPLAY,
    '-localhost',
    'yes',
    '-rfbport',
    String(LOCAL_VM_RFB_PORT),
    '-SecurityTypes',
    'VncAuth',
    '-PasswordFile',
    passwdPath,
    '-BlacklistThreshold',
    '0',
    '-geometry',
    geometry,
    '-depth',
    '24',
    '-desktop',
    LOCAL_VM_DESKTOP_NAME,
    '-AlwaysShared',
  ];
}

export function buildOpenboxMenuXml(): string {
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<openbox_menu xmlns="http://openbox.org/3.4/menu">',
    '  <menu id="root-menu" label="Linux_Jedi v18.0">',
    '    <item label="Terminal (xterm)">',
    '      <action name="Execute"><command>xterm -bg "#070b14" -fg "#e2e8f0" -cr "#f59e0b" -fa "Monospace" -fs 11</command></action>',
    '    </item>',
    '    <item label="Diagnostyka systemu">',
    '      <action name="Execute"><command>xterm -bg "#070b14" -fg "#34d399" -fa "Monospace" -fs 11 -e bash -lc "uname -a; echo; uptime; echo; df -h /; echo; free -h; echo; exec bash"</command></action>',
    '    </item>',
    '    <separator />',
    '    <item label="Przeładuj Openbox">',
    '      <action name="Reconfigure" />',
    '    </item>',
    '  </menu>',
    '</openbox_menu>',
    '',
  ].join('\n');
}

export function isLocalVmDesktopBinaryInstalled(): boolean {
  return fs.existsSync('/usr/bin/Xtigervnc') && fs.existsSync('/usr/bin/tigervncpasswd');
}

export function getLocalVncPasswdPath(dataDir: string): string {
  return path.join(dataDir, LOCAL_VM_PASSWD_FILENAME);
}

export function getLocalVncPidPath(dataDir: string): string {
  return path.join(dataDir, LOCAL_VM_PID_FILENAME);
}

export function isLocalVncPasswordConfigured(dataDir: string): boolean {
  try {
    const stat = fs.statSync(getLocalVncPasswdPath(dataDir));
    return stat.isFile() && stat.size >= 8;
  } catch {
    return false;
  }
}

export function configureLocalVncPassword(dataDir: string, rawPassword: string): { ok: true; passwdPath: string } | { ok: false; error: string } {
  const checked = validateLocalVncPassword(rawPassword);
  if (!checked.ok) {
    return checked;
  }
  if (!isLocalVmDesktopBinaryInstalled()) {
    return { ok: false, error: 'Brak pakietu tigervnc-standalone-server / tigervncpasswd w systemie.' };
  }

  fs.mkdirSync(dataDir, { recursive: true });
  const passwdPath = getLocalVncPasswdPath(dataDir);
  const encrypted = execFileSync('/usr/bin/tigervncpasswd', ['-f'], {
    input: `${checked.password}\n`,
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  fs.writeFileSync(passwdPath, encrypted, { mode: 0o600 });
  fs.chmodSync(passwdPath, 0o600);
  return { ok: true, passwdPath };
}

export function isLocalVncPortListening(timeoutMs: number = 350): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host: LOCAL_VM_RFB_HOST, port: LOCAL_VM_RFB_PORT });
    let settled = false;
    const finish = (result: boolean) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve(result);
    };
    socket.setTimeout(timeoutMs, () => finish(false));
    socket.once('connect', () => finish(true));
    socket.once('error', () => finish(false));
  });
}

function isLocalVncProcessRunning(dataDir: string): boolean {
  return readRunningPid(dataDir) !== null && fs.existsSync('/tmp/.X11-unix/X1');
}

async function waitForLocalVncReady(dataDir: string, maxWaitMs: number = 4500): Promise<boolean> {
  const deadline = Date.now() + maxWaitMs;
  while (Date.now() < deadline) {
    if (isLocalVncProcessRunning(dataDir)) {
      return true;
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  return false;
}

function ensureOpenboxConfig(): void {
  const configDir = path.join(os.homedir(), '.config', 'openbox');
  fs.mkdirSync(configDir, { recursive: true });
  const menuPath = path.join(configDir, 'menu.xml');
  fs.writeFileSync(menuPath, buildOpenboxMenuXml(), 'utf8');
}

function spawnDetachedX11App(command: string, args: string[], env: NodeJS.ProcessEnv, cwd: string): ChildProcess | null {
  if (!fs.existsSync(command)) return null;
  const child = spawn(command, args, {
    env,
    cwd,
    detached: true,
    stdio: 'ignore',
  });
  child.unref();
  return child;
}

function readRunningPid(dataDir: string): number | null {
  const pidPaths = [getLocalVncPidPath(dataDir), '/tmp/.X1-lock'];
  for (const pidPath of pidPaths) {
    try {
      const raw = fs.readFileSync(pidPath, 'utf8').trim();
      const parsed = Number.parseInt(raw, 10);
      if (Number.isInteger(parsed) && parsed > 1) {
        process.kill(parsed, 0);
        return parsed;
      }
    } catch {
      // Ignore stale lock / missing pid
    }
  }
  return null;
}

export async function getLocalVmDesktopStatus(dataDir: string): Promise<LocalVmDesktopStatus> {
  const available = isLocalVmDesktopBinaryInstalled();
  const running = available ? isLocalVncProcessRunning(dataDir) : false;
  return {
    available,
    running,
    passwordConfigured: isLocalVncPasswordConfigured(dataDir),
    display: LOCAL_VM_DISPLAY,
    host: LOCAL_VM_RFB_HOST,
    port: LOCAL_VM_RFB_PORT,
    geometry: LOCAL_VM_GEOMETRY,
    desktopName: LOCAL_VM_DESKTOP_NAME,
    endpointLabel: `rfb://${LOCAL_VM_RFB_HOST}:${LOCAL_VM_RFB_PORT} (${LOCAL_VM_DESKTOP_NAME})`,
  };
}

export async function startLocalVmDesktopSession(
  dataDir: string,
  options?: { password?: string; workspaceDir?: string }
): Promise<{ ok: true; status: LocalVmDesktopStatus } | { ok: false; error: string }> {
  if (!isLocalVmDesktopBinaryInstalled()) {
    return { ok: false, error: 'Serwer Xtigervnc nie jest zainstalowany na tym hoście.' };
  }

  if (options?.password && options.password.trim()) {
    const pwRes = configureLocalVncPassword(dataDir, options.password);
    if (!pwRes.ok) {
      return pwRes;
    }
  } else if (!isLocalVncPasswordConfigured(dataDir)) {
    return {
      ok: false,
      error: 'Wymagane hasło VNC do uruchomienia lokalnego pulpitu Linux_Jedi (min. 6 znaków).',
    };
  }

  if (isLocalVncProcessRunning(dataDir)) {
    const status = await getLocalVmDesktopStatus(dataDir);
    return { ok: true, status };
  }

  // Clean stale X11 socket/lock files if server is not listening
  for (const stalePath of ['/tmp/.X1-lock', '/tmp/.X11-unix/X1']) {
    try {
      if (fs.existsSync(stalePath)) fs.unlinkSync(stalePath);
    } catch {
      // Ignore cleanup errors
    }
  }

  const passwdPath = getLocalVncPasswdPath(dataDir);
  const vncLogPath = path.join(dataDir, 'linux_jedi_vnc.log');
  const logFd = fs.openSync(vncLogPath, 'a');
  const vncProc = spawn('/usr/bin/Xtigervnc', buildXtigervncArgs(passwdPath), {
    detached: true,
    stdio: ['ignore', logFd, logFd],
  });
  vncProc.unref();
  fs.closeSync(logFd);

  if (vncProc.pid) {
    fs.writeFileSync(getLocalVncPidPath(dataDir), `${vncProc.pid}\n`, { mode: 0o600 });
  }

  const ready = await waitForLocalVncReady(dataDir, 4500);
  if (!ready) {
    return {
      ok: false,
      error: 'Serwer Xtigervnc nie uruchomił ekranu :1 w oczekiwanym czasie.',
    };
  }

  // Launch clean Debian 12 Openbox graphical environment + interactive terminal
  ensureOpenboxConfig();
  const cwd = options?.workspaceDir || process.cwd();
  const xEnv: NodeJS.ProcessEnv = {
    ...process.env,
    DISPLAY: LOCAL_VM_DISPLAY,
    XDG_CURRENT_DESKTOP: 'Openbox',
    TERM: 'xterm-256color',
  };

  spawnDetachedX11App('/usr/bin/xsetroot', ['-solid', '#070b14'], xEnv, cwd);
  spawnDetachedX11App('/usr/bin/openbox', [], xEnv, cwd);
  spawnDetachedX11App('/usr/bin/tint2', [], xEnv, cwd);
  spawnDetachedX11App(
    '/usr/bin/xterm',
    [
      '-T',
      'Linux_Jedi v18.0 · Debian 12 Terminal',
      '-geometry',
      '108x30+44+44',
      '-bg',
      '#070b14',
      '-fg',
      '#e2e8f0',
      '-cr',
      '#f59e0b',
      '-fa',
      'Monospace',
      '-fs',
      '11',
      '-e',
      '/bin/bash',
      '-lc',
      'printf "\\033[1;33mLinux_Jedi v18.0 — VM Desktop (Debian 12 · Openbox · 0 AI)\\033[0m\\n"; uname -srm; echo "Katalog roboczy: $(pwd)"; echo "PPM na pulpicie otwiera menu Openbox."; echo; exec /bin/bash',
    ],
    xEnv,
    cwd
  );

  const status = await getLocalVmDesktopStatus(dataDir);
  return { ok: true, status };
}

export async function stopLocalVmDesktopSession(dataDir: string): Promise<LocalVmDesktopStatus> {
  const pid = readRunningPid(dataDir);
  if (pid) {
    try {
      process.kill(pid, 'SIGTERM');
    } catch {
      // Ignore already exited
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  try {
    const pidFile = getLocalVncPidPath(dataDir);
    if (fs.existsSync(pidFile)) fs.unlinkSync(pidFile);
  } catch {
    // Ignore cleanup errors
  }
  return getLocalVmDesktopStatus(dataDir);
}
