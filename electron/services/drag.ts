import { nativeImage, shell, type WebContents } from 'electron';
import fs from 'node:fs';
import { getMountedFilePath } from './mount';

// 1x1 solid accent PNG fallback converted to non-empty NativeImage so startDrag always succeeds
const DRAG_ICON_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAAMklEQVR42u3OMQEAAAgDINc/9K3hEQc4SAkAAAAAAAAAAAAAAPBvB9f2AAAAAAD4zwA2vAABT5G4/gAAAABJRU5ErkJggg==';

export function startNativeDrag(sender: WebContents, fileName: string): { ok: boolean; error?: string } {
  const filePath = getMountedFilePath(fileName);
  if (!filePath) {
    return { ok: false, error: 'Virtual drive is not mounted yet. Click Mount Drive first.' };
  }
  if (!fs.existsSync(filePath)) {
    return { ok: false, error: `File not found on virtual drive: ${filePath}` };
  }

  const icon = nativeImage.createFromDataURL(DRAG_ICON_DATA_URL);
  sender.startDrag({
    file: filePath,
    icon,
  });

  return { ok: true };
}

export function showInExplorer(fileName: string): { ok: boolean; error?: string } {
  const filePath = getMountedFilePath(fileName);
  if (!filePath) {
    return { ok: false, error: 'Virtual drive is not mounted yet.' };
  }
  if (!fs.existsSync(filePath)) {
    return { ok: false, error: `File not found on virtual drive: ${filePath}` };
  }

  shell.showItemInFolder(filePath);
  return { ok: true };
}
