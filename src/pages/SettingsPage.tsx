import { useEffect, useState } from 'react';
import { HardDrive, Shield, Info, Check, LogOut } from 'lucide-react';
import type { AppInfo, AuthStatus, MountState } from '../types/ipc';

interface SettingsPageProps {
  appInfo: AppInfo | null;
  mountState: MountState;
  onMountStateChange: (state: MountState) => void;
}

export function SettingsPage({ appInfo, mountState, onMountStateChange }: SettingsPageProps) {
  const [cacheInput, setCacheInput] = useState(String(mountState.cacheLimitGb));
  const [saved, setSaved] = useState(false);
  const [auth, setAuth] = useState<AuthStatus | null>(null);

  useEffect(() => {
    setCacheInput(String(mountState.cacheLimitGb));
  }, [mountState.cacheLimitGb]);

  useEffect(() => {
    window.drivecut?.auth?.getStatus().then(setAuth).catch(() => {});
  }, []);

  async function handleSaveCache() {
    const parsed = Number(cacheInput);
    if (!Number.isFinite(parsed) || parsed < 1 || !window.drivecut?.mount) return;
    const updated = await window.drivecut.mount.setCacheLimit(parsed);
    onMountStateChange(updated);
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  }

  async function handleDisconnect() {
    if (!window.drivecut?.auth) return;
    const status = await window.drivecut.auth.disconnect();
    setAuth(status);
  }

  return (
    <div className="page-fade p-2 max-w-2xl space-y-4">
      <div className="px-1">
        <h1 className="text-2xl font-semibold tracking-tight text-white">Settings</h1>
        <p className="text-xs text-muted mt-0.5">
          Configure your Google Drive connection, virtual drive mount, and cache limits.
        </p>
      </div>

      <section className="p-5 rounded-2xl glass-card space-y-3">
        <div className="flex items-center gap-2 text-sm font-medium text-white">
          <Shield className="w-4 h-4 text-accent" />
          <span>Google Drive Account</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <p className="text-xs text-muted leading-relaxed">
            {auth?.connected
              ? 'Connected. OAuth tokens are encrypted locally with Electron safeStorage.'
              : 'Not connected. Sign in from the Library page.'}
          </p>
          {auth?.connected && (
            <button
              type="button"
              onClick={handleDisconnect}
              className="h-9 px-3.5 shrink-0 rounded-xl bg-error/15 border border-error/40 text-error text-xs font-medium flex items-center gap-1.5 hover:bg-error/25 cursor-pointer card-hover"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Disconnect</span>
            </button>
          )}
        </div>
      </section>

      <section className="p-5 rounded-2xl glass-card space-y-3">
        <div className="flex items-center gap-2 text-sm font-medium text-white">
          <HardDrive className="w-4 h-4 text-accent" />
          <span>Virtual Drive Cache</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-xs text-muted">Max VFS cache size (GB)</span>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={1}
              max={500}
              value={cacheInput}
              onChange={(e) => setCacheInput(e.target.value)}
              className="w-24 h-9 px-3 rounded-xl bg-white/[0.06] border border-white/15 text-xs text-white text-right focus:outline-none focus:border-accent"
            />
            <button
              type="button"
              onClick={handleSaveCache}
              className="h-9 px-3.5 rounded-xl bg-accent hover:bg-accent/90 text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer card-hover"
            >
              {saved && <Check className="w-3.5 h-3.5" />}
              <span>{saved ? 'Saved' : 'Save'}</span>
            </button>
          </div>
        </div>
        <p className="text-[11px] text-muted">
          WinFsp status:{' '}
          <span className={mountState.winfspInstalled ? 'text-success' : 'text-error'}>
            {mountState.winfspInstalled ? 'Installed' : 'Not detected (install from winfsp.dev)'}
          </span>
        </p>
      </section>

      <section className="p-5 rounded-2xl glass-card space-y-2">
        <div className="flex items-center gap-2 text-sm font-medium text-white">
          <Info className="w-4 h-4 text-accent" />
          <span>App Info</span>
        </div>
        <div className="text-xs text-muted space-y-1">
          <div>Name: {appInfo?.name ?? 'DriveCut'}</div>
          <div>Version: {appInfo?.version ?? '0.1.0'}</div>
          <div>Platform: {appInfo?.platform ?? 'win32'}</div>
          <div>Phase: {appInfo?.phase ?? 9}</div>
        </div>
      </section>
    </div>
  );
}
