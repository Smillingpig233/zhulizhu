const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const zlib=require('node:zlib');
const source=fs.readFileSync(__dirname+'/office-excel-word.js','utf8').replace('window.officeExcelWordCatalog=catalog;','window.officeExcelWordCatalog=catalog;globalThis.__test=()=>({makeDocx,zipStore,zipEntries,packageReader,documentXml});');
// Small DOM stand-in for Node's missing browser DOMParser. The fixtures are real OOXML ZIP
// packages; this stand-in only provides the DOM API used by the browser implementation.
function decode(s){return s.replace(/&(amp|lt|gt|quot|apos|#\d+|#x[0-9a-f]+);/gi,(_,key)=>({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"}[key]??String.fromCodePoint(parseInt(key.slice(key[1]==='x'?2:1),key[1]==='x'?16:10))))}
class XmlNode{
 constructor(name='',attrs={},parent=null){this.name=name;this.localName=name.split(':').pop();this.attrs=attrs;this.parent=parent;this.children=[];this.text=''}
 getAttribute(key){return this.attrs[key]??null}
 getAttributeNS(uri,key){return this.attrs['r:'+key]??this.attrs[key]??null}
 get textContent(){return this.text+this.children.map(x=>x.textContent).join('')}
 getElementsByTagNameNS(ns,key){return this.getElementsByTagName('*').filter(x=>x.localName===key)}
 getElementsByTagName(key){return this.children.flatMap(x=>[...(key==='*'||x.name===key?[x]:[]),...x.getElementsByTagName(key)])}
}
class DOMParser{
 parseFromString(text){const root=new XmlNode(),stack=[root],tokens=text.match(/<[^>]*>|[^<]+/g)||[];for(const token of tokens){if(token.startsWith('<?'))continue;if(token.startsWith('</')){assert.equal(stack.pop().name,token.slice(2,-1));continue}if(token.startsWith('<')){assert.ok(!token.startsWith('<!'));const match=/^<([\w:.-]+)([^>]*)>/.exec(token),attrs={};assert.ok(match,token);for(const a of match[2].matchAll(/([\w:.-]+)="([^"]*)"/g))attrs[a[1]]=decode(a[2]);const node=new XmlNode(match[1],attrs,stack.at(-1));stack.at(-1).children.push(node);if(!token.endsWith('/>'))stack.push(node)}else stack.at(-1).text+=decode(token)}assert.equal(stack.length,1);return root}
}
const sandbox={window:{},DOMParser,Blob,TextEncoder,TextDecoder,Uint8Array,DataView,Map,Number,URL,setTimeout,console,DecompressionStream};vm.runInNewContext(source,sandbox);const {makeDocx,zipStore,zipEntries,packageReader,documentXml}=sandbox.__test();
const E=new TextEncoder();function crc32(b){let c=-1;for(const byte of b){c^=byte;for(let j=0;j<8;j++)c=c>>>1^(c&1?0xedb88320:0)}return (c^-1)>>>0}
function xlsx({badPath=false,hugeRow=false}={}){const sheet1=`<?xml version="1.0"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="inlineStr"><is><t>数字</t></is></c></row><row r="2"><c r="A2" t="inlineStr"><is><t>甲&amp;乙 &lt;危险&gt;</t></is></c><c r="B2"><v>42.5</v></c></row>${hugeRow?'<row r="3001"><c r="A3001"><v>1</v></c></row>':''}<row r="4"><c r="C4" t="b"><v>1</v></c></row></sheetData></worksheet>`;const files=[['[Content_Types].xml','<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>'],['_rels/.rels','<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],['xl/workbook.xml','<?xml version="1.0"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="销售 &amp; 账目" sheetId="1" r:id="rId1"/><sheet name="空白" sheetId="2" r:id="rId2"/></sheets></workbook>'],['xl/_rels/workbook.xml.rels','<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/></Relationships>'],['xl/sharedStrings.xml','<?xml version="1.0"?><sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><si><t>项目</t></si></sst>'],[badPath?'../escape.xml':'xl/worksheets/sheet1.xml',sheet1],['xl/worksheets/sheet2.xml','<?xml version="1.0"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData/></worksheet>']];return zipStore(files)}
async function file(blob,name='sample.xlsx'){return {name,size:blob.size,arrayBuffer:()=>blob.arrayBuffer()}}
// Repack an actual OOXML fixture with DEFLATE entries to exercise the ZIP method 8 path.
async function compressedFixture(){const plain=new Uint8Array(await xlsx().arrayBuffer()),read=await packageReader(plain),names=[...zipEntries(plain).keys()],chunks=[],central=[];let offset=0;for(const name of names){const content=await read(name),packed=zlib.deflateRawSync(content),n=E.encode(name),local=Buffer.alloc(30+n.length);local.writeUInt32LE(0x04034b50,0);local.writeUInt16LE(20,4);local.writeUInt16LE(8,8);local.writeUInt32LE(crc32(content),14);local.writeUInt32LE(packed.length,18);local.writeUInt32LE(content.length,22);local.writeUInt16LE(n.length,26);local.set(n,30);chunks.push(local,packed);const c=Buffer.alloc(46+n.length);c.writeUInt32LE(0x02014b50,0);c.writeUInt16LE(20,4);c.writeUInt16LE(20,6);c.writeUInt16LE(8,10);c.writeUInt32LE(crc32(content),16);c.writeUInt32LE(packed.length,20);c.writeUInt32LE(content.length,24);c.writeUInt16LE(n.length,28);c.writeUInt32LE(offset,42);c.set(n,46);central.push(c);offset+=local.length+packed.length}const at=offset;chunks.push(...central);offset+=central.reduce((sum,c)=>sum+c.length,0);const end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50,0);end.writeUInt16LE(names.length,8);end.writeUInt16LE(names.length,10);end.writeUInt32LE(offset-at,12);end.writeUInt32LE(at,16);chunks.push(end);return new Blob(chunks)}
function unzipIndependent(b){let p=0,files=new Map();while(p+30<=b.length&&b.readUInt32LE(p)===0x04034b50){let method=b.readUInt16LE(p+8),len=b.readUInt32LE(p+18),nameLen=b.readUInt16LE(p+26),extra=b.readUInt16LE(p+28),name=b.subarray(p+30,p+30+nameLen).toString('utf8'),start=p+30+nameLen+extra,data=b.subarray(start,start+len),clear=method===8?zlib.inflateRawSync(data):data;assert.equal(crc32(clear),b.readUInt32LE(p+14));files.set(name,clear.toString('utf8'));p=start+len}assert.equal(b.readUInt32LE(p),0x02014b50);return files}
test('catalog and public reader expose browser integration contract',()=>{assert.equal(sandbox.window.officeExcelWordCatalog.length,1);assert.equal(sandbox.window.officeExcelWordCatalog[0].length,6);assert.equal(typeof sandbox.window.officeExcelWordTool,'function');assert.equal(typeof sandbox.window.officeExcelWordRead,'function')});
test('real XLSX ZIP parses multiple sheets, sparse grid, shared strings, escaped text, booleans and numbers',async()=>{const sheets=await sandbox.window.officeExcelWordRead(await file(xlsx()));assert.equal(sheets.length,2);assert.equal(sheets[0].name,'销售 & 账目');assert.equal(sheets[0].rows[0][0],'项目');assert.equal(sheets[0].rows[1][0],'甲&乙 <危险>');assert.equal(sheets[0].rows[1][1],'42.5');assert.deepEqual(Array.from(sheets[0].rows[2]),[]);assert.equal(sheets[0].rows[3][2],'TRUE');assert.equal(sheets[1].name,'空白');assert.deepEqual(Array.from(sheets[1].rows),[])});
test('compressed XLSX parses via native raw-DEFLATE stream',async()=>{const sheets=await sandbox.window.officeExcelWordRead(await file(await compressedFixture()));assert.equal(sheets[0].rows[1][0],'甲&乙 <危险>');assert.equal(sheets[1].name,'空白')});
test('generated DOCX is a complete ZIP with Word main document and escaped table content',async()=>{const sheets=await sandbox.window.officeExcelWordRead(await file(xlsx())),docx=makeDocx(sheets),parts=unzipIndependent(Buffer.from(await docx.arrayBuffer()));assert.deepEqual([...parts.keys()],['[Content_Types].xml','_rels/.rels','word/document.xml']);const body=parts.get('word/document.xml');assert.match(parts.get('[Content_Types].xml'),/wordprocessingml.document.main\+xml/);assert.match(parts.get('_rels/.rels'),/Target="word\/document.xml"/);assert.match(body,/<w:tbl>/);assert.match(body,/销售 &amp; 账目/);assert.match(body,/甲&amp;乙 &lt;危险&gt;/);assert.match(body,/<w:b\/>/);assert.match(body,/（空白工作表）/);assert.doesNotMatch(body,/<危险>/);if(process.env.EXCEL_WORD_QA_DOCX)console.log('QA_DOCX_BASE64='+Buffer.from(await docx.arrayBuffer()).toString('base64'))});
test('rejects oversized file, malformed archive, unsafe path and excessive rows',async()=>{await assert.rejects(sandbox.window.officeExcelWordRead({name:'huge.xlsx',size:13*1024*1024,arrayBuffer:async()=>new ArrayBuffer(0)}),/12 MiB/);await assert.rejects(sandbox.window.officeExcelWordRead(await file(new Blob([E.encode('fake')]))),/ZIP/);await assert.rejects(sandbox.window.officeExcelWordRead(await file(xlsx({badPath:true}))),/不安全/);await assert.rejects(sandbox.window.officeExcelWordRead(await file(xlsx({hugeRow:true}))),/3000/)});
test('valid XML data is escaped again when emitted as Word text',()=>{const body=documentXml([{name:'<script> & "',rows:[['a < b & c'],['"quoted"']]}]);assert.match(body,/&lt;script&gt; &amp; &quot;/);assert.match(body,/a &lt; b &amp; c/);assert.doesNotMatch(body,/<script>/)});

async function formattedWorkbook({date1904=false,hidden=false}={}){
  const parts=unzipIndependent(Buffer.from(await xlsx().arrayBuffer()));
  const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const workbook=parts.get('xl/workbook.xml')
    .replace('<sheets>', '<workbookPr date1904="'+(date1904?'1':'0')+'"/><sheets>')
    .replace('<sheet name="空白"', '<sheet state="veryHidden" name="隐藏工作表"');
  parts.set('xl/workbook.xml',workbook);
  parts.set('[Content_Types].xml',parts.get('[Content_Types].xml').replace('</Types>',
    '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>'));
  parts.set('xl/_rels/workbook.xml.rels',parts.get('xl/_rels/workbook.xml.rels').replace('</Relationships>',
    '<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'));
  const formats=['000000','[$¥-804]#,##0.00;[Red]([$¥-804]#,##0.00)','yyyy-mm-dd hh:mm:ss','0.000E+00',';;;'];
  const ids=[0,14,9,10,164,165,166,167,168];
  parts.set('xl/styles.xml','<styleSheet xmlns="'+ns+'"><numFmts count="'+formats.length+'">'+
    formats.map((format,i)=>'<numFmt numFmtId="'+(164+i)+'" formatCode="'+format+'"/>').join('')+
    '</numFmts><cellXfs count="'+ids.length+'">'+ids.map(id=>'<xf numFmtId="'+id+'" applyNumberFormat="1"/>').join('')+
    '</cellXfs></styleSheet>');
  const cells=[[1,45292],[2,0.15],[3,0.015],[4,39],[5,-1234.5],[6,45292.5],[7,1200],[8,701]]
    .map(([style,value],i)=>'<c r="'+String.fromCharCode(65+i)+'1" s="'+style+'"><v>'+value+'</v></c>').join('');
  const cols=hidden?'<cols><col min="2" max="3" hidden="1"/><col min="5" max="5" width="0"/></cols>':'';
  parts.set('xl/worksheets/sheet1.xml','<worksheet xmlns="'+ns+'">'+cols+'<sheetData><row r="1">'+cells+'</row>'+
    '<row r="2" hidden="true"><c r="A2" t="inlineStr"><is><t>隐藏行</t></is></c></row>'+
    '<row r="3"><c r="A3" s="1"><v>60</v></c><c r="D3" s="1"><v>0</v></c></row>'+
    '</sheetData></worksheet>');
  parts.set('xl/worksheets/sheet2.xml','<worksheet xmlns="'+ns+'"><sheetData><row r="1"><c r="A1"><v>888888</v></c></row></sheetData></worksheet>');
  return file(zipStore(Array.from(parts)));
}
test('both spreadsheet exports use display formats and report raw fallbacks',async()=>{
  let notice='';
  const sheets=await sandbox.window.officeExcelWordRead(await formattedWorkbook(),s=>{notice=s});
  assert.deepEqual(Array.from(sheets[0].rows[0]),['2024-01-01','15%','1.50%','000039','(¥1,234.50)','2024-01-01 12:00:00','1200','']);
  assert.equal(sheets[0].rows[1][0],'1900-02-29');
  assert.match(notice,/1 个单元格.*原始值/);
  const modern=await sandbox.window.officeExcelWordRead(await formattedWorkbook({date1904:true}));
  assert.equal(modern[0].rows[1][3],'1904-01-01');
  assert.equal(modern[0].rows[0][0],'2028-01-02');
});
test('hidden rows, columns and very hidden sheets are omitted and visible cells are reindexed',async()=>{
  let notice='';
  const sheets=await sandbox.window.officeExcelWordRead(await formattedWorkbook({hidden:true}),s=>{notice=s});
  assert.equal(sheets.length,1);
  assert.equal(sheets[0].rows.length,2);
  assert.deepEqual(Array.from(sheets[0].rows[0]),['2024-01-01','000039','2024-01-01 12:00:00','1200','']);
  assert.equal(sheets[0].rows[1][1],'1899-12-31');
  assert.match(notice,/跳过隐藏/);
  const xml=unzipIndependent(Buffer.from(await makeDocx(sheets).arrayBuffer())).get('word/document.xml');
  assert.doesNotMatch(xml,/隐藏行|隐藏工作表|888888|15%|1,234|701/);
  assert.match(xml,/2024-01-01/);
});
