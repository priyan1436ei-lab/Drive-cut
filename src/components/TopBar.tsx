import { Search, PanelRightOpen, PanelRightClose } from 'lucide-react';
import type { MountState } from '../types/ipc';

interface TopBarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  mountState: MountState;
  onToggleMount: () => void;
  showPlayer: boolean;
  onTogglePlayer: () => void;
}

const STATUS_STYLES = {
  unmounted: {
    label: 'Mount Drive',
    dot: 'bg-muted',
    bg: 'bg-white/[0.05] border-white/10 text-muted hover:text-white hover:border-accent/40',
  },
  mounting: {
    label: 'Mounting…',
    dot: 'bg-accent animate-pulse',
    bg: 'bg-accent/15 border-accent/40 text-accent',
  },
  mounted: {
    label: 'Mounted',
    dot: 'bg-success',
    bg: 'bg-success/15 border-success/40 text-success hover:bg-success/20',
  },
  error: {
    label: 'Mount Error',
    dot: 'bg-error',
    bg: 'bg-error/15 border-error/40 text-error hover:bg-error/20',
  },
};

export function TopBar({
  searchQuery,
  onSearchChange,
  mountState,
  onToggleMount,
  showPlayer,
  onTogglePlayer,
}: TopBarProps) {
  const status = STATUS_STYLES[mountState.status];
  const label =
    mountState.status === 'mounted' && mountState.driveLetter
      ? `Mounted (${mountState.driveLetter})`
      : status.label;

  return (
    <header className="h-16 shrink-0 mx-3 mt-3 px-4 glass-panel rounded-2xl flex items-center justify-between gap-4">
      <div className="relative flex-1 max-w-md">
        <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search videos in Drive..."
          className="w-full h-10 pl-10 pr-4 rounded-xl bg-white/[0.05] border border-white/10 text-sm text-white placeholder:text-muted focus:outline-none focus:border-accent/60 focus:bg-white/[0.08] card-hover"
        />
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onToggleMount}
          disabled={mountState.status === 'mounting'}
          title={mountState.error ?? (mountState.status === 'mounted' ? 'Click to unmount' : 'Click to mount Google Drive')}
          className={`h-9 px-3.5 rounded-full border backdrop-blur-xl text-xs font-medium flex items-center gap-2 cursor-pointer disabled:cursor-wait card-hover ${status.bg}`}
        >
          <span className={`w-2 h-2 rounded-full ${status.dot}`} />
          <span>{label}</span>
        </button>

        <button
          type="button"
          onClick={onTogglePlayer}
          title={showPlayer ? 'Hide player panel' : 'Show player panel'}
          className="h-9 w-9 rounded-xl bg-white/[0.05] border border-white/10 text-muted hover:text-white hover:border-accent/50 hover:bg-white/[0.1] flex items-center justify-center card-hover"
        >
          {showPlayer ? (
            <PanelRightClose className="w-4 h-4" />
          ) : (
            <PanelRightOpen className="w-4 h-4" />
          )}
        </button>
      </div>
    </header>
  );
}
