import assert from 'node:assert/strict';
import {Svet} from '../js/sim/svet.js';
import {MISTA} from '../js/mista.js';
for(const misto of ['sibir','afrika','kontinent']){
 for(const sdilet of [true,false]){
  const hraci=Array.from({length:6},(_,i)=>({rasa:['lide','mloci','zahr'][i%3],tym:i%2,start:[0,3,1,4,2,5][i],ai:i?1:null}));
  const w=new Svet({mapa:{misto,vel:MISTA[misto].vel,seed:123,hracu:6,sdilet},hraci});
  const s=w.s;
  const ally=[...s.e.values()].find(e=>e.vl===2);
  assert.equal(w.vidi(s.hr[0].pohled,ally),sdilet);
  assert.equal(w.vidi(s.hr[1].pohled,ally),false);
  for(let i=0;i<180;i++)w.krok([]);
  const loaded=new Svet({stav:structuredClone(s)});
  assert.equal(loaded.s.hr[2].pohled,sdilet?0:2);
  for(const e of [...s.e.values()])if(e.vl%2)w.zabij(e);
  w.konec();assert.equal(s.konec.tym,0);
  console.log(misto,sdilet,'OK');
 }
}
