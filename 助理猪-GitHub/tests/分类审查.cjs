const {spawn}=require('node:child_process'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..'),profile=fs.mkdtempSync(path.join(os.tmpdir(),'pig-categories-'));
const edge=spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',['--headless','--disable-gpu','--no-first-run','--remote-debugging-address=127.0.0.1','--remote-debugging-port=0','--user-data-dir='+profile,pathToFileURL(path.join(root,'index.html')).href],{stdio:'ignore'});
let ws;
async function check(){
 const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],assert=(ok,label)=>{if(!ok)throw Error(label)};
 await new Promise((resolve,reject)=>{let attempts=0;const timer=setInterval(()=>{if(all('.card').length){clearInterval(timer);resolve()}else if(++attempts>100){clearInterval(timer);reject(Error('页面未加载工具目录：'+all('.card').length+'；筛选：'+$('#filters').textContent+'；新增包：'+[window.newTextEncodeCatalog?.length,window.newDevMathCatalog?.length,window.newDateLifeCatalog?.length,window.newVisualSecurityCatalog?.length,window.newWritingSeoCatalog?.length,window.newRemainingCatalog?.length].join(',')))}},100)});
 const expected=['PDF','图片','图片生成','视频','音频','文本','开发','设计','随机','数学','换算','生活计算','日期时间','专注','网络SEO','密码安全','写作内容','趣味娱乐','实用杂项','小游戏'];
 assert(all('#filters button').map(x=>x.textContent).join('|')===['全部',...expected].join('|'),'filter labels/order: '+all('#filters button').map(x=>x.textContent).join('|'));
 assert(all('.card').length>=128,'at least original 128 tools');
 const entries=all('.card').map(x=>({id:x.querySelector('[data-open]').dataset.open,group:x.querySelector('.card-category').textContent,title:x.querySelector('h3').textContent}));
 assert(new Set(entries.map(x=>x.id)).size===entries.length,'unique ids');
 const groups=Object.fromEntries(expected.map(g=>[g,entries.filter(x=>x.group===g).map(x=>x.id)]));
 const belongs=(g,ids)=>ids.forEach(id=>assert(groups[g].includes(id),id+' should be '+g));
 belongs('PDF',['pdf','imgpdf','pdfimg','pdftext','pdfpages','docpdfrotate','docpdfdelete','docpdfreverse','docpdfsplit','docpdfblank','docpdfinfo','docpdfsizes','docpdfnumber','office-excel-word','office-word-pdf','office-xlsx-pdf','office-word-excel','office-pdf-word']);
 belongs('图片',['compress','resize','imgformat','imggray','imgflip','imgrotate','imgpixel','imgbright','imgwatermark','imground','docimgcrop','docimginvert','docimgcontrast','docimgsaturate','docimgborder','docimgmirror','docimgcompress']);
 belongs('视频',['medvinfo','medframe','medsheet','medcover','medcropframe','medvtrim','medvmute','medextract']);
 belongs('音频',['medformat','medcenter','medisolate','medtrim','medmerge','medmute','medspeed','medfade','medgain','medsplit','medwave','medspectrum','medpeaks','medinfo','medreverse','medsilence','medmono']);
 belongs('设计',['colors','palette','gradient','contrast','initials','cssshadow','cssgradient']);
 belongs('随机',['randomnum','dice','coin','randompick']);
 belongs('换算',['units','u-temperature','u-byte']);
 belongs('生活计算',['bmi','tip','split','discount']);
 belongs('日期时间',['dates','age','dateadd','u-birthday-days','u-year-progress','u-week-number','u-timestamp','u-timezone']);
 belongs('专注',['timer']);
 assert(groups['文本'].includes('difftext')&&groups['文本'].includes('markdownlist'),'text belongs');
 assert(groups['开发'].includes('json')&&groups['开发'].includes('urlcode')&&groups['开发'].includes('u-data-url'),'development belongs');
 for(const g of expected){const btn=all('#filters button').find(x=>x.textContent===g);btn.click();const shown=all('.card');assert(shown.length===groups[g].length,'filter count '+g);assert(shown.every(x=>x.querySelector('.card-category').textContent===g),'filter group '+g);}
 all('#filters button').find(x=>x.textContent==='全部').click();
 $('#q').value='PDF';$('#q').dispatchEvent(new Event('input'));assert(all('.card').some(x=>x.querySelector('[data-open=pdf]')),'search pdf');
 $('#q').value='温标';$('#q').dispatchEvent(new Event('input'));assert(all('.card').some(x=>x.querySelector('[data-open=u-temperature]')),'search conversion');
 $('#q').value='';$('#q').dispatchEvent(new Event('input'));
 $('[data-fav=docpdfrotate]').click();$('#favorites').click();assert(all('.card').some(x=>x.querySelector('[data-open=docpdfrotate]')),'favorite preserved');
 $('#favorites').click();const selected=$('[data-open=docpdfrotate]');selected.click();assert($('#modal').open&&$('#work').childElementCount,'pdf tool mounted');$('#close').click();
 return {total:entries.length,groups:Object.fromEntries(Object.entries(groups).map(([k,v])=>[k,v.length])),remaining:entries.filter(x=>!expected.includes(x.group))};
}
(async()=>{try{let port;for(let i=0;i<100&&!port;i++){await new Promise(r=>setTimeout(r,100));try{port=fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split('\n')[0]}catch{}}if(!port)throw Error('Edge port missing');const pages=await(await fetch('http://127.0.0.1:'+port+'/json')).json();ws=new WebSocket(pages.find(p=>p.url.includes('index.html')).webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let seq=0;const pending=new Map();ws.onmessage=({data})=>{const msg=JSON.parse(data);if(pending.has(msg.id)){pending.get(msg.id)(msg);pending.delete(msg.id)}};const cmd=(method,params={})=>new Promise(r=>{pending.set(++seq,r);ws.send(JSON.stringify({id:seq,method,params}))});const response=await cmd('Runtime.evaluate',{expression:`(${check})()`,awaitPromise:true,returnByValue:true});if(response.result.exceptionDetails)throw Error(response.result.exceptionDetails.exception.description);console.log(JSON.stringify(response.result.result.value,null,2));await cmd('Browser.close');}catch(e){console.error(e);process.exitCode=1}finally{ws?.close();edge.kill()}})();
