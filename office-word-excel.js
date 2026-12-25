(() => {
'use strict';
// The companion DOCX parser rejects media, nested tables and unsupported structures.
const LIMIT={file:32*1024*1024,sheets:20,rows:3000,cols:100,cells:100000,text:32767,xml:24*1024*1024,output:48*1024*1024};
window.officeWordExcelCatalog=[['office-word-excel','Word (.docx) → Excel (.xlsx)','PDF','▦','#e4edf7','将 Word 正文段落与多张基本表格导出为可编辑的 Excel 工作簿']];
const encoder=new TextEncoder();
const fail=message=>{throw Error(message)};
function clean(value){return String(value??'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g,'')}
const escapeXml=value=>clean(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[ch]));
function workbookFromBlocks(blocks){
 if(!Array.isArray(blocks))fail('Word 正文解析结果无效。');
 const paragraphs=[],tables=[];let count=0;
 for(let i=0;i<blocks.length;i++){
  const block=blocks[i];if(block?.type==='paragraph'){paragraphs.push([String(i+1),clean(block.text)]);continue}
  if(block?.type!=='table'||!Array.isArray(block.rows))fail('文档包含无法导出的正文结构。');
  if(tables.length>=LIMIT.sheets)fail('表格数量超过 20 个工作表限制。');
  if(block.rows.length>LIMIT.rows)fail('每张表格不得超过 3000 行。');
  const rows=block.rows.map(row=>{
   if(!Array.isArray(row)||row.length>LIMIT.cols)fail('表格列数不得超过 100 列。');
   count+=row.length;if(count>LIMIT.cells)fail('输出单元格超过 100000 个限制。');
   return row.map(cell=>{if(!Array.isArray(cell))fail('Word 表格内容无效。');return clean(cell.map(p=>p?.text??'').join('\n'))});
  });tables.push({name:'表格'+(tables.length+1),rows});
 }
 if(paragraphs.length){if(paragraphs.length>LIMIT.rows)fail('正文段落超过 3000 行限制。');if(tables.length>=LIMIT.sheets)fail('工作表总数超过 20 个限制。');count+=paragraphs.length*2;if(count>LIMIT.cells)fail('输出单元格超过 100000 个限制。')}
 const sheets=tables.slice();if(paragraphs.length)sheets.unshift({name:'段落',rows:paragraphs});
 if(!sheets.length)fail('Word 文档没有可导出的段落或表格。');
 return sheets;
}
function xmlCell(value,column,row){if(value.length>LIMIT.text)fail('单元格文字超过 Excel 32767 字符限制。');return `<c r="${columnName(column)}${row}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(value)}</t></is></c>`}
function columnName(index){let result='';for(let n=index+1;n;n=Math.floor((n-1)/26))result=String.fromCharCode(65+(n-1)%26)+result;return result}
function sheetXml(sheet){let xml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>';
 for(let r=0;r<sheet.rows.length;r++){const cells=sheet.rows[r];xml+=`<row r="${r+1}">`;for(let c=0;c<cells.length;c++)xml+=xmlCell(cells[c],c,r+1);xml+='</row>';if(xml.length>LIMIT.xml)fail('工作表内容超过 24 MiB 限制。')}
 return xml+'</sheetData></worksheet>'}
function crc32(bytes){let crc=-1;for(const byte of bytes){crc^=byte;for(let k=0;k<8;k++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}return (crc^-1)>>>0}
function zipStore(items){let offset=0;const pieces=[],central=[];function add(bytes){pieces.push(bytes);offset+=bytes.length;if(offset>LIMIT.output)fail('输出文件超过 48 MiB 限制。')}
 for(const [path,text] of items){const filename=encoder.encode(path),content=encoder.encode(text),crc=crc32(content),start=offset,local=new Uint8Array(30+filename.length),header=new DataView(local.buffer);header.setUint32(0,0x04034b50,true);header.setUint16(4,20,true);header.setUint16(6,0x800,true);header.setUint32(14,crc,true);header.setUint32(18,content.length,true);header.setUint32(22,content.length,true);header.setUint16(26,filename.length,true);local.set(filename,30);add(local);add(content);
  const record=new Uint8Array(46+filename.length),view=new DataView(record.buffer);view.setUint32(0,0x02014b50,true);view.setUint16(4,20,true);view.setUint16(6,20,true);view.setUint16(8,0x800,true);view.setUint32(16,crc,true);view.setUint32(20,content.length,true);view.setUint32(24,content.length,true);view.setUint16(28,filename.length,true);view.setUint32(42,start,true);record.set(filename,46);central.push(record)}
 const directory=offset;for(const record of central)add(record);const end=new Uint8Array(22),view=new DataView(end.buffer);view.setUint32(0,0x06054b50,true);view.setUint16(8,items.length,true);view.setUint16(10,items.length,true);view.setUint32(12,offset-directory,true);view.setUint32(16,directory,true);add(end);return new Blob(pieces,{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})}
function makeXlsx(blocks){const sheets=workbookFromBlocks(blocks),types='<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'+sheets.map((_,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')+'</Types>';
 const rootRels='<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>';
 const workbook='<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>'+sheets.map((s,i)=>`<sheet name="${escapeXml(s.name)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')+'</sheets></workbook>';
 const rels='<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+sheets.map((_,i)=>`<Relationship Id="rId${i+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')+'</Relationships>';
 const items=[['[Content_Types].xml',types],['_rels/.rels',rootRels],['xl/workbook.xml',workbook],['xl/_rels/workbook.xml.rels',rels],...sheets.map((sheet,i)=>[`xl/worksheets/sheet${i+1}.xml`,sheetXml(sheet)])];return zipStore(items)}
window.officeWordExcelTool=(id,root)=>{if(id!=='office-word-excel')fail('未知工具：'+id);const box=document.createElement('div');box.className='extra';root.replaceChildren(box);const hint=document.createElement('p');hint.textContent='本地将 .docx 的正文段落放入“段落”工作表，每张基本表格单独保存为工作表；多段单元格文字用换行保留。只保留文字与行列位置，数字和公式作为安全文本。图片、附件、嵌套表格和复杂排版不支持，检测到时停止转换。输入不超过 32 MiB；最多 20 张表、每表 3000 行和 100 列、总计 100000 格。';const input=document.createElement('input');input.type='file';input.accept='.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document';input.setAttribute('aria-label','选择 Word DOCX 文件');const button=document.createElement('button');button.type='button';button.className='primary';button.textContent='转换并下载 Excel';const status=document.createElement('output');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
  const link = document.createElement('a');
  link.className = 'primary';
  link.hidden = true;
  box.append(hint,input,button,status,link);
  let active = true, url;
  function clear() {
    if (url) URL.revokeObjectURL(url);
    url = null;
    link.hidden = true;
    link.removeAttribute?.('href');
    status.textContent = '';
  }
  input.onchange = clear;
  button.onclick = async () => {
    if (button.disabled || !active) return;
    clear();
    const file = input.files?.[0];
    input.disabled = button.disabled = true;
    status.textContent = '正在转换…';
    try {
      if (!file || !/\.docx$/i.test(file.name) || file.size<=0 || file.size>LIMIT.file)
        throw Error('请选择不超过 32 MiB 的 .docx 文件。');
      const read = window.officeWordPdfTest?.readDocx;
      if (typeof read !== 'function') throw Error('Word 解析器未加载，请刷新页面重试。');
      const bytes = await file.arrayBuffer();
      if (bytes.byteLength>LIMIT.file) throw Error('DOCX 文件不得超过 32 MiB。');
      const blocks = await read(bytes);
      if (!active) return;
      const blob = makeXlsx(blocks);
      const summary = '转换完成。';
      url = URL.createObjectURL(blob);
      link.href = url;
      link.download = file.name.replace(/\.docx$/i, '') + '.xlsx';
      link.textContent = '重新下载 ' + link.download + '（' + (blob.size/1024).toFixed(1) + ' KiB）';
      link.hidden = false;
      status.textContent = summary + ' 若未开始下载，请点击下方链接。';
      link.click();
    } catch (error) {
      if (active) status.textContent = error.message || '转换失败，请检查文件。';
    } finally {
      if (active) input.disabled = button.disabled = false;
    }
  };
  return () => {active = false; clear(); box.remove();};
};
window.officeWordExcelTest={makeXlsx,workbookFromBlocks};
})();
