import { nativeImage, shell, type WebContents } from 'electron';
import fs from 'node:fs';
import { getMountedFilePath } from './mount';
import type { DriveVideo } from '../preload';

type Lookup = (video: DriveVideo) => string | undefined;
function resolveVideo(file: DriveVideo, lookup?: Lookup): string {
  const local = lookup?.(file);
  if (local) return local;
  const name = file?.name;
  if (typeof name !== 'string' || !name || /[\\/:\x00-\x1f]|[. ]$/.test(name)) {
    throw new Error('This video needs a valid Windows filename before it can be dragged.');
  }
  const path = getMountedFilePath(name);
  if (!path) throw new Error('Mount the selected Drive folder first.');
  if (!fs.existsSync(path)) throw new Error(`Cannot find “${name}”. Remount the selected folder and try again.`);
  return path;
}

function message(error: unknown) {
  return error instanceof Error ? error.message : 'Unable to access the mounted video.';
}

export function startNativeDrag(sender: WebContents, files: DriveVideo[], lookup?: Lookup) {
  const fileIds = Array.isArray(files) ? files.map(file => file?.id).filter(Boolean) : [];
  try {
    if (!fileIds.length || fileIds.length !== files.length) throw new Error('Select a video first.');
    const paths = files.map(file => resolveVideo(file, lookup));
    const icon = nativeImage.createFromDataURL(
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAABPklEQVRYw2NgGAUjHTCiC5jXfBVjYGCIY2BgSGJgYNCkkj3XGRgY5jEwMCw62cL9CqcDzGu+RjMwMCyhsadjTrZwL8VwAJ0sx3AEI9RyMQYGhpd0shwGxE+2cL9ignLi6Gw53E6YA5IGwAFJyA4gOrWfaOZi0JdnIlY5PqCJ7ACSwMwUDobOKHYGEV5GcrSjALK9Yq/JzLCljJMhzJKFgYV5ABwAA0VebAxHGsiPFqpEJgMD+dFCNQcwMJAXLVR1AAzAooUYwEILB/Rt+8Ww7tQf+jvg4PW/DN2bfzG8+fyfaD1Uc0D6nB8MFx/+I1kfxQ6ABfefv+TpJ9sB5AQ3PgdcZyChPiA3uNHAdQYGRDacR6wui9pv1LAcbifMAYuoYSKJYBHcAdCGYgwdLY+BNU4HT6MUyRF0bZaPglEAAFcSZKc3mz8EAAAAAElFTkSuQmCC'
    );
    sender.startDrag({ file: paths[0], files: paths, icon });
  } catch (error) {
    sender.send('drag:error', { fileIds, message: message(error) });
  }
}

export function showInExplorer(file: DriveVideo, lookup?: Lookup) {
  try {
    shell.showItemInFolder(resolveVideo(file, lookup));
    return { ok: true };
  } catch (error) {
    return { ok: false, error: message(error) };
  }
}
