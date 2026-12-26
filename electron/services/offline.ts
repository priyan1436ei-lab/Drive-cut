import fs from 'node:fs';
import { getMountedFilePath } from './mount';

export interface OfflineProgress {
  fileName: string;
  loaded: number;
  total: number;
  percent: number;
  status: 'caching' | 'cached' | 'error';
  error?: string;
}

const activeStreams = new Map<string, fs.ReadStream>();

export function startOfflineCache(
  fileName: string,
  expectedSize: number,
  onProgress: (progress: OfflineProgress) => void
): Promise<OfflineProgress> {
  const filePath = getMountedFilePath(fileName);
  if (!filePath) {
    const err: OfflineProgress = {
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

  if (!fs.existsSync(filePath)) {
    const err: OfflineProgress = {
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
      return fs.statSync(filePath).size;
    } catch {
      return expectedSize;
    }
  })();
  const total = statSize || expectedSize;

  return new Promise<OfflineProgress>((resolve) => {
    let loaded = 0;
    let lastEmit = 0;
    const stream = fs.createReadStream(filePath, { highWaterMark: 1024 * 1024 });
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
      const done: OfflineProgress = {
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
      const failed: OfflineProgress = {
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

export function cancelOfflineCache(fileName: string): void {
  const existing = activeStreams.get(fileName);
  if (existing) {
    existing.destroy();
    activeStreams.delete(fileName);
  }
}
