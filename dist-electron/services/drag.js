"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.startNativeDrag = startNativeDrag;
exports.showInExplorer = showInExplorer;
const electron_1 = require("electron");
const node_fs_1 = __importDefault(require("node:fs"));
const mount_1 = require("./mount");
function resolveVideo(file, lookup) {
    const local = lookup?.(file);
    if (local)
        return local;
    const name = file?.name;
    if (typeof name !== 'string' || !name || /[\\/:\x00-\x1f]|[. ]$/.test(name)) {
        throw new Error('This video needs a valid Windows filename before it can be dragged.');
    }
    const path = (0, mount_1.getMountedFilePath)(name);
    if (!path)
        throw new Error('Mount the selected Drive folder first.');
    if (!node_fs_1.default.existsSync(path))
        throw new Error(`Cannot find “${name}”. Remount the selected folder and try again.`);
    return path;
}
function message(error) {
    return error instanceof Error ? error.message : 'Unable to access the mounted video.';
}
function startNativeDrag(sender, files, lookup) {
    const fileIds = Array.isArray(files) ? files.map(file => file?.id).filter(Boolean) : [];
    try {
        if (!fileIds.length || fileIds.length !== files.length)
            throw new Error('Select a video first.');
        const paths = files.map(file => resolveVideo(file, lookup));
        const icon = electron_1.nativeImage.createFromDataURL('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAABPklEQVRYw2NgGAUjHTCiC5jXfBVjYGCIY2BgSGJgYNCkkj3XGRgY5jEwMCw62cL9CqcDzGu+RjMwMCyhsadjTrZwL8VwAJ0sx3AEI9RyMQYGhpd0shwGxE+2cL9ignLi6Gw53E6YA5IGwAFJyA4gOrWfaOZi0JdnIlY5PqCJ7ACSwMwUDobOKHYGEV5GcrSjALK9Yq/JzLCljJMhzJKFgYV5ABwAA0VebAxHGsiPFqpEJgMD+dFCNQcwMJAXLVR1AAzAooUYwEILB/Rt+8Ww7tQf+jvg4PW/DN2bfzG8+fyfaD1Uc0D6nB8MFx/+I1kfxQ6ABfefv+TpJ9sB5AQ3PgdcZyChPiA3uNHAdQYGRDacR6wui9pv1LAcbifMAYuoYSKJYBHcAdCGYgwdLY+BNU4HT6MUyRF0bZaPglEAAFcSZKc3mz8EAAAAAElFTkSuQmCC');
        sender.startDrag({ file: paths[0], files: paths, icon });
    }
    catch (error) {
        sender.send('drag:error', { fileIds, message: message(error) });
    }
}
function showInExplorer(file, lookup) {
    try {
        electron_1.shell.showItemInFolder(resolveVideo(file, lookup));
        return { ok: true };
    }
    catch (error) {
        return { ok: false, error: message(error) };
    }
}
