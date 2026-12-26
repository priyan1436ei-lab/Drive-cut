import { app } from 'electron';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export interface DataDirState {
  dir: string;
  fallback: boolean;
  defaultDir: string;
  migrated: string[];
}

let state: DataDirState | null = null;
let envLoaded = false;

function isWritableDir(dir: string): boolean {
  try {
    fs.mkdirSync(dir, { recursive: true });
    const probe = path.join(dir, `.drivecut-write-test-${process.pid}-${Date.now()}`);
    fs.writeFileSync(probe, 'ok');
    fs.unlinkSync(probe);
    return true;
  } catch {
    return false;
  }
}

const MIGRATE_FILES = ['tokens.enc', 'settings.json', 'rclone.conf'];

/**
 * Resolve a writable application data directory before Electron is ready.
 *
 * In normal desktop use `%APPDATA%\drivecut` is writable and is used as-is.
 * In restricted environments (managed Windows sandboxes, locked-down
 * profiles) the Electron main process can be denied writes there even though
 * the folder is readable. Rather than failing every feature that persists
 * state (mount config, selected folder, cache limit, OAuth tokens), we fall
 * back to a writable directory and migrate any existing state into it.
 */
export function ensureDataDir(): DataDirState {
  if (state) return state;

  const defaultDir = app.getPath('userData');
  const envDir = process.env.DRIVECUT_DATA_DIR?.trim();
  let dir = '';
  let fallback = false;

  if (envDir && isWritableDir(envDir)) {
    dir = envDir;
    fallback = path.resolve(envDir) !== path.resolve(defaultDir);
  } else if (isWritableDir(defaultDir)) {
    dir = defaultDir;
  } else {
    const candidates = [
      path.join(process.cwd(), '.drivecut-data'),
      path.join(path.dirname(app.getPath('exe')), 'drivecut-data'),
      path.join(os.homedir(), '.drivecut-data'),
      path.join(app.getPath('documents'), 'DriveCut'),
      path.join(app.getPath('temp'), 'DriveCutData'),
    ];
    for (const candidate of candidates) {
      if (path.resolve(candidate) !== path.resolve(defaultDir) && isWritableDir(candidate)) {
        dir = candidate;
        fallback = true;
        break;
      }
    }
    if (!dir) dir = defaultDir;
  }

  const migrated: string[] = [];
  if (fallback && path.resolve(dir) !== path.resolve(defaultDir)) {
    for (const name of MIGRATE_FILES) {
      const src = path.join(defaultDir, name);
      const dst = path.join(dir, name);
      try {
        if (fs.existsSync(src) && !fs.existsSync(dst)) {
          fs.copyFileSync(src, dst);
          migrated.push(name);
        }
      } catch {
        // Migration is best-effort; the user can reconnect if tokens are missing.
      }
    }
    app.setPath('userData', dir);
    try {
      app.setPath('sessionData', dir);
    } catch {
      // `sessionData` exists in newer Electron versions only.
    }
  }

  state = { dir, fallback, defaultDir, migrated };
  return state;
}

export function getDataDir(): string {
  return state?.dir ?? app.getPath('userData');
}

export function getDataDirState(): DataDirState | null {
  return state;
}

/** Load `.env` from the project/app root into process.env (without overriding). */
export function loadEnvFile(): void {
  if (envLoaded) return;
  envLoaded = true;
  const candidates = [
    path.join(process.cwd(), '.env'),
    path.join(app.getAppPath(), '.env'),
    path.join(path.dirname(app.getPath('exe')), '.env'),
    path.join(process.resourcesPath ?? '', '.env'),
  ];
  for (const envPath of candidates) {
    try {
      if (!envPath || !fs.existsSync(envPath)) continue;
      for (const line of fs.readFileSync(envPath, 'utf-8').split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const eq = trimmed.indexOf('=');
        if (eq === -1) continue;
        const key = trimmed.slice(0, eq).trim();
        const val = trimmed.slice(eq + 1).trim();
        if (key && val && !process.env[key]) process.env[key] = val;
      }
      break;
    } catch {
      // Try the next candidate.
    }
  }
}

/** Resolve a bundled asset in dev (`resources/`) and packaged builds. */
export function getAssetPath(...parts: string[]): string | null {
  const candidates = [
    path.join(process.resourcesPath ?? '', ...parts),
    path.join(__dirname, '..', '..', 'resources', ...parts),
    path.join(__dirname, '..', 'resources', ...parts),
    path.join(process.cwd(), 'resources', ...parts),
    path.join(app.getAppPath(), 'resources', ...parts),
  ];
  for (const candidate of candidates) {
    try {
      if (candidate && fs.existsSync(candidate)) return candidate;
    } catch {
      // Ignore unreadable candidates.
    }
  }
  return null;
}
