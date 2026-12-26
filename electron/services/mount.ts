import { app } from 'electron';
import { spawn, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { getValidAccessToken, loadTokens } from './auth';
import { getSelectedFolder } from './drive';

export type MountStatus = 'unmounted' | 'mounting' | 'mounted' | 'error';

export interface MountState {
  status: MountStatus;
  driveLetter: string | null;
  winfspInstalled: boolean;
  cacheLimitGb: number;
  error?: string;
}

let mountedFolderId: string | undefined;
let mountProcess: ChildProcess | null = null;
let currentState: MountState = {
  status: 'unmounted',
  driveLetter: null,
  winfspInstalled: false,
  cacheLimitGb: 20,
};
const listeners = new Set<(state: MountState) => void>();

export function onMountStateChange(cb: (state: MountState) => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

function setState(patch: Partial<MountState>) {
  currentState = { ...currentState, ...patch };
  for (const cb of listeners) cb(currentState);
}

export function isWinFspInstalled(): boolean {
  return (
    fs.existsSync('C:\\Program Files (x86)\\WinFsp\\bin\\winfsp-x64.dll') ||
    fs.existsSync('C:\\Program Files\\WinFsp\\bin\\winfsp-x64.dll')
  );
}

function getRcloneBinary(): string {
  const bundled = path.join(process.resourcesPath ?? '', 'rclone.exe');
  if (fs.existsSync(bundled)) return bundled;
  const localBundled = path.join(process.cwd(), 'resources', 'rclone.exe');
  if (fs.existsSync(localBundled)) return localBundled;
  return 'rclone';
}

function findFreeDriveLetter(): string | null {
  const candidates = ['Z', 'Y', 'X', 'W', 'V', 'U', 'T', 'S', 'R', 'Q', 'P', 'O', 'N', 'M', 'L', 'K'];
  for (const letter of candidates) {
    if (!fs.existsSync(`${letter}:\\`)) {
      return `${letter}:`;
    }
  }
  return null;
}

function getOAuthCredentials(): { clientId: string; clientSecret: string } | null {
  const envPath = path.join(process.cwd(), '.env');
  if (fs.existsSync(envPath)) {
    for (const line of fs.readFileSync(envPath, 'utf-8').split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      const val = trimmed.slice(eq + 1).trim();
      if (!process.env[key] && val) process.env[key] = val;
    }
  }
  const clientId = process.env.GOOGLE_CLIENT_ID ?? '';
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET ?? '';
  return clientId && clientSecret ? { clientId, clientSecret } : null;
}

function getSettingsPath(): string {
  return path.join(app.getPath('userData'), 'settings.json');
}

export function getCacheLimitGb(): number {
  const p = getSettingsPath();
  if (!fs.existsSync(p)) return 20;
  try {
    const data = JSON.parse(fs.readFileSync(p, 'utf-8')) as { cacheLimitGb?: number };
    return typeof data.cacheLimitGb === 'number' && data.cacheLimitGb >= 1 ? data.cacheLimitGb : 20;
  } catch {
    return 20;
  }
}

export function setCacheLimitGb(gb: number): MountState {
  const safe = Math.max(1, Math.min(500, Math.round(gb)));
  const p = getSettingsPath();
  let current: Record<string, unknown> = {};
  if (fs.existsSync(p)) {
    try {
      current = JSON.parse(fs.readFileSync(p, 'utf-8')) as Record<string, unknown>;
    } catch {
      current = {};
    }
  }
  current.cacheLimitGb = safe;
  fs.writeFileSync(p, JSON.stringify(current, null, 2), 'utf-8');
  setState({ cacheLimitGb: safe });
  return currentState;
}

export function getMountState(): MountState {
  return {
    ...currentState,
    winfspInstalled: isWinFspInstalled(),
    cacheLimitGb: getCacheLimitGb(),
  };
}

export async function startMount(): Promise<MountState> {
  if (mountProcess && currentState.status === 'mounted') {
    return getMountState();
  }

  const winfsp = isWinFspInstalled();
  if (!winfsp) {
    setState({
      status: 'error',
      winfspInstalled: false,
      error: 'WinFsp is not installed. Install WinFsp from https://winfsp.dev/rel/ and try again.',
    });
    return getMountState();
  }

  const folder = getSelectedFolder();
  if (!folder) {
    setState({
      status: 'error',
      error: 'Select a Google Drive folder before mounting.',
    });
    return getMountState();
  }

  const creds = getOAuthCredentials();
  if (!creds) {
    setState({
      status: 'error',
      error: 'Missing GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET in .env.',
    });
    return getMountState();
  }

  const letter = findFreeDriveLetter();
  if (!letter) {
    setState({ status: 'error', error: 'No free drive letter found (K:–Z:).' });
    return getMountState();
  }

  setState({ status: 'mounting', driveLetter: letter, error: undefined, winfspInstalled: true });

  try {
    const accessToken = await getValidAccessToken();
    const tokens = loadTokens();
    const rcloneToken = JSON.stringify({
      access_token: accessToken,
      token_type: 'Bearer',
      refresh_token: tokens?.refresh_token ?? '',
      expiry: new Date(tokens?.expiry_date ?? Date.now() + 3600_000).toISOString(),
    });

    const configPath = path.join(app.getPath('userData'), 'rclone.conf');
    const configContent = [
      '[drivecut]',
      'type = drive',
      `client_id = ${creds.clientId}`,
      `client_secret = ${creds.clientSecret}`,
      'scope = drive.readonly',
      `root_folder_id = ${folder.id}`,
      `token = ${rcloneToken}`,
      '',
    ].join('\n');

    fs.writeFileSync(configPath, configContent, 'utf-8');

    const cacheLimitGb = getCacheLimitGb();
    const bin = getRcloneBinary();
    const args = [
      'mount',
      'drivecut:',
      letter,
      '--config',
      configPath,
      '--read-only',
      '--vfs-cache-mode',
      'full',
      '--vfs-cache-max-size',
      `${cacheLimitGb}G`,
      '--vfs-read-chunk-size',
      '32M',
      '--dir-cache-time',
      '5m',
    ];

    const proc = spawn(bin, args, { windowsHide: true });
    mountedFolderId = folder.id;
    mountProcess = proc;

    let stderrBuf = '';
    proc.stderr?.on('data', (chunk) => {
      stderrBuf += chunk.toString();
    });

    proc.on('error', (err) => {
      if (mountProcess !== proc) return;
      mountProcess = null;
      setState({
        status: 'error',
        driveLetter: null,
        error: `Failed to start rclone: ${err.message}`,
      });
    });

    proc.on('exit', (code) => {
      if (mountProcess !== proc) return;
      mountProcess = null;
      if (currentState.status !== 'unmounted') {
        setState({
          status: code === 0 ? 'unmounted' : 'error',
          driveLetter: null,
          error: code === 0 ? undefined : stderrBuf.trim().slice(0, 240) || `rclone exited (${code})`,
        });
      }
    });

    // Wait briefly for the virtual drive letter to appear
    const deadline = Date.now() + 8000;
    while (Date.now() < deadline) {
      if (mountProcess !== proc) break;
      if (fs.existsSync(`${letter}\\`)) {
        setState({ status: 'mounted', driveLetter: letter, error: undefined });
        return getMountState();
      }
      await new Promise((r) => setTimeout(r, 300));
    }

    if (mountProcess === proc) {
      stopMount();
      setState({ status: 'error', error: 'Drive did not appear. Check WinFsp and retry Mount Drive.' });
    }
    return getMountState();
  } catch (err) {
    setState({
      status: 'error',
      driveLetter: null,
      error: err instanceof Error ? err.message : 'Failed to mount Google Drive.',
    });
    return getMountState();
  }
}

export function stopMount(): MountState {
  setState({ status: 'unmounted', driveLetter: null, error: undefined });
  if (mountProcess) {
    try {
      mountProcess.kill();
    } catch {
      // Ignore kill error on exit
    }
    mountProcess = null;
  }
  return getMountState();
}

export function getMountedFilePath(fileName: string): string | null {
  if (currentState.status !== 'mounted' || !currentState.driveLetter) return null;
  if (mountedFolderId !== getSelectedFolder()?.id) {
    throw new Error('The selected folder changed. Unmount and mount Drive again.');
  }
  return `${currentState.driveLetter}\\${fileName}`;
}
