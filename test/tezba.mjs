import assert from 'node:assert/strict';
import {Svet} from '../js/sim/svet.js';
import {zalozMisi} from '../js/sim/mise.js';
import {D,role} from '../js/sim/data.js';
const kapacity={krystal:10000,vrt:30000};
function svet(rasa, k) {
  return new Svet({mapa:{seed:15,misto:'praha',kapacity:k},hraci:[{rasa,tym:0}],bezZakladen:true});
}
function over(w,k,m){
  for(const l of w.s.loz.values())assert.deepEqual([l.k,l.plno],Array(2).fill(l.dr==='m'?m:k));
}
over(svet('lide'),5000,15000);
over(svet('lide',{krystal:0,vrt:Infinity}),5000,15000);
over(zalozMisi('m1',1,null,kapacity),10000,30000);
for(const rasa of ['lide','mloci','zahr']){
 const w=svet(rasa,kapacity),s=w.s;
 over(w,10000,30000);
 const list=[...s.loz.values()], k=list[0], m=list.find(l=>l.dr==='m');
 const worker=w.jednotka(role[rasa].delnik,0,k.x,k.z);
 const mine=(id)=>{worker.nes=null;worker.fr=[{id,c:'tez'}];for(let i=0;i<60&&!worker.nes;i++){s.tik++;w.tezi(worker,D[worker.typ],w.st(worker),worker.fr[0],()=>worker.fr.shift())}return worker.nes.n};
 k.k=8;
 assert.equal(mine(k.id),6);assert.equal(mine(k.id),2);
 assert.equal(k.k,0);assert.equal(w.blok[w.pc(k.x,k.z)],0);
 assert(s.loz.get(list[1].id).k===10000);
 const b=w.postav(role[rasa].tez,0,m.x,m.z,1);
 worker.x=b.x;worker.z=b.z;m.k=7;
 assert.equal(mine(b.id),5);assert.equal(mine(b.id),2);
 for(let i=0;i<5;i++)assert.equal(mine(b.id),1);
 assert.equal(m.k,0);assert.equal(m.bud,b.id);
 s.loz.get(list[1].id).k=4321;
 const loaded=new Svet({stav:structuredClone(s)});
 assert.equal(loaded.blok[loaded.pc(k.x,k.z)],0);
 assert.equal(loaded.s.loz.get(list[1].id).k,4321);
 assert.equal(loaded.s.loz.get(m.id).k,0);
 w.zabij(b);assert.equal(m.k,0);
 const b2=w.postav(role[rasa].tez,0,m.x,m.z,1);
 assert.equal(mine(b2.id),1);
 console.log(rasa,'OK');
}
