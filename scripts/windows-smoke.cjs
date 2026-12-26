// Real application and native drag call. Only the mounted path is substituted.
// No mouse gesture or receiving application is simulated.
const { app, ipcMain } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const assert = require('node:assert/strict');
assert.equal(process.platform, 'win32');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'drivecut-smoke-'));
app.setPath('userData', dir);
delete process.env.VITE_DEV_SERVER_URL;
const name = 'தமிழ் clip.mp4';
const file = path.join(dir, name);
fs.writeFileSync(file, 'drag fixture');
const mount = require('../dist-electron/services/mount');
mount.getMountedFilePath = filename => filename === name ? file : null;
function fail(error) {
  console.error(error);
  app.exit(1);
}
setTimeout(() => fail('DriveCut launch or IPC timed out'), 45000);
app.once('browser-window-created', (_, win) => {
  const wc = win.webContents;
  wc.on('render-process-gone', (_, details) => fail(details));
  wc.on('did-fail-load', (_, code, description) => fail({ code, description }));
  wc.once('did-finish-load', async () => {
    try {
      const ready = await wc.executeJavaScript(`(async () => {
        for (let i = 0; i < 100; i++) {
          if (document.querySelector('#root')?.innerText.includes('Library') &&
              typeof window.drivecut?.drag?.start === 'function') return true;
          await new Promise(resolve => setTimeout(resolve, 100));
        }
        return false;
      })()`);
      assert.ok(ready, 'Library or preload was unavailable');
      console.log('DriveCut library and preload loaded');
      const nativeDrag = wc.startDrag.bind(wc);
      let invoked = false;
      wc.startDrag = options => {
        assert.equal(options.file, file);
        assert.deepEqual(options.files, [file]);
        assert.equal(options.icon.isEmpty(), false);
        nativeDrag(options);
        invoked = true;
      };
      // Registered after the production handler, so a caught failure cannot pass.
      ipcMain.once('drag:start', () => {
        if (!invoked) return fail('Native drag was not called successfully');
        console.log('Native Windows startDrag returned');
        setTimeout(() => app.exit(0), 500);
      });
      await wc.executeJavaScript(`window.drivecut.drag.start(${JSON.stringify([{ name, id: 'fixture', size: 12 }])})`);
    } catch (error) { fail(error); }
  });
});
require('../dist-electron/main');
