import { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize2,
  SkipBack,
  SkipForward,
  Download,
  FolderOpen,
  ExternalLink,
  Loader2,
  AlertCircle,
  X,
} from 'lucide-react';
import type { DriveVideo, StageProgress } from '../types/ipc';
import { formatBytes, formatDate } from './VideoCard';

interface PlayerPanelProps {
  visible: boolean;
  video: DriveVideo | null;
  isMounted: boolean;
  cacheLimitGb: number;
  hasPrev: boolean;
  hasNext: boolean;
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const total = Math.floor(sec);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

export function PlayerPanel({
  visible,
  video,
  isMounted,
  cacheLimitGb,
  hasPrev,
  hasNext,
  onPrev,
  onNext,
  onClose,
}: PlayerPanelProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [streamUrl, setStreamUrl] = useState<string | null>(null);
  const [loadingUrl, setLoadingUrl] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [bufferedEnd, setBufferedEnd] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [codecError, setCodecError] = useState<string | null>(null);
  const [offline, setOffline] = useState<StageProgress | null>(null);

  useEffect(() => {
    if (!window.drivecut?.cache) return;
    return window.drivecut.cache.onProgress((p) => {
      if (video && p.fileId === video.id) {
        setOffline(p);
      }
    });
  }, [video?.id]);

  useEffect(() => {
    setOffline(null);
  }, [video?.id]);

  useEffect(() => {
    let cancelled = false;

    if (!visible || !video) {
      if (videoRef.current) {
        videoRef.current.pause();
        videoRef.current.removeAttribute('src');
        videoRef.current.load();
      }
      setStreamUrl(null);
      setPlaying(false);
      setBuffering(false);
      setCodecError(null);
      setCurrentTime(0);
      setDuration(0);
      setBufferedEnd(0);
      return;
    }

    if (!window.drivecut?.stream) {
      setCodecError('Streaming server is only available inside the Electron desktop app.');
      return;
    }

    setLoadingUrl(true);
    setCodecError(null);
    setCurrentTime(0);
    setDuration(0);
    setBufferedEnd(0);

    window.drivecut.stream
      .getUrl(video.id)
      .then((url) => {
        if (!cancelled) setStreamUrl(url);
      })
      .catch((err) => {
        if (!cancelled) {
          setCodecError(err instanceof Error ? err.message : 'Failed to start stream.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingUrl(false);
      });

    return () => {
      cancelled = true;
    };
  }, [visible, video?.id]);

  // Keyboard shortcuts: Space play/pause, Left/Right seek 5s, F fullscreen
  useEffect(() => {
    if (!visible || !video) return;

    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      const el = videoRef.current;
      if (!el) return;

      if (e.code === 'Space') {
        e.preventDefault();
        if (el.paused) el.play().catch(() => {});
        else el.pause();
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        el.currentTime = Math.max(0, el.currentTime - 5);
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        el.currentTime = Math.min(el.duration || Infinity, el.currentTime + 5);
      } else if (e.key.toLowerCase() === 'f') {
        e.preventDefault();
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        } else {
          containerRef.current?.requestFullscreen().catch(() => {});
        }
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [visible, video]);

  function togglePlay() {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) el.play().catch(() => {});
    else el.pause();
  }

  function handleSeek(nextTime: number) {
    const el = videoRef.current;
    if (!el) return;
    el.currentTime = nextTime;
    setCurrentTime(nextTime);
  }

  function handleVolume(nextVol: number) {
    const el = videoRef.current;
    setVolume(nextVol);
    setMuted(nextVol === 0);
    if (el) {
      el.volume = nextVol;
      el.muted = nextVol === 0;
    }
  }

  function toggleMute() {
    const el = videoRef.current;
    const nextMuted = !muted;
    setMuted(nextMuted);
    if (el) el.muted = nextMuted;
  }

  function toggleFullscreen() {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      containerRef.current?.requestFullscreen().catch(() => {});
    }
  }

  function updateBuffered() {
    const el = videoRef.current;
    if (!el || el.buffered.length === 0) return;
    setBufferedEnd(el.buffered.end(el.buffered.length - 1));
  }

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const bufferedPct = duration > 0 ? Math.min(100, (bufferedEnd / duration) * 100) : 0;

  return (
    <aside
      className={`shrink-0 glass-panel rounded-2xl flex flex-col panel-slide overflow-hidden ${
        visible ? 'w-96 opacity-100 ml-3' : 'w-0 opacity-0 ml-0 border-0'
      }`}
    >
      <div className="w-96 h-full flex flex-col">
        <div className="h-12 px-4 flex items-center justify-between border-b border-white/10">
          <h2 className="text-[11px] font-semibold uppercase tracking-widest text-muted">
            Preview Stage
          </h2>
          {video && (
            <button
              type="button"
              onClick={onClose}
              title="Close player"
              className="w-7 h-7 rounded-lg hover:bg-white/10 text-muted hover:text-white flex items-center justify-center card-hover"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="p-4 flex-1 flex flex-col gap-4 overflow-y-auto">
          <div
            ref={containerRef}
            className="relative aspect-video rounded-2xl bg-black border border-white/10 overflow-hidden flex items-center justify-center"
          >
            {!video ? (
              <div className="flex flex-col items-center gap-2.5 text-muted">
                <div className="w-12 h-12 rounded-full bg-white/10 border border-white/20 flex items-center justify-center text-white">
                  <Play className="w-5 h-5 ml-0.5" />
                </div>
                <span className="text-xs">Select a video to preview</span>
              </div>
            ) : codecError ? (
              <div className="p-4 text-center flex flex-col items-center gap-2.5">
                <AlertCircle className="w-7 h-7 text-error" />
                <p className="text-xs text-text leading-relaxed">{codecError}</p>
                {video.webViewLink && (
                  <button
                    type="button"
                    onClick={() => window.drivecut?.openExternal(video.webViewLink!)}
                    className="h-8 px-3 rounded-lg bg-accent hover:bg-accent/90 text-white text-xs font-medium flex items-center gap-1.5"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open Drive preview in browser</span>
                  </button>
                )}
              </div>
            ) : (
              <>
                {streamUrl && (
                  <video
                    ref={videoRef}
                    src={streamUrl}
                    autoPlay
                    playsInline
                    onClick={togglePlay}
                    onPlay={() => setPlaying(true)}
                    onPause={() => setPlaying(false)}
                    onWaiting={() => setBuffering(true)}
                    onCanPlay={() => setBuffering(false)}
                    onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
                    onTimeUpdate={(e) => {
                      setCurrentTime(e.currentTarget.currentTime);
                      updateBuffered();
                    }}
                    onProgress={updateBuffered}
                    onError={() =>
                      setCodecError(
                        'This video codec (e.g. HEVC, ProRes, or MKV) cannot play directly in the built-in player.'
                      )
                    }
                    className="w-full h-full object-contain cursor-pointer"
                  />
                )}

                {(loadingUrl || buffering) && (
                  <div className="pointer-events-none absolute inset-0 bg-black/40 flex items-center justify-center">
                    <Loader2 className="w-7 h-7 text-accent animate-spin" />
                  </div>
                )}
              </>
            )}
          </div>

          {video && (
            <div className="space-y-3">
              {/* Seek bar with buffered range */}
              <div className="space-y-1.5">
                <div className="relative h-2 w-full rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="absolute inset-y-0 left-0 bg-white/25"
                    style={{ width: `${bufferedPct}%` }}
                  />
                  <div
                    className="absolute inset-y-0 left-0 bg-accent"
                    style={{ width: `${progressPct}%` }}
                  />
                  <input
                    type="range"
                    min={0}
                    max={duration || 0}
                    step={0.1}
                    value={currentTime}
                    onChange={(e) => handleSeek(Number(e.target.value))}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    aria-label="Seek"
                  />
                </div>
                <div className="flex justify-between text-[11px] text-muted tabular-nums">
                  <span>{formatTime(currentTime)}</span>
                  <span>{formatTime(duration)}</span>
                </div>
              </div>

              {/* Transport controls */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={!hasPrev}
                    onClick={onPrev}
                    title="Previous video"
                    className="w-8 h-8 rounded-lg bg-white/[0.06] border border-white/10 text-text hover:border-accent/50 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center"
                  >
                    <SkipBack className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={togglePlay}
                    title="Play / Pause (Space)"
                    className="w-9 h-9 rounded-xl bg-accent hover:bg-accent/90 text-white flex items-center justify-center"
                  >
                    {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                  </button>
                  <button
                    type="button"
                    disabled={!hasNext}
                    onClick={onNext}
                    title="Next video"
                    className="w-8 h-8 rounded-lg bg-white/[0.06] border border-white/10 text-text hover:border-accent/50 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center"
                  >
                    <SkipForward className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={toggleMute}
                    className="text-muted hover:text-white"
                    title="Mute"
                  >
                    {muted || volume === 0 ? (
                      <VolumeX className="w-4 h-4" />
                    ) : (
                      <Volume2 className="w-4 h-4" />
                    )}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={muted ? 0 : volume}
                    onChange={(e) => handleVolume(Number(e.target.value))}
                    className="w-16 accent-accent cursor-pointer"
                    aria-label="Volume"
                  />
                  <button
                    type="button"
                    onClick={toggleFullscreen}
                    title="Fullscreen (F)"
                    className="w-8 h-8 rounded-lg bg-white/[0.06] border border-white/10 text-muted hover:text-white flex items-center justify-center"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="glass-card rounded-2xl p-3.5 space-y-1.5 text-xs text-muted">
            {video ? (
              <>
                <div className="text-white font-medium break-words">{video.name}</div>
                <div className="flex items-center justify-between pt-1">
                  <span>{formatBytes(video.size)}</span>
                  <span>{formatDate(video.modifiedTime)}</span>
                </div>
                <div className="text-[11px] pt-1 text-muted/80">
                  Space: Play/Pause · ←/→: ±5s · F: Fullscreen
                </div>
              </>
            ) : (
              <>
                <div className="text-white font-medium">No video selected</div>
                <div className="leading-relaxed">
                  Click any video card in the Library to stream live from Google Drive with instant Range seeking.
                </div>
              </>
            )}
          </div>

          <div className="mt-auto space-y-2.5">
            {video && video.size > cacheLimitGb * 1024 * 1024 * 1024 && (
              <div className="text-[11px] text-amber-300 bg-amber-500/10 border border-amber-400/30 rounded-lg px-2.5 py-1.5">
                This file ({formatBytes(video.size)}) is larger than your {cacheLimitGb} GB cache limit.
              </div>
            )}

            {offline?.state === 'preparing' && (
              <div className="space-y-1">
                <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-accent transition-all duration-150"
                    style={{ width: `${offline.percent}%` }}
                  />
                </div>
                <div className="flex justify-between text-[10px] text-muted tabular-nums">
                  <span>Downloading… {offline.percent}%</span>
                  <span>{formatBytes(offline.loaded)} / {formatBytes(offline.total)}</span>
                </div>
              </div>
            )}

            {offline?.state === 'ready' && (
              <div className="text-[11px] text-success bg-success/10 border border-success/30 rounded-lg px-2.5 py-1.5 text-center">
                Saved in Downloads / DriveCut · Keep this file for CapCut
              </div>
            )}

            {offline?.state === 'error' && offline.error && (
              <div className="text-[11px] text-error bg-error/10 border border-error/30 rounded-lg px-2.5 py-1.5">
                {offline.error}
              </div>
            )}

            <button
              type="button"
              disabled={!video}
              onClick={() => {
                if (!video || !window.drivecut?.cache) return;
                if (offline?.state === 'preparing') {
                  window.drivecut.cache.cancel([video.id]);
                  setOffline(null);
                } else {
                  window.drivecut.cache.prepare([video]).catch(() => setCodecError('Download failed. Try again.'));
                }
              }}
              title="Save a local copy for editing"
              className="w-full h-10 rounded-xl bg-white/[0.06] border border-white/10 text-xs font-medium text-text hover:border-accent/50 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed card-hover"
            >
              <Download className="w-3.5 h-3.5" />
              <span>
                {offline?.state === 'preparing'
                  ? 'Cancel download'
                  : offline?.state === 'ready'
                    ? 'Ready to drag'
                    : 'Download for editing'}
              </span>
            </button>
            <button
              type="button"
              disabled={!video || (!isMounted && offline?.state !== 'ready')}
              onClick={() => video && window.drivecut?.drag?.showInExplorer(video)}
              title={!isMounted ? 'Mount Drive first to open in Explorer' : 'Show file on virtual drive'}
              className="w-full h-10 rounded-xl bg-white/[0.06] border border-white/10 text-xs font-medium text-text hover:border-accent/50 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed card-hover"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>Show in Explorer</span>
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
