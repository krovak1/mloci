// node test/foto.mjs url vystup.jpg [js] – snímek stránky v bezhlavém Chromu
import puppeteer from 'puppeteer-core';
const [,, ...A]=process.argv;const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--window-size=1600,900'],protocolTimeout:600000});
for(let i=0;i<A.length;i+=2){const p=await b.newPage();await p.setViewport({width:1600,height:900});p.on('console',m=>{const t=m.text();if(!/GPU stall|willReadFre/.test(t))console.log('[web]',t.slice(0,600))});p.on('pageerror',e=>console.log('CHYBA',e.message,e.stack?.slice(0,400)));await p.goto(A[i],{timeout:120000});try{await p.waitForFunction('window.hotovo',{timeout:90000,polling:300})}catch(e){console.log('nedoběhlo')}console.log(await p.evaluate('window.info||""'));await p.screenshot({path:A[i+1],type:'jpeg',quality:88});await p.close()}
await b.close();
