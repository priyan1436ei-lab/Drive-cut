import { useEffect, useState } from 'react';
import { Folder, FolderOpen, ChevronRight, ChevronDown, Loader2, AlertCircle, Check } from 'lucide-react';
import type { DriveFolder } from '../types/ipc';

interface FolderPickerProps {
  selectedFolder: DriveFolder | null;
  onSelect: (folder: DriveFolder) => void;
}

interface TreeNodeProps {
  folder: DriveFolder;
  depth: number;
  activeId: string | null;
  onPick: (folder: DriveFolder) => void;
}

function FolderTreeNode({ folder, depth, activeId, onPick }: TreeNodeProps) {
  const [expanded, setExpanded] = useState(false);
  const [children, setChildren] = useState<DriveFolder[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggleExpand() {
    if (expanded) {
      setExpanded(false);
      return;
    }
    setExpanded(true);
    if (children !== null) return;
    if (!window.drivecut?.drive) return;

    setLoading(true);
    setError(null);
    try {
      const list = await window.drivecut.drive.listFolders(folder.id);
      setChildren(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load subfolders.');
    } finally {
      setLoading(false);
    }
  }

  const isSelected = activeId === folder.id;

  return (
    <div>
      <div
        className={`flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-sm cursor-pointer card-hover ${
          isSelected
            ? 'bg-accent/20 text-white border border-accent/40'
            : 'text-text hover:bg-white/5 border border-transparent'
        }`}
        style={{ paddingLeft: `${depth * 18 + 10}px` }}
      >
        <button
          type="button"
          onClick={toggleExpand}
          className="w-5 h-5 flex items-center justify-center text-muted hover:text-white shrink-0"
          aria-label={expanded ? 'Collapse folder' : 'Expand folder'}
        >
          {loading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : expanded ? (
            <ChevronDown className="w-3.5 h-3.5" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5" />
          )}
        </button>

        <button
          type="button"
          onClick={() => onPick(folder)}
          className="flex-1 flex items-center gap-2 text-left min-w-0"
        >
          {expanded ? (
            <FolderOpen className="w-4 h-4 text-accent shrink-0" />
          ) : (
            <Folder className="w-4 h-4 text-muted shrink-0" />
          )}
          <span className="truncate">{folder.name}</span>
        </button>

        {isSelected && <Check className="w-4 h-4 text-accent shrink-0" />}
      </div>

      {expanded && error && (
        <div
          className="text-xs text-error px-3 py-1 flex items-center gap-1.5"
          style={{ paddingLeft: `${(depth + 1) * 18 + 10}px` }}
        >
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {expanded && !loading && !error && children && children.length === 0 && (
        <div
          className="text-xs text-muted py-1 italic"
          style={{ paddingLeft: `${(depth + 1) * 18 + 28}px` }}
        >
          No subfolders
        </div>
      )}

      {expanded && children && children.length > 0 && (
        <div className="space-y-0.5 mt-0.5">
          {children.map((child) => (
            <FolderTreeNode
              key={child.id}
              folder={child}
              depth={depth + 1}
              activeId={activeId}
              onPick={onPick}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function FolderPicker({ selectedFolder, onSelect }: FolderPickerProps) {
  const [folders, setFolders] = useState<DriveFolder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [active, setActive] = useState<DriveFolder | null>(selectedFolder);
  const [saving, setSaving] = useState(false);

  async function loadRoot() {
    if (!window.drivecut?.drive) {
      setError('Open DriveCut inside Electron desktop app to browse Google Drive folders.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const rootFolders = await window.drivecut.drive.listFolders('root');
      setFolders(rootFolders);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load folders from Google Drive.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadRoot();
  }, []);

  async function handleConfirm() {
    if (!active || !window.drivecut?.drive) return;
    setSaving(true);
    try {
      const saved = await window.drivecut.drive.selectFolder(active);
      onSelect(saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save folder selection.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="w-full max-w-xl glass-card rounded-2xl p-5 flex flex-col gap-4 text-left">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-white">Select a Drive Folder</h2>
          <p className="text-xs text-muted mt-0.5">
            Choose the folder containing your videos. DriveCut remembers it.
          </p>
        </div>
        <button
          type="button"
          onClick={loadRoot}
          className="h-8 px-3 rounded-lg bg-white/[0.06] border border-white/10 text-xs text-muted hover:text-white card-hover"
        >
          Reload
        </button>
      </div>

      <div className="max-h-72 overflow-y-auto rounded-xl bg-bg/60 border border-border p-2 space-y-0.5">
        {loading && (
          <div className="py-10 flex flex-col items-center justify-center gap-2 text-xs text-muted">
            <Loader2 className="w-5 h-5 animate-spin text-accent" />
            <span>Loading folders from Google Drive…</span>
          </div>
        )}

        {!loading && error && (
          <div className="p-4 text-xs text-error flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {!loading && !error && folders.length === 0 && (
          <div className="py-10 text-center text-xs text-muted">
            No folders found in your Google Drive root.
          </div>
        )}

        {!loading &&
          !error &&
          folders.map((folder) => (
            <FolderTreeNode
              key={folder.id}
              folder={folder}
              depth={0}
              activeId={active?.id ?? null}
              onPick={setActive}
            />
          ))}
      </div>

      <div className="flex items-center justify-between gap-3 pt-1">
        <div className="text-xs text-muted truncate">
          {active ? (
            <>
              Selected: <span className="text-white font-medium">{active.name}</span>
            </>
          ) : (
            'Click a folder above to select it'
          )}
        </div>

        <button
          type="button"
          disabled={!active || saving}
          onClick={handleConfirm}
          className="h-9 px-4 shrink-0 rounded-xl bg-accent hover:bg-accent/90 text-white text-xs font-medium disabled:opacity-50 disabled:cursor-not-allowed card-hover"
        >
          {saving ? 'Saving…' : 'Use This Folder'}
        </button>
      </div>
    </div>
  );
}
