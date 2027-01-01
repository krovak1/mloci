// LAN server: hry v místní síti bez instalace dalších knihoven. Umí webové sokety, vysílání do sítě a podává i samotnou hru prohlížeči.
// Samostatně: node server/lan.js [port]. V balíčku ho spouští Electron.
const http = require('http'), crypto = require('crypto'), dgram = require('dgram'), os = require('os'), fs = require('fs'), path = require('path');
const PORT = 27960, UDP = 27961, KROK = 133; // jeden tah = dva tiky simulace
const TYPY = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript', css: 'text/css; charset=utf-8', json: 'application/json', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', ogg: 'audio/ogg', mp3: 'audio/mpeg', glb: 'model/gltf-binary', woff2: 'font/woff2', hdr: 'application/octet-stream', svg: 'image/svg+xml' };
// Some sandboxes allow localhost but deny network interface enumeration.
function rozhrani() {
  try { return Object.values(os.networkInterfaces()).flat(); }
  catch { return []; }
}
const adresy = () => rozhrani().filter(a => a && a.family === 'IPv4' && !a.internal).map(a => a.address);
class Klient {
  constructor(s, srv) { this.s = s; this.srv = srv; this.b = Buffer.alloc(0); this.casti = []; this.tah = 0; s.setNoDelay(true); s.on('data', d => this.data(d)); s.on('close', () => srv.pryc(this)); s.on('error', () => s.destroy()); }
  data(d) {
    this.b = Buffer.concat([this.b, d]); if (this.b.length > 4e6) return this.s.destroy();
    for (; ;) { const b = this.b; if (b.length < 2) return; const op = b[0] & 15, fin = b[0] & 128, mask = b[1] & 128; let l = b[1] & 127, o = 2; if (l === 126) { if (b.length < 4) return; l = b.readUInt16BE(2); o = 4; } else if (l === 127) { if (b.length < 10) return; l = Number(b.readBigUInt64BE(2)); o = 10; } if (l > 2e6 || !mask) return this.s.destroy(); if (b.length < o + 4 + l) return; const m = b.subarray(o, o + 4), p = Buffer.from(b.subarray(o + 4, o + 4 + l)); for (let i = 0; i < l; i++) p[i] ^= m[i & 3]; this.b = b.subarray(o + 4 + l); if (op === 8) return this.s.end(); if (op === 9) { this.ram(10, p); continue; } if (op === 10) continue; this.casti.push(p); if (fin) { const t = Buffer.concat(this.casti).toString('utf8'); this.casti = []; let j; try { j = JSON.parse(t); } catch { continue; } try { this.srv.zprava(this, j); } catch (e) { console.error('LAN:', e.message); } } }
  }
  ram(op, p) { if (this.s.destroyed) return; const l = p.length, h = l < 126 ? Buffer.from([128 | op, l]) : l < 65536 ? Buffer.from([128 | op, 126, l >> 8, l & 255]) : (() => { const q = Buffer.alloc(10); q[0] = 128 | op; q[1] = 127; q.writeBigUInt64BE(BigInt(l), 2); return q; })(); this.s.write(Buffer.concat([h, p])); }
  posli(o) { this.ram(1, Buffer.from(typeof o === 'string' ? o : JSON.stringify(o))); }
}
class Lan {
  constructor(koren) { this.koren = koren; this.K = []; this.hra = null; this.nalez = new Map(); this.id = crypto.randomBytes(4).toString('hex'); }
  spust(port = PORT, host = '0.0.0.0') { if (this.http) return Promise.resolve(this.port); return new Promise((ok, zle) => { const h = this.http = http.createServer((q, r) => this.stranka(q, r)); h.on('upgrade', (q, s) => { const k = q.headers['sec-websocket-key']; if (!k || this.K.length > 12) return s.destroy(); s.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + crypto.createHash('sha1').update(k + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64') + '\r\n\r\n'); this.K.push(new Klient(s, this)); }); let p = port; h.on('error', e => { if (e.code === 'EADDRINUSE' && p < port + 10) h.listen(++p, host); else { this.http = null; zle(e); } }); h.listen(p, host, () => { this.port = p; ok(p); }); }); }
  // ---------- hledání her v síti
  hledej() { if (this.udp) return; const u = this.udp = dgram.createSocket({ type: 'udp4', reuseAddr: true }); u.on('error', () => { try { u.close(); } catch { } this.udp = null; }); u.on('message', (m, od) => { let j; try { j = JSON.parse(m); } catch { return; } if (j.hra !== 'mloci' || typeof j.port !== 'number') return; this.nalez.set(j.id, { adresa: od.address, port: j.port, jm: String(j.jm).slice(0, 40), lidi: j.lidi | 0, max: j.max | 0, misto: String(j.misto || '').slice(0, 40), verze: String(j.verze || '').slice(0, 12), moje: j.id === this.id, t: Date.now() }); }); u.bind(UDP, () => { try { u.setBroadcast(true); } catch { } }); }
  hry() { this.hledej(); const t = Date.now(); for (const [k, h] of this.nalez) if (t - h.t > 7000) this.nalez.delete(k); return [...this.nalez.values()].filter(h => !h.moje); }
  ohlas() { if (!this.lobby || this.lobby.bezi) return; this.hledej(); const L = this.lobby, m = Buffer.from(JSON.stringify({ hra: 'mloci', id: this.id, port: this.port, jm: L.jm, lidi: this.K.filter(k => k.slot != null).length, max: L.sloty.filter(s => s.typ !== 'zavreno').length, misto: L.nazevMista, verze: L.verze })); const cil = new Set(['255.255.255.255', '127.0.0.1']); for (const a of rozhrani()) if (a && a.family === 'IPv4' && !a.internal) { const i = a.address.split('.').map(Number), n = a.netmask.split('.').map(Number); cil.add(i.map((x, k) => (x & n[k]) | (~n[k] & 255)).join('.')); } for (const c of cil) try { this.udp?.send(m, UDP, c, () => { }); } catch { } }
  // ---------- předsálí: hostitel nastavuje, ostatní si volí rasu a barvu
  zprava(k, z) {
    const L = this.lobby; switch (z.t) {
      case 'zaloz': if (L && this.K.some(q => q.host && q !== k)) return k.posli({ t: 'chyba', text: 'Na tomhle počítači už jedna hra čeká' }); k.host = true; k.jm = String(z.jm || 'Hostitel').slice(0, 24); this.lobby = { ...z.lobby, bezi: false }; k.slot = 0; this.lobby.sloty[0] = { ...this.lobby.sloty[0], typ: 'hrac', jm: k.jm }; clearInterval(this.oh); this.oh = setInterval(() => this.ohlas(), 1500); this.ohlas(); this.rozesli(); break;
      case 'pridej': { if (!L) return k.posli({ t: 'chyba', text: 'Hra už neexistuje' }); if (L.bezi) return k.posli({ t: 'chyba', text: 'Hra už běží' }); if (z.verze !== L.verze) return k.posli({ t: 'chyba', text: `Jiná verze hry (hostitel ${L.verze}, ty ${z.verze})` }); const i = L.sloty.findIndex(s => s.typ === 'volno'); if (i < 0) return k.posli({ t: 'chyba', text: 'Hra je plná' }); k.slot = i; k.jm = String(z.jm || 'Hráč').slice(0, 24); L.sloty[i] = { ...L.sloty[i], typ: 'hrac', jm: k.jm, hotov: false }; this.rozesli(); break; }
      case 'slot': { if (!L || L.bezi) return; const i = k.host ? z.i : k.slot, s = L.sloty[i]; if (!s) return; for (const p of ['rasa', 'barva', 'tym', 'hotov']) if (z.s[p] !== undefined && (k.host || i === k.slot)) s[p] = z.s[p]; if (k.host && i > 0 && z.s.typ && ['volno', 'ai', 'zavreno'].includes(z.s.typ)) { const q = this.K.find(q => q.slot === i); if (q) { q.posli({ t: 'chyba', text: 'Hostitel tě odpojil' }); q.slot = null; q.s.end(); } s.typ = z.s.typ; s.ob = z.s.ob ?? s.ob ?? 1; } if (k.host && z.s.ob !== undefined) s.ob = z.s.ob; this.rozesli(); break; }
      case 'nast': if (k.host && L && !L.bezi) { const m=z.lobby;
        for(const key of ['misto','nazevMista','vel','seed','k','m','mod','sdilet'])
          if(m[key]!==undefined)L[key]=m[key];
        if(Array.isArray(m.sloty))L.sloty.forEach((s,j)=>{
          const a=m.sloty[j];
          if(!a)return;
          if(Number.isInteger(a.tym))s.tym=a.tym;
          if(s.typ!=='hrac' && a.typ==='ai')s.typ='ai';
        }); this.rozesli(); } break;
      case 'pokec': if (k.slot != null) this.vsem({ t: 'pokec', od: k.jm, slot: k.slot, text: String(z.text).slice(0, 200) }); break;
      case 'start': if (k.host && L && !L.bezi) { L.bezi = true; clearInterval(this.oh); this.vsem({ t: 'start', lobby: L }); this.H = { n: 0, L: [], souc: new Map(), nacteno: new Set() }; } break;
      case 'nacteno': if (this.H) { this.H.nacteno.add(k); this.vsem({ t: 'cekam', jm: this.hraci().filter(q => !this.H.nacteno.has(q)).map(q => q.jm) }); if (this.hraci().every(q => this.H.nacteno.has(q)) && !this.H.cas) this.H.cas = setInterval(() => this.tah(), KROK); } break;
      case 'p': if (this.H && k.slot != null && z.p && this.H.L.length < 300) { this.H.L.push({ ...z.p, h: k.slot, vynut: undefined }); } break;
      case 'a': k.tah = z.n; if (z.s !== undefined && this.H) { const S = this.H.souc, e = S.get(z.n) || new Map(); e.set(k.slot, z.s); S.set(z.n, e); if (new Set(e.values()).size > 1 && !this.H.rozpad) { this.H.rozpad = true; this.vsem({ t: 'rozpad', n: z.n }); } if (S.size > 30) S.delete(S.keys().next().value); } break;
      case 'pauza': if (this.H && k.slot != null) { this.H.pauza = !!z.on; this.vsem({ t: 'pauza', on: this.H.pauza, jm: k.jm }); } break;
    }
  }
  hraci() { return this.K.filter(k => k.slot != null); }
  tah() { const H = this.H; if (!H || H.pauza) return; const zad = this.hraci().filter(k => H.n - k.tah > 14); if (zad.length) { if (!H.ceka) { H.ceka = Date.now(); this.vsem({ t: 'cekam', jm: zad.map(k => k.jm) }); } if (Date.now() - H.ceka > 45000) zad.forEach(k => k.s.destroy()); return; } if (H.ceka) { H.ceka = 0; this.vsem({ t: 'cekam', jm: [] }); } const L = H.L; H.L = []; this.vsem({ t: 'k', n: H.n++, L }); }
  rozesli() { for (const k of this.hraci()) k.posli({ t: 'lobby', lobby: this.lobby, ja: k.slot, host: !!k.host, adresy: k.host ? adresy().map(a => `${a}:${this.port}`) : undefined }); }
  vsem(o) { const s = JSON.stringify(o); for (const k of this.hraci()) k.posli(s); }
  pryc(k) { const i = this.K.indexOf(k); if (i < 0) return; this.K.splice(i, 1); if (k.slot == null || !this.lobby) return; if (this.H) { if (!this.hraci().length) return this.konec(); this.H.L.push({ c: 'ai', h: k.slot }); this.vsem({ t: 'odesel', jm: k.jm, slot: k.slot }); if (!this.H.cas && this.hraci().every(q => this.H.nacteno.has(q))) this.H.cas = setInterval(() => this.tah(), KROK); return; } if (k.host) { this.vsem({ t: 'chyba', text: 'Hostitel hru zrušil' }); this.konec(); } else { this.lobby.sloty[k.slot] = { ...this.lobby.sloty[k.slot], typ: 'volno', jm: '' }; this.rozesli(); } }
  konec() { clearInterval(this.oh); clearInterval(this.H?.cas); this.H = null; this.lobby = null; for (const k of this.K) { k.slot = null; k.host = false; } }
  // ---------- web: hra v prohlížeči pro ostatní počítače v síti
  stranka(q, r) { let p; try { p = decodeURIComponent(new URL(q.url, 'http://x').pathname); } catch { r.writeHead(400); return r.end(); } if (p === '/lan/hry') { r.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); return r.end(JSON.stringify({ hry: this.hry(), port: this.port, adresy: adresy() })); } if (p.endsWith('/')) p += 'index.html'; const f = path.normalize(path.join(this.koren, p)), rel = path.relative(this.koren, f); if (q.method !== 'GET' || rel.startsWith('..') || path.isAbsolute(rel) || !/^(index\.html|styl\.css|js|vendor|assets)([\\/]|$)/.test(rel)) { r.writeHead(404); return r.end(); } fs.stat(f, (e, st) => { if (e || !st.isFile()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYPY[f.split('.').pop()] || 'application/octet-stream', 'Content-Length': st.size, 'Cache-Control': 'no-cache' }); fs.createReadStream(f).on('error', () => r.destroy()).pipe(r); }); }
  zavri() { this.konec(); for (const k of [...this.K]) k.s.destroy(); this.http?.close(); this.http = null; try { this.udp?.close(); } catch { } this.udp = null; }
}
module.exports = { Lan, PORT };
if (require.main === module) { const L = new Lan(path.join(__dirname, '..')); L.spust(+process.argv[2] || PORT).then(p => { console.log(`Mloci běží na http://127.0.0.1:${p}/\nOstatní v síti: ${adresy().map(a => `http://${a}:${p}/`).join('  ')}\nUkončení: Ctrl+C`); }).catch(e => { console.error('Server se nespustil:', e.message); process.exit(1); }); }
