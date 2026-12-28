<div align="center">

<img src="docs/media/logo.png" alt="DriveCut Logo" width="145" />

# DriveCut

### Cloud Video Studio for Windows — Stream, Preview & Drag Google Drive Clips Directly into CapCut

<p>
  <a href="https://readme-typing-svg.demolab.com">
    <img src="https://readme-typing-svg.demolab.com?font=JetBrains+Mono&weight=600&size=18&duration=2600&pause=900&color=2DD4BF&center=true&vCenter=true&multiline=false&width=760&height=42&lines=Electron+33+%E2%80%A2+React+18+%E2%80%A2+TypeScript+5.7+%E2%80%A2+Tailwind+CSS;Google+Drive+API+v3+%E2%80%A2+OAuth+2.0+PKCE+%E2%80%A2+Windows+DPAPI;rclone+v1.70.3+%E2%80%A2+WinFsp+Virtual+Drive+(Z%3A)+%E2%80%A2+VFS+Cache;HTTP+Range+Streaming+%E2%80%A2+Native+OS+Drag-and-Drop+to+CapCut" alt="DriveCut Tech Stack Typing Animation" />
  </a>
</p>

<p>
  <a href="https://github.com/priyan1436ei-lab/Drive-cut/actions/workflows/installer.yml">
    <img src="https://github.com/priyan1436ei-lab/Drive-cut/actions/workflows/installer.yml/badge.svg" alt="DriveCut Windows Installer" />
  </a>
  <a href="https://github.com/priyan1436ei-lab/Drive-cut/actions/workflows/windows-tests.yml">
    <img src="https://github.com/priyan1436ei-lab/Drive-cut/actions/workflows/windows-tests.yml/badge.svg" alt="DriveCut Windows Checks" />
  </a>
  <a href="LICENSE">
    <img src="https://img.shields.io/badge/License-MIT-2dd4bf?style=flat-square" alt="MIT License" />
  </a>
  <img src="https://img.shields.io/badge/Platform-Windows%2010%20%2F%2011%20(x64)-0078D6?style=flat-square&logo=windows&logoColor=white" alt="Windows x64" />
  <img src="https://img.shields.io/badge/Version-0.2.1-8b5cf6?style=flat-square" alt="Version 0.2.1" />
</p>

<p>
  <img src="https://img.shields.io/badge/Electron-33.4-47848F?style=for-the-badge&logo=electron&logoColor=white" alt="Electron 33" />
  <img src="https://img.shields.io/badge/React-18.3-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 18" />
  <img src="https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vite-6.0-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-3.4-0F172A?style=for-the-badge&logo=tailwind-css&logoColor=38BDF8" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Google_Drive_API-v3-4285F4?style=for-the-badge&logo=googledrive&logoColor=white" alt="Google Drive API" />
  <img src="https://img.shields.io/badge/rclone-v1.70.3-3B82F6?style=for-the-badge&logo=icloud&logoColor=white" alt="rclone" />
</p>

<br />

<img src="docs/media/tech-stack-animated.svg" alt="DriveCut Animated Tech Stack Pipeline" width="100%" />

</div>

---

## Why DriveCut?

Editing videos stored in Google Drive usually forces you into a painful choice: **download gigabytes of raw footage locally** or **waste hours hunting through browser tabs** before importing into CapCut.

**DriveCut** eliminates that bottleneck on Windows:
- **Zero Full-Library Downloads**: Connect a Google Drive folder once, preview every clip instantly over a local authenticated HTTP Range stream, and mount the folder as a real Windows drive (`Z:`) via `rclone` + **WinFsp**.
- **Instant Drag-and-Drop to CapCut**: Grab any video card and drop it directly onto CapCut's media bin or timeline — backed by a mounted VFS path or a prepared local clip in `%USERPROFILE%\Downloads\DriveCut`.
- **Bank-Grade Local Token Security**: Uses **OAuth 2.0 + PKCE** with **Windows DPAPI (`safeStorage`)** encryption so credentials stay locked inside the Electron main process and never reach the UI layer.

---

## Live Walkthrough

<div align="center">
  <img src="docs/media/demo.gif" alt="DriveCut Live Walkthrough — Browse, Preview, Mount, and Drag to CapCut" width="100%" />
