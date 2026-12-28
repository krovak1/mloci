import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { MISE, KDO } from '../js/kampan.js';
import { DENIK } from '../js/film.js';
import { zalozMisi } from '../js/sim/mise.js';
import { klic, odmlka, projev } from '../js/zvuk.js';

const soubor = p => new URL('../assets/dabing/' + p, import.meta.url);
const seznam = new Set(JSON.parse(readFileSync(soubor('seznam.json'))));
for (const r of JSON.parse(readFileSync(soubor('texty.json')))) {
  assert(seznam.has(r.id) && statSync(soubor(r.id + '.mp3')).size > 1000, r.id);
}
assert(odmlka('Kdo?') < odmlka('Čekej…'));
assert(projev(KDO.hana.h, 'Utíkejte!') > projev(KDO.hana.h, 'Ticho.'));
for (const m of MISE) {
  assert(DENIK[m.id]?.[1], m.id);
  const W = zalozMisi(m.id);
  for (let i = 0; i < 30; i++) {
    W.krok();
    if (W.s.tik % 5 === 0) W.mise.krok();
  }
  const filmy = W.ud.filter(u => u.film === 'uvod');
  assert.equal(filmy.length, 1, m.id);
  for (const [kdo, text] of filmy[0].R) assert(seznam.has(klic(KDO[kdo].h, text)), text);
  assert(W.mise.L(0).length && !W.s.konec, m.id);
}
console.log(MISE.length, 'úvodů a', seznam.size, 'nahrávek v pořádku.');
