(() => {
'use strict';
const catalog = [
 ['mf-code128','Code 128 条形码','开发','▥','#d7e9f4','Code 128 B/C 标准编码，自动计算校验符；支持可打印 ASCII'],
 ['mf-upca','UPC-A 条形码','开发','▤','#d7e9f4','UPC-A 商品码：11 位自动补校验位，12 位验证校验位'],
 ['mf-radical','常见部首查字','实用杂项','字','#e2ddef','本地有限字典：20 个常见部首，每个仅列出收录的常见汉字']
];
window.newMiscFinalCatalog = catalog;
const fail = message => { throw Error(message); };
// ISO/IEC 15417: symbols 0–102, Start A/B/C and Stop (seven elements).
const widths = '212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112'.split(' ');
function code128(value) {
 if (typeof value !== 'string' || !value.length || value.length > 80 || !/^[\x20-\x7e]+$/.test(value)) fail('Code 128 仅支持 1–80 个可打印 ASCII 字符（含空格）；不支持控制字符');
 const numeric = /^\d+$/.test(value) && value.length % 2 === 0;
 const data = numeric ? value.match(/\d{2}/g).map(Number) : Array.from(value, ch => ch.charCodeAt(0) - 32);
 const start = numeric ? 105 : 104;
 const checksum = (start + data.reduce((sum, code, i) => sum + code * (i + 1), 0)) % 103;
 const symbols = [start, ...data, checksum, 106];
 return {symbols, checksum, bits: symbols.map(symbol => widths[symbol].split('').map((n, i) => (i % 2 ? '0' : '1').repeat(Number(n))).join('')).join(''), mode: numeric ? 'C' : 'B'};
}
const L = ['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'];
const R = ['1110010','1100110','1101100','1000010','1011100','1001110','1010000','1000100','1001000','1110100'];
function upca(value) {
 if (typeof value !== 'string' || !/^\d{11,12}$/.test(value)) fail('UPC-A 请输入 11 位数字，或含校验位的 12 位数字');
 const base = value.slice(0,11);
 const sum = [...base].reduce((total, digit, i) => total + Number(digit) * (i % 2 ? 1 : 3), 0);
 const check = String((10 - sum % 10) % 10);
 if (value.length === 12 && value[11] !== check) fail(`UPC-A 校验位错误，应为 ${check}`);
 const digits = base + check;
 return {digits, bits: '101' + [...digits.slice(0,6)].map(d => L[Number(d)]).join('') + '01010' + [...digits.slice(6)].map(d => R[Number(d)]).join('') + '101'};
}
// Deliberately finite lookup, not a Unicode radical classifier or an exhaustive dictionary.
const radicalRows = [
 ['氵','三点水','江河海湖流清洗泳'],['扌','提手旁','打找把拉推按拍抱'],
 ['艹','草字头','花草茶菜药莲苗苦'],['木','木字旁','林树桥桌椅桃梅柳'],
 ['口','口字旁','吃喝叫唱听响吹味'],['亻','单人旁','你他们住休作但位'],
 ['忄','竖心旁','情快慢怕忙恨惊懂'],['宀','宝盖头','家安字室客定宫守'],
 ['讠','言字旁','说话读语诗认讲记'],['辶','走之旁','这过进远近送迎还'],
 ['女','女字旁','妈姐妹好她姓婚姑'],['日','日字旁','明时晴晚春星晨昨'],
 ['钅','金字旁','铁银铜钟钱错针钢'],['土','提土旁','地城块坡墙址坛坑'],
 ['火','火字旁','灯烧炒烤煤灿炸炉'],['灬','四点底','热煮照然熟焦煎熊'],
 ['疒','病字旁','病痛疼疯痒瘦疲疗'],['虫','虫字旁','蚂蚁蛇蜂蝶蝴蛙虾'],
 ['饣','食字旁','饭饮饱饿馆饼馋馄'],['阝','双耳旁（左）','院阳队防阶陆陈际']
];
function radicalLookup(value) {
 const query = String(value).trim();
 if (!query || [...query].length > 10) fail('请输入 1–10 个字符的部首或部首名称');
 const row = radicalRows.find(([radical,name,characters]) => query === radical || query === name || ([...query].length === 1 && characters.includes(query)));
 if (!row) fail('本地字典未收录此部首或汉字；仅支持列出的 20 个部首与其示例字');
 return {radical:row[0], name:row[1], characters:row[2]};
}
const escapeXml = text => String(text).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[ch]));
function barcodeSvg(code, label, caption) {
 const unit = 2, quiet = 12, height = 94, width = (code.bits.length + quiet * 2) * unit;
 const bars = [...code.bits].map((bit, index) => bit === '1' ? `<rect x="${(index + quiet) * unit}" y="4" width="${unit}" height="${height}"/>` : '').join('');
 return `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeXml(label)}" viewBox="0 0 ${width} 120" width="${width}" height="120" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="white"/><g fill="black">${bars}</g><text x="${width / 2}" y="115" text-anchor="middle" font-family="monospace" font-size="13" fill="black">${escapeXml(caption)}</text></svg>`;
}
window.newMiscFinalTool = (fullId, root) => {
 const id = fullId.replace(/^mf-/, '');
 if (!['code128','upca','radical'].includes(id)) fail('未知工具');
 const box = document.createElement('div');box.className = 'extra misc-final';root.replaceChildren(box);
 const intro = document.createElement('p');intro.textContent = id === 'code128' ? '支持 1–80 个可打印 ASCII 字符，纯偶数位数字使用 Code C，其余使用 Code B。输出 SVG 条码；请按需实机试扫。' : id === 'upca' ? '输入 11 位数字自动计算校验位，或输入有效的 12 位 UPC-A。输出标准 95 模块条码。' : '仅收录 20 个常见部首，各列出 8 个常见汉字；按部首字形、名称或示例汉字查询。不提供全部汉字检索。';box.append(intro);
 if (id === 'radical') {const scope=document.createElement('p');scope.textContent = '支持：' + radicalRows.map(row => row[0] + '（' + row[1] + '）').join('、');box.append(scope);}
 const input=document.createElement('input');input.type='text';input.maxLength=id==='code128'?80:id==='upca'?12:10;input.setAttribute('aria-label',id==='radical'?'输入部首、名称或收录汉字':'输入条码内容');input.placeholder=id==='radical'?'例如 氵、三点水或江':id==='upca'?'11 或 12 位数字':'可打印 ASCII 文本';box.append(input);
 const button=document.createElement('button');button.type='button';button.textContent=id==='radical'?'查字':'生成条码';box.append(button);
 const preview=document.createElement('div');box.append(preview);
 const status=document.createElement('output');status.setAttribute('role','status');box.append(status);
 button.onclick=()=>{try{preview.replaceChildren();if(id==='radical'){const match=radicalLookup(input.value);const output=document.createElement('p');output.textContent=`${match.radical}（${match.name}）：${[...match.characters].join('、')}（本地收录 ${[...match.characters].length} 字）`;preview.append(output);}else{const result=id==='upca'?upca(input.value):code128(input.value);preview.innerHTML=barcodeSvg(result,id==='upca'?'UPC-A':'Code 128',id==='upca'?result.digits:input.value);}
 status.textContent=id==='radical'?'查询成功':'生成成功';status.style.color='';}catch(error){preview.replaceChildren();status.textContent=error.message;status.style.color='#b42318';}};
 return()=>{button.onclick=null;box.remove();};
};
})();
