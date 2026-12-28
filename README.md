# DriveCut

**Cloud Video Studio for Windows** — Browse, preview, and drag-and-drop Google Drive videos directly into **CapCut** without downloading your entire cloud library.

[![DriveCut Windows installer](https://github.com/priyan1436ei-lab/Drive-cut/actions/workflows/installer.yml/badge.svg)](https://github.com/priyan1436ei-lab/Drive-cut/actions/workflows/installer.yml)
[![DriveCut Windows checks](https://github.com/priyan1436ei-lab/Drive-cut/actions/workflows/windows-tests.yml/badge.svg)](https://github.com/priyan1436ei-lab/Drive-cut/actions/workflows/windows-tests.yml)

---

## Overview

Video editors working with large Google Drive libraries often waste gigabytes of local storage and hours of waiting just to preview or import a few clips into CapCut. **DriveCut** solves this by mounting your Google Drive as a virtual Windows drive (`Z:`) via `rclone`, presenting your clips in a modern **Liquid Glass** desktop UI, and letting you preview and drag-and-drop clips straight into CapCut.

---

## Screenshots & Demo

### Video Library & Preview Stage
![DriveCut Video Library and Preview Stage](docs/media/screenshot-1.jpg)

### Drag-and-Drop to CapCut & Virtual Mount (`Z:`)
![DriveCut Virtual Mount and Drag to CapCut](docs/media/screenshot-2.jpg)

### Demo Video
https://github.com/priyan1436ei-lab/Drive-cut/raw/main/docs/media/demo.mp4

---

## Key Features

- **Google Drive OAuth + PKCE**: Secure loopback authentication; tokens are encrypted locally using Windows DPAPI (`safeStorage`) and never exposed to the renderer UI.
- **Virtual Drive Mount (`Z:`)**: Automatically mounts your Google Drive using bundled `rclone.exe` so CapCut and Windows Explorer can access clips on demand.
- **Liquid Glass Video Library**: Fast search, sorting (`Newest`, etc.), folder switching, and instant refresh.
- **Built-in Preview Stage**: Play/pause (`Space`), seek (`←`/`→` ±5s), volume control, and fullscreen (`F`) before importing.
- **Drag to CapCut**: Drag any clip card directly into CapCut's timeline or media bin, or click **Download for editing** / **Show in Explorer**.
- **Clean Windows Installer**: NSIS installer (`DriveCut Setup`) that automatically closes any running `DriveCut.exe` or `rclone.exe` processes before updating.

---

## Tech Stack

- **Desktop Shell**: Electron 33, TypeScript
- **Frontend**: React 18, Tailwind CSS, Lucide Icons, Vite
- **Cloud Mount**: `rclone` (v1.70.3 bundled for Windows x64)
- **Packaging & CI**: `electron-builder` (NSIS), GitHub Actions

---

## Local Development

### Prerequisites
- Node.js 22+
- Windows 10/11 (for virtual drive mount & NSIS packaging)

### Setup
1. Clone the repository:
   ```bash
   git clone https://github.com/priyan1436ei-lab/Drive-cut.git
   cd Drive-cut
   ```
2. Install dependencies:
   ```bash
   npm ci
   ```
3. Create `.env` from `.env.example` and add your Google Desktop OAuth credentials:
   ```env
   GOOGLE_CLIENT_ID=your_client_id
   GOOGLE_CLIENT_SECRET=your_client_secret
   ```
4. Run in development mode:
   ```bash
   npm run dev
   ```

---

## Building the Windows `.exe`

### Local Build
```bash
npm run dist:win
```
The NSIS installer will be generated in `release/DriveCut Setup <version>.exe`.

### GitHub Actions Build
Pushing to `main` (or triggering **DriveCut Windows installer** manually from the **Actions** tab) builds `DriveCut-Setup-x64.exe` with `rclone.exe` bundled and uploads it as the `DriveCut-x64` artifact.

---

## License

MIT
