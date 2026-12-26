import { contextBridge, ipcRenderer } from 'electron';

export interface AppInfo {
  name: string;
  version: string;
  platform: string;
  phase: number;
}

export interface AuthStatus {
  connected: boolean;
  needsReconnect: boolean;
  configured: boolean;
  error?: string;
}

export interface DriveFolder {
  id: string;
  name: string;
}

export interface DriveVideo {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  durationMillis: number | null;
  thumbnailLink: string | null;
  modifiedTime: string;
  webViewLink: string | null;
}

export interface ListVideosOptions {
  search?: string;
  sort?: 'modifiedTime desc' | 'name' | 'size';
  pageToken?: string;
}

export interface ListVideosResult {
  videos: DriveVideo[];
  nextPageToken: string | null;
}

export type MountStatus = 'unmounted' | 'mounting' | 'mounted' | 'error';

export interface MountState {
  status: MountStatus;
  driveLetter: string | null;
  winfspInstalled: boolean;
  cacheLimitGb: number;
  error?: string;
}

export interface MediaFileRef {
  id: string;
  name: string;
  size: number;
  mimeType?: string;
}

export type StageSource = 'cache' | 'mount' | 'download';

export interface StageProgress {
  fileId: string;
  name: string;
  loaded: number;
  total: number;
  percent: number;
  state: 'preparing' | 'ready' | 'error' | 'cancelled';
  source?: StageSource;
  error?: string;
}

export interface StageResult {
  fileId: string;
  name: string;
  ok: boolean;
  cached: boolean;
  source?: StageSource;
  filePath?: string;
  size?: number;
  error?: string;
}

export interface StagedEntry {
  fileId: string;
  name: string;
  bytes: number;
  modifiedAt: number;
}

export interface CacheInfo {
  fileCount: number;
  bytes: number;
  limitBytes: number;
  dir: string;
  staged: StagedEntry[];
}

export interface DragStartedEvent {
  fileIds: string[];
  names: string[];
  delayed: boolean;
}

export interface DragEndedEvent {
  fileIds: string[];
  names: string[];
  cancelled: boolean;
}

export interface DragErrorEvent {
  fileIds: string[];
  message: string;
}

const api = {
  getAppInfo: (): Promise<AppInfo> => ipcRenderer.invoke('app:getInfo'),
  openExternal: (url: string): Promise<void> => ipcRenderer.invoke('app:openExternal', url),
  auth: {
    getStatus: (): Promise<AuthStatus> => ipcRenderer.invoke('auth:getStatus'),
    connect: (): Promise<AuthStatus> => ipcRenderer.invoke('auth:connect'),
    disconnect: (): Promise<AuthStatus> => ipcRenderer.invoke('auth:disconnect'),
  },
  drive: {
    listFolders: (parentId?: string): Promise<DriveFolder[]> =>
      ipcRenderer.invoke('drive:listFolders', parentId),
    getSelectedFolder: (): Promise<DriveFolder | null> =>
      ipcRenderer.invoke('drive:getSelectedFolder'),
    selectFolder: (folder: DriveFolder): Promise<DriveFolder> =>
      ipcRenderer.invoke('drive:selectFolder', folder),
    listVideos: (folderId: string, options?: ListVideosOptions): Promise<ListVideosResult> =>
      ipcRenderer.invoke('drive:listVideos', folderId, options),
  },
  stream: {
    getUrl: (fileId: string): Promise<string> => ipcRenderer.invoke('stream:getUrl', fileId),
  },
  mount: {
    getState: (): Promise<MountState> => ipcRenderer.invoke('mount:getState'),
    start: (): Promise<MountState> => ipcRenderer.invoke('mount:start'),
    stop: (): Promise<MountState> => ipcRenderer.invoke('mount:stop'),
    setCacheLimit: (gb: number): Promise<MountState> =>
      ipcRenderer.invoke('mount:setCacheLimit', gb),
    onStateChange: (cb: (state: MountState) => void): (() => void) => {
      const listener = (_event: Electron.IpcRendererEvent, state: MountState) => cb(state);
      ipcRenderer.on('mount:stateChanged', listener);
      return () => ipcRenderer.removeListener('mount:stateChanged', listener);
    },
  },
  drag: {
    start: (files: MediaFileRef[]): void => {
      ipcRenderer.send('drag:start', files);
    },
    cancelPending: (): void => {
      ipcRenderer.send('drag:cancelPending');
    },
    showInExplorer: (file: MediaFileRef): Promise<{ ok: boolean; error?: string }> =>
      ipcRenderer.invoke('drag:showInExplorer', file),
    onStarted: (cb: (event: DragStartedEvent) => void): (() => void) => {
      const listener = (_event: Electron.IpcRendererEvent, payload: DragStartedEvent) => cb(payload);
      ipcRenderer.on('drag:started', listener);
      return () => ipcRenderer.removeListener('drag:started', listener);
    },
    onEnded: (cb: (event: DragEndedEvent) => void): (() => void) => {
      const listener = (_event: Electron.IpcRendererEvent, payload: DragEndedEvent) => cb(payload);
      ipcRenderer.on('drag:ended', listener);
      return () => ipcRenderer.removeListener('drag:ended', listener);
    },
    onError: (cb: (event: DragErrorEvent) => void): (() => void) => {
      const listener = (_event: Electron.IpcRendererEvent, payload: DragErrorEvent) => cb(payload);
      ipcRenderer.on('drag:error', listener);
      return () => ipcRenderer.removeListener('drag:error', listener);
    },
  },
  cache: {
    info: (): Promise<CacheInfo> => ipcRenderer.invoke('cache:info'),
    prepare: (files: MediaFileRef[]): Promise<StageResult[]> =>
      ipcRenderer.invoke('cache:prepare', files),
    cancel: (fileIds: string[]): Promise<void> => ipcRenderer.invoke('cache:cancel', fileIds),
    clear: (): Promise<CacheInfo> => ipcRenderer.invoke('cache:clear'),
    onProgress: (cb: (progress: StageProgress) => void): (() => void) => {
      const listener = (_event: Electron.IpcRendererEvent, progress: StageProgress) =>
        cb(progress);
      ipcRenderer.on('cache:progress', listener);
      return () => ipcRenderer.removeListener('cache:progress', listener);
    },
  },
};

contextBridge.exposeInMainWorld('drivecut', api);
