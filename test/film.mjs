import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { MISE, KDO } from '../js/kampan.js';
import { DENIK } from '../js/film.js';
import { zalozMisi } from '../js/sim/mise.js';
import { klic, odmlka, projev } from '../js/zvuk.js';

const soubor = p => new URL('../assets/dabing/' + p, import.meta.url);
const seznam = new Set(JSON.parse(readFileSync(soubor('seznam.json'))));
for (const r of JSON.parse(readFileSync(soubor('texty.json')))) {
  assert(seznam.has(r.id), r.id);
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

// Both languages share stable Czech event IDs, including old campaign saves.
const { EN } = await import('../js/en.js');
const { translate } = await import('../js/jazyk.js');
const { DOSLOV } = await import('../js/kampan.js');
const enFile = p => new URL('../assets/english/' + p, import.meta.url);
for (const bank of [soubor, enFile]) {
const enIds = new Set();
for (const [i, block] of JSON.parse(readFileSync(bank('index.json'))).entries()) {
  const data = readFileSync(bank(i + '.bin'));
  assert.equal(data.length, block.bytes);
  let offset = 0;
  for (const [id,start,end] of block.lines) {
    assert.equal(start,offset);
    assert(end-start > 1000 && !enIds.has(id));
    assert.equal(data.toString('ascii',start,start+3),'ID3');
    offset = end;
    enIds.add(id);
  }
  assert.equal(offset,data.length);
}
assert.deepEqual(enIds,seznam);
}
for (const r of JSON.parse(readFileSync(soubor('texty.json')))) assert(EN[r.text],r.text);
for (const m of MISE) for (const t of [m.uvod,...DENIK[m.id]]) assert(EN[t],t);
assert(EN[DOSLOV]);
assert.equal(translate('I. Pobřeží'),'I. The Coast');
assert.equal(translate('Nový úkol: Postav Kasárna'),'New objective: Build a Barracks');
assert.equal(translate('Útok'), 'Attack');
console.log(seznam.size, 'Czech and English clips, subtitles and mission diaries OK.');

import { prolog, epilog } from '../js/kronika.js';
for (const [shots, seconds] of [[prolog, 120], [epilog, 69]]) {
  assert.equal(shots.reduce((sum, shot) => sum + shot[0], 0), seconds);
  for (const [duration, target, distance, effect, cs, en, text, line] of shots) {
    assert(duration > 0 && distance > 0 && effect && cs && en && text && line);
    assert(['ostrov','stanice','mlok','pobrezi','hana','oddil','spojenci'].includes(target));
  }
}
for(const language of ['cs','en']){
  for(let i=0;i<prolog.length+epilog.length;i++){
    const clip=new URL('../assets/kronika/'+language+i+'.mp3',import.meta.url);
    assert(statSync(clip).size>10000,clip.href);
    assert.equal(readFileSync(clip).subarray(0,3).toString(),'ID3');
  }
}
console.log('32 narration files OK');

for(const language of ['cs','en']){
  for(const {id} of MISE){
    const clip=new URL('../assets/kronika/'+language+id+'.mp3',import.meta.url);
    assert(statSync(clip).size>10000,clip.href);
    assert.equal(readFileSync(clip).subarray(0,3).toString(),'ID3');
  }
}
for(const text of [...MISE.map(m=>m.uvod),DOSLOV]) assert(seznam.has(klic(KDO.vyp.h,text)),text);
console.log('36 diary recordings, all campaign briefings and final speech OK.');
