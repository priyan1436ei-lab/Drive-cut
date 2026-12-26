const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'drivecut-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const api = {};
  const events = [];
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../dist-electron/services/prepare.js'), 'utf8'), {
    exports: api, AbortController, fetch: async () => new Response('video'),
    require: name => name === 'electron' ? { app: { getPath: () => root } }
      : name === './stream' ? { getStreamUrl: () => 'fixture' } : require(name)
  });
  const sender = { isDestroyed: () => false, send: (_, data) => events.push(data) };
  return { api, events, sender, root };
}
const v = { id: 'a', name: 'தமிழ் clip.mp4', size: 5 };
test('save a complete clip, reuse it and isolate duplicates', async t => {
  const { api, sender, events } = fixture(t);
  const result = await api.prepareClip(sender, v);
  assert.equal(result.ok, true, result.error);
  assert.equal(events.at(-1).state, 'ready');
  assert.equal(fs.readFileSync(api.localClip(v), 'utf8'), 'video');
  assert.ok((await api.prepareClip(sender, v)).cached);
  const other = await api.prepareClip(sender, { ...v, id: 'b' });
  assert.notEqual(other.filePath, result.filePath);
  assert.equal(api.localClip({ ...v, modifiedTime: 'new' }), undefined);
});
test('reject incomplete files and remove temporary data', async t => {
  const { api, sender, root } = fixture(t);
  const result = await api.prepareClip(sender, { ...v, size: 42 });
  assert.equal(result.ok, false);
  assert.deepEqual(fs.readdirSync(path.join(root, 'DriveCut')), []);
});
test('reject executable extensions', async t => {
  const { api, sender } = fixture(t);
  assert.equal((await api.prepareClip(sender, { ...v, name: 'clip.exe' })).ok, false);
});
