# Security Policy & Architecture Guarantees

## 1. Zero-Exposure OAuth Tokens
- Authentication uses **Google OAuth 2.0 Authorization Code Flow with PKCE** over an ephemeral `127.0.0.1` loopback listener.
- Access and refresh tokens are encrypted at rest via **Electron `safeStorage` (Windows DPAPI)** in `%APPDATA%\DriveCut\tokens.enc` and **never leave the Electron main process**.
- The React renderer runs with `contextIsolation: true`, `nodeIntegration: false`, and `sandbox: true`.

## 2. Read-Only Cloud Scope
- DriveCut requests only `https://www.googleapis.com/auth/drive.readonly`.
- The `rclone` virtual mount is launched with `--read-only` and `--config NUL` so no plaintext credentials are written to an `rclone.conf` file on disk.

## 3. Authenticated Loopback Streaming
- Video previews and clip preparations stream over `127.0.0.1` using a per-session 24-byte random hex secret (`streamSecret`) and HTTP `Range` passthrough (`Cache-Control: no-store`).

## 4. Reporting Vulnerabilities
If you discover a security issue, please open a private security advisory on GitHub rather than disclosing exploit details publicly.
