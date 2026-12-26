# DriveCut

A Windows desktop app for video editors. Videos stay in Google Drive: browse them with thumbnails, stream and seek inside the app without a full download, and drag them straight into **CapCut desktop** via an `rclone` virtual drive.

## Features
- **Google OAuth (Desktop Loopback + PKCE)** with `drive.readonly` scope and `safeStorage` encrypted tokens
- **Lazy-loaded Folder Picker** that remembers your selected Drive folder
- **Video Library** with thumbnails, size, duration, modified date, search, sort, `pageToken` pagination, and refresh
- **Live Range-Streaming Player** (`127.0.0.1` HTTP server, random port & secret token, `206 Partial Content` piping) with autoplay, buffered seek bar, keyboard shortcuts (`Space`, `←/→`, `F`), Next/Previous, and codec fallback
- **Virtual Drive Mount** (`rclone` + WinFsp) with free drive letter selection, live status pill, and clean unmount on quit
- **Native Drag to CapCut** (`webContents.startDrag`) + **Show in Explorer** fallback
- **Make Available Offline** with real progress bar and cache limit warning
- **Editable Settings** (VFS cache limit in GB + Disconnect Google Drive)

## Setup Guide

### 1. Google Cloud Project & OAuth Credentials
1. Create a project in [Google Cloud Console](https://console.cloud.google.com/projectcreate).
2. Enable **Google Drive API** at [API Library](https://console.cloud.google.com/apis/library/drive.googleapis.com).
3. Configure the **OAuth consent screen / Branding**:
   - Choose **External** user type.
   - Add your email as a **Test user** while in **Testing** status *(Note: in Testing status, refresh tokens expire after **7 days** — click "Reconnect Google Drive" when prompted).*
   - Or publish to **In production** once your app domain & privacy policy are configured.
4. Go to **Credentials → Create Credentials → OAuth client ID** and select **Desktop app**.
5. On Windows click **Connect Google Drive** and select the matching Google Desktop client JSON or `.env`. DriveCut encrypts the secret for this Windows user. Keep the original file private. To replace it, quit DriveCut and remove `google-client.enc` in the app user data folder, then reconnect. Older releases may have left `rclone.conf` there. Remove that old file after unmounting.

For local development copy the **Client ID** and **Client Secret** into a `.env` file at the project root (see `.env.example`):
   ```env
   GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
   GOOGLE_CLIENT_SECRET=your-client-secret
   ```
   `.env` is already listed in `.gitignore` — **never commit it**.

### 2. Install WinFsp & rclone
- **WinFsp** (required for virtual drive mounting): download and install from [https://winfsp.dev/rel/](https://winfsp.dev/rel/).
- **rclone**: install via `winget install Rclone.Rclone`, or place `rclone.exe` inside `resources/rclone.exe` before building the installer.

## Run & Build

```cmd
npm install
npm start
```

### Build Windows Installer (`.exe`)
```cmd
npm install --save-dev electron-builder
npm run dist:win
```
The installer will be generated inside `release/`.
