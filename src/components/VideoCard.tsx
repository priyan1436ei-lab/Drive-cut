import { useEffect, useState } from 'react';
import { Film, Download, Cloud, GripVertical } from 'lucide-react';
import type { DriveVideo } from '../types/ipc';

interface VideoCardProps {
  video: DriveVideo;
  selected?: boolean;
  canDrag?: boolean;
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

export function VideoCard({ video, selected, canDrag, onSelect }: VideoCardProps) {
  const [local, setLocal] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    setLocal(false);
    setProgress(null);
    setError('');
    return window.drivecut?.cache?.onProgress(p => {
      if (p.fileId !== video.id) return;
      setProgress(p.state === 'preparing' ? p.percent : null);
      setLocal(p.state === 'ready');
      setError(p.error || '');
    });
  }, [video.id, video.modifiedTime]);
  const enabled = canDrag || local;
  function handleDragStart(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    if (!enabled || !window.drivecut?.drag) return;
    window.drivecut.drag.start([video]);
  }

  return (
    <div
      role="group"
      tabIndex={0}
      draggable={Boolean(enabled)}
      onDragStart={handleDragStart}
      onClick={() => onSelect(video)}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return;
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(video);
        }
      }}
      title={enabled ? 'Click to preview · Drag to CapCut' : 'Click to preview · Download or mount to drag into CapCut'}
      className={`group text-left rounded-2xl overflow-hidden bg-surface border card-hover flex flex-col focus-visible:outline-accent ${enabled ? "cursor-grab active:cursor-grabbing" : "cursor-pointer"} select-none ${
        selected
          ? 'border-accent ring-1 ring-accent/40'
          : 'border-border hover:border-accent/50'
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
        <div className="drag-strip pointer-events-none">
          <GripVertical size={15} /> Drag to CapCut
          <span className="ml-auto text-[10px]">{local ? 'LOCAL' : 'DRIVE'}</span>
        </div>
      ) : (
        <button type="button" className="drag-strip" title="Save a copy in Downloads / DriveCut"
          onClick={async e => {
            e.stopPropagation();
            try {
              if (!window.drivecut) throw new Error();
              if (progress !== null) await window.drivecut.cache.cancel([video.id]);
              else await window.drivecut.cache.prepare([video]);
            } catch { setError('Download unavailable. Try Mount Drive.'); }
          }}>
          <Download size={14} />{progress === null ? 'Download to drag' : 'Cancel · ' + progress + '%'}
        </button>
      )}
      {error && <p role="alert" className="text-xs text-error px-3 pb-2">{error}</p>}
    </div>
  );
}
