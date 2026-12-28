// Mloci: obal v Electronu. Hra se načítá z vlastního protokolu, internet není potřeba. LAN server se spustí až ve chvíli, kdy ho hráč potřebuje.
const { app, BrowserWindow, Menu, protocol, net, session, ipcMain } = require('electron');
const path = require('path'), fs = require('fs'), { pathToFileURL } = require('url');
const { Lan } = require('./lan');
const KOREN = path.join(__dirname, 'web'), TEST = process.argv.includes('--test-snimek');

// na noteboocích se dvěma grafikami vzít tu výkonnější
app.commandLine.appendSwitch('force_high_performance_gpu');
app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
app.commandLine.appendSwitch('disable-features', 'LocalNetworkAccessChecks,BlockInsecurePrivateNetworkRequests');
protocol.registerSchemesAsPrivileged([{ scheme: 'mloci', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);

let okno;
const lan = new Lan(KOREN), jen = f => (e, ...a) => { if (!String(e.senderFrame?.url).startsWith('mloci://hra/')) throw new Error('Nepovoleno'); return f(...a); };
ipcMain.handle('lan-start', jen(() => lan.spust()));
ipcMain.handle('lan-hry', jen(() => lan.hry()));
ipcMain.handle('konec', jen(() => app.quit()));
app.on('before-quit', () => lan.zavri());
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (okno) { if (okno.isMinimized()) okno.restore(); okno.focus(); } });
  app.whenReady().then(() => {
    protocol.handle('mloci', req => {
      let p; try { p = decodeURIComponent(new URL(req.url).pathname); } catch { return new Response('', { status: 400 }); }
      const f = path.normalize(path.join(KOREN, p === '/' ? 'index.html' : p));
      if (!f.startsWith(KOREN + path.sep)) return new Response('', { status: 403 });
      return net.fetch(pathToFileURL(f).toString()).catch(() => new Response('', { status: 404 }));
    });
    session.defaultSession.setPermissionRequestHandler((w, prava, cb) => cb(['pointerLock', 'fullscreen'].includes(prava)));
    require('./verze')(() => okno);
    Menu.setApplicationMenu(null);
    okno = new BrowserWindow({
      width: 1440, height: 860, minWidth: 800, minHeight: 560, title: 'Mloci', backgroundColor: '#0b0e0f', show: false,
      icon: path.join(__dirname, 'icon.png'), webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, preload: path.join(__dirname, 'preload.js') },
    });
    okno.once('ready-to-show', () => { if (!TEST) okno.maximize(); okno.show(); });
    okno.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    okno.webContents.on('will-navigate', (e, u) => { if (!u.startsWith('mloci://')) e.preventDefault(); });
    okno.webContents.on('before-input-event', (e, i) => {
      if (i.type !== 'keyDown') return;
      if (i.key === 'F11' || (i.key === 'Enter' && i.alt)) { okno.setFullScreen(!okno.isFullScreen()); e.preventDefault(); }
      if (i.key === 'F12') okno.webContents.toggleDevTools();
      if (i.key.toLowerCase() === 'q' && i.control) app.quit();
    });
    okno.webContents.on('console-message', d => { if (TEST) console.log('[web]', d.message ?? d); });
    okno.loadURL('mloci://hra/index.html');
    if (TEST) okno.webContents.on('did-finish-load', async () => { // kontrola sestaveného balíčku: menu, server, bitva
      const js = c => okno.webContents.executeJavaScript(c); try {
        const port = await js('window.aplikace.lanStart()'), ws = await js(`new Promise(r => { const w = new WebSocket('ws://127.0.0.1:${port}'); w.onopen = () => r('soket ok'); w.onerror = () => r('SOKET NEJDE'); })`); await js("Hra.mise('m1', 1)"); for (let i = 0; i < 180; i++) { if (await js('Hra.bezi')) break; await new Promise(r => setTimeout(r, 1000)); } await new Promise(r => setTimeout(r, 6000));
        console.log('VYSLEDEK', ws, await js("[Hra.bezi, Hra.W.s.tik, Hra.S.ren.info.render.triangles].join()")); fs.writeFileSync(process.env.TEST_SNIMEK || path.join(app.getPath('temp'), 'el.png'), (await okno.webContents.capturePage()).toPNG()); } catch (e) { console.log('CHYBA', e.message); } app.quit();
    });
  });
  app.on('window-all-closed', () => app.quit());
}
