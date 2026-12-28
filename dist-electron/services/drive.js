"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSelectedFolder = getSelectedFolder;
exports.saveSelectedFolder = saveSelectedFolder;
exports.listFolders = listFolders;
exports.listVideos = listVideos;
const electron_1 = require("electron");
const node_fs_1 = __importDefault(require("node:fs"));
const node_path_1 = __importDefault(require("node:path"));
const auth_1 = require("./auth");
const DRIVE_FILES_URL = 'https://www.googleapis.com/drive/v3/files';
function getSettingsPath() {
    return node_path_1.default.join(electron_1.app.getPath('userData'), 'settings.json');
}
function readSettings() {
    const p = getSettingsPath();
    if (!node_fs_1.default.existsSync(p))
        return {};
    try {
        return JSON.parse(node_fs_1.default.readFileSync(p, 'utf-8'));
    }
    catch {
        return {};
    }
}
function getSelectedFolder() {
    return readSettings().selectedFolder ?? null;
}
function saveSelectedFolder(folder) {
    const current = readSettings();
    const next = { ...current, selectedFolder: folder };
    node_fs_1.default.writeFileSync(getSettingsPath(), JSON.stringify(next, null, 2), 'utf-8');
    return folder;
}
async function listFolders(parentId = 'root') {
    const accessToken = await (0, auth_1.getValidAccessToken)();
    const safeParent = parentId.replace(/'/g, "\\'");
    const q = `mimeType = 'application/vnd.google-apps.folder' and trashed = false and '${safeParent}' in parents`;
    const params = new URLSearchParams({
        q,
        fields: 'files(id, name)',
        orderBy: 'name',
        pageSize: '100',
    });
    const res = await fetch(`${DRIVE_FILES_URL}?${params.toString()}`, {
        headers: {
            Authorization: `Bearer ${accessToken}`,
        },
    });
    const data = (await res.json());
    if (!res.ok) {
        throw new Error(data.error?.message ?? `Drive API error (${res.status})`);
    }
    return data.files ?? [];
}
async function listVideos(folderId, options = {}) {
    const accessToken = await (0, auth_1.getValidAccessToken)();
    const safeFolder = folderId.replace(/'/g, "\\'");
    const parts = [
        `mimeType contains 'video/'`,
        `trashed = false`,
        `'${safeFolder}' in parents`,
    ];
    if (options.search && options.search.trim()) {
        const safeSearch = options.search.trim().replace(/'/g, "\\'");
        parts.push(`name contains '${safeSearch}'`);
    }
    const orderBy = options.sort === 'name'
        ? 'name'
        : options.sort === 'size'
            ? 'quotaBytesUsed desc'
            : 'modifiedTime desc';
    const params = new URLSearchParams({
        q: parts.join(' and '),
        fields: 'nextPageToken, files(id, name, mimeType, size, thumbnailLink, modifiedTime, webViewLink, videoMediaMetadata(durationMillis))',
        orderBy,
        pageSize: '24',
    });
    if (options.pageToken) {
        params.set('pageToken', options.pageToken);
    }
    const res = await fetch(`${DRIVE_FILES_URL}?${params.toString()}`, {
        headers: {
            Authorization: `Bearer ${accessToken}`,
        },
    });
    const data = (await res.json());
    if (!res.ok) {
        throw new Error(data.error?.message ?? `Drive API error (${res.status})`);
    }
    const videos = (data.files ?? []).map((f) => ({
        id: f.id,
        name: f.name,
        mimeType: f.mimeType,
        size: Number(f.size ?? 0),
        durationMillis: f.videoMediaMetadata?.durationMillis
            ? Number(f.videoMediaMetadata.durationMillis)
            : null,
        thumbnailLink: f.thumbnailLink ?? null,
        modifiedTime: f.modifiedTime,
        webViewLink: f.webViewLink ?? null,
    }));
    return {
        videos,
        nextPageToken: data.nextPageToken ?? null,
    };
}
