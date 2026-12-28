import { useCallback, useEffect, useState } from 'react';
import {
  Cloud,
  RefreshCw,
  FolderPlus,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  FolderOpen,
  Loader2,
  Film, MoveRight, GripVertical,
} from 'lucide-react';
import { FolderPicker } from '../components/FolderPicker';
import { VideoCard } from '../components/VideoCard';
import type { AuthStatus, DriveFolder, DriveVideo, ListVideosOptions } from '../types/ipc';

interface LibraryPageProps {
  searchQuery: string;
  selectedVideo: DriveVideo | null;
  canDrag: boolean;
  onSelectVideo: (video: DriveVideo, list: DriveVideo[]) => void;
}

export function LibraryPage({ searchQuery, selectedVideo, canDrag, onSelectVideo }: LibraryPageProps) {
  const [auth, setAuth] = useState<AuthStatus | null>(null);
  const [selectedFolder, setSelectedFolder] = useState<DriveFolder | null>(null);
  const [showPicker, setShowPicker] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const [videos, setVideos] = useState<DriveVideo[]>([]);
  const [nextPageToken, setNextPageToken] = useState<string | null>(null);
  const [loadingVideos, setLoadingVideos] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [videoError, setVideoError] = useState<string | null>(null);
  const [sort, setSort] = useState<NonNullable<ListVideosOptions['sort']>>('modifiedTime desc');
  const [stagedIds, setStagedIds] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    let active = true;
    window.drivecut?.cache?.info?.().then((info) => {
      if (!active || !info?.staged) return;
      setStagedIds(new Set(info.staged.map((s) => s.fileId)));
    }).catch(() => {});
    const unsub = window.drivecut?.cache?.onProgress?.((p) => {
      if (p.state === 'ready') {
        setStagedIds((prev) => {
          if (prev.has(p.fileId)) return prev;
          const next = new Set(prev);
          next.add(p.fileId);
          return next;
        });
      }
    });
    return () => {
      active = false;
      unsub?.();
    };
  }, []);

  const loadVideos = useCallback(
    async (folderId: string, opts?: { pageToken?: string; append?: boolean }) => {
      if (!window.drivecut?.drive) return;
      if (opts?.append) {
        setLoadingMore(true);
      } else {
        setLoadingVideos(true);
        setVideoError(null);
      }
      try {
        const res = await window.drivecut.drive.listVideos(folderId, {
          search: searchQuery,
          sort,
          pageToken: opts?.pageToken,
        });
        setVideos((prev) => (opts?.append ? [...prev, ...res.videos] : res.videos));
        setNextPageToken(res.nextPageToken);
      } catch (err) {
        setVideoError(err instanceof Error ? err.message : 'Failed to load videos from Drive.');
      } finally {
        setLoadingVideos(false);
        setLoadingMore(false);
      }
    },
    [searchQuery, sort]
  );

  useEffect(() => {
    if (!window.drivecut?.auth) return;
    window.drivecut.auth
      .getStatus()
      .then((status) => {
        setAuth(status);
        if (status.connected && window.drivecut?.drive) {
          window.drivecut.drive.getSelectedFolder().then((folder) => {
            setSelectedFolder(folder);
            if (!folder) setShowPicker(true);
          });
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!window.drivecut?.drag?.onError) return;
    return window.drivecut.drag.onError((event) => {
      setVideoError(event.message);
    });
  }, []);

  useEffect(() => {
    if (!auth?.connected || !selectedFolder || showPicker) return;
    const timer = setTimeout(() => {
      loadVideos(selectedFolder.id);
    }, searchQuery ? 250 : 0);
    return () => clearTimeout(timer);
  }, [auth?.connected, selectedFolder, showPicker, searchQuery, sort, loadVideos]);

  async function handleConnect() {
    setNotice(null);
    if (!window.drivecut?.auth) {
      setNotice(
        'Open DriveCut inside the Electron desktop app to sign in with Google OAuth (browser preview has no IPC backend).'
      );
      return;
    }

    setConnecting(true);
    try {
      const status = await window.drivecut.auth.connect();
      setAuth(status);
      if (status.error) {
        setNotice(status.error);
      } else if (status.connected) {
        const folder = await window.drivecut.drive.getSelectedFolder();
        setSelectedFolder(folder);
        setShowPicker(!folder);
      }
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Failed to connect Google Drive.');
    } finally {
      setConnecting(false);
    }
  }

  return (
    <div className="page-fade p-2 h-full flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl border border-white/10 bg-gradient-to-r from-accent/15 via-surface to-surface">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-white">Video Library</h1>
          <p className="text-xs text-muted mt-0.5 truncate">
            {searchQuery
              ? `Showing results for "${searchQuery}"`
              : selectedFolder
                ? `Folder: ${selectedFolder.name}`
                : 'Stream from Google Drive and drag straight into CapCut.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {auth?.connected && selectedFolder && !showPicker && (
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as NonNullable<ListVideosOptions['sort']>)}
              className="h-9 px-3 rounded-xl bg-surface border border-border text-xs text-text focus:outline-none focus:border-accent"
            >
              <option value="modifiedTime desc">Newest</option>
              <option value="name">Name</option>
              <option value="size">Size</option>
            </select>
          )}

          {auth?.connected && (
            <button
              type="button"
              onClick={() => setShowPicker((v) => !v)}
              className="h-9 px-3.5 shrink-0 whitespace-nowrap rounded-xl bg-white/[0.06] border border-white/10 text-xs font-medium text-text hover:border-accent/40 flex items-center gap-2 cursor-pointer card-hover"
            >
              <FolderOpen className="w-3.5 h-3.5 text-accent" />
              <span>{showPicker ? 'Hide Folders' : selectedFolder ? 'Change Folder' : 'Choose Folder'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              if (!window.drivecut?.auth) {
                setNotice('Open DriveCut in Electron to refresh Google Drive.');
                return;
              }
              if (auth?.connected && selectedFolder) {
                loadVideos(selectedFolder.id);
              } else {
                window.drivecut.auth.getStatus().then(setAuth);
              }
            }}
            className="h-9 px-3.5 shrink-0 whitespace-nowrap rounded-xl bg-white/[0.06] border border-white/10 text-xs font-medium text-muted hover:text-white hover:border-accent/40 flex items-center gap-2 cursor-pointer card-hover"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingVideos ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {auth?.connected && showPicker ? (
        <div className="flex-1 glass-card rounded-3xl flex items-center justify-center p-6">
          <FolderPicker
            selectedFolder={selectedFolder}
            onSelect={(folder) => {
              setSelectedFolder(folder);
              setShowPicker(false);
            }}
          />
        </div>
      ) : auth?.connected && selectedFolder ? (
        <div className="flex-1 overflow-y-auto px-1 pb-4 space-y-4">
          <div role="status" className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-xs">
            <GripVertical className={canDrag ? 'w-4 h-4 text-success' : 'w-4 h-4 text-muted'} />
            <strong>{canDrag ? 'Drag a clip' : 'Download a clip'}</strong>
            <MoveRight className="w-4 h-4 text-accent" />
            <span>{canDrag ? 'Drop into CapCut' : 'Drag to CapCut · Saved in Downloads / DriveCut'}</span>
            <span className="ml-auto text-muted">{videos.length} clips</span>
          </div>
          {videoError && (
            <div className="p-4 rounded-xl bg-error/10 border border-error/30 text-xs text-error flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span role="alert">{videoError}</span>
              <button className="ml-auto underline" onClick={() => setVideoError(null)}>Dismiss</button>
            </div>
          )}

          {loadingVideos ? (
            <div className="grid grid-cols-1 clip-grid gap-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div
                  key={i}
                  className="rounded-2xl bg-surface border border-border overflow-hidden animate-pulse"
                >
                  <div className="aspect-video bg-bg/80" />
                  <div className="p-3 space-y-2">
                    <div className="h-3 bg-border rounded w-3/4" />
                    <div className="h-2.5 bg-border/60 rounded w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          ) : videos.length === 0 ? (
            <div className="h-72 glass-card rounded-2xl flex flex-col items-center justify-center text-center p-8">
              <Film className="w-10 h-10 text-muted mb-3" />
              <div className="text-sm font-medium text-white">No videos found</div>
              <p className="text-xs text-muted mt-1 max-w-xs">
                {searchQuery
                  ? `No videos match "${searchQuery}" in ${selectedFolder.name}.`
                  : `There are no video files directly inside "${selectedFolder.name}".`}
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 clip-grid gap-4">
                {videos.map((video) => (
                  <VideoCard
                    key={video.id}
                    video={video}
                    selected={selectedVideo?.id === video.id}
                    canDrag={canDrag}
                    isStaged={stagedIds.has(video.id)}
                    onSelect={(v) => onSelectVideo(v, videos)}
                  />
                ))}
              </div>

              {nextPageToken && (
                <div className="flex justify-center pt-2">
                  <button
                    type="button"
                    disabled={loadingMore}
                    onClick={() =>
                      loadVideos(selectedFolder.id, { pageToken: nextPageToken, append: true })
                    }
                    className="h-9 px-5 rounded-xl bg-surface border border-border text-xs font-medium text-text hover:border-accent/50 flex items-center gap-2 disabled:opacity-60 card-hover"
                  >
                    {loadingMore && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>{loadingMore ? 'Loading…' : 'Load More Videos'}</span>
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      ) : (
        <div className="flex-1 glass-card rounded-3xl flex flex-col items-center justify-center text-center p-6 lg:p-10 relative overflow-hidden">
          <div className="pointer-events-none absolute -top-24 -right-24 w-64 h-64 rounded-full bg-accent/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-24 w-64 h-64 rounded-full bg-emerald-400/10 blur-3xl" />

          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-accent/35 to-indigo-500/25 border border-white/25 flex items-center justify-center text-white mb-5">
            {auth?.connected ? (
              <CheckCircle2 className="w-8 h-8 text-success" />
            ) : (
              <Cloud className="w-8 h-8" />
            )}
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.06] border border-white/10 text-[11px] text-accent font-medium mb-3">
            <Sparkles className="w-3 h-3" />
            <span>
              {auth?.connected ? 'Google Drive Connected' : 'Liquid Glass UI · OAuth Backend Ready'}
            </span>
          </div>

          <h2 className="text-lg font-semibold text-white">
            {auth?.connected
              ? 'Choose your video folder'
              : auth?.needsReconnect
                ? 'Session expired'
                : 'No Drive folder connected yet'}
          </h2>
          <p className="text-sm text-muted max-w-sm mt-2 mb-6 leading-relaxed">
            {auth?.connected
              ? 'Pick a folder from Google Drive to browse and stream your videos.'
              : 'Click below to sign in with Google (loopback + PKCE). Tokens are encrypted locally and never sent to the UI.'}
          </p>

          {auth?.connected ? (
            <button
              type="button"
              onClick={() => setShowPicker(true)}
              className="h-10 px-5 whitespace-nowrap shrink-0 rounded-xl bg-gradient-to-r from-accent/55 to-indigo-500/50 hover:from-accent/70 hover:to-indigo-500/65 border border-accent/60 text-white text-xs font-medium flex items-center gap-2 card-hover"
            >
              <FolderOpen className="w-4 h-4" />
              <span>Choose Drive Folder</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleConnect}
              disabled={connecting}
              className="h-10 px-5 whitespace-nowrap shrink-0 rounded-xl bg-gradient-to-r from-accent/55 to-indigo-500/50 hover:from-accent/70 hover:to-indigo-500/65 border border-accent/60 text-white text-xs font-medium flex items-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-wait card-hover"
            >
              <FolderPlus className="w-4 h-4" />
              <span>
                {connecting
                  ? 'Opening browser…'
                  : auth?.needsReconnect
                    ? 'Reconnect Google Drive'
                    : 'Connect Google Drive'}
              </span>
            </button>
          )}

          {notice && (
            <p className="mt-4 text-xs text-amber-300 bg-amber-500/10 border border-amber-400/30 rounded-lg px-3 py-1.5 flex items-center gap-1.5 max-w-md">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{notice}</span>
            </p>
          )}
        </div>
      )}
    </div>
  );
}
