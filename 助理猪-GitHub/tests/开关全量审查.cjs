const {spawn}=require('node:child_process'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{pathToFileURL}=require('node:url');
const root=path.resolve('工具箱测试版'),profile=fs.mkdtempSync(path.join(os.tmpdir(),'pig-open-all-'));let ws;
const edge=spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',['--headless','--disable-gpu','--no-first-run','--remote-debugging-address=127.0.0.1','--remote-debugging-port=0','--user-data-dir='+profile,pathToFileURL(path.join(root,'index.html')).href],{stdio:'ignore'});
async function check(){
 const all=s=>[...document.querySelectorAll(s)],assert=(ok,label)=>{if(!ok)throw Error(label)};
 await new Promise((resolve,reject)=>{let n=0,t=setInterval(()=>{if(all('.card').length===128){clearInterval(t);resolve()}else if(++n>100){clearInterval(t);reject(Error('目录未加载完成，当前 '+all('.card').length))}},100)});
 const ids=all('.card [data-open]').map(x=>x.dataset.open),errors=[];
 for(const id of ids){
   try{
     const button=document.querySelector(`[data-open="${id}"]`); assert(button, id+' missing button'); button.click();
     await new Promise(r=>setTimeout(r,100));
     const work=document.querySelector('#work'); assert(document.querySelector('#modal').open,id+' modal not open'); assert(work.childElementCount>0,id+' empty work panel');
     document.querySelector('#close').click(); await new Promise(r=>setTimeout(r,25)); assert(!document.querySelector('#modal').open,id+' modal did not close');
   }catch(e){errors.push({id,error:String(e)}); try{document.querySelector('#modal').close()}catch{}; document.querySelector('#work').replaceChildren()}
 }
 return {opened:ids.length,errors};
}
(async()=>{try{let port;for(let i=0;i<100&&!port;i++){await new Promise(r=>setTimeout(r,100));try{port=fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split('\n')[0]}catch{}}if(!port)throw Error('Edge port missing');const pages=await(await fetch('http://127.0.0.1:'+port+'/json')).json();ws=new WebSocket(pages.find(p=>p.url.includes('index.html')).webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let seq=0;const pending=new Map();ws.onmessage=({data})=>{const msg=JSON.parse(data);if(pending.has(msg.id)){pending.get(msg.id)(msg);pending.delete(msg.id)}};const cmd=(method,params={})=>new Promise(r=>{pending.set(++seq,r);ws.send(JSON.stringify({id:seq,method,params}))});const response=await cmd('Runtime.evaluate',{expression:`(${check})()`,awaitPromise:true,returnByValue:true});if(response.result.exceptionDetails)throw Error(response.result.exceptionDetails.exception.description);console.log(JSON.stringify(response.result.result.value,null,2));await cmd('Browser.close');}catch(e){console.error(e);process.exitCode=1}finally{ws?.close();edge.kill()}})();
