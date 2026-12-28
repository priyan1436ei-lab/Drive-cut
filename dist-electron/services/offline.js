"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.startOfflineCache = startOfflineCache;
exports.cancelOfflineCache = cancelOfflineCache;
const node_fs_1 = __importDefault(require("node:fs"));
const mount_1 = require("./mount");
const activeStreams = new Map();
function startOfflineCache(fileName, expectedSize, onProgress) {
    const filePath = (0, mount_1.getMountedFilePath)(fileName);
    if (!filePath) {
        const err = {
            fileName,
            loaded: 0,
            total: expectedSize,
            percent: 0,
            status: 'error',
            error: 'Virtual drive is not mounted yet. Click Mount Drive first.',
        };
        onProgress(err);
        return Promise.resolve(err);
    }
    if (!node_fs_1.default.existsSync(filePath)) {
        const err = {
            fileName,
            loaded: 0,
            total: expectedSize,
            percent: 0,
            status: 'error',
            error: `File not found on virtual drive: ${filePath}`,
        };
        onProgress(err);
        return Promise.resolve(err);
    }
    // Cancel any existing stream for the same file
    cancelOfflineCache(fileName);
    const statSize = (() => {
        try {
            return node_fs_1.default.statSync(filePath).size;
        }
        catch {
            return expectedSize;
        }
    })();
    const total = statSize || expectedSize;
    return new Promise((resolve) => {
        let loaded = 0;
        let lastEmit = 0;
        const stream = node_fs_1.default.createReadStream(filePath, { highWaterMark: 1024 * 1024 });
        activeStreams.set(fileName, stream);
        stream.on('data', (chunk) => {
            loaded += chunk.length;
            const now = Date.now();
            if (now - lastEmit > 150 || loaded >= total) {
                lastEmit = now;
                onProgress({
                    fileName,
                    loaded,
                    total,
                    percent: total > 0 ? Math.min(100, Math.round((loaded / total) * 100)) : 0,
                    status: 'caching',
                });
            }
        });
        stream.on('end', () => {
            activeStreams.delete(fileName);
            const done = {
                fileName,
                loaded,
                total,
                percent: 100,
                status: 'cached',
            };
            onProgress(done);
            resolve(done);
        });
        stream.on('error', (err) => {
            activeStreams.delete(fileName);
            const failed = {
                fileName,
                loaded,
                total,
                percent: total > 0 ? Math.round((loaded / total) * 100) : 0,
                status: 'error',
                error: err.message,
            };
            onProgress(failed);
            resolve(failed);
        });
    });
}
function cancelOfflineCache(fileName) {
    const existing = activeStreams.get(fileName);
    if (existing) {
        existing.destroy();
        activeStreams.delete(fileName);
    }
}
