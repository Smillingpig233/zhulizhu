const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(__dirname + '/tools-misc-final.js', 'utf8').replace('window.newMiscFinalCatalog = catalog;', 'window.newMiscFinalCatalog = catalog; globalThis.__api = () => ({code128, upca, radicalLookup, barcodeSvg, radicalRows});');
const context = {window:{}, console};vm.runInNewContext(source, context);
const {code128,upca,radicalLookup,barcodeSvg,radicalRows}=context.__api();
const plain = value => JSON.parse(JSON.stringify(value));
test('catalog has standard six-tuples and exported mount function', () => {
 const rows=context.window.newMiscFinalCatalog;
 assert.deepEqual(Array.from(rows,row=>row[0]), ['mf-code128','mf-upca','mf-radical']);
 assert.ok(rows.every(row=>row.length===6 && row.every(Boolean) && ['开发','实用杂项'].includes(row[2])));
 assert.equal(typeof context.window.newMiscFinalTool,'function');
});
test('Code 128 B/C reference vectors include weighted checksum and stop', () => {
 assert.deepEqual(plain(code128('AB').symbols), [104,33,34,102,106]);
 assert.equal(code128('AB').bits, '11010010000'+'10100011000'+'10001011000'+'11110101110'+'1100011101011');
 assert.deepEqual(plain(code128('123456').symbols), [105,12,34,56,44,106]);
 assert.equal(code128('123456').bits.length, 11*5+13);
 assert.equal(code128('12').mode,'C');assert.equal(code128('123').mode,'B');
 for(const bad of ['','\n','é','你好','A'.repeat(81)]) assert.throws(()=>code128(bad),/Code 128/);
});
test('UPC-A known GS1 examples use 95 modules and correct checksum', () => {
 const code=upca('03600029145');assert.equal(code.digits,'036000291452');assert.equal(code.bits.length,95);
 assert.equal(code.bits,'101'+'0001101'+'0111101'+'0101111'+'0001101'+'0001101'+'0001101'+'01010'+'1101100'+'1110100'+'1100110'+'1011100'+'1001110'+'1101100'+'101');
 assert.equal(upca('04210000526').digits,'042100005264');
 assert.equal(upca('036000291452').digits,'036000291452');
 assert.throws(()=>upca('036000291453'),/校验位错误，应为 2/);
 for(const bad of ['','123','1234567890123','0000000000a'])assert.throws(()=>upca(bad),/UPC-A/);
});
test('limited radical dictionary has 20 distinct entries, exact names and no invented results', () => {
 assert.equal(radicalRows.length,20);
 assert.equal(new Set(radicalRows.map(row=>row[0])).size,20);
 for(const [glyph,name,chars] of radicalRows){assert.equal(radicalLookup(glyph).characters,chars);assert.equal(radicalLookup(name).radical,glyph);assert.equal([...chars].length,8);}
 assert.deepEqual(plain(radicalLookup('三点水')),{radical:'氵',name:'三点水',characters:'江河海湖流清洗泳'});
  assert.equal(radicalLookup('江').radical,'氵');
  assert.equal(radicalLookup('铁').radical,'钅');
 for(const bad of ['', '水', '三點水','X'.repeat(11)])assert.throws(()=>radicalLookup(bad),/请输入|未收录/);
});
test('SVG escapes label and caption, retaining exact bars', () => {
 const {bits}=upca('03600029145');const svg=barcodeSvg({bits},'a"<svg','&<script>');
 assert.match(svg,/aria-label="a&quot;&lt;svg"/);assert.match(svg,/&amp;&lt;script&gt;/);
 assert.equal((svg.match(/<rect x=/g)||[]).length,[...bits].filter(b=>b==='1').length);
 assert.equal(svg.includes('<script>'),false);
});
