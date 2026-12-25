(() => {
'use strict';
const catalog=[['office-pdf-word','PDF → Word (.docx)','PDF','📄','#dceaf7','本地提取 PDF 文字层，按位置重建段落并下载可编辑 DOCX']];
window.officePdfWordCatalog=catalog;
const base=new URL('.',document.currentScript?.src||document.baseURI);
const MAX_BYTES=32*1024*1024, MAX_PAGES=100, MAX_PAGE_DIM=14400, MAX_CHARS=1000000;
const MIME='application/vnd.openxmlformats-officedocument.wordprocessingml.document';
let loading;
function loadScript(name,check){if(check())return Promise.resolve();return new Promise((resolve,reject)=>{const script=document.createElement('script');script.src=new URL('vendor/'+name,base).href;script.onload=()=>{if(check())resolve();else reject(Error('本地 PDF 组件版本不匹配。'))};script.onerror=()=>reject(Error('无法加载本地 PDF 组件，请检查 vendor 文件。'));document.head.append(script)})}
async function reader(){if(!loading)loading=(async()=>{await loadScript('pdf-3.11.174.min.js',()=>window.pdfjsLib?.version==='3.11.174');await loadScript('pdf.worker-3.11.174.min.js',()=>Boolean(window.pdfjsWorker?.WorkerMessageHandler));return window.pdfjsLib})().catch(e=>{loading=null;throw e});return loading}
const xml=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g,'');
function linesFromItems(items){
 const rows=[];
 for(const item of items){if(typeof item.str!=='string'||!item.str.trim())continue;
  const matrix=item.transform||[1,0,0,1,0,0],x=Number(matrix[4]),y=Number(matrix[5]);if(!Number.isFinite(x)||!Number.isFinite(y))continue;
  const height=Math.max(1,Math.abs(item.height)||Math.hypot(matrix[2],matrix[3])||10);
  let row=rows.find(r=>Math.abs(r.y-y)<=Math.max(2,Math.min(r.height,height)*.48));
  if(!row){row={y,height,parts:[]};rows.push(row)}
  row.parts.push({x,width:Math.max(0,Number(item.width)||0),text:item.str,height});row.height=Math.max(row.height,height);
 }
 rows.sort((a,b)=>b.y-a.y);
 return rows.map(row=>{row.parts.sort((a,b)=>a.x-b.x);let text='',right=0;
  for(const part of row.parts){const gap=part.x-right,previous=text.slice(-1),next=part.text[0];
   if(text&&gap>Math.max(2,part.height*.22)&&!(/\s/.test(previous)||/\s/.test(next))){if(gap>part.height*2.4)text+='\t';else if(!/[\u2e80-\u9fff\uf900-\ufaff]/u.test(previous+next))text+=' '}
   text+=part.text;right=Math.max(right,part.x+part.width);
  }
  return {text:text.trim(),y:row.y,height:row.height,x:row.parts[0].x};
 }).filter(r=>r.text);
}
function paragraphs(items){const lines=linesFromItems(items),result=[];let current='',previous;
 for(const line of lines){let split=false;
  if(previous){const distance=previous.y-line.y,standard=Math.max(previous.height,line.height);
   split=distance>standard*1.8||distance<0||line.x>previous.x+standard*2.5||/[。！？.!?：:]$/.test(previous.text)&&distance>standard*1.3;
  }
  if(split&&current){result.push(current);current=''}
  if(current){const a=current.slice(-1),b=line.text[0];const noSpace=/[\u2e80-\u9fff\uf900-\ufaff]/u.test(a+b),hyphen=/[-‐]$/.test(a);
   if(hyphen)current=current.slice(0,-1);else if(!noSpace&&!/\s/.test(a+b))current+=' ';
  }
  current+=line.text;previous=line;
 }
 if(current)result.push(current);return result;
}
function crc32(bytes){let crc=0xffffffff;for(const byte of bytes){crc^=byte;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}return (crc^0xffffffff)>>>0}
function zip(parts){const encoder=new TextEncoder(),local=[],central=[];let offset=0,centralSize=0;
 const put16=(v,n)=>v.setUint16(n[0],n[1],true),put32=(v,n)=>v.setUint32(n[0],n[1],true);
 for(const [path,content] of Object.entries(parts)){const name=encoder.encode(path),data=encoder.encode(content),crc=crc32(data);
  const header=new Uint8Array(30+name.length),h=new DataView(header.buffer);put32(h,[0,0x04034b50]);put16(h,[4,20]);put16(h,[6,0x800]);put32(h,[14,crc]);put32(h,[18,data.length]);put32(h,[22,data.length]);put16(h,[26,name.length]);header.set(name,30);local.push(header,data);
  const entry=new Uint8Array(46+name.length),c=new DataView(entry.buffer);put32(c,[0,0x02014b50]);put16(c,[4,20]);put16(c,[6,20]);put16(c,[8,0x800]);put32(c,[16,crc]);put32(c,[20,data.length]);put32(c,[24,data.length]);put16(c,[28,name.length]);put32(c,[42,offset]);entry.set(name,46);central.push(entry);offset+=header.length+data.length;centralSize+=entry.length;
 }
 const end=new Uint8Array(22),e=new DataView(end.buffer);put32(e,[0,0x06054b50]);put16(e,[8,central.length]);put16(e,[10,central.length]);put32(e,[12,centralSize]);put32(e,[16,offset]);return new Blob([...local,...central,end],{type:MIME});
}
function docx(pages){const body=pages.map((paragraphs,index)=>{let result=paragraphs.map(text=>'<w:p><w:r><w:t xml:space="preserve">'+xml(text)+'</w:t></w:r></w:p>').join('');if(index<pages.length-1)result+='<w:p><w:r><w:br w:type="page"/></w:r></w:p>';return result}).join('');
 return zip({'[Content_Types].xml':'<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
 '_rels/.rels':'<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
 'word/document.xml':'<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+body+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/></w:sectPr></w:body></w:document>'});
}
async function convert(bytes,pdfjs,progress=()=>{},setTask=()=>{}){if(bytes.length>MAX_BYTES)throw Error('PDF 文件不得超过 32 MB。');
 const task=pdfjs.getDocument({data:bytes,isEvalSupported:false,useSystemFonts:true});setTask(task);
 const pdf=await task.promise;if(pdf.numPages>MAX_PAGES)throw Error('PDF 最多支持 100 页。');
 const pages=[],emptyPages=[];let chars=0;
 for(let i=1;i<=pdf.numPages;i++){progress(`正在提取文字：${i}/${pdf.numPages} 页…`);const page=await pdf.getPage(i);
  try{const view=page.getViewport({scale:1});if(Math.max(view.width,view.height)>MAX_PAGE_DIM)throw Error(`第 ${i} 页尺寸超过 14400 点。`);
   const content=await page.getTextContent();const text=paragraphs(content.items);if(!text.length)emptyPages.push(i);chars+=text.join('').length;if(chars>MAX_CHARS)throw Error('PDF 文字超过 100 万字限制。');pages.push(text);
  }finally{page.cleanup()}
 }
 if(!chars)throw Error('未找到可提取的文字。扫描件或图片 PDF 需要 OCR。');
 return {blob:docx(pages),pages:pages.length,characters:chars,emptyPages};
}
window.officePdfWordTool=(id,root)=>{if(id!=='office-pdf-word')throw Error('未知工具：'+id);
 const box=document.createElement('div');box.className='extra office-pdf-word';root.replaceChildren(box);
 const hint=document.createElement('p');hint.textContent='本地提取 PDF 文字层并重建可编辑段落。扫描件或图片 PDF 需要 OCR；复杂排版、图片、表格、字体和精确位置无法还原。某些特殊中文字体依赖未随站点提供的 CMap，文字可能无法正确提取，请检查结果。最多 32 MB、100 页、每页最长边 14400 点、100 万字。';
 const input=document.createElement('input');input.type='file';input.accept='.pdf,application/pdf';input.setAttribute('aria-label','选择 PDF 文件');
 const button=document.createElement('button');button.className='primary';button.type='button';button.textContent='转换为 Word';
 const status=document.createElement('output');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 const result=document.createElement('div');box.append(hint,input,button,status,result);
 let url=null,active=null,closed=false,busy=false;
 const clear=()=>{result.replaceChildren();if(url)URL.revokeObjectURL(url);url=null};
 input.addEventListener('change',()=>{clear();status.textContent=input.files?.length?'已选择 PDF 文件。':''});
 button.addEventListener('click',async()=>{if(closed||busy)return;const file=input.files?.[0];if(!file||!/\.pdf$/i.test(file.name)||file.size>MAX_BYTES){status.textContent='请选择不超过 32 MB 的 .pdf 文件。';return}
  clear();busy=true;button.disabled=input.disabled=true;
  try{status.textContent='正在加载本地 PDF 组件…';const pdfjs=await reader();if(closed)return;status.textContent='正在读取 PDF…';const data=new Uint8Array(await file.arrayBuffer());if(closed)return;
   const output=await convert(data,pdfjs,message=>{if(!closed)status.textContent=message},task=>{active=task});if(closed)return;
   url=URL.createObjectURL(output.blob);const link=document.createElement('a');link.href=url;link.download=(file.name.replace(/\.pdf$/i,'')||'文档')+'.docx';link.rel='noopener';link.textContent='下载 '+link.download;link.className='primary';result.append(link);status.textContent=`已从 ${output.pages} 页 PDF 提取 ${output.characters} 字。`;
   if(output.emptyPages.length)status.textContent+=`第 ${output.emptyPages.join("、")} 页未提取到文字，可能是空白页或扫描件。请核对原件，必要时使用 OCR。`;
  }catch(e){if(!closed)status.textContent=({PasswordException:'PDF 已加密或密码错误，请先解锁。',InvalidPDFException:'PDF 无效或已损坏。'})[e.name]||e.message||'转换失败。'}finally{const task=active;active=null;if(task)await task.destroy().catch(()=>{});if(!closed){busy=false;button.disabled=input.disabled=false}}
 });
 return()=>{closed=true;clear();const task=active;active=null;if(task)task.destroy().catch(()=>{});box.remove()};
};
window.officePdfWordTest={paragraphs,linesFromItems,docx,convert,crc32};
})();
