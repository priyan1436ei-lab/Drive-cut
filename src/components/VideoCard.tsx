import { useEffect, useState } from 'react';
import { Film, Download, Cloud, GripVertical } from 'lucide-react';
import type { DriveVideo } from '../types/ipc';

interface VideoCardProps {
  video: DriveVideo;
  selected?: boolean;
  canDrag?: boolean;
  isStaged?: boolean;
  onSelect: (video: DriveVideo) => void;
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value >= 10 ? value.toFixed(0) : value.toFixed(1)} ${units[unit]}`;
}

export function formatDuration(ms: number | null): string {
  if (!ms || ms <= 0) return '—';
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${minutes}:${pad(seconds)}`;
}

export function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return '—';
  }
}

export function VideoCard({ video, selected, canDrag, isStaged, onSelect }: VideoCardProps) {
  const [local, setLocal] = useState(Boolean(isStaged));
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    setLocal(Boolean(isStaged));
  }, [isStaged]);
  useEffect(() => {
    setProgress(null);
    setError('');
    return window.drivecut?.cache?.onProgress(p => {
      if (p.fileId !== video.id) return;
      setProgress(p.state === 'preparing' ? p.percent : null);
      if (p.state === 'ready') setLocal(true);
      setError(p.error || '');
    });
  }, [video.id, video.modifiedTime]);
  const enabled = canDrag || local;
  function handleDragStart(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    if (!window.drivecut?.drag) return;
    if (!enabled) {
      if (progress === null && window.drivecut?.cache) {
        window.drivecut.cache.prepare([video]).catch(() => setError('Download unavailable. Try Mount Drive.'));
      }
      return;
    }
    window.drivecut.drag.start([video]);
  }

  return (
    <div
      role="group"
      tabIndex={0}
      draggable={true}
      onDragStart={handleDragStart}
      onClick={() => onSelect(video)}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return;
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(video);
        }
      }}
      title={enabled ? 'Click to preview · Drag to CapCut' : 'Click to preview · Drag or click Download & Drag'}
      className={`group text-left rounded-2xl overflow-hidden glass-card card-hover flex flex-col focus-visible:outline-accent ${enabled ? "cursor-grab active:cursor-grabbing" : "cursor-pointer"} select-none ${
        selected
          ? 'border-accent ring-1 ring-accent/40'
          : 'border-white/10 hover:border-accent/50'
      }`}
    >
      <div className="relative aspect-video w-full bg-bg overflow-hidden flex items-center justify-center pointer-events-none">
        {video.thumbnailLink ? (
          <img
            src={video.thumbnailLink}
            alt={video.name}
            loading="lazy"
            draggable={false}
            className="w-full h-full object-cover transition-transform duration-150 ease-out group-hover:scale-[1.03]"
          />
        ) : (
          <Film className="w-8 h-8 text-muted/60" />
        )}

        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-medium bg-bg/80 border border-white/10 text-muted backdrop-blur-md flex items-center gap-1">
          <Cloud className="w-2.5 h-2.5 text-accent" />
          <span>In Drive</span>
        </span>

        {enabled && (
          <span className="absolute top-2 right-2 rounded-lg bg-bg/85 p-1 text-white group-hover:bg-accent">
            <GripVertical className="w-4 h-4" />
          </span>
        )}
        {video.durationMillis && (
          <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded-md text-[10px] font-medium bg-bg/85 text-text tabular-nums">
            {formatDuration(video.durationMillis)}
          </span>
        )}
      </div>

      <div className="p-3 space-y-1 pointer-events-none">
        <div className="text-xs font-medium text-text truncate" title={video.name}>
          {video.name}
        </div>
        <div className="text-[11px] text-muted flex items-center justify-between gap-2">
          <span>{formatBytes(video.size)}</span>
          <span className="truncate">{formatDate(video.modifiedTime)}</span>
        </div>
      </div>
      {enabled ? (
        <div className="drag-strip pointer-events-none bg-accent/10 border-t border-white/10 text-text">
          <GripVertical size={15} className="text-accent" />
          <span className="font-medium">Drag to CapCut</span>
          <span className="ml-auto px-1.5 py-0.5 rounded bg-white/10 text-[10px] font-semibold tracking-wide">
            {local ? 'LOCAL' : 'DRIVE'}
          </span>
        </div>
      ) : (
        <button type="button" className="drag-strip relative overflow-hidden border-t border-white/10 hover:bg-accent/15 transition-colors" title="Save a copy in Downloads / DriveCut and drag to CapCut"
          onClick={async e => {
            e.stopPropagation();
            try {
              if (!window.drivecut) throw new Error();
              if (progress !== null) await window.drivecut.cache.cancel([video.id]);
              else await window.drivecut.cache.prepare([video]);
            } catch { setError('Download unavailable. Try Mount Drive.'); }
          }}>
          {progress !== null && (
            <span
              className="absolute inset-y-0 left-0 bg-accent/25 transition-all duration-150"
              style={{ width: `${progress}%` }}
            />
          )}
          <span className="relative z-10 flex items-center gap-1.5 w-full">
            <Download size={14} className="text-accent" />
            <span>{progress === null ? 'Download & Drag' : `Downloading · ${progress}%`}</span>
            {progress !== null && <span className="ml-auto text-[10px] text-muted">Cancel</span>}
          </span>
        </button>
      )}
      {error && <p role="alert" className="text-xs text-error px-3 pb-2">{error}</p>}
    </div>
  );
}
