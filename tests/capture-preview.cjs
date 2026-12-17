const {spawn}=require('node:child_process');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..');
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'pig-refresh-preview-'));
const edge=spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',['--headless','--disable-gpu','--no-first-run','--remote-debugging-address=127.0.0.1','--remote-debugging-port=0','--window-size=1440,1000','--user-data-dir='+profile,pathToFileURL(path.join(root,'index.html')).href],{stdio:'ignore'});
let ws;
(async()=>{try{
 let port;for(let i=0;i<100&&!port;i++){await new Promise(resolve=>setTimeout(resolve,100));try{port=fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split('\n')[0]}catch{}}
 if(!port)throw Error('Edge port missing');
 const pages=await(await fetch(`http://127.0.0.1:${port}/json`)).json();
 const page=pages.find(p=>p.url.includes('index.html'));if(!page)throw Error('Preview tab missing');
 ws=new WebSocket(page.webSocketDebuggerUrl);await new Promise(resolve=>ws.onopen=resolve);
 let seq=0;const pending=new Map();ws.onmessage=({data})=>{const msg=JSON.parse(data);const done=pending.get(msg.id);if(done){pending.delete(msg.id);done(msg)}};
 const cmd=(method,params={})=>new Promise(resolve=>{pending.set(++seq,resolve);ws.send(JSON.stringify({id:seq,method,params}))});
 async function evaluate(expression){const reply=await cmd('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(reply.result.exceptionDetails)throw Error(reply.result.exceptionDetails.exception.description);return reply.result.result.value}
 await evaluate(`new Promise((resolve,reject)=>{let n=0;const t=setInterval(()=>{if(document.querySelectorAll('.card').length>0&&Number(document.querySelector('[data-tool-count]')?.textContent)>0){clearInterval(t);resolve(true)}else if(n++>100){clearInterval(t);reject(Error('catalog missing'))}},100)})`);
 await cmd('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});
 const desktop=await cmd('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});fs.writeFileSync(path.join(root,'首页预览.png'),Buffer.from(desktop.result.data,'base64'));
 await cmd('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
 const mobile=await evaluate('({viewport:innerWidth,content:document.documentElement.scrollWidth,tools:document.querySelectorAll(".card").length})');if(mobile.content>mobile.viewport+1)throw Error('Mobile overflow '+JSON.stringify(mobile));
 const screenshot=await cmd('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});fs.writeFileSync(path.join(root,'手机预览.png'),Buffer.from(screenshot.result.data,'base64'));
 console.log(JSON.stringify({desktop:'首页预览.png',mobile:'手机预览.png',...mobile}));
 }catch(e){console.error(e);process.exitCode=1}finally{ws?.close();edge.kill()}})();
