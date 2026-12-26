<div align="center">
  <img src="docs/assets/logo.svg" alt="DriveCut Logo" width="110" height="110" />
  <h1>DriveCut</h1>
  <p><strong>Cloud Video Studio for Windows</strong></p>

  <!-- Animated Typing Banner -->
  <a href="https://git.io/typing-svg">
    <img src="https://readme-typing-svg.demolab.com?font=Inter&weight=600&size=18&duration=3000&pause=1000&color=5EEAD4&center=true&vCenter=true&width=680&lines=Browse+Google+Drive+videos+with+instant+thumbnails;Stream+and+seek+live+without+downloading+the+whole+library;Drag+clips+straight+into+CapCut+Desktop+via+rclone+%2B+WinFsp" alt="Typing SVG" />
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

## Overview

**DriveCut** is a Windows desktop application built for video editors who keep their footage in Google Drive. Instead of syncing or downloading an entire cloud library, DriveCut lets you browse folders with thumbnails, stream and seek videos live inside the app, and drag clips straight into **CapCut Desktop** via an `rclone` + **WinFsp** virtual drive.

---

## Demo & Screenshots

### Walkthrough Video
- **Full App Demo Recording**: [Watch Demo Video on Google Drive](https://drive.google.com/file/d/1ehJRWcqoANYLMbdebUxYCMqvHGVyuOwC/view?usp=drivesdk)
  - Demonstrates folder selection (`Demo clips`), loading video thumbnails, opening the **Preview Stage** player, live download progress for offline editing, switching to **CapCut**, and inspecting **Settings**.

### UI Previews

| Folder Picker (Loading) | Folder Picker (Selection) |
| :---: | :---: |
| ![Folder Loading](docs/assets/folder-loading.jpg) | ![Folder Picker](docs/assets/folder-picker.jpg) |

| Settings & Virtual Drive Cache |
| :---: |
| ![Settings](docs/assets/settings.jpg) |

---

## Key Features

- **Google OAuth (Desktop Loopback + PKCE)**:
  - Uses `drive.readonly` scope with tokens encrypted locally via Electron `safeStorage`.
- **Lazy-Loaded Folder Picker**:
  - Browse your Google Drive directory tree and remember your selected folder across sessions.
- **Video Library**:
  - Displays thumbnails, file size, duration, and modified date with search, sorting, `pageToken` pagination, and refresh.
- **Live Range-Streaming Player (`Preview Stage`)**:
  - Local `127.0.0.1` HTTP server with random port & secret token supporting `206 Partial Content` range piping.
  - Includes autoplay, buffered seek bar, Next/Previous navigation, codec fallback, and keyboard shortcuts.
- **Virtual Drive Mount (`rclone` + `WinFsp`)**:
  - Free drive letter selection, live mount status pill, configurable VFS cache limit (GB), and clean unmount on quit.
- **Native Drag to CapCut**:
  - Uses `webContents.startDrag` for direct drag-and-drop into CapCut Desktop, plus a **Show in Explorer** fallback.
- **Make Available Offline**:
  - Download clips locally with a real-time progress bar and cache limit warnings.

---

## Keyboard Shortcuts (Player)

| Key | Action |
| :--- | :--- |
| `Space` | Play / Pause |
| `←` / `→` | Seek Backward / Forward (10s) |
| `F` | Toggle Fullscreen |

---

## Tech Stack

- **Desktop Runtime**: Electron `33.4.11`
- **Frontend**: React `18.3.1`, TypeScript `5.7.2`, Vite `6.0.5`, Tailwind CSS `3.4.17`, Lucide React
- **Virtual Filesystem**: `rclone` + `WinFsp`
- **Packaging**: `electron-builder` (NSIS Windows installer)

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
5. On Windows, click **Connect Google Drive** and select the matching Google Desktop client JSON or `.env`. DriveCut encrypts the secret for your Windows user.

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
