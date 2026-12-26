// Probe: display / DPI / window facts for the drag lab. Run with electron.
const { app, BrowserWindow, screen } = require('electron');
const path = require('node:path');

app.setPath('userData', path.join(__dirname, 'user-data'));

app.whenReady().then(async () => {
  const d = screen.getPrimaryDisplay();
  const win = new BrowserWindow({
    x: 80, y: 80, width: 700, height: 500,
    show: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: false },
  });
  await win.loadURL('data:text/html,<h1>probe</h1>');
  const info = await win.webContents.executeJavaScript(`({
    dpr: window.devicePixelRatio,
    screenX: window.screenX, screenY: window.screenY,
    outerWidth: window.outerWidth, outerHeight: window.outerHeight,
    innerWidth: window.innerWidth, innerHeight: window.innerHeight,
    screenAvailLeft: window.screen.availLeft, screenAvailTop: window.screen.availTop,
    screenWidth: window.screen.width, screenHeight: window.screen.height,
    screenAvailWidth: window.screen.availWidth, screenAvailHeight: window.screen.availHeight,
  })`);
  console.log('DISPLAY', JSON.stringify({
    bounds: d.bounds, workArea: d.workArea, scaleFactor: d.scaleFactor,
    size: d.size, rotation: d.rotation,
    cursor: screen.getCursorScreenPoint(),
    windowBounds: win.getBounds(),
    windowContentBounds: win.getContentBounds(),
    allDisplays: screen.getAllDisplays().map(x => ({ id: x.id, bounds: x.bounds, scaleFactor: x.scaleFactor, workArea: x.workArea })),
  }));
  console.log('RENDERER', JSON.stringify(info));
  app.quit();
});
