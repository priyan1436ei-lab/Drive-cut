import { Film, Cloud, GripVertical } from 'lucide-react';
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
  function handleDragStart(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    if (!canDrag || !window.drivecut?.drag) return;
    window.drivecut.drag.start([video]);
  }

  return (
    <div
      role="button"
      tabIndex={0}
      draggable={Boolean(canDrag)}
      onDragStart={handleDragStart}
      onClick={() => onSelect(video)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(video);
        }
      }}
      title={canDrag ? 'Click to preview · Drag to CapCut' : 'Click to preview · Mount Drive to drag into CapCut'}
      className={`group text-left rounded-2xl overflow-hidden bg-surface border card-hover flex flex-col focus-visible:outline-accent ${canDrag ? "cursor-grab active:cursor-grabbing" : "cursor-pointer"} select-none ${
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

        {canDrag && (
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
    </div>
  );
}
