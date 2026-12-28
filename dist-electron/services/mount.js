"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.onMountStateChange = onMountStateChange;
exports.isWinFspInstalled = isWinFspInstalled;
exports.getCacheLimitGb = getCacheLimitGb;
exports.setCacheLimitGb = setCacheLimitGb;
exports.getMountState = getMountState;
exports.startMount = startMount;
exports.stopMount = stopMount;
exports.getMountedFilePath = getMountedFilePath;
const electron_1 = require("electron");
const node_child_process_1 = require("node:child_process");
const node_fs_1 = __importDefault(require("node:fs"));
const node_path_1 = __importDefault(require("node:path"));
const auth_1 = require("./auth");
const drive_1 = require("./drive");
let mountedFolderId;
let mountProcess = null;
let currentState = {
    status: 'unmounted',
    driveLetter: null,
    winfspInstalled: false,
    cacheLimitGb: 20,
};
const listeners = new Set();
function onMountStateChange(cb) {
    listeners.add(cb);
    return () => listeners.delete(cb);
}
function setState(patch) {
    currentState = { ...currentState, ...patch };
    for (const cb of listeners)
        cb(currentState);
}
function isWinFspInstalled() {
    return (node_fs_1.default.existsSync('C:\\Program Files (x86)\\WinFsp\\bin\\winfsp-x64.dll') ||
        node_fs_1.default.existsSync('C:\\Program Files\\WinFsp\\bin\\winfsp-x64.dll'));
}
function getRcloneBinary() {
    const bundled = node_path_1.default.join(process.resourcesPath ?? '', 'rclone.exe');
    if (node_fs_1.default.existsSync(bundled))
        return bundled;
    const localBundled = node_path_1.default.join(process.cwd(), 'resources', 'rclone.exe');
    if (node_fs_1.default.existsSync(localBundled))
        return localBundled;
    return 'rclone';
}
function findFreeDriveLetter() {
    const candidates = ['Z', 'Y', 'X', 'W', 'V', 'U', 'T', 'S', 'R', 'Q', 'P', 'O', 'N', 'M', 'L', 'K'];
    for (const letter of candidates) {
        if (!node_fs_1.default.existsSync(`${letter}:\\`)) {
            return `${letter}:`;
        }
    }
    return null;
}
function getSettingsPath() {
    return node_path_1.default.join(electron_1.app.getPath('userData'), 'settings.json');
}
function getCacheLimitGb() {
    const p = getSettingsPath();
    if (!node_fs_1.default.existsSync(p))
        return 20;
    try {
        const data = JSON.parse(node_fs_1.default.readFileSync(p, 'utf-8'));
        return typeof data.cacheLimitGb === 'number' && data.cacheLimitGb >= 1 ? data.cacheLimitGb : 20;
    }
    catch {
        return 20;
    }
}
function setCacheLimitGb(gb) {
    const safe = Math.max(1, Math.min(500, Math.round(gb)));
    const p = getSettingsPath();
    let current = {};
    if (node_fs_1.default.existsSync(p)) {
        try {
            current = JSON.parse(node_fs_1.default.readFileSync(p, 'utf-8'));
        }
        catch {
            current = {};
        }
    }
    current.cacheLimitGb = safe;
    node_fs_1.default.writeFileSync(p, JSON.stringify(current, null, 2), 'utf-8');
    setState({ cacheLimitGb: safe });
    return currentState;
}
function getMountState() {
    return {
        ...currentState,
        winfspInstalled: isWinFspInstalled(),
        cacheLimitGb: getCacheLimitGb(),
    };
}
async function startMount() {
    if (mountProcess && currentState.status === 'mounted') {
        return getMountState();
    }
    const winfsp = isWinFspInstalled();
    if (!winfsp) {
        setState({
            status: 'error',
            winfspInstalled: false,
            error: 'WinFsp is not installed. Install WinFsp from https://winfsp.dev/rel/ and try again.',
        });
        return getMountState();
    }
    const folder = (0, drive_1.getSelectedFolder)();
    if (!folder) {
        setState({
            status: 'error',
            error: 'Select a Google Drive folder before mounting.',
        });
        return getMountState();
    }
    const creds = (0, auth_1.getOAuthCredentials)();
    if (!creds) {
        setState({
            status: 'error',
            error: 'Connect Google Drive first.',
        });
        return getMountState();
    }
    const letter = findFreeDriveLetter();
    if (!letter) {
        setState({ status: 'error', error: 'No free drive letter found (K:–Z:).' });
        return getMountState();
    }
    setState({ status: 'mounting', driveLetter: letter, error: undefined, winfspInstalled: true });
    try {
        const accessToken = await (0, auth_1.getValidAccessToken)();
        const tokens = (0, auth_1.loadTokens)();
        const rcloneToken = JSON.stringify({
            access_token: accessToken,
            token_type: 'Bearer',
            refresh_token: tokens?.refresh_token ?? '',
            expiry: new Date(tokens?.expiry_date ?? Date.now() + 3600_000).toISOString(),
        });
        const cacheLimitGb = getCacheLimitGb();
        const bin = getRcloneBinary();
        const args = [
            'mount',
            'drivecut:',
            letter,
            '--config',
            'NUL',
            '--read-only',
            '--vfs-cache-mode',
            'full',
            '--vfs-cache-max-size',
            `${cacheLimitGb}G`,
            '--vfs-read-chunk-size',
            '32M',
            '--dir-cache-time',
            '5m',
        ];
        const proc = (0, node_child_process_1.spawn)(bin, args, { windowsHide: true, env: {
                ...process.env,
                RCLONE_CONFIG_DRIVECUT_TYPE: 'drive',
                RCLONE_CONFIG_DRIVECUT_CLIENT_ID: creds.clientId,
                RCLONE_CONFIG_DRIVECUT_CLIENT_SECRET: creds.clientSecret,
                RCLONE_CONFIG_DRIVECUT_SCOPE: 'drive.readonly',
                RCLONE_CONFIG_DRIVECUT_ROOT_FOLDER_ID: folder.id,
                RCLONE_CONFIG_DRIVECUT_TOKEN: rcloneToken,
            } });
        mountedFolderId = folder.id;
        mountProcess = proc;
        let stderrBuf = '';
        proc.stderr?.on('data', (chunk) => {
            stderrBuf += chunk.toString();
        });
        proc.on('error', (err) => {
            if (mountProcess !== proc)
                return;
            mountProcess = null;
            setState({
                status: 'error',
                driveLetter: null,
                error: `Failed to start rclone: ${err.message}`,
            });
        });
        proc.on('exit', (code) => {
            if (mountProcess !== proc)
                return;
            mountProcess = null;
            if (currentState.status !== 'unmounted') {
                setState({
                    status: code === 0 ? 'unmounted' : 'error',
                    driveLetter: null,
                    error: code === 0 ? undefined : stderrBuf.trim().slice(0, 240) || `rclone exited (${code})`,
                });
            }
        });
        // Wait briefly for the virtual drive letter to appear
        const deadline = Date.now() + 8000;
        while (Date.now() < deadline) {
            if (mountProcess !== proc)
                break;
            if (node_fs_1.default.existsSync(`${letter}\\`)) {
                setState({ status: 'mounted', driveLetter: letter, error: undefined });
                return getMountState();
            }
            await new Promise((r) => setTimeout(r, 300));
        }
        if (mountProcess === proc) {
            stopMount();
            setState({ status: 'error', error: 'Drive did not appear. Check WinFsp and retry Mount Drive.' });
        }
        return getMountState();
    }
    catch (err) {
        setState({
            status: 'error',
            driveLetter: null,
            error: err instanceof Error ? err.message : 'Failed to mount Google Drive.',
        });
        return getMountState();
    }
}
function stopMount() {
    setState({ status: 'unmounted', driveLetter: null, error: undefined });
    if (mountProcess) {
        try {
            mountProcess.kill();
        }
        catch {
            // Ignore kill error on exit
        }
        mountProcess = null;
    }
    return getMountState();
}
function getMountedFilePath(fileName) {
    if (currentState.status !== 'mounted' || !currentState.driveLetter)
        return null;
    if (mountedFolderId !== (0, drive_1.getSelectedFolder)()?.id) {
        throw new Error('The selected folder changed. Unmount and mount Drive again.');
    }
    return `${currentState.driveLetter}\\${fileName}`;
}
