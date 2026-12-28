import { app, BrowserWindow, ipcMain, shell } from 'electron';
import { localClip, prepareClip, cancelClip } from './services/prepare';
import type { DriveVideo } from './preload';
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

if (process.platform === 'win32') {
  app.setAppUserModelId('com.drivecut.app');
}

const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });
}

process.on('uncaughtException', (err) => {
  console.error('[main] Uncaught exception:', err);
});
process.on('unhandledRejection', (reason) => {
  console.error('[main] Unhandled rejection:', reason);
});

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 840,
    minWidth: 960,
    minHeight: 600,
    backgroundColor: '#0F1115',
    title: 'DriveCut',
    icon: path.join(app.getAppPath(), 'build/icon.png'),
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
ipcMain.handle('cache:prepare', (event, files: DriveVideo[]) =>
  Promise.all(files.map(file => prepareClip(event.sender, file))));
ipcMain.handle('cache:cancel', (_, ids: string[]) => ids.forEach(cancelClip));
ipcMain.on('drag:start', (event, files) => startNativeDrag(event.sender, files, localClip));
ipcMain.handle('drag:showInExplorer', (event, file) => {
  const result = showInExplorer(file, localClip);
  if (!result.ok) event.sender.send('drag:error', { fileIds: [file?.id], message: result.error });
  return result;
});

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
