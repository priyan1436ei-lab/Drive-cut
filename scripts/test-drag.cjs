// Run after npm run build:electron. Substitute only OS and Drive boundaries.
const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const drag = {};
let mounted = true;
let revealed;
const mocks = {
  electron: {
    nativeImage: { createFromDataURL: url => url },
    shell: { showItemInFolder: file => { revealed = file; } }
  },
  './mount': { getMountedFilePath: name => mounted ? 'K:\\' + name : null },
  'node:fs': { existsSync: file => !file.endsWith('missing.mp4') }
};
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../dist-electron/services/drag.js'), 'utf8'), {
  exports: drag, require: name => mocks[name]
});
const clip = { id: '1', name: 'தமிழ் clip.mp4' };
const sender = {
  startDrag(data) { this.data = data; },
  send(channel, error) { assert.equal(channel, 'drag:error'); this.error = error; }
};
test('native drag and Explorer resolve the same mounted filename', () => {
  drag.startNativeDrag(sender, [clip]);
  assert.equal(sender.data.file, 'K:\\' + clip.name);
  assert.equal(sender.data.files[0], sender.data.file);
  assert.ok(drag.showInExplorer(clip).ok);
  assert.equal(revealed, sender.data.file);
});
for (const [name, expected] of [['missing.mp4', /Cannot find/], ['../escape', /filename/], ['clip.mp4', /Mount/]]) {
  test(name, () => {
    mounted = name !== 'clip.mp4';
    const target = { ...sender, data: null, error: null };
    drag.startNativeDrag(target, [{ ...clip, name }]);
    assert.equal(target.data, null);
    assert.equal(target.error.fileIds[0], clip.id);
    assert.match(target.error.message, expected);
    mounted = true;
  });
}