</div>

---

## Screenshots

<table>
  <tr>
    <td width="50%">
      <img src="docs/media/screenshot-1.jpg" alt="Video Library & Preview Stage" width="100%" />
      <p align="center"><b>1. Liquid Glass Video Library &amp; Preview Stage</b><br/>Browse Drive clips with thumbnails, durations, search, sort, and instant built-in playback.</p>
    </td>
    <td width="50%">
      <img src="docs/media/screenshot-2.jpg" alt="Virtual Mount Z: & Drag to CapCut" width="100%" />
      <p align="center"><b>2. Virtual Drive Mount (Z:) &amp; Drag to CapCut</b><br/>Live <code>Mounted (Z:)</code> status indicator, Download for editing, and Show in Explorer.</p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/assets/folder-picker.jpg" alt="Google Drive Folder Picker" width="100%" />
      <p align="center"><b>3. Google Drive Folder Picker</b><br/>Navigate Drive subfolders cleanly and switch target video libraries anytime.</p>
    </td>
    <td width="50%">
      <img src="docs/assets/settings.jpg" alt="Settings & Cache Configuration" width="100%" />
      <p align="center"><b>4. Settings, Security &amp; VFS Cache Controls</b><br/>Manage encrypted Drive sessions, WinFsp mount state, and max VFS cache size (1–500 GB).</p>
    </td>
  </tr>
  <tr>
    <td colspan="2" align="center">
      <img src="docs/assets/folder-loading.jpg" alt="Folder Sync & Loading State" width="65%" />
      <p align="center"><b>5. Fast Folder Sync &amp; Loading Skeletons</b><br/>Smooth non-blocking loading states while querying Google Drive metadata.</p>
    </td>
  </tr>
</table>

---

## Key Features

### 1. Secure Google Drive OAuth 2.0 + PKCE
- Loopback HTTP callback on `127.0.0.1` with cryptographic **PKCE (`S256`)** challenge.
- Tokens encrypted at rest via **Electron `safeStorage` (Windows DPAPI)** in `tokens.enc`.
- Strict **read-only scope** (`https://www.googleapis.com/auth/drive.readonly`) — DriveCut can never delete or modify your cloud files.
- Renderer runs with `contextIsolation: true`, `nodeIntegration: false`, and `sandbox: true`.

### 2. Virtual Drive Mount (`Z:` – `K:`) via `rclone` + WinFsp
- Automatically picks the highest available Windows drive letter (`Z:` down to `K:`).
- Spawns bundled `rclone.exe` with `--read-only`, `--vfs-cache-mode full`, `--vfs-read-chunk-size 32M`, and `--config NUL` (credentials passed via scoped environment variables — never written to plaintext config files).
- Configurable VFS cache ceiling (`1 GB` to `500 GB`, default `20 GB`) persisted in `settings.json`.

### 3. Authenticated Local HTTP Range Stream Server
- Built-in Node.js `http` proxy bound exclusively to `127.0.0.1` on an ephemeral port.
- Protected by a per-session 24-byte cryptographic `streamSecret` token and `Cache-Control: no-store`.
- Full HTTP `Range` request passthrough (`206 Partial Content`) so scrubbing inside the Preview Stage is instantaneous even on large `.mp4` / `.mov` files.

### 4. Built-in Preview Stage & Keyboard Shortcuts
- Sleek side-by-side Preview Stage with custom transport controls, scrubbing bar, volume slider, and fullscreen toggle.
- Keyboard shortcuts:
  - `Space` — Play / Pause
  - `←` / `→` — Seek backward / forward `±5s`
  - `F` — Toggle Fullscreen

### 5. Native OS Drag-and-Drop to CapCut & Clip Preparation
- Uses Electron `webContents.startDrag` to hand CapCut real OS file handles from the mounted `Z:` drive or local clip cache.
- **Download for editing (`prepare.ts`)**: Streams clips safely into `%USERPROFILE%\Downloads\DriveCut\clip-*` with progress events, filename sanitization, Windows reserved-name protection, and abort/cancel support.
- **Show in Explorer**: Reveals any mounted or locally cached clip directly in Windows File Explorer.

