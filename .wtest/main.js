const { app, BrowserWindow } = require('electron');
const fs = require('fs');
const path = require('path');
const logFile = path.join(__dirname, 'result.log');
function log(s){ fs.appendFileSync(logFile, s + '\n'); }
app.whenReady().then(() => {
  log('READY userData=' + app.getPath('userData'));
  const tests = {
    workspace: path.join(__dirname, 'write-workspace.txt'),
    appdata: path.join(app.getPath('userData'), 'write-appdata.txt'),
    localappdata: path.join(process.env.LOCALAPPDATA, 'write-local.txt'),
    temp: path.join(process.env.TEMP, 'write-temp.txt'),
  };
  for (const [name, p] of Object.entries(tests)) {
    try { fs.writeFileSync(p, 'hello'); log('WRITE_OK ' + name + ' ' + p); }
    catch (e) { log('WRITE_FAIL ' + name + ' ' + p + ' :: ' + e.message); }
  }
  const win = new BrowserWindow({ width: 600, height: 400, show: false });
  win.loadURL('data:text/html,<h1>wtest</h1>');
  setTimeout(() => { log('quitting'); app.quit(); }, 1500);
});
app.on('window-all-closed', () => {});
