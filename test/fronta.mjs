import assert from 'node:assert/strict';
import {Svet} from '../js/sim/svet.js';
import {D,role} from '../js/sim/data.js';
for(const rasa of ['lide','mloci','zahr']){
 const w=new Svet({mapa:{seed:15,misto:'praha'},hraci:[{rasa,tym:0},{rasa,tym:1}]});
 const b=[...w.s.e.values()].find(e=>!e.vl&&D[e.typ].role==='hq');
 const p=w.s.hr[0], k=p.k, m=p.m;
 const cmd=(c,uid)=>w.prikaz({c,h:0,j:[b.id],typ:role[rasa].delnik,uid});
 for(let i=0;i<3;i++)cmd('vyrob');
 for(let i=0;i<8;i++)w.krok([]);
 const pop=p.pop;
 assert.ok(b.pr[0].b);
 cmd('zrus',2);cmd('zrus',2);
 assert.deepEqual(b.pr.map(q=>q.uid),[1,3]);
 cmd('zrus',1);assert.ok(p.pop<pop);
 cmd('zrus');assert.deepEqual([p.k,p.m,b.pr.length],[k,m,0]);
 console.log(rasa,'OK');
}
