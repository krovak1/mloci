import assert from 'node:assert/strict';
import {zalozMisi,napoj} from '../js/sim/mise.js';
import {Svet} from '../js/sim/svet.js';
import {TPS} from '../js/sim/data.js';
import {MISE} from '../js/kampan.js';
function step(m,t){m.s.tik=t*TPS;m.krok()}
function restore(m){
 const stav=structuredClone(m.s);
 delete stav.mise.p.velitelstvi;
 return napoj(new Svet({stav}));
}
for(const obt of [0,1,2])for(const {id} of MISE){
 const m=zalozMisi(id,obt).mise;
 step(m,2);
 assert(!m.s.konec,id);
 assert(m.s.mise.cile.length,id);
 if(['m1','m3','m4','m6','m7','m8','m12','m13','m18'].includes(id)){
  const old=restore(m);
  for(const vl of id==='m18'?[1,3]:[1]){
   const h=m.hlavni(vl);
   assert(h,id);
   assert.equal(h.id,old.hlavni(vl)?.id,id);
   m.W.zabij(h);
   assert(!m.hlavni(vl) && m.bud(vl)>0,id);
  }
  if(id==='m4'){
   for(const i of m.p.v.slice(0,2))m.W.zabij(m.s.e.get(i));
   step(m,4);assert(!m.je('hn'));
   m.W.zabij(m.s.e.get(m.p.v[2]));step(m,6);
   assert(m.je('hn'));step(m,19);assert.equal(m.s.konec.tym,0);
   const v=zalozMisi(id,obt).mise;
   step(v,2);
   for(const i of v.p.v)v.W.zabij(v.s.e.get(i));
   step(v,3);assert(!v.je('hn'));assert.equal(v.znackyVrtaku().length,1);
   const h=v.hlavni();v.W.zabij(h);
   v.W.postav(h.typ,1,h.x,h.z,1);
   const loaded=restore(v);step(loaded,4);
   assert(loaded.je('hn'));assert.equal(loaded.znackyVrtaku().length,0);
   step(loaded,17);assert.equal(loaded.s.konec.tym,0);
  }
  if(id==='m18'){
    step(m,8);assert(m.zije(m.p.sid));assert(!m.s.konec);
    m.W.zabij(m.s.e.get(m.p.sid));step(m,10);step(m,40);assert.equal(m.s.konec.tym,0);
  }
 }
 console.log(id,obt,'OK')
}
