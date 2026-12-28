"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ensureDataDir = ensureDataDir;
exports.getDataDir = getDataDir;
exports.getDataDirState = getDataDirState;
exports.loadEnvFile = loadEnvFile;
exports.getAssetPath = getAssetPath;
const electron_1 = require("electron");
const node_fs_1 = __importDefault(require("node:fs"));
const node_os_1 = __importDefault(require("node:os"));
const node_path_1 = __importDefault(require("node:path"));
let state = null;
let envLoaded = false;
function isWritableDir(dir) {
    try {
        node_fs_1.default.mkdirSync(dir, { recursive: true });
        const probe = node_path_1.default.join(dir, `.drivecut-write-test-${process.pid}-${Date.now()}`);
        node_fs_1.default.writeFileSync(probe, 'ok');
        node_fs_1.default.unlinkSync(probe);
        return true;
    }
    catch {
        return false;
    }
}
const MIGRATE_FILES = ['tokens.enc', 'settings.json', 'rclone.conf'];
/**
 * Resolve a writable application data directory before Electron is ready.
 *
 * In normal desktop use `%APPDATA%\drivecut` is writable and is used as-is.
 * In restricted environments (managed Windows sandboxes, locked-down
 * profiles) the Electron main process can be denied writes there even though
 * the folder is readable. Rather than failing every feature that persists
 * state (mount config, selected folder, cache limit, OAuth tokens), we fall
 * back to a writable directory and migrate any existing state into it.
 */
function ensureDataDir() {
    if (state)
        return state;
    const defaultDir = electron_1.app.getPath('userData');
    const envDir = process.env.DRIVECUT_DATA_DIR?.trim();
    let dir = '';
    let fallback = false;
    if (envDir && isWritableDir(envDir)) {
        dir = envDir;
        fallback = node_path_1.default.resolve(envDir) !== node_path_1.default.resolve(defaultDir);
    }
    else if (isWritableDir(defaultDir)) {
        dir = defaultDir;
    }
    else {
        const candidates = [
            node_path_1.default.join(process.cwd(), '.drivecut-data'),
            node_path_1.default.join(node_path_1.default.dirname(electron_1.app.getPath('exe')), 'drivecut-data'),
            node_path_1.default.join(node_os_1.default.homedir(), '.drivecut-data'),
            node_path_1.default.join(electron_1.app.getPath('documents'), 'DriveCut'),
            node_path_1.default.join(electron_1.app.getPath('temp'), 'DriveCutData'),
        ];
        for (const candidate of candidates) {
            if (node_path_1.default.resolve(candidate) !== node_path_1.default.resolve(defaultDir) && isWritableDir(candidate)) {
                dir = candidate;
                fallback = true;
                break;
            }
        }
        if (!dir)
            dir = defaultDir;
    }
    const migrated = [];
    if (fallback && node_path_1.default.resolve(dir) !== node_path_1.default.resolve(defaultDir)) {
        for (const name of MIGRATE_FILES) {
            const src = node_path_1.default.join(defaultDir, name);
            const dst = node_path_1.default.join(dir, name);
            try {
                if (node_fs_1.default.existsSync(src) && !node_fs_1.default.existsSync(dst)) {
                    node_fs_1.default.copyFileSync(src, dst);
                    migrated.push(name);
                }
            }
            catch {
                // Migration is best-effort; the user can reconnect if tokens are missing.
            }
        }
        electron_1.app.setPath('userData', dir);
        try {
            electron_1.app.setPath('sessionData', dir);
        }
        catch {
            // `sessionData` exists in newer Electron versions only.
        }
    }
    state = { dir, fallback, defaultDir, migrated };
    return state;
}
function getDataDir() {
    return state?.dir ?? electron_1.app.getPath('userData');
}
function getDataDirState() {
    return state;
}
/** Load `.env` from the project/app root into process.env (without overriding). */
function loadEnvFile() {
    if (envLoaded)
        return;
    envLoaded = true;
    const candidates = [
        node_path_1.default.join(process.cwd(), '.env'),
        node_path_1.default.join(electron_1.app.getAppPath(), '.env'),
        node_path_1.default.join(node_path_1.default.dirname(electron_1.app.getPath('exe')), '.env'),
        node_path_1.default.join(process.resourcesPath ?? '', '.env'),
    ];
    for (const envPath of candidates) {
        try {
            if (!envPath || !node_fs_1.default.existsSync(envPath))
                continue;
            for (const line of node_fs_1.default.readFileSync(envPath, 'utf-8').split(/\r?\n/)) {
                const trimmed = line.trim();
                if (!trimmed || trimmed.startsWith('#'))
                    continue;
                const eq = trimmed.indexOf('=');
                if (eq === -1)
                    continue;
                const key = trimmed.slice(0, eq).trim();
                const val = trimmed.slice(eq + 1).trim();
                if (key && val && !process.env[key])
                    process.env[key] = val;
            }
            break;
        }
        catch {
            // Try the next candidate.
        }
    }
}
/** Resolve a bundled asset in dev (`resources/`) and packaged builds. */
function getAssetPath(...parts) {
    const candidates = [
        node_path_1.default.join(process.resourcesPath ?? '', ...parts),
        node_path_1.default.join(__dirname, '..', '..', 'resources', ...parts),
        node_path_1.default.join(__dirname, '..', 'resources', ...parts),
        node_path_1.default.join(process.cwd(), 'resources', ...parts),
        node_path_1.default.join(electron_1.app.getAppPath(), 'resources', ...parts),
    ];
    for (const candidate of candidates) {
        try {
            if (candidate && node_fs_1.default.existsSync(candidate))
                return candidate;
        }
        catch {
            // Ignore unreadable candidates.
        }
    }
    return null;
}
