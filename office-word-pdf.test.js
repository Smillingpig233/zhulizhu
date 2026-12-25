const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const {spawnSync}=require('node:child_process');
const zlib=require('node:zlib');
const pdfjs=require('./vendor/pdf-3.11.174.min.js');
pdfjs.GlobalWorkerOptions.workerSrc=require.resolve('./vendor/pdf.worker-3.11.174.min.js');
const vm=require('node:vm');
// Local browser tests are opt-in. A configured browser must actually work.
const edge=process.env.EDGE_PATH;
const browserTest=edge===undefined?test.skip:test;
if(edge!==undefined){
  assert.ok(path.isAbsolute(edge)&&fs.statSync(edge,{throwIfNoEntry:false})?.isFile(),
    'EDGE_PATH must be an absolute path to the browser executable');
  assert.doesNotThrow(()=>fs.accessSync(edge,fs.constants.X_OK),'EDGE_PATH is not executable');
}
const source=fs.readFileSync(path.join(__dirname,'office-word-pdf.js'),'utf8');
const escapeXml=s=>s.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
function crc32(data){let crc=-1;for(const byte of data){crc^=byte;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}return (crc^-1)>>>0}
// Construct a standards-compliant DOCX ZIP with actual OOXML parts and deflated entries.
function docx(body){const parts={
 '[Content_Types].xml':'<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
 '_rels/.rels':'<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
 'word/document.xml':`<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}<w:sectPr/></w:body></w:document>`};
 const local=[],directory=[];let offset=0;
 for(const [file,text] of Object.entries(parts)){const name=Buffer.from(file),raw=Buffer.from(text),data=zlib.deflateRawSync(raw),lh=Buffer.alloc(30),ch=Buffer.alloc(46);lh.writeUInt32LE(0x04034b50,0);lh.writeUInt16LE(20,4);lh.writeUInt16LE(8,8);lh.writeUInt32LE(crc32(raw),14);lh.writeUInt32LE(data.length,18);lh.writeUInt32LE(raw.length,22);lh.writeUInt16LE(name.length,26);ch.writeUInt32LE(0x02014b50,0);ch.writeUInt16LE(20,4);ch.writeUInt16LE(20,6);ch.writeUInt16LE(8,10);ch.writeUInt32LE(crc32(raw),16);ch.writeUInt32LE(data.length,20);ch.writeUInt32LE(raw.length,24);ch.writeUInt16LE(name.length,28);ch.writeUInt32LE(offset,42);local.push(lh,name,data);directory.push(ch,name);offset+=lh.length+name.length+data.length}
 const central=Buffer.concat(directory),footer=Buffer.alloc(22);footer.writeUInt32LE(0x06054b50,0);footer.writeUInt16LE(directory.length/2,8);footer.writeUInt16LE(directory.length/2,10);footer.writeUInt32LE(central.length,12);footer.writeUInt32LE(offset,16);return Buffer.concat([...local,central,footer]);}
async function browserPdf(body){
 const scratch=fs.mkdtempSync(path.join(__dirname,'tests','.tmp-word-pdf-test-'));
 try{
  const bytes=docx(body),page=path.join(scratch,'render.html'),output=path.join(scratch,'render.pdf');
  const script=source.replaceAll('</script>','<\\/script>');
  const harness=`<!doctype html><meta charset="utf-8"><script>${script}</script><body><script>async function start(){try{const bytes=Uint8Array.from(atob('${bytes.toString('base64')}'),x=>x.charCodeAt(0));const blocks=await officeWordPdfTest.readDocx(bytes.buffer);document.open();document.write(officeWordPdfTest.printHtml(blocks,'Word PDF test'));document.close();}catch(e){document.body.textContent='转换错误：'+e.message}}start()</script>`;
  fs.writeFileSync(page,harness);
  const run=spawnSync(edge,['--headless','--disable-gpu','--no-first-run','--no-default-browser-check','--disable-extensions',`--user-data-dir=${path.join(scratch,'profile')}`,`--print-to-pdf=${output}`,pathToFileURL(page).href],{stdio:'inherit',timeout:30000,windowsHide:true});
  assert.equal(run.status,0,`Edge failed: ${run.error||run.status}`);
  assert.ok(fs.existsSync(output),'Edge generated no PDF');const pdf=fs.readFileSync(output);assert.equal(pdf.subarray(0,5).toString(),'%PDF-');
  const doc=await pdfjs.getDocument({data:new Uint8Array(pdf),disableFontFace:true}).promise;
  const pages=[];for(let n=1;n<=doc.numPages;n++){const p=await doc.getPage(n);pages.push((await p.getTextContent()).items.map(x=>x.str).join(' '))}await doc.destroy();return {pages,pdf};
 }finally{fs.rmSync(scratch,{recursive:true,force:true,maxRetries:5,retryDelay:150})}
}
const p=t=>`<w:p><w:r><w:t>${escapeXml(t)}</w:t></w:r></w:p>`;
test('real DOCX ZIP extracts valid UTF-8 OOXML before rendering',async()=>{
 const ctx={window:{},TextDecoder,Uint8Array,DataView,Blob,DecompressionStream};vm.runInNewContext(source,ctx);
 const bytes=docx(p('中文标题')+p('Paragraph after title'));
 const parts=ctx.window.officeWordPdfTest.zipParts(bytes);
 assert.ok(parts.has('word/document.xml'));
 const documentXml=new TextDecoder().decode(await ctx.window.officeWordPdfTest.extract(parts,'word/document.xml'));
 assert.match(documentXml,/中文标题/);assert.ok(documentXml.indexOf('中文标题')<documentXml.indexOf('Paragraph after title'));
 assert.equal(ctx.window.officeWordPdfCatalog[0].length,6);
});
browserTest('real deflated DOCX renders ordered heading, styled runs and table in a readable PDF',{timeout:45000},async()=>{
 const body='<w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>Quarterly title 中文标题</w:t></w:r></w:p>'+p('Opening paragraph 中文段落')+'<w:p><w:r><w:rPr><w:b/></w:rPr><w:t>Bold content</w:t></w:r></w:p>'+'<w:tbl><w:tr><w:tc>'+p('First cell')+'</w:tc><w:tc>'+p('Second cell')+'</w:tc></w:tr></w:tbl>'+p('Closing paragraph');
 const {pages}=await browserPdf(body);const text=pages.join(' ');for(const token of ['Quarterly title','Opening paragraph','Bold content','First cell','Second cell','Closing paragraph'])assert.ok(text.includes(token),`missing ${token}: ${text}`);assert.ok(text.indexOf('Opening paragraph')<text.indexOf('First cell'));assert.ok(text.indexOf('First cell')<text.indexOf('Closing paragraph'));
});
browserTest('long DOCX flows onto multiple PDF pages without losing final text',{timeout:45000},async()=>{
 const body=Array.from({length:160},(_,i)=>p(`Paragraph ${String(i).padStart(3,'0')} The quick brown fox jumps over the lazy dog many times.`)).join('');
 const {pages}=await browserPdf(body);assert.ok(pages.length>=3,`expected >=3 pages, got ${pages.length}`);assert.match(pages[0],/Paragraph 000/);assert.match(pages.at(-1),/Paragraph 159/);
});
browserTest('image markup stops conversion with explicit failure instead of silent loss',{timeout:45000},async()=>{
 const {pages}=await browserPdf(p('Before picture')+'<w:p><w:r><w:drawing/></w:r></w:p>');assert.match(pages.join(' ').normalize('NFKC').replace(/\s+/g,''),/转换错误.*图片或绘图/);
});
