(() => {
'use strict';
// DOCX is a ZIP of XML parts. Printing uses the browser's installed fonts and PDF engine.
const catalog=[['office-word-pdf','Word (.docx) → PDF','PDF','📄','#dceaf7','本地读取正文、标题及基本表格；打开分页预览后由浏览器打印保存 PDF']];
window.officeWordPdfCatalog=catalog;
const W='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const name=(el)=>el&&el.localName;
const kids=(el,n)=>Array.from(el?.children||[]).filter(x=>x.namespaceURI===W&&name(x)===n);
const first=(el,n)=>kids(el,n)[0];
const attr=(el,n)=>el&&el.getAttributeNS(W,n);
const escapeHtml=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LIMIT=32*1024*1024;
function zipParts(bytes){
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),end=bytes.length;
 const u16=i=>view.getUint16(i,true),u32=i=>view.getUint32(i,true);
 let eocd=-1;for(let p=end-22;p>=Math.max(0,end-65557);p--){if(u32(p)===0x06054b50&&p+22+u16(p+20)===end){eocd=p;break}}
 if(eocd<0)throw Error('不是完整的 DOCX ZIP 文件。');
 const count=u16(eocd+10),directory=u32(eocd+16),size=u32(eocd+12);
 if(count>10000||directory+size>eocd||u16(eocd+8)!==count)throw Error('不支持分卷或超大 ZIP。');
 const decoder=new TextDecoder('utf-8',{fatal:true}),parts=new Map();let p=directory,total=0;
 for(let k=0;k<count;k++){
  if(p+46>end||u32(p)!==0x02014b50)throw Error('DOCX 目录损坏。');
  const flags=u16(p+8),method=u16(p+10),compressed=u32(p+20),raw=u32(p+24),n=u16(p+28),extra=u16(p+30),comment=u16(p+32),local=u32(p+42);
  if(flags&1||compressed===0xffffffff||raw===0xffffffff||raw>LIMIT||compressed>LIMIT)throw Error('不支持加密或超大 DOCX 内容。');
  const path=decoder.decode(bytes.subarray(p+46,p+46+n));p+=46+n+extra+comment;
  if(p>end||parts.has(path))throw Error('DOCX ZIP 目录重复或损坏。');
  if(local+30>end||u32(local)!==0x04034b50)throw Error('DOCX 文件内容损坏。');
  const start=local+30+u16(local+26)+u16(local+28);
  if(start+compressed>end)throw Error('DOCX 文件内容不完整。');
  total+=raw;if(total>LIMIT)throw Error('DOCX 解压内容超过 32 MB。');
  parts.set(path,{method,raw,data:bytes.subarray(start,start+compressed)});
 }
 return parts;
}
async function extract(parts,path){
 const entry=parts.get(path);if(!entry)throw Error('缺少 Word 正文：'+path);
 if(entry.method===0){if(entry.data.length!==entry.raw)throw Error('DOCX 内容长度错误。');return entry.data}
 if(entry.method!==8)throw Error('DOCX 使用了不支持的压缩方式。');
 if(typeof DecompressionStream!=='function')throw Error('浏览器不支持 ZIP 解压，请更新浏览器。');
 let stream;try{stream=new Blob([entry.data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))}catch{throw Error('浏览器不支持 ZIP deflate 解压，请更新浏览器。')}
 const reader=stream.getReader(),chunks=[];let total=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>entry.raw||total>LIMIT)throw Error('DOCX 解压长度异常。');chunks.push(value)}}catch(e){await reader.cancel().catch(()=>{});throw e}
 if(total!==entry.raw)throw Error('DOCX 解压长度不符。');const out=new Uint8Array(total);let offset=0;for(const chunk of chunks){out.set(chunk,offset);offset+=chunk.length}return out;
}
function parseXml(bytes){const xml=new TextDecoder('utf-8',{fatal:true}).decode(bytes),doc=new DOMParser().parseFromString(xml,'application/xml');if(doc.getElementsByTagName('parsererror').length)throw Error('DOCX XML 格式错误。');return doc}
function paragraph(el){
 const props=first(el,'pPr'),style=attr(first(props,'pStyle'),'val')||'',heading=/^(?:Heading|heading)([1-6])$/.exec(style),level=heading?Number(heading[1]):0;
 const spans=[];let text='';
 function visit(node,bold=false,italic=false,underline=false){for(const child of node.children||[]){if(child.namespaceURI!==W){visit(child,bold,italic,underline);continue}
  const tag=name(child);if(tag==='del'||tag==='moveFrom')continue;
  if(tag==='r'){const rpr=first(child,'rPr');visit(child,bold||Boolean(first(rpr,'b')&&attr(first(rpr,'b'),'val')!=='0'),italic||Boolean(first(rpr,'i')&&attr(first(rpr,'i'),'val')!=='0'),underline||Boolean(first(rpr,'u')&&attr(first(rpr,'u'),'val')!=='none'));continue}
  if(tag==='t'||tag==='tab'||tag==='br'||tag==='cr'){const value=tag==='t'?child.textContent:tag==='tab'?'\t':'\n';text+=value;spans.push({text:value,bold,italic,underline});continue}
  if(tag==='drawing'||tag==='pict'||tag==='object')throw Error('文档包含图片或绘图；此工具暂不支持，已停止转换以免丢失内容。');
  if(tag==='sym')throw Error('文档包含字体符号；此工具暂不支持，已停止转换以免丢失内容。');
  if(tag==='rPr'||tag==='pPr')continue;if(tag==='instrText'||tag==='fldChar')throw Error('文档包含动态域；暂不支持，已停止转换以免丢失内容。');visit(child,bold,italic,underline)
 }}visit(el);
 return {type:'paragraph',level,text,spans};
}
function table(el){const rows=kids(el,'tr').map(tr=>kids(tr,'tc').map(tc=>{const blocks=[];for(const x of tc.children){if(x.namespaceURI!==W)continue;if(name(x)==='p')blocks.push(paragraph(x));else if(name(x)==='tbl')throw Error('文档包含嵌套表格；暂不支持，已停止转换以免丢失内容。')}return blocks}));return {type:'table',rows}}
async function readDocx(input){
 if(input.byteLength>LIMIT)throw Error('DOCX 文件不得超过 32 MB。');
 const parts=zipParts(new Uint8Array(input));if(!parts.has('word/document.xml')||!parts.has('[Content_Types].xml'))throw Error('不是有效的 Word DOCX 文件。');
 if([...parts.keys()].some(x=>/^word\/(?:media\/|embeddings\/)/.test(x)))throw Error('文档包含图片或附件；此工具暂不支持，已停止转换以免丢失内容。');
 const doc=parseXml(await extract(parts,'word/document.xml')),body=doc.getElementsByTagNameNS(W,'body')[0];if(!body)throw Error('DOCX 缺少正文。');
 const blocks=[];for(const x of body.children){if(x.namespaceURI!==W)continue;if(name(x)==='p')blocks.push(paragraph(x));else if(name(x)==='tbl')blocks.push(table(x));else if(name(x)==='sectPr')continue;else throw Error('文档包含暂不支持的正文结构：'+name(x))}
 if(!blocks.some(x=>x.type==='table'||x.text.trim()))throw Error('文档没有可转换的正文文字。');
 return blocks;
}
function spanHtml(span){let result=escapeHtml(span.text).replace(/\n/g,'<br>').replace(/\t/g,'&emsp;');if(span.underline)result='<u>'+result+'</u>';if(span.italic)result='<em>'+result+'</em>';if(span.bold)result='<strong>'+result+'</strong>';return result}
function paraHtml(p){const tag=p.level?'h'+p.level:'p';return `<${tag}>${p.spans.map(spanHtml).join('')||'&nbsp;'}</${tag}>`}
function blockHtml(block){return block.type==='paragraph'?paraHtml(block):'<table><tbody>'+block.rows.map(row=>'<tr>'+row.map(cell=>'<td>'+cell.map(paraHtml).join('')+'</td>').join('')+'</tr>').join('')+'</tbody></table>'}
const printCss=`@page{size:A4;margin:18mm 17mm}html{font-family:"Noto Sans CJK SC","Microsoft YaHei","PingFang SC","SimSun",sans-serif;color:#18212d}body{margin:0;font-size:11pt;line-height:1.55;overflow-wrap:anywhere}h1,h2,h3,h4,h5,h6{line-height:1.3;break-after:avoid;margin:1.1em 0 .4em}p{margin:.45em 0;white-space:pre-wrap}table{width:100%;border-collapse:collapse;margin:.7em 0;break-inside:auto}tr{break-inside:avoid}td{border:1px solid #777;padding:4pt;vertical-align:top;overflow-wrap:anywhere}td p{margin:0}strong{font-weight:700}em{font-style:italic}@media screen{body{background:#e9edf2;padding:24px;box-sizing:border-box}.sheet{background:white;width:210mm;min-height:297mm;box-sizing:border-box;padding:18mm 17mm;margin:auto;box-shadow:0 4px 24px #8893a044}}@media print{.sheet{padding:0;box-shadow:none}}`;
function printHtml(blocks,title){return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>'+escapeHtml(title)+'</title><style>'+printCss+'</style></head><body><main class="sheet">'+blocks.map(blockHtml).join('')+'</main></body></html>'}
window.officeWordPdfTool=(id,root)=>{
 if(id!=='office-word-pdf')throw Error('未知工具：'+id);
 const box=document.createElement('div');box.className='extra office-word-pdf';root.replaceChildren(box);
 const hint=document.createElement('p');hint.textContent='转换前请确认：仅支持 .docx 正文、标题及基本表格。图片、绘图、附件和嵌套表格将阻止转换；长文按 A4 自动分页，复杂版式可能变化。中文依赖本机已安装中文字体，打印预览中请检查文字后再保存 PDF。文件只在本机处理。';
 const input=document.createElement('input');input.type='file';input.accept='.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document';input.setAttribute('aria-label','选择 Word DOCX 文件');
 const button=document.createElement('button');button.type='button';button.className='primary';button.textContent='预览并保存 PDF';
 const status=document.createElement('output');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 box.append(hint,input,button,status);
 let popup=null,alive=true;
 button.addEventListener('click',async()=>{const file=input.files&&input.files[0];if(!file||!/\.docx$/i.test(file.name)||file.size>LIMIT){status.textContent='请选择不超过 32 MB 的 .docx 文件。';return}
  popup=window.open('','_blank');if(!popup){status.textContent='浏览器拦截了预览窗口；请允许本页面打开新窗口后重试。';return}
  button.disabled=true;status.textContent='正在读取 Word 文档…';try{const blocks=await readDocx(await file.arrayBuffer());if(!alive){popup.close();return}
   popup.document.open();popup.document.write(printHtml(blocks,file.name.replace(/\.docx$/i,'')));popup.document.close();status.textContent='已打开分页打印预览：在新窗口按 Ctrl+P，选择“保存为 PDF”；确认中文文字和分页后保存。';
  }catch(e){popup.close();status.textContent=e.message||String(e)}finally{button.disabled=false}});
 return()=>{alive=false;box.remove()};
};
// Small test seam: permits a real DOCX package to be exercised through the browser without a file picker.
window.officeWordPdfTest={readDocx,printHtml,zipParts,extract};
})();
