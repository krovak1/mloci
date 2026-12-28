import {strana,foto,konec} from './hraj.mjs';const cek=ms=>new Promise(r=>setTimeout(r,ms));const p=await strana();await cek(1500);await foto(p,'/tmp/a.jpg');
// mise 1
await p.evaluate(()=>Hra.mise('m1',1));await p.waitForFunction('Hra.bezi',{timeout:200000});await cek(3000);await p.evaluate(()=>{for(let i=0;i<40;i++)Hra.tik([]);Hra.hud.krok()});await cek(1500);await foto(p,'/tmp/b.jpg');
// bitva, zrychleně 7 minut za AI, pak výběr armády
await p.evaluate(()=>{const s=(typ,rasa,tym,barva)=>({typ,rasa,tym,barva,ob:2});const L={seed:5,misto:'giza',vel:96,k:600,m:200,sloty:[s('hrac','lide',0,'#2f6fe0'),s('ai','zahr',1,'#8a3fd0')]};return Hra.bitka(L)});await p.waitForFunction('Hra.bezi',{timeout:200000});
await p.evaluate(()=>{Hra.pauza=true;const W=Hra.W;W.s.hr[0].ai={ob:2};for(let i=0;i<900*5.6|0;i++){W.krok();if(W.s.konec)break;W.ud.length=0}W.s.hr[0].ai=null;Hra.S.pred();Hra.S.po();const V=[...W.s.e.values()].filter(e=>e.vl==0);const A=V.filter(e=>!['zenista'].includes(e.typ)&&!e.pr);Hra.zvol(A);if(A[0]){Hra.S.K.x=A[0].x;Hra.S.K.z=A[0].z};Hra.S.K.d=52;Hra.pauza=false});await cek(9000);await foto(p,'/tmp/c.jpg');
await p.evaluate(()=>{const b=[...Hra.W.s.e.values()].find(e=>e.vl==0&&e.typ=='lide_tov');if(b){Hra.zvol([b]);Hra.S.K.x=b.x;Hra.S.K.z=b.z;Hra.hud.krok()}});await cek(1500);await p.mouse.move(1290,765);await cek(1200);await foto(p,'/tmp/d.jpg');console.log(await p.evaluate(()=>[Hra.fps.toFixed(1),Hra.W.s.tik,Hra.W.s.e.size].join(' ')));
// uložení a načtení
console.log(await p.evaluate(async()=>{await Hra.uloz('1');const t=Hra.W.s.tik;await Hra.nacti('1');const a=Hra.W.s.tik;for(let i=0;i<200;i++)Hra.W.krok();return [t,a,Hra.W.s.tik,Hra.bezi].join()}));await konec();
