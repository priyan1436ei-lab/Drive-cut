import { app, BrowserWindow, ipcMain, shell } from 'electron';
import path from 'node:path';
import { clearTokens, getAuthStatus, startGoogleOAuth } from './services/auth';
import {
  getSelectedFolder,
  listFolders,
  listVideos,
  saveSelectedFolder,
  type DriveFolder,
  type ListVideosOptions,
} from './services/drive';
import { getStreamUrl, stopStreamServer } from './services/stream';
import {
  getMountState,
  onMountStateChange,
  setCacheLimitGb,
  startMount,
  stopMount,
} from './services/mount';
import { showInExplorer, startNativeDrag } from './services/drag';
import { cancelOfflineCache, startOfflineCache } from './services/offline';

let mainWindow: BrowserWindow | null = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 840,
    minWidth: 960,
    minHeight: 600,
    backgroundColor: '#0F1115',
    title: 'DriveCut',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  const devServerUrl = process.env.VITE_DEV_SERVER_URL;
  if (devServerUrl) {
    mainWindow.loadURL(devServerUrl);
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// App info IPC
ipcMain.handle('app:getInfo', () => ({
  name: 'DriveCut',
  version: app.getVersion(),
  platform: process.platform,
  phase: 8,
}));

ipcMain.handle('app:openExternal', (_event, url: string) => {
  if (typeof url === 'string' && (url.startsWith('https://') || url.startsWith('http://'))) {
    return shell.openExternal(url);
  }
});

// Streaming server IPC
ipcMain.handle('stream:getUrl', (_event, fileId: string) => getStreamUrl(fileId));

// Virtual drive mount IPC
ipcMain.handle('mount:getState', () => getMountState());
ipcMain.handle('mount:start', () => startMount());
ipcMain.handle('mount:stop', () => stopMount());
ipcMain.handle('mount:setCacheLimit', (_event, gb: number) => setCacheLimitGb(gb));

onMountStateChange((state) => {
  mainWindow?.webContents.send('mount:stateChanged', state);
});

// Drag to CapCut & Show in Explorer IPC
ipcMain.on('drag:start', (event, fileName: string) => {
  const result = startNativeDrag(event.sender, fileName);
  if (!result.ok) {
    console.error('[drag:start] failed:', result.error);
    event.sender.send('drag:error', result.error ?? 'Drag failed');
  }
});
ipcMain.handle('drag:showInExplorer', (_event, fileName: string) => showInExplorer(fileName));

// Make Available Offline IPC
ipcMain.handle('offline:start', (event, fileName: string, size: number) =>
  startOfflineCache(fileName, size, (progress) => {
    event.sender.send('offline:progress', progress);
  })
);
ipcMain.handle('offline:cancel', (_event, fileName: string) => cancelOfflineCache(fileName));

// Auth IPC (tokens never leave main process)
ipcMain.handle('auth:getStatus', () => getAuthStatus());
ipcMain.handle('auth:connect', () => startGoogleOAuth());
ipcMain.handle('auth:disconnect', () => {
  clearTokens();
  return getAuthStatus();
});

// Drive Folder Picker & Video Library IPC
ipcMain.handle('drive:listFolders', (_event, parentId?: string) => listFolders(parentId));
ipcMain.handle('drive:getSelectedFolder', () => getSelectedFolder());
ipcMain.handle('drive:selectFolder', (_event, folder: DriveFolder) => saveSelectedFolder(folder));
ipcMain.handle('drive:listVideos', (_event, folderId: string, options?: ListVideosOptions) =>
  listVideos(folderId, options)
);

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('before-quit', () => {
  stopStreamServer();
  stopMount();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