### 6. Resilient Windows NSIS Installer
- Packaged with `electron-builder` and bundled `rclone.exe` (`v1.70.3`).
- Custom `build/installer.nsh` macro (`customCheckAppRunning`) cleanly terminates any background `DriveCut.exe` or `rclone.exe` processes before upgrading so installations never hang on file locks.

---

## Architecture & Data Flow

```mermaid
flowchart LR
    UI["React 18 + Tailwind UI<br/>(Sandboxed Renderer)"] <-->|ContextBridge IPC| Main["Electron Main Process<br/>(TypeScript)"]
    Main -->|OAuth 2.0 + PKCE| GoogleAuth["Google OAuth &amp;<br/>Drive API v3"]
    Main -->|Windows DPAPI| SafeStorage["tokens.enc<br/>(Encrypted at Rest)"]
    Main -->|127.0.0.1 + streamSecret| Stream["HTTP Range Stream Proxy"]
    Stream -->|Bearer Token| UI
    Main -->|Spawns rclone.exe| Rclone["rclone VFS Cache<br/>(Read-Only)"]
    Rclone <-->|WinFsp Driver| VirtualDrive["Virtual Drive Z:\\"]
    VirtualDrive -->|webContents.startDrag| CapCut["CapCut Timeline /<br/>Media Bin"]
```

---

## Detailed Tech Stack

| Layer | Technology | Role |
| --- | --- | --- |
| **Desktop Runtime** | Electron `^33.4.11` | Window lifecycle, single-instance lock, IPC handlers, `safeStorage`, native OS file drag |
| **Frontend UI** | React `^18.3.1` + Tailwind CSS `^3.4.17` | Liquid Glass dark studio interface, library grid, folder picker, settings, preview player |
| **Language** | TypeScript `^5.7.2` | Strict compilation across `src/` (`tsconfig.json`) and `electron/` (`tsconfig.electron.json`) |
| **Build Tool** | Vite `^6.0.5` | Fast HMR dev server & production bundle |
| **Icons** | Lucide React `^0.469.0` | Consistent vector iconography |
| **Cloud Storage** | Google Drive API v3 + OAuth 2.0 (PKCE) | Folder traversal, video metadata, duration/thumbnails, byte-range media streaming |
| **Virtual Filesystem** | `rclone v1.70.3` + WinFsp | Read-only Google Drive mount (`Z:`) with VFS full caching |
| **Packaging & CI/CD** | `electron-builder ^26.18.0` + GitHub Actions | Automated Windows NSIS `.exe` builds with SHA-256 verification |

---

## Project Structure

```text
Drive-cut/
├── .github/workflows/
│   ├── installer.yml          # Windows NSIS EXE build + rclone SHA256 verification + Artifact upload
│   └── windows-tests.yml      # Automated Electron & service test suite
├── build/
│   ├── icon.png               # Application icon
│   └── installer.nsh          # Custom NSIS macro to force-close DriveCut.exe & rclone.exe on update
├── docs/
│   ├── assets/                # UI flow screenshots (folder-picker, folder-loading, settings)
│   └── media/                 # Brand logo, animated tech-stack SVG, walkthrough GIF & screenshots
├── electron/
│   ├── main.ts                # BrowserWindow, single-instance lock, IPC registration
│   ├── preload.ts             # Sandboxed contextBridge API (window.drivecut)
│   └── services/
│       ├── auth.ts            # OAuth 2.0 + PKCE, DPAPI safeStorage, .env/JSON loader
│       ├── drag.ts            # Native OS startDrag & Show in Explorer
│       ├── drive.ts           # Google Drive v3 folder & video queries
│       ├── mount.ts           # rclone + WinFsp virtual drive lifecycle & VFS cache settings
│       ├── offline.ts         # Offline read-ahead caching with progress stream
│       ├── paths.ts           # Safe Windows path resolution
│       ├── prepare.ts         # Download-for-editing clip manager with abort & sanitization
│       └── stream.ts          # Authenticated 127.0.0.1 HTTP Range streaming proxy
├── scripts/
│   ├── test-google.cjs        # OAuth & Drive API unit tests
│   ├── test-drag.cjs          # Native drag & filename validation tests
│   ├── test-mount.cjs         # Virtual drive mount & cache tests
│   ├── test-prepare.cjs       # Clip preparation tests
│   ├── test-windows-access.cjs# Windows path & access checks
│   └── windows-smoke.cjs      # Headless Electron launch smoke test
├── src/
│   ├── components/            # FolderPicker, PlayerPanel, Sidebar, TopBar, VideoCard
│   ├── pages/                 # LibraryPage, SettingsPage
│   ├── types/ipc.ts           # Shared TypeScript IPC contracts
│   ├── App.tsx                # Root workspace layout & mount/player orchestration
│   └── index.css              # Liquid Glass theme & animations
├── LICENSE                    # MIT License
├── THIRD_PARTY_NOTICES.md     # Complete third-party dependency licenses & trademark notices
├── SECURITY.md                # Security architecture & vulnerability disclosure policy
└── package.json               # Scripts, dependencies, and electron-builder NSIS config
```

