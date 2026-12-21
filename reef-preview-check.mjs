import {spawn} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
const server=spawn(process.execPath,['node_modules/serve/build/main.js','-s','-l','5193'],{stdio:'ignore'});
const chrome=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=9233','--user-data-dir='+process.cwd()+'/.reef-check-profile','about:blank'],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
try{
 for(let i=0;i<60;i++){try{const r=await fetch('http://127.0.0.1:5193/explore');if(r.ok)break;}catch{}await sleep(250);}
 let pages;
 for(let i=0;i<60;i++){try{pages=await(await fetch('http://127.0.0.1:9233/json/list')).json();break;}catch{await sleep(200);}}
 if(!pages)throw Error('Chrome unavailable');
 const ws=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl);
 await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});
 let seq=0;const pending=new Map(),errors=[];
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id);}else if(m.method==='Runtime.exceptionThrown'||m.method==='Network.loadingFailed')errors.push(m.params);};
 const send=(method,params={})=>new Promise((r,j)=>{const id=++seq;const timer=setTimeout(()=>j(Error(method)),15000);pending.set(id,m=>{clearTimeout(timer);r(m);});ws.send(JSON.stringify({id,method,params}));});
 await send('Runtime.enable');await send('Network.enable');
 await send('Emulation.setDeviceMetricsOverride',{width:1100,height:700,deviceScaleFactor:1,mobile:false});
 await send('Page.navigate',{url:'http://127.0.0.1:5193/explore'});
 for(let i=0;i<60;i++){const r=await send('Runtime.evaluate',{expression:"!!document.querySelector('.explore-region-indicator')",returnByValue:true});if(r.result?.result?.value)break;await sleep(250);}
 const dir='C:/Users/Sreenidhi/.codex/visualizations/2026/10/30/01a18bf1-a49a-7bb3-ae1c-01bdc8dfaaee/';
 for(const [name,id,x,y] of [['coral-reef','coral-reef',700,340],['reef-join','coral-reef',20,340]]){
   await send('Page.navigate',{url:'http://127.0.0.1:5193/assets/explore/coral-reef/manifest.json'});
   await sleep(700);
   const saved=await send('DOMStorage.setDOMStorageItem',{storageId:{securityOrigin:'http://127.0.0.1:5193',isLocalStorage:true},
     key:'sharkExplore:world:v1',value:JSON.stringify({visited:['coral-reef','open-blue'],location:{id,x,y}})});
   console.log('Saved',JSON.stringify(saved.result));
   await send('Page.navigate',{url:'http://127.0.0.1:5193/explore?preview='+name});
   for(let i=0;i<100;i++){const r=await send('Runtime.evaluate',{expression:"document.querySelector('.explore-region-indicator')?.textContent",returnByValue:true});if(r.result?.result?.value==='Coral Reef')break;await sleep(300);}
   await sleep(1000);
   const state=await send('Runtime.evaluate',{expression:"JSON.stringify({region:document.querySelector('.explore-region-indicator')?.textContent,error:document.querySelector('.explore-error')?.textContent,canvas:!!document.querySelector('canvas')})",returnByValue:true});
   console.log(name,state.result?.result?.value);
   const shot=await send('Page.captureScreenshot',{format:'png'});
   await writeFile(dir+name+'-game.png',Buffer.from(shot.result.data,'base64'));
 }
 console.log('Browser errors',JSON.stringify(errors).slice(0,1800));ws.close();
}finally{chrome.kill();server.kill();}
