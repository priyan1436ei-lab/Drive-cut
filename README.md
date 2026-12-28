<div align="center">
  <img src="docs/assets/logo.png" alt="DriveCut Logo" width="140" height="140" />
  <h1>DriveCut</h1>
  <p><strong>Cloud Video Studio for Windows</strong></p>

  <!-- Animated Typing Banner -->
  <a href="https://git.io/typing-svg">
    <img src="https://readme-typing-svg.demolab.com?font=Inter&weight=600&size=18&duration=3000&pause=1000&color=5EEAD4&center=true&vCenter=true&width=720&lines=Browse+Google+Drive+videos+with+instant+thumbnails;Stream+and+seek+live+without+downloading+the+whole+library;Drag+clips+straight+into+CapCut+Desktop+via+rclone+%2B+WinFsp;Liquid+Glass+UI+built+with+Electron%2C+React%2C+and+TypeScript" alt="Typing SVG" />
  </a>

  <p>
    <img src="https://img.shields.io/badge/Version-0.2.1-2dd4bf?style=for-the-badge" alt="Version" />
    <img src="https://img.shields.io/badge/Platform-Windows%20(win32)-0078D6?style=for-the-badge&logo=windows&logoColor=white" alt="Platform" />
    <img src="https://img.shields.io/badge/Electron-33.4.11-47848F?style=for-the-badge&logo=electron&logoColor=white" alt="Electron" />
    <img src="https://img.shields.io/badge/React-18.3.1-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React" />
    <img src="https://img.shields.io/badge/TypeScript-5.7.2-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-3.4.17-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  </p>
</div>

---

