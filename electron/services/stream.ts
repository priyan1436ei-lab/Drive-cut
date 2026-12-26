import crypto from 'node:crypto';
import http from 'node:http';
import { Readable } from 'node:stream';
import { getValidAccessToken } from './auth';

let server: http.Server | null = null;
let serverPort = 0;
const streamSecret = crypto.randomBytes(24).toString('hex');

export async function ensureStreamServer(): Promise<number> {
  if (server && serverPort > 0) return serverPort;

  return new Promise<number>((resolve, reject) => {
    server = http.createServer(async (req, res) => {
      const reqUrl = new URL(req.url ?? '/', 'http://127.0.0.1');
      const token = reqUrl.searchParams.get('token');

      if (!token || token !== streamSecret) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }

      const match = reqUrl.pathname.match(/^\/stream\/([^/]+)$/);
      if (!match || req.method !== 'GET') {
        res.writeHead(404);
        res.end('Not Found');
        return;
      }

      const fileId = decodeURIComponent(match[1]);
      const abortController = new AbortController();

      req.on('close', () => {
        abortController.abort();
      });

      try {
        const accessToken = await getValidAccessToken();
        const headers: Record<string, string> = {
          Authorization: `Bearer ${accessToken}`,
        };

        if (req.headers.range) {
          headers.Range = req.headers.range;
        }

        const driveUrl = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
          fileId
        )}?alt=media`;

        const driveRes = await fetch(driveUrl, {
          headers,
          signal: abortController.signal,
        });

        if (!driveRes.ok || !driveRes.body) {
          res.writeHead(driveRes.status || 502);
          res.end(`Drive stream error (${driveRes.status})`);
          return;
        }

        const responseHeaders: Record<string, string> = {
          'Accept-Ranges': 'bytes',
          'Cache-Control': 'no-store',
        };

        const contentType = driveRes.headers.get('content-type');
        if (contentType) responseHeaders['Content-Type'] = contentType;

        const contentLength = driveRes.headers.get('content-length');
        if (contentLength) responseHeaders['Content-Length'] = contentLength;

        const contentRange = driveRes.headers.get('content-range');
        if (contentRange) responseHeaders['Content-Range'] = contentRange;

        res.writeHead(driveRes.status, responseHeaders);

        // Pipe web ReadableStream directly to Node HTTP response without buffering full file
        const nodeStream = Readable.fromWeb(driveRes.body as unknown as import('node:stream/web').ReadableStream);
        nodeStream.on('error', () => {
          if (!res.headersSent) {
            res.writeHead(502);
          }
          res.end();
        });
        nodeStream.pipe(res);
      } catch (err) {
        if (abortController.signal.aborted) return;
        if (!res.headersSent) {
          res.writeHead(500);
        }
        res.end(err instanceof Error ? err.message : 'Stream error');
      }
    });

    server.listen(0, '127.0.0.1', () => {
      const addr = server?.address();
      if (typeof addr === 'object' && addr) {
        serverPort = addr.port;
        resolve(serverPort);
      } else {
        reject(new Error('Failed to bind stream server port.'));
      }
    });

    server.on('error', reject);
  });
}

export async function getStreamUrl(fileId: string): Promise<string> {
  const port = await ensureStreamServer();
  return `http://127.0.0.1:${port}/stream/${encodeURIComponent(fileId)}?token=${streamSecret}`;
}

export function stopStreamServer(): void {
  if (server) {
    server.close();
    server = null;
    serverPort = 0;
  }
}
