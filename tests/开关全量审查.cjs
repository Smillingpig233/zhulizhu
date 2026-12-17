const {spawn}=require('node:child_process'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..'),profile=fs.mkdtempSync(path.join(root,'pig-open-all-'));let ws;
const edge=spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',['--headless','--disable-gpu','--no-first-run','--disable-background-networking','--disable-crash-reporter','--remote-debugging-address=127.0.0.1','--remote-debugging-port=0','--user-data-dir='+profile,pathToFileURL(path.resolve(process.argv[2]||path.join(root,'index.html'))).href],{stdio:'ignore',env:{...process.env,TEMP:profile,TMP:profile}});
let launchError;edge.on('error',e=>{launchError=e});
async function check(){
 const all=s=>[...document.querySelectorAll(s)],assert=(ok,label)=>{if(!ok)throw Error(label)};
 await new Promise((resolve,reject)=>{let n=0,t=setInterval(()=>{if(all('.card').length){clearInterval(t);resolve()}else if(++n>100){clearInterval(t);reject(Error('目录未加载完成'))}},100)});
 const expand=document.querySelector('#catalog-mode');if(expand.getAttribute('aria-expanded')!=='true')expand.click();
 assert(all('.card').length===Number(document.querySelector('[data-tool-count]').textContent),'完整目录数量');
 const ids=all('.card [data-open]').map(x=>x.dataset.open),errors=[];assert(getComputedStyle(document.querySelector('.hero')).borderRadius==='30px','hero refresh');assert(document.querySelector('#resultSummary').textContent.includes(String(ids.length)),'result counter');
 const record=e=>errors.push({id:document.querySelector('#toolName').textContent,error:String(e.error||e.reason||e.message)});
 window.addEventListener('error',record);window.addEventListener('unhandledrejection',record);
  for(const id of ids){
   try{
     const button=document.querySelector(`[data-open="${id}"]`); assert(button, id+' missing button'); button.click();
     await new Promise(r=>setTimeout(r,100));
     const work=document.querySelector('#work'); assert(document.querySelector('#modal').open,id+' modal not open'); assert(work.childElementCount>0,id+' empty work panel');
      document.querySelector('#close').click(); await new Promise(r=>setTimeout(r,25)); assert(!document.querySelector('#modal').open,id+' modal did not close');assert(!work.childElementCount,id+' panel not cleaned');
   }catch(e){errors.push({id,error:String(e)}); try{document.querySelector('#modal').close()}catch{}; document.querySelector('#work').replaceChildren()}
  }
  try{
   document.querySelector('[data-open="compress"]').click();
   const work=document.querySelector('#work'),canvas=document.createElement('canvas');canvas.width=32;canvas.height=24;
   const ctx=canvas.getContext('2d');ctx.fillStyle='#db83a1';ctx.fillRect(0,0,32,24);
   const png=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
   const items=new DataTransfer();for(let i=0;i<10;i++)items.items.add(new File([png],`audit-${i}.png`,{type:'image/png'}));
   const input=work.querySelector('[data-file]');input.files=items.files;input.dispatchEvent(new Event('change',{bubbles:true}));
   work.querySelector('[data-run]').click();
   for(let i=0;i<100&&work.querySelectorAll('[data-queue] a[download]').length<10;i++)await new Promise(r=>setTimeout(r,50));
   const outputs=[...work.querySelectorAll('[data-queue] a[download]')];assert(outputs.length===10,'批量压缩没有生成十份文件');
   for(const output of outputs){const blob=await (await fetch(output.href)).blob();assert(blob.type==='image/jpeg'&&blob.size>0&&blob.size<=204800,'压缩成品格式或大小错误');}
   let zipLink;for(let i=0;i<100&&!zipLink;i++){zipLink=work.querySelector('a[download$=".zip"][href]');if(!zipLink)await new Promise(r=>setTimeout(r,50));}
   assert(zipLink,'没有生成 ZIP 下载链接');
   const archive=await (await fetch(zipLink.href)).arrayBuffer(),zip=new DataView(archive),names=[];
   for(let offset=0;offset+30<zip.byteLength&&zip.getUint32(offset,true)===0x04034b50;){
    const bytes=zip.getUint32(offset+18,true),nameSize=zip.getUint16(offset+26,true),extra=zip.getUint16(offset+28,true),start=offset+30+nameSize+extra;
    assert(bytes>2&&bytes<=204800&&start+bytes<=zip.byteLength&&zip.getUint16(start)===0xffd8,'ZIP 条目不是预期的 JPEG');
    names.push(new TextDecoder().decode(new Uint8Array(archive,offset+30,nameSize)));offset=start+bytes;
   }
   assert(names.join('|')===outputs.map(a=>a.download).join('|'),'ZIP 内的文件数量、名称或顺序不匹配');
   document.querySelector('#close').click();await new Promise(r=>setTimeout(r,25));
  }catch(e){errors.push({id:'compress-10',error:String(e)});}
  try{
   document.querySelector('[data-open="lines"]').click();
   const work=document.querySelector('#work');work.querySelector('[data-example]').click();
   assert(work.querySelector('textarea[readonly]').value.split('\n').length===3,'文本去重示例错误');
   const toggle=work.querySelector('input[type=checkbox]');toggle.click();
   assert(work.querySelector('[data-copy]').disabled&&!work.querySelector('textarea[readonly]').value,'去重设置更新后旧结果未清除');
   document.querySelector('#close').click();await new Promise(r=>setTimeout(r,25));
  }catch(e){errors.push({id:'lines-example',error:String(e)});}
  try{
   await new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='vendor/pdf-lib-1.17.1.min.js';script.onload=resolve;script.onerror=reject;document.head.append(script);});
   const pdfs=await Promise.all([200,300].map(async width=>{const pdf=await PDFLib.PDFDocument.create();pdf.addPage([width,400]);return new File([await pdf.save()],`${width}.pdf`,{type:'application/pdf'});}));
   document.querySelector('[data-open="pdf"]').click();
   const work=document.querySelector('#work'),picker=work.querySelector('[data-file]'),items=new DataTransfer();
   pdfs.forEach(file=>items.items.add(file));picker.files=items.files;picker.dispatchEvent(new Event('change',{bubbles:true}));
   work.querySelectorAll('[data-list] li')[1].querySelector('button').click();work.querySelector('[data-run]').click();
   for(let i=0;i<100&&!work.querySelector('[data-result] a');i++)await new Promise(r=>setTimeout(r,50));
   const result=work.querySelector('[data-result] a');assert(result,'PDF 合并未生成下载');
   const merged=await PDFLib.PDFDocument.load(await (await fetch(result.href)).arrayBuffer());
   assert(merged.getPages().map(p=>p.getWidth()).join(',')==='300,200','PDF 合并未保留调整后的文件顺序');
   document.querySelector('#close').click();await new Promise(r=>setTimeout(r,25));
  }catch(e){errors.push({id:'pdf-merge-order',error:String(e)});}
  window.removeEventListener('error',record);window.removeEventListener('unhandledrejection',record);
 const pig=document.querySelector('.mascot .pig');await pig.decode();assert(pig.naturalWidth>0,'插画未加载');
 assert(pig.getAnimations().length===0,'猪形象仍在移动');
 return {opened:ids.length,errors,fall:getComputedStyle(document.querySelector('.hero .studio-fall i')).animationName,viewport:innerWidth,content:document.documentElement.scrollWidth};
}
(async()=>{
 try{
  let port;for(let i=0;i<100&&!port;i++){if(launchError)throw launchError;if(edge.exitCode!==null)throw Error('Edge exited: '+edge.exitCode);await new Promise(r=>setTimeout(r,100));try{port=fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split('\n')[0]}catch{}}
  if(!port)throw Error('Edge port missing');
  const pages=await(await fetch('http://127.0.0.1:'+port+'/json')).json();ws=new WebSocket(pages.find(p=>p.url.includes('index.html')).webSocketDebuggerUrl);
  await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});let seq=0;const pending=new Map();
  ws.onmessage=({data})=>{const msg=JSON.parse(data);if(pending.has(msg.id)){pending.get(msg.id)(msg);pending.delete(msg.id)}};
  const cmd=(method,params={})=>new Promise((r,j)=>{const id=++seq;const timeout=setTimeout(()=>{pending.delete(id);j(Error('Timeout: '+method))},70000);pending.set(id,msg=>{clearTimeout(timeout);msg.error?j(Error(msg.error.message)):r(msg)});ws.send(JSON.stringify({id,method,params}));});
  const evaluate=async expression=>{const {result}=await cmd('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(result.exceptionDetails)throw Error(result.exceptionDetails.exception?.description||result.exceptionDetails.text);return result.result.value;};
  await cmd('Emulation.setDeviceMetricsOverride',{width:1440,height:960,deviceScaleFactor:1,mobile:false});
  await cmd('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]});
  const result=await evaluate(`(${check})()`);
  console.log(JSON.stringify(result,null,2));if(result.errors.length)throw Error('工具打开或关闭时发现异常');
  if(result.fall!=='studio-drift'||!await evaluate(`[...document.querySelectorAll('.studio-rail,.studio-band')].every(x=>getComputedStyle(x).display!=='none'&&getComputedStyle(x.firstElementChild).animationName!=='none'&&getComputedStyle(x).pointerEvents==='none')`))throw Error('飘落装饰未启用');
  if(!await evaluate(`(()=>{const b=document.querySelector('#ambient-toggle'),p=document.querySelector('.studio-band i');b.click();const paused=b.getAttribute('aria-pressed')==='true'&&getComputedStyle(p).animationPlayState==='paused'&&getComputedStyle(p).visibility==='hidden';b.click();return paused&&b.getAttribute('aria-pressed')==='false'&&getComputedStyle(p).animationPlayState==='running'&&getComputedStyle(p).visibility==='visible';})()`))throw Error('暂停或恢复飘落失败');
  await cmd('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  if(!await evaluate(`[...document.querySelectorAll('.studio-fall')].every(x=>getComputedStyle(x).display==='none')`))throw Error('减少动态效果未生效');
  await cmd('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
  const mobile=await evaluate('({viewport:innerWidth,content:document.documentElement.scrollWidth})');if(mobile.content>mobile.viewport)throw Error('手机布局横向溢出');console.log(JSON.stringify({mobile,reducedMotion:true}));
 }catch(e){console.error(e);process.exitCode=1}
 finally{
  ws?.close();edge.kill();
  if(edge.exitCode===null&&edge.signalCode===null&&!launchError)await new Promise(r=>{const timeout=setTimeout(r,3000);edge.once('exit',()=>{clearTimeout(timeout);r()});});
  if(path.dirname(profile)===root&&path.basename(profile).startsWith('pig-open-all-'))try{fs.rmSync(profile,{recursive:true,force:true,maxRetries:12,retryDelay:250});}catch(e){console.error('D 盘测试目录未能清除：',profile,e.message);process.exitCode=1;}
 }
})();
