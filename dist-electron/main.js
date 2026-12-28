"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const electron_1 = require("electron");
const prepare_1 = require("./services/prepare");
const node_path_1 = __importDefault(require("node:path"));
const auth_1 = require("./services/auth");
const drive_1 = require("./services/drive");
const stream_1 = require("./services/stream");
const mount_1 = require("./services/mount");
const drag_1 = require("./services/drag");
const offline_1 = require("./services/offline");
let mainWindow = null;
if (process.platform === 'win32') {
    electron_1.app.setAppUserModelId('com.drivecut.app');
}
const gotTheLock = electron_1.app.requestSingleInstanceLock();
if (!gotTheLock) {
    electron_1.app.quit();
}
else {
    electron_1.app.on('second-instance', () => {
        if (mainWindow) {
            if (mainWindow.isMinimized())
                mainWindow.restore();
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
    mainWindow = new electron_1.BrowserWindow({
        width: 1360,
        height: 840,
        minWidth: 960,
        minHeight: 600,
        backgroundColor: '#0F1115',
        title: 'DriveCut',
        icon: node_path_1.default.join(electron_1.app.getAppPath(), 'build/icon.png'),
        autoHideMenuBar: true,
        webPreferences: {
            preload: node_path_1.default.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: true,
        },
    });
    const devServerUrl = process.env.VITE_DEV_SERVER_URL;
    if (devServerUrl) {
        mainWindow.loadURL(devServerUrl);
    }
    else {
        mainWindow.loadFile(node_path_1.default.join(__dirname, '../dist/index.html'));
    }
    mainWindow.on('closed', () => {
        mainWindow = null;
    });
}
// App info IPC
electron_1.ipcMain.handle('app:getInfo', () => ({
    name: 'DriveCut',
    version: electron_1.app.getVersion(),
    platform: process.platform,
    phase: 8,
}));
electron_1.ipcMain.handle('app:openExternal', (_event, url) => {
    if (typeof url === 'string' && (url.startsWith('https://') || url.startsWith('http://'))) {
        return electron_1.shell.openExternal(url);
    }
});
// Streaming server IPC
electron_1.ipcMain.handle('stream:getUrl', (_event, fileId) => (0, stream_1.getStreamUrl)(fileId));
// Virtual drive mount IPC
electron_1.ipcMain.handle('mount:getState', () => (0, mount_1.getMountState)());
electron_1.ipcMain.handle('mount:start', () => (0, mount_1.startMount)());
electron_1.ipcMain.handle('mount:stop', () => (0, mount_1.stopMount)());
electron_1.ipcMain.handle('mount:setCacheLimit', (_event, gb) => (0, mount_1.setCacheLimitGb)(gb));
(0, mount_1.onMountStateChange)((state) => {
    mainWindow?.webContents.send('mount:stateChanged', state);
});
// Drag to CapCut & Show in Explorer IPC
electron_1.ipcMain.handle('cache:prepare', (event, files) => Promise.all(files.map(file => (0, prepare_1.prepareClip)(event.sender, file))));
electron_1.ipcMain.handle('cache:cancel', (_, ids) => ids.forEach(prepare_1.cancelClip));
electron_1.ipcMain.on('drag:start', (event, files) => (0, drag_1.startNativeDrag)(event.sender, files, prepare_1.localClip));
electron_1.ipcMain.handle('drag:showInExplorer', (event, file) => {
    const result = (0, drag_1.showInExplorer)(file, prepare_1.localClip);
    if (!result.ok)
        event.sender.send('drag:error', { fileIds: [file?.id], message: result.error });
    return result;
});
// Make Available Offline IPC
electron_1.ipcMain.handle('offline:start', (event, fileName, size) => (0, offline_1.startOfflineCache)(fileName, size, (progress) => {
    event.sender.send('offline:progress', progress);
}));
electron_1.ipcMain.handle('offline:cancel', (_event, fileName) => (0, offline_1.cancelOfflineCache)(fileName));
// Auth IPC (tokens never leave main process)
electron_1.ipcMain.handle('auth:getStatus', () => (0, auth_1.getAuthStatus)());
electron_1.ipcMain.handle('auth:connect', () => (0, auth_1.startGoogleOAuth)());
electron_1.ipcMain.handle('auth:disconnect', () => {
    (0, auth_1.clearTokens)();
    return (0, auth_1.getAuthStatus)();
});
// Drive Folder Picker & Video Library IPC
electron_1.ipcMain.handle('drive:listFolders', (_event, parentId) => (0, drive_1.listFolders)(parentId));
electron_1.ipcMain.handle('drive:getSelectedFolder', () => (0, drive_1.getSelectedFolder)());
electron_1.ipcMain.handle('drive:selectFolder', (_event, folder) => (0, drive_1.saveSelectedFolder)(folder));
electron_1.ipcMain.handle('drive:listVideos', (_event, folderId, options) => (0, drive_1.listVideos)(folderId, options));
electron_1.app.whenReady().then(() => {
    createWindow();
    electron_1.app.on('activate', () => {
        if (electron_1.BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});
electron_1.app.on('before-quit', () => {
    (0, stream_1.stopStreamServer)();
    (0, mount_1.stopMount)();
});
electron_1.app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        electron_1.app.quit();
    }
});
