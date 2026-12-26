import { app, type WebContents } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import type { DriveVideo } from '../preload';
import { getStreamUrl } from './stream';

const ready = new Map<string, string>();
const pending = new Map<string, AbortController>();
const key = (v: DriveVideo) => JSON.stringify([v.id, v.name, v.size, v.modifiedTime]);

export function localClip(v: DriveVideo) {
  const file = ready.get(key(v));
  if (file && fs.existsSync(file)) return file;
  return undefined;
}

export function cancelClip(id: string) {
  pending.get(id)?.abort();
}

export async function prepareClip(sender: WebContents, v: DriveVideo) {
  const base = { fileId: v.id, name: v.name };
  let loaded = 0;
  const send = (state: string, error?: string) => {
    if (!sender.isDestroyed()) sender.send('cache:progress', {
      ...base, loaded, total: v.size, state, error,
      percent: state === 'ready' ? 100 : Math.min(99, Math.floor(100 * loaded / (v.size || 1)))
    });
  };
  if (localClip(v)) {
    loaded = v.size;
    send('ready');
    return { ...base, ok: true, cached: true };
  }
  if (pending.has(v.id)) return { ...base, ok: false, cached: false, error: 'Already preparing' };
  const controller = new AbortController();
  pending.set(v.id, controller);
  let dir: string | undefined;
  try {
    if (!/^[\w-]+$/.test(v.id) || !/\.(mp4|mov|avi|mkv|webm|m4v|mpg|mpeg|mts|m2ts|wmv|flv|3gp|mxf)$/i.test(v.name)) {
      throw new Error('Use Mount Drive for this file type.');
    }
    send('preparing');
    const root = path.join(app.getPath('downloads'), 'DriveCut');
    await fs.promises.mkdir(root, { recursive: true });
    dir = await fs.promises.mkdtemp(path.join(root, 'clip-'));
    const filename = v.name.replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').replace(/^(con|prn|aux|nul|com\d|lpt\d)\./i, '_$&');
    const dest = path.join(dir, filename);
    const temp = path.join(dir, 'download.part');
    const response = await fetch(await getStreamUrl(v.id), { signal: controller.signal });
    if (!response.ok || !response.body) throw new Error('Drive download failed (' + response.status + '). Retry or use Mount Drive.');
    const input = Readable.fromWeb(response.body as unknown as import('node:stream/web').ReadableStream);
    let last = 0;
    input.on('data', chunk => {
      loaded += chunk.length;
      if (Date.now() - last > 200) { last = Date.now(); send('preparing'); }
    });
    await pipeline(input, fs.createWriteStream(temp, { flags: 'wx' }), { signal: controller.signal });
    if (!loaded || (v.size && loaded !== v.size)) throw new Error('Incomplete video. Retry the download.');
    controller.signal.throwIfAborted();
    await fs.promises.rename(temp, dest);
    ready.set(key(v), dest);
    send('ready');
    return { ...base, ok: true, cached: false, filePath: dest };
  } catch (err) {
    if (dir) await fs.promises.rm(dir, { recursive: true, force: true }).catch(() => {});
    const error = controller.signal.aborted ? 'Download cancelled' : err instanceof Error ? err.message : 'Download failed';
    send(controller.signal.aborted ? 'cancelled' : 'error', error);
    return { ...base, ok: false, cached: false, error };
  } finally {
    pending.delete(v.id);
  }
}
