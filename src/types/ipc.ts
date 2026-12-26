export type MountStatus = 'unmounted' | 'mounting' | 'mounted' | 'error';

export interface MountState {
  status: MountStatus;
  driveLetter: string | null;
  winfspInstalled: boolean;
  cacheLimitGb: number;
  error?: string;
}

export type NavPage = 'library' | 'settings';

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

/**
 * Minimal file reference used for cache staging and native drag-and-drop.
 * Any DriveVideo satisfies this shape.
 */
export interface MediaFileRef {
  id: string;
  name: string;
  size: number;
  mimeType?: string;
}

export type StageSource = 'cache' | 'mount' | 'download';

export type StageState = 'preparing' | 'ready' | 'error' | 'cancelled';

export interface StageProgress {
  fileId: string;
  name: string;
  loaded: number;
  total: number;
  percent: number;
  state: StageState;
  source?: StageSource;
  error?: string;
}

export interface StageResult {
  fileId: string;
  name: string;
  ok: boolean;
  /** True when the file was already staged before this request. */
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
  /** True when the native drag had to wait for a download to finish first. */
  delayed: boolean;
}

export interface DragEndedEvent {
  fileIds: string[];
  names: string[];
  /** True when a pending drag was cancelled before the native drag began. */
  cancelled: boolean;
}

export interface DragErrorEvent {
  fileIds: string[];
  message: string;
}

export interface DragApi {
  /**
   * Fire-and-forget: must be called from a real dragstart event.
   * The main process starts the native OS drag immediately when the file is
   * ready (local cache or mounted virtual drive), otherwise it stages the file
   * and starts the drag as soon as it is ready.
   */
  start: (files: MediaFileRef[]) => void;
  /** Cancel a drag that is still waiting for its file to be prepared. */
  cancelPending: () => void;
  /** Reveal a video in File Explorer (stages it first when needed). */
  showInExplorer: (file: MediaFileRef) => Promise<{ ok: boolean; error?: string }>;
  onStarted: (cb: (event: DragStartedEvent) => void) => () => void;
  onEnded: (cb: (event: DragEndedEvent) => void) => () => void;
  onError: (cb: (event: DragErrorEvent) => void) => () => void;
}

export interface CacheApi {
  /** Current staging-cache usage and per-file staged state. */
  info: () => Promise<CacheInfo>;
  /** Download one or more videos into the local staging cache. Idempotent. */
  prepare: (files: MediaFileRef[]) => Promise<StageResult[]>;
  /** Cancel active preparations for the given file ids. */
  cancel: (fileIds: string[]) => Promise<void>;
  /** Remove all staged files that are not currently in use. */
  clear: () => Promise<CacheInfo>;
  onProgress: (cb: (progress: StageProgress) => void) => () => void;
}

export interface DriveCutAPI {
  getAppInfo: () => Promise<AppInfo>;
  openExternal: (url: string) => Promise<void>;
  auth: {
    getStatus: () => Promise<AuthStatus>;
    connect: () => Promise<AuthStatus>;
    disconnect: () => Promise<AuthStatus>;
  };
  drive: {
    listFolders: (parentId?: string) => Promise<DriveFolder[]>;
    getSelectedFolder: () => Promise<DriveFolder | null>;
    selectFolder: (folder: DriveFolder) => Promise<DriveFolder>;
    listVideos: (folderId: string, options?: ListVideosOptions) => Promise<ListVideosResult>;
  };
  stream: {
    getUrl: (fileId: string) => Promise<string>;
  };
  mount: {
    getState: () => Promise<MountState>;
    start: () => Promise<MountState>;
    stop: () => Promise<MountState>;
    setCacheLimit: (gb: number) => Promise<MountState>;
    onStateChange: (cb: (state: MountState) => void) => () => void;
  };
  drag: DragApi;
  cache: CacheApi;
}

declare global {
  interface Window {
    drivecut?: DriveCutAPI;
  }
}
