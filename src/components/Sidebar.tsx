import { Film, Settings, HardDrive } from 'lucide-react';
import type { NavPage } from '../types/ipc';

interface SidebarProps {
  activePage: NavPage;
  onNavigate: (page: NavPage) => void;
}

export function Sidebar({ activePage, onNavigate }: SidebarProps) {
  const navItems: { id: NavPage; label: string; icon: typeof Film }[] = [
    { id: 'library', label: 'Library', icon: Film },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <aside className="w-60 shrink-0 glass-panel border-r border-white/10 flex flex-col m-3 mr-0 rounded-2xl overflow-hidden">
      <div className="h-16 px-4 flex items-center gap-3 border-b border-white/10">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-accent/40 to-indigo-500/30 border border-white/20 shadow-[0_6px_18px_rgba(79,140,255,0.35)] flex items-center justify-center text-white float-3d">
          <HardDrive className="w-4.5 h-4.5" />
        </div>
        <div className="leading-tight">
          <div className="text-sm font-semibold tracking-tight text-white">DriveCut</div>
          <div className="text-[11px] text-muted">Cloud Video Studio</div>
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-1.5">
        {navItems.map(({ id, label, icon: Icon }) => {
          const active = activePage === id;
          return (
            <button
              key={id}
              onClick={() => onNavigate(id)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium card-hover ${
                active
                  ? 'bg-gradient-to-r from-accent/25 to-accent/10 text-white border border-accent/40 shadow-[0_6px_20px_rgba(79,140,255,0.18)]'
                  : 'text-muted hover:text-white hover:bg-white/5 border border-transparent'
              }`}
            >
              <Icon className={`w-4 h-4 ${active ? 'text-accent' : ''}`} />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-3.5 border-t border-white/10">
        <div className="px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-[11px] text-muted flex items-center justify-between">
          <span>Phase 1</span>
          <span className="text-accent font-medium">Liquid Glass</span>
        </div>
      </div>
    </aside>
  );
}
