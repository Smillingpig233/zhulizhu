(() => {
'use strict';
// Static OOXML conversion. No network, eval, executable workbook content, or external library.
const LIMIT={file:12*1024*1024,entry:20*1024*1024,total:40*1024*1024,entries:2000,sheets:20,rows:3000,cols:100,cells:100000};
const catalog=[['office-excel-word','Excel → Word','PDF','▦','#e4edf7','将 XLSX 多工作表的单元格数据与基本表格布局转换为 DOCX']];
window.officeExcelWordCatalog=catalog;
const error=message=>{throw Error(message)};
const decoder=new TextDecoder('utf-8',{fatal:true}),encoder=new TextEncoder();
function u16(b,p){return b[p]|b[p+1]<<8}function u32(b,p){return (b[p]|b[p+1]<<8|b[p+2]<<16|b[p+3]<<24)>>>0}
function check(b,p,n){if(!Number.isSafeInteger(p)||p<0||p+n>b.length)error('ZIP 结构损坏或截断')}
function crc32(b){let c=-1;for(const v of b){c^=v;for(let k=0;k<8;k++)c=c>>>1^(c&1?0xedb88320:0)}return (c^-1)>>>0}
async function inflate(raw,expected){if(typeof DecompressionStream!=='function')error('当前浏览器不支持 ZIP 解压，请使用较新版本的浏览器');let stream;try{stream=new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))}catch{error('当前浏览器不支持 ZIP deflate-raw 解压')}const reader=stream.getReader(),parts=[];let n=0;try{for(;;){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>LIMIT.entry||n>expected)error('ZIP 解压后数据超出限制');parts.push(value)}}catch(e){await reader.cancel().catch(()=>{});throw e}if(n!==expected)error('ZIP 文件解压长度不符');const result=new Uint8Array(n);let at=0;for(const part of parts){result.set(part,at);at+=part.length}return result}
function zipEntries(b){let end=-1;for(let p=b.length-22;p>=Math.max(0,b.length-65557);p--)if(u32(b,p)===0x06054b50&&p+22+u16(b,p+20)===b.length){end=p;break}if(end<0)error('文件不是有效的 XLSX ZIP');check(b,end,22);if(u16(b,end+4)||u16(b,end+6)||u16(b,end+8)!==u16(b,end+10))error('不支持分卷 ZIP');const count=u16(b,end+10),length=u32(b,end+12),offset=u32(b,end+16);if(!count||count>LIMIT.entries||offset+length>end)error('ZIP 目录超出限制');let pos=offset,total=0;const files=new Map();for(let i=0;i<count;i++){check(b,pos,46);if(u32(b,pos)!==0x02014b50)error('ZIP 中央目录损坏');const flags=u16(b,pos+8),method=u16(b,pos+10),compressed=u32(b,pos+20),size=u32(b,pos+24),nameLength=u16(b,pos+28),extra=u16(b,pos+30),comment=u16(b,pos+32),local=u32(b,pos+42);check(b,pos+46,nameLength+extra+comment);const name=decoder.decode(b.subarray(pos+46,pos+46+nameLength));if(flags&1||flags&8&&compressed===0xffffffff||size===0xffffffff||compressed===0xffffffff||![0,8].includes(method))error('不支持加密、ZIP64 或未知压缩格式');if(size>LIMIT.entry||(total+=size)>LIMIT.total)error('ZIP 解压后数据超出限制');if(name.startsWith('/')||name.includes('\\')||name.split('/').includes('..')||files.has(name))error('ZIP 包含不安全或重复的路径');files.set(name,{flags,method,size,compressed,local,crc:u32(b,pos+16)});pos+=46+nameLength+extra+comment}if(pos!==offset+length)error('ZIP 目录长度不符');return files}
async function packageReader(bytes){const files=zipEntries(bytes);return async (path,optional=false)=>{const entry=files.get(path);if(!entry&&optional)return null;if(!entry)error('XLSX 缺少必要文件：'+path);const p=entry.local;check(bytes,p,30);if(u32(bytes,p)!==0x04034b50||u16(bytes,p+8)!==entry.method)error('ZIP 文件头损坏');const start=p+30+u16(bytes,p+26)+u16(bytes,p+28);check(bytes,start,entry.compressed);let data=bytes.subarray(start,start+entry.compressed);if(entry.method===8)data=await inflate(data,entry.size);else if(data.length!==entry.size)error('ZIP 文件长度不符');if(crc32(data)!==entry.crc)error('ZIP 数据校验失败');return data};}
function xml(data){const text=decoder.decode(data);if(/<!DOCTYPE|<!ENTITY/i.test(text))error('不支持 XML 实体声明');const doc=new DOMParser().parseFromString(text,'application/xml');if(doc.getElementsByTagName('parsererror').length)error('XLSX XML 格式错误');return doc}
const NS='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
function descendants(node,name){return [...node.getElementsByTagNameNS(NS,name)]}
function cellText(node){return descendants(node,'t').map(x=>x.textContent).join('')}
function validText(v){return String(v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g,'')}
// Excel stores date serials, percentages and formatted IDs as numbers. Both exports
// use this display layer. Anything outside its supported subset gets a warning.
const builtin = {
  0:'General',1:'0',2:'0.00',3:'#,##0',4:'#,##0.00',
  5:'$#,##0;($#,##0)',6:'$#,##0;($#,##0)',7:'$#,##0.00;($#,##0.00)',8:'$#,##0.00;($#,##0.00)',
  9:'0%',10:'0.00%',14:'yyyy-mm-dd',15:'d-mmm-yy',16:'d-mmm',17:'mmm-yy',
  18:'h:mm AM/PM',19:'h:mm:ss AM/PM',20:'h:mm',21:'h:mm:ss',22:'yyyy-mm-dd h:mm',
  27:'yyyy年m月d日',30:'m/d/yy',31:'yyyy年m月d日',32:'h时mm分',33:'h时mm分ss秒',
  34:'yyyy年m月',35:'m月d日',36:'yyyy年m月d日',
  37:'#,##0;(#,##0)',38:'#,##0;(#,##0)',39:'#,##0.00;(#,##0.00)',40:'#,##0.00;(#,##0.00)',
  45:'mm:ss',46:'[h]:mm:ss',49:'@'
};
const truth=value=>/^(1|true)$/i.test(value);
function styleCodes(doc){
  if(!doc)return ['General'];
  const custom=new Map(descendants(doc,'numFmt').map(n=>[Number(n.getAttribute('numFmtId')),n.getAttribute('formatCode')]));
  const cellXfs=descendants(doc,'cellXfs')[0];
  if(!cellXfs)return ['General'];
  return descendants(cellXfs,'xf').map(x=>{
    const id=Number(x.getAttribute('numFmtId')||0);
    return custom.get(id)??builtin[id];
  });
}
function excelDate(serial,code,date1904){
  if(serial<0||serial>=2958466)return null;
  const whole=Math.floor(serial);
  const seconds=Math.round((serial-whole)*86400);
  const hasClock=/h|s/i.test(code);
  const day=whole+(hasClock&&seconds===86400?1:0);
  // 1900-02-29 is a fictitious date retained by Excel for compatibility.
  const leap=!date1904&&day===60;
  const date=new Date(Date.UTC(date1904?1904:1899,date1904?0:11,date1904?1:31)+(day-(!date1904&&day>60?1:0))*86400000);
  if(date.getUTCFullYear()>9999)return null;
  const year=date.getUTCFullYear(),month=leap?2:date.getUTCMonth()+1,d=leap?29:date.getUTCDate();
  const hour=Math.floor(seconds/3600)%24,minute=Math.floor(seconds/60)%60;
  const ampm=/AM\/PM/i.test(code);
  const names=['January','February','March','April','May','June','July','August','September','October','November','December'];
  const tokens=code.toLowerCase().match(/am\/pm|\[h\]|y+|m+|d+|h+|s+|./g);
  let text='',last='';
  for(let i=0;i<tokens.length;i++){
    const token=tokens[i];
    let value;
    if(token==='yyyy')value=year;
    else if(token==='yy')value=year%100;
    else if(token==='mmm'||token==='mmmm')value=names[month-1].slice(0,token.length===3?3:undefined);
    else if(token==='m'||token==='mm')value=last==='h'||/^s/.test(tokens[i+1]===':'?tokens[i+2]||'':'')?minute:month;
    else if(token==='d'||token==='dd')value=d;
    else if(token==='h'||token==='hh')value=ampm?(hour%12||12):hour;
    else if(token==='[h]')value=whole*24+Math.floor(seconds/3600);
    else if(token==='s'||token==='ss')value=seconds%60;
    else if(token==='am/pm')value=hour<12?'AM':'PM';
    else if(/^[- /.:年月日时分秒]$/.test(token)){text+=token;continue}
    else return null;
    last=token==='[h]'?'h':token[0];
    text+=String(value).padStart(token.length===2?2:1,'0');
  }
  return text;
}
function numberDisplay(codes,date1904,report){
  const formats=new Map();
  function format(value,code){
    if(!code||code.length>255)return null;
    const parts=code.split(';');
    const negative=value<0&&parts.length>1;
    const part=parts[negative?1:value===0&&parts.length>2?2:0];
    if(!part)return ''; // E.g. ";;;" deliberately hides the value.
    const clean=part.replace(/\[(?:Red|Black|Blue|Cyan|Green|Magenta|White|Yellow)\]/gi,'')
      .replace(/\[\$([¥￥$€£]?)(?:-[a-f0-9]+)?\]/gi,'$1')
      .replace(/_./g,'').replace(/\\(.)/g,'$1').replace(/"([^"]*)"/g,'$1').trim();
    if(/[ydhs]/i.test(clean))return excelDate(value,clean,date1904);
    const match=/^([ (￥¥$€£+-]*)([0#,]+)(?:\.(0*#*))?(%?)([ )元￥¥$€£+-]*)$/.exec(clean);
    if(!match||!/[0#]/.test(match[2])||match[2].endsWith(','))return null;
    const [,prefix,integer,decimal='',percent,suffix]=match;
    const digits=Math.max(1,integer.replace(/[^0]/g,'').length);
    if(digits>21||decimal.length>20)return null;
    if(!formats.has(clean)){
      formats.set(clean,new Intl.NumberFormat('en-US',{
        useGrouping:integer.includes(','),minimumIntegerDigits:digits,
        minimumFractionDigits:decimal.replace(/#/g,'').length,maximumFractionDigits:decimal.length,
        style:percent?'percent':'decimal'
      }));
    }
    return (value<0&&!negative?'-':'')+prefix+formats.get(clean).format(Math.abs(value))+suffix;
  }
  return (raw,style)=>{
    const code=codes[Number(style||0)];
    if(code==='@'||/^general$/i.test(code))return raw;
    const n=Number(raw);
    const rendered=Number.isFinite(n)?format(n,code):null;
    if(rendered!==null)return rendered;
    report.unformatted++;
    return raw;
  };
}
function plainText(c,shared,display,style){
  const type=c.getAttribute('t'),v=descendants(c,'v')[0]?.textContent??'';
  if(!v&&descendants(c,'f').length)return '[公式无缓存值]';
  if(type==='s'){
    const index=Number(v);
    if(!Number.isInteger(index)||index<0||index>=shared.length)error('共享字符串索引无效');
    return shared[index];
  }
  if(type==='inlineStr')return cellText(c);
  if(type==='b')return v==='1'?'TRUE':'FALSE';
  if((type==='n'||type===null)&&v)return display(v,style);
  return v;
}
function colIndex(reference){const match=/^([A-Z]{1,3})([1-9]\d*)$/.exec(reference);if(!match)error('无效的单元格位置');let col=0;for(const letter of match[1])col=col*26+letter.charCodeAt(0)-64;return [Number(match[2]),col]}
function targetPath(target){const raw=target.replace(/^\//,'');const path=raw.startsWith('xl/')?raw:'xl/'+raw;const parts=[];for(const token of path.split('/')){if(token==='.'||!token)continue;if(token==='..'){if(!parts.length)error('不安全的工作表路径');parts.pop()}else parts.push(token)}if(parts[0]!=='xl')error('不安全的工作表路径');return parts.join('/')}
async function readWorkbook(file,notify=()=>{}){
  if(!file||typeof file.arrayBuffer!=='function'||!Number.isFinite(file.size)||file.size<=0||file.size>LIMIT.file)error('请选择不超过 12 MiB 的 .xlsx 文件');
  if(file.name&&!/\.xlsx$/i.test(file.name))error('仅支持 .xlsx 文件');
  const bytes=new Uint8Array(await file.arrayBuffer());
  if(bytes.length>LIMIT.file)error('文件超过 12 MiB 限制');
  const read=await packageReader(bytes);
  const wb=xml(await read('xl/workbook.xml')),rels=xml(await read('xl/_rels/workbook.xml.rels'));
  const relationship=new Map([...rels.getElementsByTagName('*')].filter(x=>x.localName==='Relationship').map(x=>[x.getAttribute('Id'),x]));
  const sheetNodes=descendants(wb,'sheet');
  if(!sheetNodes.length||sheetNodes.length>LIMIT.sheets)error('工作表数量须为 1–20');
  const strings=await read('xl/sharedStrings.xml',true);
  const shared=strings?descendants(xml(strings),'si').map(cellText):[];
  if(shared.length>LIMIT.cells)error('共享字符串数量超出限制');
  const report={hidden:false,unformatted:0};
  const styles=await read('xl/styles.xml',true);
  const date1904=truth(descendants(wb,'workbookPr')[0]?.getAttribute('date1904'));
  const display=numberDisplay(styleCodes(styles?xml(styles):null),date1904,report);
  let count=0;
  const sheets=[];
  for(const item of sheetNodes){
    if(/^(?:hidden|veryHidden)$/i.test(item.getAttribute('state'))){report.hidden=true;continue}
    const id=item.getAttribute('r:id')||item.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id'),rel=relationship.get(id);
    if(!rel||rel.getAttribute('TargetMode')==='External'||!/\/worksheet$/.test(rel.getAttribute('Type')||''))error('工作表关系无效');
    const source=xml(await read(targetPath(rel.getAttribute('Target')||'')));
    const hiddenCols=new Set(),columnStyles=[];
    for(const col of descendants(source,'col')){
      const min=Number(col.getAttribute('min')),max=Number(col.getAttribute('max'));
      if(!Number.isInteger(min)||!Number.isInteger(max)||min<1||max<min)error('列范围无效');
      const hidden=truth(col.getAttribute('hidden'))||parseFloat(col.getAttribute('width'))===0;
      for(let n=min;n<=Math.min(max,LIMIT.cols);n++){
        if(hidden)hiddenCols.add(n);
        columnStyles[n]=col.getAttribute('style');
      }
    }
    if(hiddenCols.size)report.hidden=true;
    const outputIndex=[];
    for(let column=1,index=0;column<=LIMIT.cols;column++){
      if(!hiddenCols.has(column))outputIndex[column]=index++;
    }
    const rawRows=[],defaultHidden=truth(descendants(source,'sheetFormatPr')[0]?.getAttribute('zeroHeight'));
    for(const row of descendants(source,'row')){
      const rowNum=Number(row.getAttribute('r'));
      if(!Number.isInteger(rowNum)||rowNum<1||rowNum>LIMIT.rows)error('工作表超过 3000 行限制');
      if(rawRows[rowNum-1]!==undefined)error('工作表重复行');
      const hidden=row.getAttribute('hidden');
      if(truth(hidden)||parseFloat(row.getAttribute('ht'))===0||(defaultHidden&&hidden===null&&!row.getAttribute('ht'))){
        report.hidden=true;
        rawRows[rowNum-1]=null;
        continue;
      }
      const cells=[];
      for(const c of descendants(row,'c')){
        const [r,col]=colIndex(c.getAttribute('r')||'');
        if(r!==rowNum||col>LIMIT.cols)error('单元格位置超过 100 列或位置不匹配');
        if(++count>LIMIT.cells)error('总单元格数超过 100000');
        if(hiddenCols.has(col))continue;
        const index=outputIndex[col];
        if(cells[index]!==undefined)error('工作表重复单元格');
        const style=c.getAttribute('s')??row.getAttribute('s')??columnStyles[col];
        cells[index]=validText(plainText(c,shared,display,style));
      }
      rawRows[rowNum-1]=cells;
    }
    const rows=[];
    for(const row of rawRows){
      if(row===null||(!row&&defaultHidden))continue;
      rows.push(row??[]);
    }
    sheets.push({name:validText(item.getAttribute('name')||'工作表'),rows});
  }
  if(!sheets.length)error('没有可见的工作表，请先在 Excel 中取消隐藏。');
  const notes=[];
  if(report.hidden)notes.push('已跳过隐藏的工作表、行或列。');
  if(report.unformatted)notes.push(report.unformatted+' 个单元格的格式暂不支持，已使用原始值，请核对。');
  notify(notes.join(' '));
  return sheets;
}
window.officeExcelWordRead=readWorkbook;
const esc=v=>validText(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
function paragraph(text,bold=false){return `<w:p><w:r>${bold?'<w:rPr><w:b/></w:rPr>':''}<w:t xml:space="preserve">${esc(text)}</w:t></w:r></w:p>`}
function documentXml(sheets){let body='',outputCells=0;for(const sheet of sheets){body+=paragraph(sheet.name,true);const occupied=sheet.rows.filter(r=>r.some(x=>x!==undefined&&x!==''));if(!occupied.length){body+=paragraph('（空白工作表）');continue}const columns=Math.max(...occupied.map(r=>r.length));outputCells+=sheet.rows.length*columns;if(outputCells>LIMIT.cells)error('输出表格超过 100000 个格子，请缩小工作表范围');const grid=`<w:tblGrid>${Array.from({length:columns},()=>'<w:gridCol w:w="1400"/>').join('')}</w:tblGrid>`;let table='<w:tbl><w:tblPr><w:tblW w:w="0" w:type="auto"/><w:tblBorders><w:top w:val="single" w:sz="4"/><w:left w:val="single" w:sz="4"/><w:bottom w:val="single" w:sz="4"/><w:right w:val="single" w:sz="4"/><w:insideH w:val="single" w:sz="4"/><w:insideV w:val="single" w:sz="4"/></w:tblBorders></w:tblPr>'+grid;for(const row of sheet.rows){table+='<w:tr>';for(let i=0;i<columns;i++)table+=`<w:tc><w:tcPr><w:tcW w:w="1400" w:type="dxa"/></w:tcPr>${paragraph(row[i]??'',row===occupied[0])}</w:tc>`;table+='</w:tr>'}body+=table+'</w:tbl>'}return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1200" w:right="1200" w:bottom="1200" w:left="1200"/></w:sectPr></w:body></w:document>`}
function zipStore(items){const chunks=[],central=[];let offset=0;const add=part=>{chunks.push(part);offset+=part.length};for(const [name,content] of items){const filename=encoder.encode(name),data=encoder.encode(content),crc=crc32(data),local=new Uint8Array(30+filename.length),v=new DataView(local.buffer);v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x800,true);v.setUint32(14,crc,true);v.setUint32(18,data.length,true);v.setUint32(22,data.length,true);v.setUint16(26,filename.length,true);local.set(filename,30);const start=offset;add(local);add(data);const record=new Uint8Array(46+filename.length),c=new DataView(record.buffer);c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x800,true);c.setUint32(16,crc,true);c.setUint32(20,data.length,true);c.setUint32(24,data.length,true);c.setUint16(28,filename.length,true);c.setUint32(42,start,true);record.set(filename,46);central.push(record)}const centralOffset=offset;for(const record of central)add(record);const end=new Uint8Array(22),v=new DataView(end.buffer);v.setUint32(0,0x06054b50,true);v.setUint16(8,items.length,true);v.setUint16(10,items.length,true);v.setUint32(12,offset-centralOffset,true);v.setUint32(16,centralOffset,true);add(end);return new Blob(chunks,{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'})}
function makeDocx(sheets){return zipStore([['[Content_Types].xml','<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'],['_rels/.rels','<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'],['word/document.xml',documentXml(sheets)]])}
window.officeExcelWordTool=(id,root)=>{if(id!=='office-excel-word')error('未知工具');const box=document.createElement('div');box.className='extra';root.replaceChildren(box);const intro=document.createElement('p');intro.textContent='本地读取 .xlsx（最大 12 MiB、20 个工作表、每表 3000 行 × 100 列、总计 100000 个单元格），仅导出可见工作表、行和列。支持常见日期、百分比、金额与补零格式，无法识别时会提示并使用原始值。公式只读缓存值。图表、图片、宏、合并单元格及精细样式不保真。';const input=document.createElement('input');input.type='file';input.accept='.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';input.setAttribute('aria-label','选择 XLSX 文件');const button=document.createElement('button');button.type='button';button.textContent='转换并下载 Word';const status=document.createElement('output');status.setAttribute('role','status');
  const link = document.createElement('a');
  link.className = 'primary';
  link.hidden = true;
  box.append(intro,input,button,status,link);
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
      let note = '';
      const sheets = await readWorkbook(file, value => { note = value; });
      const blob = makeDocx(sheets);
      if (!active) return;
      const summary = '转换完成，共 ' + sheets.length + ' 个工作表。' + note;
      url = URL.createObjectURL(blob);
      link.href = url;
      link.download = file.name.replace(/\.xlsx$/i, '') + '.docx';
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
})();
