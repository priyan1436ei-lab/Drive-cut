"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.localClip = localClip;
exports.cancelClip = cancelClip;
exports.prepareClip = prepareClip;
const electron_1 = require("electron");
const node_fs_1 = __importDefault(require("node:fs"));
const node_path_1 = __importDefault(require("node:path"));
const node_stream_1 = require("node:stream");
const promises_1 = require("node:stream/promises");
const stream_1 = require("./stream");
const ready = new Map();
const pending = new Map();
const key = (v) => JSON.stringify([v.id, v.name, v.size, v.modifiedTime]);
function localClip(v) {
    const file = ready.get(key(v));
    if (file && node_fs_1.default.existsSync(file))
        return file;
    return undefined;
}
function cancelClip(id) {
    pending.get(id)?.abort();
}
async function prepareClip(sender, v) {
    const base = { fileId: v.id, name: v.name };
    let loaded = 0;
    const send = (state, error) => {
        if (!sender.isDestroyed())
            sender.send('cache:progress', {
                ...base, loaded, total: v.size, state, error,
                percent: state === 'ready' ? 100 : Math.min(99, Math.floor(100 * loaded / (v.size || 1)))
            });
    };
    if (localClip(v)) {
        loaded = v.size;
        send('ready');
        return { ...base, ok: true, cached: true };
    }
    if (pending.has(v.id))
        return { ...base, ok: false, cached: false, error: 'Already preparing' };
    const controller = new AbortController();
    pending.set(v.id, controller);
    let dir;
    try {
        if (!/^[\w-]+$/.test(v.id) || !/\.(mp4|mov|avi|mkv|webm|m4v|mpg|mpeg|mts|m2ts|wmv|flv|3gp|mxf)$/i.test(v.name)) {
            throw new Error('Use Mount Drive for this file type.');
        }
        send('preparing');
        const root = node_path_1.default.join(electron_1.app.getPath('downloads'), 'DriveCut');
        await node_fs_1.default.promises.mkdir(root, { recursive: true });
        dir = await node_fs_1.default.promises.mkdtemp(node_path_1.default.join(root, 'clip-'));
        const filename = v.name.replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').replace(/^(con|prn|aux|nul|com\d|lpt\d)\./i, '_$&');
        const dest = node_path_1.default.join(dir, filename);
        const temp = node_path_1.default.join(dir, 'download.part');
        const response = await fetch(await (0, stream_1.getStreamUrl)(v.id), { signal: controller.signal });
        if (!response.ok || !response.body)
            throw new Error('Drive download failed (' + response.status + '). Retry or use Mount Drive.');
        const input = node_stream_1.Readable.fromWeb(response.body);
        let last = 0;
        input.on('data', chunk => {
            loaded += chunk.length;
            if (Date.now() - last > 200) {
                last = Date.now();
                send('preparing');
            }
        });
        await (0, promises_1.pipeline)(input, node_fs_1.default.createWriteStream(temp, { flags: 'wx' }), { signal: controller.signal });
        if (!loaded || (v.size && loaded !== v.size))
            throw new Error('Incomplete video. Retry the download.');
        controller.signal.throwIfAborted();
        await node_fs_1.default.promises.rename(temp, dest);
        ready.set(key(v), dest);
        send('ready');
        return { ...base, ok: true, cached: false, filePath: dest };
    }
    catch (err) {
        if (dir)
            await node_fs_1.default.promises.rm(dir, { recursive: true, force: true }).catch(() => { });
        const error = controller.signal.aborted ? 'Download cancelled' : err instanceof Error ? err.message : 'Download failed';
        send(controller.signal.aborted ? 'cancelled' : 'error', error);
        return { ...base, ok: false, cached: false, error };
    }
    finally {
        pending.delete(v.id);
    }
}
