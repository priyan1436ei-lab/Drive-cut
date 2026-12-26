import { app } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import { getValidAccessToken } from './auth';

export interface DriveFolder {
  id: string;
  name: string;
}

export interface DriveVideo {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  durationMillis: number | null;
  thumbnailLink: string | null;
  modifiedTime: string;
  webViewLink: string | null;
}

export interface ListVideosOptions {
  search?: string;
  sort?: 'modifiedTime desc' | 'name' | 'size';
  pageToken?: string;
}

export interface ListVideosResult {
  videos: DriveVideo[];
  nextPageToken: string | null;
}

const DRIVE_FILES_URL = 'https://www.googleapis.com/drive/v3/files';

function getSettingsPath(): string {
  return path.join(app.getPath('userData'), 'settings.json');
}

function readSettings(): { selectedFolder?: DriveFolder } {
  const p = getSettingsPath();
  if (!fs.existsSync(p)) return {};
  try {
    return JSON.parse(fs.readFileSync(p, 'utf-8')) as { selectedFolder?: DriveFolder };
  } catch {
    return {};
  }
}

export function getSelectedFolder(): DriveFolder | null {
  return readSettings().selectedFolder ?? null;
}

export function saveSelectedFolder(folder: DriveFolder): DriveFolder {
  const current = readSettings();
  const next = { ...current, selectedFolder: folder };
  fs.writeFileSync(getSettingsPath(), JSON.stringify(next, null, 2), 'utf-8');
  return folder;
}

export async function listFolders(parentId = 'root'): Promise<DriveFolder[]> {
  const accessToken = await getValidAccessToken();
  const safeParent = parentId.replace(/'/g, "\\'");
  const q = `mimeType = 'application/vnd.google-apps.folder' and trashed = false and '${safeParent}' in parents`;

  const params = new URLSearchParams({
    q,
    fields: 'files(id, name)',
    orderBy: 'name',
    pageSize: '100',
  });

  const res = await fetch(`${DRIVE_FILES_URL}?${params.toString()}`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  const data = (await res.json()) as {
    files?: { id: string; name: string }[];
    error?: { message?: string };
  };

  if (!res.ok) {
    throw new Error(data.error?.message ?? `Drive API error (${res.status})`);
  }

  return data.files ?? [];
}

export async function listVideos(
  folderId: string,
  options: ListVideosOptions = {}
): Promise<ListVideosResult> {
  const accessToken = await getValidAccessToken();
  const safeFolder = folderId.replace(/'/g, "\\'");
  const parts = [
    `mimeType contains 'video/'`,
    `trashed = false`,
    `'${safeFolder}' in parents`,
  ];

  if (options.search && options.search.trim()) {
    const safeSearch = options.search.trim().replace(/'/g, "\\'");
    parts.push(`name contains '${safeSearch}'`);
  }

  const orderBy =
    options.sort === 'name'
      ? 'name'
      : options.sort === 'size'
        ? 'quotaBytesUsed desc'
        : 'modifiedTime desc';

  const params = new URLSearchParams({
    q: parts.join(' and '),
    fields:
      'nextPageToken, files(id, name, mimeType, size, thumbnailLink, modifiedTime, webViewLink, videoMediaMetadata(durationMillis))',
    orderBy,
    pageSize: '24',
  });

  if (options.pageToken) {
    params.set('pageToken', options.pageToken);
  }

  const res = await fetch(`${DRIVE_FILES_URL}?${params.toString()}`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  const data = (await res.json()) as {
    nextPageToken?: string;
    files?: Array<{
      id: string;
      name: string;
      mimeType: string;
      size?: string;
      thumbnailLink?: string;
      modifiedTime: string;
      webViewLink?: string;
      videoMediaMetadata?: { durationMillis?: string };
    }>;
    error?: { message?: string };
  };

  if (!res.ok) {
    throw new Error(data.error?.message ?? `Drive API error (${res.status})`);
  }

  const videos: DriveVideo[] = (data.files ?? []).map((f) => ({
    id: f.id,
    name: f.name,
    mimeType: f.mimeType,
    size: Number(f.size ?? 0),
    durationMillis: f.videoMediaMetadata?.durationMillis
      ? Number(f.videoMediaMetadata.durationMillis)
      : null,
    thumbnailLink: f.thumbnailLink ?? null,
    modifiedTime: f.modifiedTime,
    webViewLink: f.webViewLink ?? null,
  }));

  return {
    videos,
    nextPageToken: data.nextPageToken ?? null,
  };
}
