const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {spawn}=require('node:child_process');
const zlib=require('node:zlib');

// Local browser tests are opt-in. A configured browser must actually work.
const edge=process.env.EDGE_PATH;
const browserTest=edge===undefined?test.skip:test;
if(edge!==undefined){
  assert.ok(path.isAbsolute(edge)&&fs.statSync(edge,{throwIfNoEntry:false})?.isFile(),
    'EDGE_PATH must be an absolute path to the browser executable');
  assert.doesNotThrow(()=>fs.accessSync(edge,fs.constants.X_OK),'EDGE_PATH is not executable');
}
const root=__dirname;
function crc32(data){let crc=-1;for(const byte of data){crc^=byte;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}return (crc^-1)>>>0}
function compressedXlsx(){
  const values=['商品','数量','备注','纸张','中文表格内容','文件夹','库存充足'];
  const rows=[['商品','数量','备注'],['纸张','3','中文表格内容'],['文件夹','12','库存充足']].map((row,r)=>`<row r="${r+1}">${row.map((v,c)=>`<c r="${String.fromCharCode(65+c)}${r+1}" ${/^\d+$/.test(v)?'':'t="s"'}><v>${/^\d+$/.test(v)?v:values.indexOf(v)}</v></c>`).join('')}</row>`).join('');
  const parts={
    '[Content_Types].xml':'<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/></Types>',
    'xl/workbook.xml':'<?xml version="1.0"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="销售明细" sheetId="1" r:id="rId1"/></sheets></workbook>',
    'xl/_rels/workbook.xml.rels':'<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
    'xl/sharedStrings.xml':`<?xml version="1.0"?><sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${values.map(v=>`<si><t>${v}</t></si>`).join('')}</sst>`,
    'xl/worksheets/sheet1.xml':`<?xml version="1.0"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${rows}</sheetData></worksheet>`
  };
  const local=[],directory=[];let offset=0;
  for(const [name,text] of Object.entries(parts)){
    const filename=Buffer.from(name),raw=Buffer.from(text),data=zlib.deflateRawSync(raw),lh=Buffer.alloc(30+filename.length),ch=Buffer.alloc(46+filename.length);
    lh.writeUInt32LE(0x04034b50,0);lh.writeUInt16LE(20,4);lh.writeUInt16LE(8,8);lh.writeUInt32LE(crc32(raw),14);lh.writeUInt32LE(data.length,18);lh.writeUInt32LE(raw.length,22);lh.writeUInt16LE(filename.length,26);filename.copy(lh,30);
    ch.writeUInt32LE(0x02014b50,0);ch.writeUInt16LE(20,4);ch.writeUInt16LE(20,6);ch.writeUInt16LE(8,10);ch.writeUInt32LE(crc32(raw),16);ch.writeUInt32LE(data.length,20);ch.writeUInt32LE(raw.length,24);ch.writeUInt16LE(filename.length,28);ch.writeUInt32LE(offset,42);filename.copy(ch,46);
    local.push(lh,data);directory.push(ch);offset+=lh.length+data.length;
  }
  const cd=Buffer.concat(directory),end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50,0);end.writeUInt16LE(directory.length,8);end.writeUInt16LE(directory.length,10);end.writeUInt32LE(cd.length,12);end.writeUInt32LE(offset,16);return Buffer.concat([...local,cd,end]);
}
async function until(check,limit=20000){const start=Date.now();while(Date.now()-start<limit){const value=await check();if(value)return value;await new Promise(resolve=>setTimeout(resolve,100))}throw Error('Edge CDP timed out')}
async function session(wsUrl){
  const ws=new WebSocket(wsUrl),pending=new Map();let serial=0;
  await new Promise((resolve,reject)=>{ws.addEventListener('open',resolve,{once:true});ws.addEventListener('error',reject,{once:true})});
  ws.addEventListener('message',e=>{const message=JSON.parse(e.data);if(!message.id)return;const slot=pending.get(message.id);if(!slot)return;pending.delete(message.id);message.error?slot.reject(Error(message.error.message)):slot.resolve(message.result)});
  return {call(method,params={}){return new Promise((resolve,reject)=>{const id=++serial;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}))})},close(){ws.close()}};
}
function pngPixels(png){
  assert.equal(png.subarray(1,4).toString(),'PNG');const width=png.readUInt32BE(16),height=png.readUInt32BE(20),channels={2:3,6:4}[png[25]];assert.ok(channels,'expected RGB/RGBA PNG');let offset=8,chunks=[];
  while(offset<png.length){const size=png.readUInt32BE(offset),kind=png.toString('ascii',offset+4,offset+8);if(kind==='IDAT')chunks.push(png.subarray(offset+8,offset+8+size));offset+=size+12;if(kind==='IEND')break}
  const raw=zlib.inflateSync(Buffer.concat(chunks)),stride=width*channels,scan=Buffer.alloc(stride*height);let pos=0;
  for(let y=0;y<height;y++){const filter=raw[pos++];for(let x=0;x<stride;x++){const left=x>=channels?scan[y*stride+x-channels]:0,above=y?scan[(y-1)*stride+x]:0,upperLeft=y&&x>=channels?scan[(y-1)*stride+x-channels]:0;let predictor=0;if(filter===1)predictor=left;else if(filter===2)predictor=above;else if(filter===3)predictor=(left+above)>>1;else if(filter===4){const p=left+above-upperLeft,a=Math.abs(p-left),b=Math.abs(p-above),c=Math.abs(p-upperLeft);predictor=a<=b&&a<=c?left:b<=c?above:upperLeft}else assert.equal(filter,0);scan[y*stride+x]=(raw[pos++]+predictor)&255}}
  return {width,height,channels,data:scan};
}
browserTest('Edge CDP reads compressed Chinese XLSX and creates visible PDF table',{timeout:90000},async()=>{
  const scratch=fs.mkdtempSync(path.join(__dirname,'tests','.tmp-xlsx-pdf-browser-'));let child,cdp;
  try{
    const html=path.join(scratch,'test.html'),xlsx=compressedXlsx();
    const source=`<!doctype html><meta charset="utf-8"><script src="${pathToFileURL(path.join(root,'vendor','pdf-lib-1.17.1.min.js')).href}"></script><script src="${pathToFileURL(path.join(root,'office-excel-word.js')).href}"></script><script src="${pathToFileURL(path.join(root,'office-spreadsheet-pdf.js')).href}"></script><body><script>window.result={state:'pending'};const old=HTMLCanvasElement.prototype.toBlob;HTMLCanvasElement.prototype.toBlob=function(callback,type){window.renderedCanvas=this;document.body.append(this);return old.call(this,callback,type)};async function start(){try{const b=Uint8Array.from(atob('${xlsx.toString('base64')}'),x=>x.charCodeAt(0));const sheets=await officeExcelWordRead(new File([b],'中文.xlsx'));const pdf=await officeSpreadsheetPdfCreate(sheets);const bytes=new Uint8Array(await pdf.arrayBuffer());window.pdfBytes=bytes;window.result={state:'done',sheets,signature:String.fromCharCode(...bytes.slice(0,5)),pdfLength:bytes.length,canvas:window.renderedCanvas?.toDataURL('image/png')};}catch(e){window.result={state:'error',message:String(e&&e.stack||e)}}}start();</script>`;
    fs.writeFileSync(html,source);
    child=spawn(edge,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--disable-extensions','--remote-debugging-port=0','--remote-allow-origins=*',`--user-data-dir=${path.join(scratch,'profile')}`,pathToFileURL(html).href],{stdio:'ignore',windowsHide:true});
    let launchError;child.on('error',e=>{launchError=e});
    const port=await until(()=>{if(launchError)throw Error(`Could not launch EDGE_PATH: ${launchError.message}`);if(child.exitCode!==null)throw Error(`Browser exited early: ${child.exitCode}`);const f=path.join(scratch,'profile','DevToolsActivePort');return fs.existsSync(f)?Number(fs.readFileSync(f,'utf8').split('\n')[0]):null});
    const target=await until(async()=>{const pages=await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();return pages.find(p=>p.type==='page'&&p.url===pathToFileURL(html).href)});
    cdp=await session(target.webSocketDebuggerUrl);
    const result=await until(async()=>{const reply=await cdp.call('Runtime.evaluate',{expression:'JSON.stringify(window.result)',returnByValue:true});const value=reply.result.value?JSON.parse(reply.result.value):null;if(value?.state==='error')throw Error(value.message);return value?.state==='done'?value:null},30000);
    assert.deepEqual(result.sheets.map(s=>s.name),['销售明细']);assert.deepEqual(result.sheets[0].rows.slice(0,2),[['商品','数量','备注'],['纸张','3','中文表格内容']]);assert.equal(result.signature,'%PDF-');
    assert.ok(result.pdfLength>1000,'PDF output is empty');const pageCount=await cdp.call('Runtime.evaluate',{expression:'PDFLib.PDFDocument.load(window.pdfBytes).then(doc=>doc.getPageCount())',awaitPromise:true,returnByValue:true});assert.equal(pageCount.result.value,1);
    assert.ok(result.canvas?.startsWith('data:image/png;base64,'),'PDF source canvas missing');const image=pngPixels(Buffer.from(result.canvas.split(',')[1],'base64'));let ink=0;for(let y=140;y<230;y++)for(let x=55;x<500;x++){const at=(y*image.width+x)*image.channels;if(image.data[at]<110&&image.data[at+1]<130&&image.data[at+2]<170)ink++}assert.ok(ink>100,'Chinese table area has no visible dark text pixels');
    const screenshot=await cdp.call('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});assert.ok(Buffer.from(screenshot.data,'base64').length>100,'Edge screenshot empty');
  }finally{cdp?.close();if(child){child.kill();await new Promise(resolve=>{if(child.exitCode!==null)return resolve();child.once('exit',resolve);setTimeout(resolve,2000)})}fs.rmSync(scratch,{recursive:true,force:true,maxRetries:5,retryDelay:150})}
});
