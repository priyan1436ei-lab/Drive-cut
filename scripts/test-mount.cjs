const test = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function fixture({ installed = true, ready = true, full = false } = {}) {
  const proc = new EventEmitter();
  proc.kill = () => { proc.killed = true; };
  let folder = { id: 'clips' };
  let spawned = false;
  let now = 0;
  const deps = {
    electron: { app: { getPath: () => 'fixture' } },
    'node:fs': {
      existsSync(p) {
        if (p.endsWith('.dll')) return installed;
        if (/^[A-Z]:\\$/.test(p)) return full || p.startsWith('Z:') || (ready && spawned);
        return false;
      },
      writeFileSync() {}
    },
    'node:path': path,
    'node:child_process': { spawn(bin, args) {
      assert.equal(args[2], 'Y:');
      spawned = true;
      return proc;
    } },
    './auth': { getOAuthCredentials: () => ({ clientId: 'fixture', clientSecret: 'fixture' }), getValidAccessToken: async () => 'fixture', loadTokens: () => null },
    './drive': { getSelectedFolder: () => folder }
  };
  const api = {};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../dist-electron/services/mount.js'), 'utf8'), {
    exports: api, require: name => deps[name],
    process: { cwd: () => '.', env: { GOOGLE_CLIENT_ID: 'fixture', GOOGLE_CLIENT_SECRET: 'fixture' } },
    Date: class extends Date { static now() { return now; } },
    setTimeout(cb, ms) { now += ms; cb(); }
  });
  return { api, proc, switchFolder() { folder = { id: 'other' }; } };
}
test('skip occupied Z, mount Y, reject stale folder and unmount', async () => {
  const { api, proc, switchFolder } = fixture();
  const states = [];
  api.onMountStateChange(s => states.push(s.status));
  assert.equal((await api.startMount()).status, 'mounted');
  assert.equal(api.getMountedFilePath('a.mp4'), 'Y:\\a.mp4');
  switchFolder();
  assert.throws(() => api.getMountedFilePath('a.mp4'), /changed/);
  api.stopMount();
  assert.equal(proc.killed, true);
  assert.equal(api.getMountedFilePath('a.mp4'), null);
  assert.deepEqual(states, ['mounting', 'mounted', 'unmounted']);
});
for (const [options, reason] of [[{ installed: false }, /WinFsp/], [{ full: true }, /free drive/], [{ ready: false }, /did not appear/]]) {
  test('reject mount ' + JSON.stringify(options), async () => {
    const { api, proc } = fixture(options);
    const state = await api.startMount();
    assert.equal(state.status, 'error');
    assert.equal(state.driveLetter, null);
    assert.match(state.error, reason);
    if (options.ready === false) assert.equal(proc.killed, true);
  });
}
