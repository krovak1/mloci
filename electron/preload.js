// Jediné, co smí hra chtít po systému: číslo verze, novou verzi, LAN server a ukončení. Adresy určuje hlavní proces, ne stránka.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('aplikace', {
  lan: true, lanStart: () => ipcRenderer.invoke('lan-start'), lanHry: () => ipcRenderer.invoke('lan-hry'), konec: () => ipcRenderer.invoke('konec'),
  verze: () => ipcRenderer.invoke('verze'), zjisti: () => ipcRenderer.invoke('zjisti'),
  stahni: f => { const h = (e, p) => f(p); ipcRenderer.on('postup', h); return ipcRenderer.invoke('stahni').finally(() => ipcRenderer.off('postup', h)); },
  instaluj: () => ipcRenderer.invoke('instaluj'), slozka: () => ipcRenderer.invoke('slozka'),
});
