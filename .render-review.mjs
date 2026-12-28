import fs from 'node:fs';
const tabs=await (await fetch('http://localhost:9238/json/list')).json();
const ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
await new Promise(r=>ws.onopen=r);
let n=0;const pending=new Map();
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(m.error):p.resolve(m.result)}};
function send(method,params={}){return new Promise((resolve,reject)=>{const id=++n;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}))})}
await send('Page.enable');await send('Runtime.enable');
const [w,h,x,y]=process.argv.slice(2).map(Number);
await send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:false});
const script=await send('Page.addScriptToEvaluateOnNewDocument',{source:'localStorage.setItem("sharkExplore:world:v1",'+JSON.stringify(JSON.stringify({visited:['coral-reef'],location:{id:'coral-reef',x,y}}))+');'});
await send('Page.navigate',{url:'http://localhost:5188/explore'});
await new Promise(r=>setTimeout(r,9000));
const state=await send('Runtime.evaluate',{expression:'JSON.stringify({text:document.body.innerText.slice(0,500),canvas:[...document.querySelectorAll("canvas")].map(c=>[c.width,c.height,c.getBoundingClientRect().width,c.getBoundingClientRect().height]),storage:localStorage.getItem("sharkExplore:world:v1")})',returnByValue:true});
console.log(state.result.value);
const shot=await send('Page.captureScreenshot',{format:'png'});
fs.writeFileSync('C:/Users/Sreenidhi/.codex/visualizations/2026/10/30/01a18bf1-a49a-7bb3-ae1c-01bdc8dfaaee/review-'+w+'-'+x+'.png',Buffer.from(shot.data,'base64'));
await send('Page.removeScriptToEvaluateOnNewDocument',{identifier:script.identifier});ws.close();
