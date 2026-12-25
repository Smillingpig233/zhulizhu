const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {spawnSync}=require('node:child_process');
const vm=require('node:vm');
const zlib=require('node:zlib');
const {PDFDocument,StandardFonts}=require('./vendor/pdf-lib-1.17.1.min.js');
const pdfjs=require('./vendor/pdf-3.11.174.min.js');
pdfjs.GlobalWorkerOptions.workerSrc=require.resolve('./vendor/pdf.worker-3.11.174.min.js');
// Local browser tests are opt-in. A configured browser must actually work.
const edge=process.env.EDGE_PATH;
const browserTest=edge===undefined?test.skip:test;
if(edge!==undefined){
  assert.ok(path.isAbsolute(edge)&&fs.statSync(edge,{throwIfNoEntry:false})?.isFile(),
    'EDGE_PATH must be an absolute path to the browser executable');
  assert.doesNotThrow(()=>fs.accessSync(edge,fs.constants.X_OK),'EDGE_PATH is not executable');
}
const source=fs.readFileSync(path.join(__dirname,'office-pdf-word.js'),'utf8');
const context={window:{},document:{baseURI:'file:///tool/',currentScript:null},URL,TextEncoder,Uint8Array,DataView,Blob,Math};
vm.runInNewContext(source,context);const tool=context.window.officePdfWordTest;
function parts(bytes){let cursor=0;const found={};while(cursor+4<=bytes.length&&bytes.readUInt32LE(cursor)===0x04034b50){const method=bytes.readUInt16LE(cursor+8),size=bytes.readUInt32LE(cursor+18),length=bytes.readUInt16LE(cursor+26),extra=bytes.readUInt16LE(cursor+28),name=bytes.subarray(cursor+30,cursor+30+length).toString(),start=cursor+30+length+extra;const data=bytes.subarray(start,start+size);found[name]=method===8?zlib.inflateRawSync(data).toString():data.toString();cursor=start+size}return found}
test('catalog and position-aware paragraph reconstruction',()=>{assert.equal(context.window.officePdfWordCatalog[0].length,6);const item=(str,x,y,width)=>({str,transform:[1,0,0,12,x,y],height:12,width});const result=tool.paragraphs([item('Second paragraph',30,740,110),item('world',69,790,35),item('Hello',30,790,32),item('Line two',30,776,65)]);assert.deepEqual(Array.from(result),['Hello world Line two','Second paragraph']);});
test('generated DOCX has valid ZIP CRC, escaped OOXML and page break',async()=>{const blob=tool.docx([['A & <B> "quoted"'],['尾页']]);const bytes=Buffer.from(await blob.arrayBuffer());const entries=parts(bytes);assert.equal(bytes.readUInt32LE(bytes.length-22),0x06054b50);assert.match(entries['word/document.xml'],/A &amp; &lt;B&gt; &quot;quoted&quot;/);assert.match(entries['word/document.xml'],/<w:br w:type="page"\/>/);assert.match(entries['word/document.xml'],/尾页/);assert.ok(entries['[Content_Types].xml']);assert.ok(entries['_rels/.rels']);let cursor=0;while(bytes.readUInt32LE(cursor)===0x04034b50){const length=bytes.readUInt16LE(cursor+26),size=bytes.readUInt32LE(cursor+18),start=cursor+30+length;const crc=bytes.readUInt32LE(cursor+14);assert.equal(tool.crc32(bytes.subarray(start,start+size)),crc);cursor=start+size}});
test('real two-page PDF text becomes readable Word paragraphs',async()=>{const input=await PDFDocument.create(),font=await input.embedFont(StandardFonts.Helvetica);for(const text of ['First page text','Second page text']){const page=input.addPage([595,842]);page.drawText(text,{x:70,y:750,size:16,font})}const output=await tool.convert(new Uint8Array(await input.save()),pdfjs,()=>{},()=>{});const bytes=Buffer.from(await output.blob.arrayBuffer());if(process.env.PDF_WORD_DOCX_CHECK)fs.writeFileSync(process.env.PDF_WORD_DOCX_CHECK,bytes);const entries=parts(bytes);assert.equal(output.pages,2);assert.match(entries['word/document.xml'],/First page text/);assert.match(entries['word/document.xml'],/Second page text/);assert.ok(entries['word/document.xml'].indexOf('First page')<entries['word/document.xml'].indexOf('Second page'));});
test('real image-only PDF reports OCR requirement',async()=>{const pdf=await PDFDocument.create();pdf.addPage([595,842]);await assert.rejects(tool.convert(new Uint8Array(await pdf.save()),pdfjs,()=>{},()=>{}),/需要 OCR/);});
test('large files and page count are rejected before output',async()=>{await assert.rejects(tool.convert(new Uint8Array(32*1024*1024+1),pdfjs),/32 MB/);const pdf=await PDFDocument.create();for(let i=0;i<101;i++)pdf.addPage([100,100]);await assert.rejects(tool.convert(new Uint8Array(await pdf.save()),pdfjs),/100 页/);});
browserTest('Edge file page loads local PDF worker and exposes downloadable Word file',{timeout:45000},async()=>{
 const scratch=fs.mkdtempSync(path.join(__dirname,'tests','.tmp-pdf-word-browser-'));
 try{const input=await PDFDocument.create(),font=await input.embedFont(StandardFonts.Helvetica);input.addPage([595,842]).drawText('Browser PDF Word proof',{x:60,y:730,size:14,font});const base64=Buffer.from(await input.save()).toString('base64');
  const scriptUrl=pathToFileURL(path.join(__dirname,'office-pdf-word.js')).href;
  const html=`<!doctype html><meta charset="utf-8"><script src="${scriptUrl}"></script><main id="target"></main><script>const root=document.getElementById('target');officePdfWordTool('office-pdf-word',root);const bytes=Uint8Array.from(atob('${base64}'),x=>x.charCodeAt(0));const file=new File([bytes],'fixture.pdf',{type:'application/pdf'});const transfer=new DataTransfer();transfer.items.add(file);root.querySelector('input').files=transfer.files;root.querySelector('button').click();const poll=setInterval(async()=>{const link=root.querySelector('a[download]');if(link){clearInterval(poll);try{const b=await (await fetch(link.href)).arrayBuffer();document.body.dataset.result='PASS '+link.download+' '+new DataView(b).getUint32(0,true).toString(16)}catch(e){document.body.dataset.result='FAIL '+e.message}}else if(root.querySelector('output').textContent.includes('失败')){document.body.dataset.result='FAIL '+root.querySelector('output').textContent}},50)</script>`;
  const page=path.join(scratch,'fixture.html'),log=path.join(scratch,'edge.log');fs.writeFileSync(page,html);const fd=fs.openSync(log,'w');let run;try{run=spawnSync(edge,['--headless','--disable-gpu','--no-first-run','--no-default-browser-check','--disable-extensions','--virtual-time-budget=12000',`--user-data-dir=${path.join(scratch,'profile')}`,'--dump-dom',pathToFileURL(page).href],{stdio:['ignore',fd,fd],timeout:30000,windowsHide:true})}finally{fs.closeSync(fd)}
  assert.equal(run.status,0,`Edge failed: ${run.error||run.status}: ${fs.readFileSync(log,'utf8').slice(-500)}`);assert.match(fs.readFileSync(log,'utf8'),/data-result="PASS fixture.docx 4034b50"/);
 }finally{fs.rmSync(scratch,{recursive:true,force:true,maxRetries:5,retryDelay:150})}
});
test('mixed PDFs retain page breaks and identify pages without extractable text',async()=>{
  const source=await PDFDocument.create();
  source.addPage([595,842]).drawText('Page one',{x:50,y:720});
  source.addPage([595,842]).drawRectangle({x:50,y:50,width:100,height:100});
  source.addPage([595,842]);
  source.addPage([595,842]).drawText('Page four',{x:50,y:720});
  const output=await tool.convert(await source.save(),pdfjs);
  assert.deepEqual(Array.from(output.emptyPages),[2,3]);
  assert.equal(output.pages,4);
  const body=parts(Buffer.from(await output.blob.arrayBuffer()))['word/document.xml'];
  assert.equal(body.match(/w:type="page"/g).length,3);
  assert.match(body,/Page one.*Page four/);
});