## Table of Contents
- [Overview](#overview)
- [Demo & Screenshots](#demo--screenshots)
- [Key Features](#key-features)
- [Architecture & Project Structure](#architecture--project-structure)
- [Security Model](#security-model)
- [Keyboard Shortcuts](#keyboard-shortcuts)
- [Setup Guide](#setup-guide)
- [Run & Build](#run--build)

---

## Overview

**DriveCut** is a Windows desktop application built for video editors who store their raw footage in **Google Drive**. Instead of syncing or downloading an entire multi-gigabyte cloud library, DriveCut lets you:

1. **Browse** your Google Drive folders with instant video thumbnails, durations, file sizes, and modified dates.
2. **Stream & Seek** any clip live inside the built-in **Preview Stage** using HTTP `206 Partial Content` range requests—no full download required.
3. **Drag & Drop** clips directly into **CapCut Desktop** (or any NLE) via an `rclone` + **WinFsp** virtual drive or local offline cache.

---

## Demo & Screenshots

### Walkthrough Video
- **Full App Demo Recording**: [Watch Demo Video on Google Drive](https://drive.google.com/file/d/1ehJRWcqoANYLMbdebUxYCMqvHGVyuOwC/view?usp=drivesdk)
  - Demonstrates selecting a Drive folder (`Demo clips`), loading video thumbnails, opening the **Preview Stage** player, tracking live download progress for offline editing, switching to **CapCut Desktop**, and configuring **Settings**.

### UI Previews

| Folder Picker (Loading) | Folder Picker (Selection) |
| :---: | :---: |
| ![Folder Loading](docs/assets/folder-loading.jpg) | ![Folder Picker](docs/assets/folder-picker.jpg) |

| Settings & Virtual Drive Cache |
| :---: |
| ![Settings](docs/assets/settings.jpg) |

---

## Key Features

### 1. Google OAuth (Desktop Loopback + PKCE)
- Authenticates with `drive.readonly` scope using a local loopback redirect and PKCE.
- OAuth tokens and client credentials are encrypted locally using Electron's `safeStorage` (`google-client.enc`).

### 2. Lazy-Loaded Folder Picker
- Dynamically loads your Google Drive folder hierarchy (`FolderPicker.tsx`) and remembers your last selected folder across sessions.

### 3. Video Library (`LibraryPage.tsx` & `VideoCard.tsx`)
- Displays video thumbnails, file size, duration, and modified date.
- Supports instant search, sorting (e.g., Newest), `pageToken` pagination, and manual refresh.

### 4. Live Range-Streaming Player (`PlayerPanel.tsx` & `stream.ts`)
- Runs a local `127.0.0.1` HTTP server on a random port with a per-session secret token.
- Pipes `206 Partial Content` byte-range requests directly from Google Drive for instant seeking.
- Includes autoplay, buffered seek bar, Next/Previous clip navigation, fullscreen toggle, and codec fallback handling.

### 5. Virtual Drive Mount (`mount.ts`)
- Integrates `rclone` + **WinFsp** to mount your Google Drive as a Windows drive letter.
- Provides free drive letter selection, a live mount status pill in the top bar (`TopBar.tsx`), configurable VFS cache size (GB), and clean unmount on app quit.

### 6. Native Drag to CapCut (`drag.ts` & `prepare.ts`)
- Uses Electron's `webContents.startDrag` for native drag-and-drop into **CapCut Desktop**, plus a **Show in Explorer** fallback.

### 7. Make Available Offline (`offline.ts`)
- Downloads clips locally with a real-time percentage progress bar, cancellation support, and VFS cache limit warnings.

---

## Architecture & Project Structure

```text
driveproject/
├── electron/
│   ├── main.ts                 # Electron main process, window lifecycle, IPC handlers
│   ├── preload.ts              # Context-isolated preload bridge (window.electronAPI)
│   └── services/
│       ├── auth.ts             # Google OAuth (Loopback + PKCE) & safeStorage encryption
│       ├── drive.ts            # Google Drive API v3 client (folders, files, metadata)
│       ├── stream.ts           # Local 127.0.0.1 HTTP 206 range-streaming server
│       ├── mount.ts            # rclone + WinFsp virtual drive mount/unmount manager
│       ├── offline.ts          # Offline download queue, progress tracking & cache
│       ├── prepare.ts          # Clip preparation for editing/dragging
│       ├── drag.ts             # Native OS drag-and-drop (webContents.startDrag)
│       └── paths.ts            # AppData, cache, and resource path helpers
├── src/
│   ├── App.tsx                 # Root layout (Sidebar, TopBar, page routing)
│   ├── main.tsx                # React entry point
│   ├── index.css               # Tailwind CSS & Liquid Glass styling
│   ├── pages/
│   │   ├── LibraryPage.tsx     # Video library grid, search, sort, folder picker
│   │   └── SettingsPage.tsx    # OAuth status, VFS cache limit, WinFsp status, App Info
│   ├── components/
│   │   ├── Sidebar.tsx         # Navigation sidebar (Library, Settings)
│   │   ├── TopBar.tsx          # Search bar, mount status pill, sidebar toggle
│   │   ├── FolderPicker.tsx    # Lazy-loaded Google Drive folder tree modal
│   │   ├── VideoCard.tsx       # Clip card with thumbnail, duration, size, drag/offline
│   │   └── PlayerPanel.tsx     # Preview Stage video player & controls
│   └── types/                  # Shared TypeScript interfaces
├── docs/assets/                # README logo and UI screenshots
├── package.json                # Dependencies, scripts, and electron-builder config
└── vite.config.ts              # Vite + vite-plugin-electron configuration
```

---

## Security Model

- **Read-Only Drive Scope**: Requests only `drive.readonly` so DriveCut never modifies or deletes your cloud files.
- **Encrypted Token Storage**: OAuth tokens and client secrets are encrypted at rest via Windows DPAPI / Electron `safeStorage`.
- **Authenticated Local Streaming**: The local HTTP range server binds strictly to `127.0.0.1` on an ephemeral port and validates a per-session secret token.

---

## Keyboard Shortcuts

| Key | Action |
| :--- | :--- |
| `Space` | Play / Pause |
| `←` / `→` | Seek Backward / Forward |
| `F` | Toggle Fullscreen |

---

## Setup Guide

### 1. Google Cloud Project & OAuth Credentials
1. Create a project in [Google Cloud Console](https://console.cloud.google.com/projectcreate).
2. Enable **Google Drive API** in the [API Library](https://console.cloud.google.com/apis/library/drive.googleapis.com).
3. Configure the **OAuth consent screen / Branding**:
   - Choose **External** user type.
   - Add your email as a **Test user** while in **Testing** status *(Note: in Testing status, refresh tokens expire after **7 days** — click "Reconnect Google Drive" when prompted)*.
   - Or publish to **In production** once your app domain & privacy policy are configured.
4. Go to **Credentials → Create Credentials → OAuth client ID** and select **Desktop app**.
5. On Windows, click **Connect Google Drive** and select the matching Google Desktop client JSON or `.env`. DriveCut encrypts the secret for this Windows user. Keep the original file private.

For local development, copy the **Client ID** and **Client Secret** into a `.env` file at the project root (see `.env.example`):

```env
GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-client-secret
```

> `.env` is listed in `.gitignore` — **never commit it**.

### 2. Install WinFsp & rclone
- **WinFsp** (required for virtual drive mounting): download and install from [https://winfsp.dev/rel/](https://winfsp.dev/rel/).
- **rclone**: install via `winget install Rclone.Rclone`, or place `rclone.exe` inside `resources/rclone.exe` before building the installer.

---

## Run & Build

### Development / Local Start
```cmd
npm install
npm start
```

### Build Windows Installer (`.exe`)
```cmd
npm install --save-dev electron-builder
npm run dist:win
```
The NSIS installer will be generated inside `release/`.
"# Drive-cut" 