---

## Local Development & Running

### Prerequisites
- **Windows 10 / 11 (x64)**
- **Node.js 22+** (`npm` included)
- **[WinFsp](https://winfsp.dev/rel/)** (required for Virtual Drive `Z:` mounting)
- **Google Cloud Desktop OAuth Credentials** (with Google Drive API enabled)

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/priyan1436ei-lab/Drive-cut.git
cd Drive-cut
npm ci
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` in the project root:
```env
GOOGLE_CLIENT_ID=your-desktop-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-desktop-client-secret
```

### 3. Run Locally
```bash
# Start Vite dev server (UI)
npm run dev

# Build & launch Electron desktop app
npm start
```

### 4. Run Automated Tests
```bash
npm run build
node --test scripts/test-google.cjs scripts/test-drag.cjs scripts/test-mount.cjs scripts/test-windows-access.cjs scripts/test-prepare.cjs
npx --no-install electron scripts/windows-smoke.cjs
```

---

## Building the Windows `.exe` Installer

### Option A: Build Locally
```bash
npm run dist:win
```
Output installer: `release/DriveCut Setup 0.2.1.exe`

### Option B: Automated GitHub Actions Build
Every push to `main` (or manual run via **Actions → DriveCut Windows installer → Run workflow**) automatically:
1. Installs dependencies and injects `GOOGLE_CLIENT_ID` & `GOOGLE_CLIENT_SECRET` from GitHub Actions Secrets into `.env` (UTF-8 without BOM).
2. Compiles TypeScript, Vite frontend, and Electron main/preload bundles.
3. Runs the full automated Node + Electron smoke test suite.
4. Downloads `rclone v1.70.3` and verifies its official **SHA-256 checksum**.
5. Packages `DriveCut-Setup-x64.exe` via `electron-builder` (with `resources/.env` and `resources/rclone.exe`) and uploads the `DriveCut-x64` artifact + `SHA256SUMS.txt`.

---

## Licensing, Third-Party Notices & Security

DriveCut is licensed under the **MIT License** — see [LICENSE](LICENSE) for full terms.

Because DriveCut bundles and integrates multiple system-level and desktop technologies, full attribution, third-party license compliance, and security guarantees are documented separately:

| Document | Coverage |
| --- | --- |
| [**MIT License (`LICENSE`)**](LICENSE) | Primary open-source license governing DriveCut source code |
| [**Third-Party Notices (`THIRD_PARTY_NOTICES.md`)**](THIRD_PARTY_NOTICES.md) | Licenses for Electron (MIT), React (MIT), TypeScript (Apache-2.0), Vite (MIT), Tailwind CSS (MIT), Lucide (ISC), rclone (MIT), WinFsp (GPLv3 + FLOSS Exception), and Google/CapCut trademark notices |
| [**Security Policy (`SECURITY.md`)**](SECURITY.md) | OAuth 2.0 PKCE flow, Windows DPAPI token encryption, read-only Drive scope, loopback stream token protection, and vulnerability reporting |

### Usage & Integrity Notice
- **Personal & Studio Workflows**: Free to install, run, and build from source under the MIT License.
- **Credential & Privacy Guarantee**: DriveCut never collects analytics, telemetry, or cloud credentials; all OAuth tokens remain encrypted on your local Windows machine.
- **No Warranty**: Provided *"AS IS"* without warranty of any kind; verify WinFsp and CapCut compatibility for critical production timelines.
