"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseClient = parseClient;
exports.getOAuthCredentials = getOAuthCredentials;
exports.loadTokens = loadTokens;
exports.clearTokens = clearTokens;
exports.getValidAccessToken = getValidAccessToken;
exports.getAuthStatus = getAuthStatus;
exports.startGoogleOAuth = startGoogleOAuth;
const electron_1 = require("electron");
const node_crypto_1 = __importDefault(require("node:crypto"));
const node_fs_1 = __importDefault(require("node:fs"));
const node_http_1 = __importDefault(require("node:http"));
const node_path_1 = __importDefault(require("node:path"));
const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.readonly';
const TOKEN_ENDPOINT = 'https://oauth2.googleapis.com/token';
const AUTH_ENDPOINT = 'https://accounts.google.com/o/oauth2/v2/auth';
function getTokenFilePath() {
    return node_path_1.default.join(electron_1.app.getPath('userData'), 'tokens.enc');
}
const desktopId = '987162208966-q72jp6mqnfuogdrhoeuc0s1a2hfoeou3.apps.googleusercontent.com';
const configFile = () => node_path_1.default.join(electron_1.app.getPath('userData'), 'google-client.enc');
function parseClient(text) {
    const raw = text.trim();
    const values = raw.startsWith('{') ? JSON.parse(raw).installed : null;
    const field = (key) => raw.split(/\r?\n/).map(s => s.trim())
        .find(s => s.startsWith(key + '='))?.slice(key.length + 1).trim().replace(/^["']|["']$/g, '');
    const clientId = values?.client_id ?? field('GOOGLE_CLIENT_ID') ?? desktopId;
    const clientSecret = values?.client_secret ?? field('GOOGLE_CLIENT_SECRET');
    if (clientId !== desktopId || typeof clientSecret !== 'string' || !/^[\w.-]{12,256}$/.test(clientSecret)) {
        throw new Error('Choose the matching Desktop OAuth JSON or .env with a valid client secret.');
    }
    return { clientId, clientSecret };
}
function getOAuthCredentials() {
    try {
        const secret = process.env.GOOGLE_CLIENT_SECRET;
        if (secret)
            return { clientId: process.env.GOOGLE_CLIENT_ID || desktopId, clientSecret: secret };
        if (node_fs_1.default.existsSync(configFile()) && electron_1.safeStorage.isEncryptionAvailable()) {
            return parseClient(electron_1.safeStorage.decryptString(node_fs_1.default.readFileSync(configFile())));
        }
        const envPath = node_path_1.default.join(electron_1.app.getAppPath(), '.env');
        if (node_fs_1.default.existsSync(envPath)) {
            const env = node_fs_1.default.readFileSync(envPath, 'utf8');
            return parseClient(env);
        }
    }
    catch { /* Prompt on explicit Connect only. */ }
    return null;
}
async function importClient() {
    const selection = await electron_1.dialog.showOpenDialog({
        title: 'DriveCut — select Google Desktop OAuth JSON or .env',
        properties: ['openFile']
    });
    if (selection.canceled || !selection.filePaths.length)
        return null;
    const file = selection.filePaths[0];
    if (!electron_1.safeStorage.isEncryptionAvailable() || node_fs_1.default.statSync(file).size > 65536)
        throw new Error();
    const client = parseClient(node_fs_1.default.readFileSync(file, 'utf8'));
    node_fs_1.default.writeFileSync(configFile(), electron_1.safeStorage.encryptString('GOOGLE_CLIENT_SECRET=' + client.clientSecret), { mode: 0o600 });
    return client;
}
function base64UrlEncode(buffer) {
    return buffer
        .toString('base64')
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/g, '');
}
function saveTokens(tokens) {
    const filePath = getTokenFilePath();
    const payload = JSON.stringify(tokens);
    if (electron_1.safeStorage.isEncryptionAvailable()) {
        const encrypted = electron_1.safeStorage.encryptString(payload);
        node_fs_1.default.writeFileSync(filePath, encrypted);
    }
    else {
        throw new Error('Electron safeStorage encryption is not available on this system.');
    }
}
function loadTokens() {
    const filePath = getTokenFilePath();
    if (!node_fs_1.default.existsSync(filePath))
        return null;
    try {
        if (!electron_1.safeStorage.isEncryptionAvailable())
            return null;
        const encrypted = node_fs_1.default.readFileSync(filePath);
        const decrypted = electron_1.safeStorage.decryptString(encrypted);
        return JSON.parse(decrypted);
    }
    catch {
        return null;
    }
}
function clearTokens() {
    const filePath = getTokenFilePath();
    if (node_fs_1.default.existsSync(filePath)) {
        node_fs_1.default.unlinkSync(filePath);
    }
}
async function getValidAccessToken() {
    const tokens = loadTokens();
    if (!tokens) {
        throw new Error('Not signed in to Google Drive.');
    }
    if (Date.now() < tokens.expiry_date - 60_000) {
        return tokens.access_token;
    }
    if (!tokens.refresh_token) {
        throw new Error('Session expired. Please reconnect Google Drive.');
    }
    const creds = getOAuthCredentials();
    if (!creds) {
        throw new Error('Reconnect Google Drive to configure OAuth.');
    }
    const tokenRes = await fetch(TOKEN_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
            client_id: creds.clientId,
            client_secret: creds.clientSecret,
            refresh_token: tokens.refresh_token,
            grant_type: 'refresh_token',
        }),
    });
    const tokenData = (await tokenRes.json());
    if (!tokenRes.ok || !tokenData.access_token) {
        throw new Error(tokenData.error_description ?? tokenData.error ?? 'Failed to refresh token.');
    }
    const updated = {
        ...tokens,
        access_token: tokenData.access_token,
        expiry_date: Date.now() + (tokenData.expires_in ?? 3600) * 1000,
    };
    saveTokens(updated);
    return updated.access_token;
}
function getAuthStatus() {
    const creds = getOAuthCredentials();
    const tokens = loadTokens();
    if (!tokens) {
        return { connected: false, needsReconnect: false, configured: Boolean(creds) };
    }
    const expired = Date.now() >= tokens.expiry_date - 60_000;
    if (expired && !tokens.refresh_token) {
        return {
            connected: false,
            needsReconnect: true,
            configured: Boolean(creds),
            error: 'Session expired. Please reconnect Google Drive.',
        };
    }
    return { connected: true, needsReconnect: false, configured: Boolean(creds) };
}
async function startGoogleOAuth() {
    const creds = getOAuthCredentials() ?? await importClient().catch(() => null);
    if (!creds) {
        return {
            connected: false,
            needsReconnect: false,
            configured: false,
            error: 'Connect requires a matching Desktop OAuth JSON or .env and Windows encryption.',
        };
    }
    const codeVerifier = base64UrlEncode(node_crypto_1.default.randomBytes(32));
    const codeChallenge = base64UrlEncode(node_crypto_1.default.createHash('sha256').update(codeVerifier).digest());
    const state = base64UrlEncode(node_crypto_1.default.randomBytes(16));
    return new Promise((resolve) => {
        const server = node_http_1.default.createServer(async (req, res) => {
            try {
                const reqUrl = new URL(req.url ?? '/', 'http://127.0.0.1');
                if (reqUrl.pathname !== '/oauth2callback') {
                    res.writeHead(404);
                    res.end('Not found');
                    return;
                }
                const returnedState = reqUrl.searchParams.get('state');
                const code = reqUrl.searchParams.get('code');
                const oauthError = reqUrl.searchParams.get('error');
                if (oauthError) {
                    res.writeHead(400, { 'Content-Type': 'text/html' });
                    res.end('<h2>Google sign-in cancelled or failed. You can close this tab.</h2>');
                    server.close();
                    resolve({
                        connected: false,
                        needsReconnect: false,
                        configured: true,
                        error: `Google OAuth error: ${oauthError}`,
                    });
                    return;
                }
                if (!code || returnedState !== state) {
                    res.writeHead(400, { 'Content-Type': 'text/html' });
                    res.end('<h2>Invalid OAuth response. You can close this tab.</h2>');
                    server.close();
                    resolve({
                        connected: false,
                        needsReconnect: false,
                        configured: true,
                        error: 'Invalid OAuth callback state or missing code.',
                    });
                    return;
                }
                const addr = server.address();
                const port = typeof addr === 'object' && addr ? addr.port : 0;
                const redirectUri = `http://127.0.0.1:${port}/oauth2callback`;
                const tokenRes = await fetch(TOKEN_ENDPOINT, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                    body: new URLSearchParams({
                        client_id: creds.clientId,
                        client_secret: creds.clientSecret,
                        code,
                        code_verifier: codeVerifier,
                        grant_type: 'authorization_code',
                        redirect_uri: redirectUri,
                    }),
                });
                const tokenData = (await tokenRes.json());
                if (!tokenRes.ok || !tokenData.access_token) {
                    res.writeHead(500, { 'Content-Type': 'text/html' });
                    res.end('<h2>Failed to exchange token. You can close this tab.</h2>');
                    server.close();
                    resolve({
                        connected: false,
                        needsReconnect: false,
                        configured: true,
                        error: tokenData.error_description ?? tokenData.error ?? 'Token exchange failed.',
                    });
                    return;
                }
                saveTokens({
                    access_token: tokenData.access_token,
                    refresh_token: tokenData.refresh_token,
                    expiry_date: Date.now() + (tokenData.expires_in ?? 3600) * 1000,
                    scope: tokenData.scope,
                    token_type: tokenData.token_type,
                });
                res.writeHead(200, { 'Content-Type': 'text/html' });
                res.end('<h2>DriveCut connected! You can close this browser tab.</h2>');
                server.close();
                resolve({ connected: true, needsReconnect: false, configured: true });
            }
            catch (err) {
                server.close();
                resolve({
                    connected: false,
                    needsReconnect: false,
                    configured: true,
                    error: err instanceof Error ? err.message : 'Unexpected OAuth error.',
                });
            }
        });
        server.listen(0, '127.0.0.1', () => {
            const addr = server.address();
            const port = typeof addr === 'object' && addr ? addr.port : 0;
            const redirectUri = `http://127.0.0.1:${port}/oauth2callback`;
            const params = new URLSearchParams({
                client_id: creds.clientId,
                redirect_uri: redirectUri,
                response_type: 'code',
                scope: DRIVE_SCOPE,
                code_challenge: codeChallenge,
                code_challenge_method: 'S256',
                access_type: 'offline',
                prompt: 'consent',
                state,
            });
            electron_1.shell.openExternal(`${AUTH_ENDPOINT}?${params.toString()}`).catch((err) => {
                server.close();
                resolve({
                    connected: false,
                    needsReconnect: false,
                    configured: true,
                    error: err instanceof Error ? err.message : 'Failed to open browser.',
                });
            });
        });
        server.on('error', (err) => {
            resolve({
                connected: false,
                needsReconnect: false,
                configured: true,
                error: err.message,
            });
        });
    });
}
