// Nová verze: zeptá se GitHubu na poslední vydání, na přání ho stáhne do Stažených souborů a otevře instalátor.
const { app, ipcMain, net, shell } = require('electron');
const path = require('path'), fs = require('fs'), crypto = require('crypto');
const API = 'https://api.github.com/repos/krovak1/mloci/releases/latest', ODKUD = 'https://github.com/krovak1/mloci/releases/download/';
const cisla = v => String(v).replace(/^v/, '').split('.').map(n => parseInt(n, 10) || 0);
const novejsi = (a, b) => { const x = cisla(a), y = cisla(b); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
const pripona = () => { if (process.platform === 'win32') return process.env.PORTABLE_EXECUTABLE_FILE ? '-portable.exe' : '-setup.exe'; let o = ''; try { o = fs.readFileSync('/etc/os-release', 'utf8'); } catch { } return /^ID(_LIKE)?=.*(debian|ubuntu)/m.test(o) ? '.deb' : '.rpm'; };
let nova = null, soubor = null, bezi = false;
async function zjisti() {
  const r = await net.fetch(API, { headers: { Accept: 'application/vnd.github+json' } }); if (!r.ok) throw new Error('GitHub odpověděl ' + r.status);
  const j = await r.json(), a = (j.assets || []).find(q => q.name.endsWith(pripona())), ted = app.getVersion();
  if (!/^v?\d+\.\d+\.\d+$/.test(j.tag_name) || !novejsi(j.tag_name, ted) || !a || !a.browser_download_url.startsWith(ODKUD)) { nova = null; return { ted, nova: null }; }
  nova = { cislo: j.tag_name.replace(/^v/, ''), url: a.browser_download_url, jmeno: path.basename(a.name), velikost: a.size, otisk: /^sha256:[0-9a-f]{64}$/.test(a.digest || '') ? a.digest.slice(7) : null };
  return { ted, nova: nova.cislo, mb: Math.round(a.size / 1048576) };
}
async function stahni(okno) {
  if (!nova) await zjisti(); if (!nova) throw new Error('Žádná novější verze není'); if (bezi) throw new Error('Už se stahuje'); bezi = true;
  const cil = path.join(app.getPath('downloads'), nova.jmeno), cast = cil + '.cast';
  try {
    const r = await net.fetch(nova.url); if (!r.ok || !r.body) throw new Error('Stažení se nepovedlo (' + r.status + ')');
    const h = crypto.createHash('sha256'), f = await fs.promises.open(cast, 'w'); let n = 0, p0 = -1;
    try { for await (const d of r.body) { h.update(d); await f.write(d); n += d.length; const p = Math.floor(n / nova.velikost * 100); if (p !== p0) { p0 = p; okno()?.webContents.send('postup', Math.min(100, p)); } } } finally { await f.close(); }
    if (n !== nova.velikost || (nova.otisk && h.digest('hex') !== nova.otisk)) throw new Error('Soubor se nestáhl celý, zkus to znovu');
    await fs.promises.rename(cast, cil); soubor = cil; return { jmeno: nova.jmeno };
  } finally { bezi = false; fs.promises.rm(cast, { force: true }).catch(() => { }); }
}
module.exports = okno => {
  // odpovídá se jen samotné hře, žádné jiné stránce
  const jen = f => (e, ...a) => { if (!String(e.senderFrame?.url).startsWith('mloci://hra/')) throw new Error('Nepovoleno'); return f(...a); };
  ipcMain.handle('verze', jen(() => app.getVersion())); ipcMain.handle('zjisti', jen(zjisti)); ipcMain.handle('stahni', jen(() => stahni(okno)));
  ipcMain.handle('slozka', jen(() => { if (soubor) shell.showItemInFolder(soubor); }));
  // systém otevře balíček v instalátoru; hra se kvůli výměně souborů zavře
  ipcMain.handle('instaluj', jen(async () => { if (!soubor || !fs.existsSync(soubor)) throw new Error('Nejdřív je potřeba verzi stáhnout'); const c = await shell.openPath(soubor); if (c) { shell.showItemInFolder(soubor); return { slozka: true }; } setTimeout(() => app.quit(), 1500); return {}; }));
};
module.exports.novejsi = novejsi;
