"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const electron_1 = require("electron");
const api = {
    getAppInfo: () => electron_1.ipcRenderer.invoke('app:getInfo'),
    openExternal: (url) => electron_1.ipcRenderer.invoke('app:openExternal', url),
    auth: {
        getStatus: () => electron_1.ipcRenderer.invoke('auth:getStatus'),
        connect: () => electron_1.ipcRenderer.invoke('auth:connect'),
        disconnect: () => electron_1.ipcRenderer.invoke('auth:disconnect'),
    },
    drive: {
        listFolders: (parentId) => electron_1.ipcRenderer.invoke('drive:listFolders', parentId),
        getSelectedFolder: () => electron_1.ipcRenderer.invoke('drive:getSelectedFolder'),
        selectFolder: (folder) => electron_1.ipcRenderer.invoke('drive:selectFolder', folder),
        listVideos: (folderId, options) => electron_1.ipcRenderer.invoke('drive:listVideos', folderId, options),
    },
    stream: {
        getUrl: (fileId) => electron_1.ipcRenderer.invoke('stream:getUrl', fileId),
    },
    mount: {
        getState: () => electron_1.ipcRenderer.invoke('mount:getState'),
        start: () => electron_1.ipcRenderer.invoke('mount:start'),
        stop: () => electron_1.ipcRenderer.invoke('mount:stop'),
        setCacheLimit: (gb) => electron_1.ipcRenderer.invoke('mount:setCacheLimit', gb),
        onStateChange: (cb) => {
            const listener = (_event, state) => cb(state);
            electron_1.ipcRenderer.on('mount:stateChanged', listener);
            return () => electron_1.ipcRenderer.removeListener('mount:stateChanged', listener);
        },
    },
    drag: {
        start: (files) => {
            electron_1.ipcRenderer.send('drag:start', files);
        },
        cancelPending: () => {
            electron_1.ipcRenderer.send('drag:cancelPending');
        },
        showInExplorer: (file) => electron_1.ipcRenderer.invoke('drag:showInExplorer', file),
        onStarted: (cb) => {
            const listener = (_event, payload) => cb(payload);
            electron_1.ipcRenderer.on('drag:started', listener);
            return () => electron_1.ipcRenderer.removeListener('drag:started', listener);
        },
        onEnded: (cb) => {
            const listener = (_event, payload) => cb(payload);
            electron_1.ipcRenderer.on('drag:ended', listener);
            return () => electron_1.ipcRenderer.removeListener('drag:ended', listener);
        },
        onError: (cb) => {
            const listener = (_event, payload) => cb(payload);
            electron_1.ipcRenderer.on('drag:error', listener);
            return () => electron_1.ipcRenderer.removeListener('drag:error', listener);
        },
    },
    cache: {
        info: () => electron_1.ipcRenderer.invoke('cache:info'),
        prepare: (files) => electron_1.ipcRenderer.invoke('cache:prepare', files),
        cancel: (fileIds) => electron_1.ipcRenderer.invoke('cache:cancel', fileIds),
        clear: () => electron_1.ipcRenderer.invoke('cache:clear'),
        onProgress: (cb) => {
            const listener = (_event, progress) => cb(progress);
            electron_1.ipcRenderer.on('cache:progress', listener);
            return () => electron_1.ipcRenderer.removeListener('cache:progress', listener);
        },
    },
};
electron_1.contextBridge.exposeInMainWorld('drivecut', api);
