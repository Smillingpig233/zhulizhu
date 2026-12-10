const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(__dirname+'/tools-image-misc.js','utf8').replace('window.newImageMiscTool=mount;', 'globalThis.__imageMisc={chart,shapes,poster,captcha,terms,lookupElement,lookupStroke,findElements,findStrokes,elementDetails,symbols,names};window.newImageMiscTool=mount;');
const context={window:{},crypto:require('node:crypto').webcrypto,Date,URL,Blob};
vm.runInNewContext(source,context);
const api=context.__imageMisc;
test('catalog includes seven unique six-tuples in configured groups',()=>{
 const entries=context.window.newImageMiscCatalog;
 assert.equal(entries.length,7);
 assert.equal(new Set(entries.map(x=>x[0])).size,7);
 assert.ok(entries.every(x=>x.length===6&&['图片生成','实用杂项'].includes(x[2])));
 assert.equal(typeof context.window.newImageMiscTool,'function');
});
test('chart escapes labels, rejects invalid numbers and size before rendering',()=>{
 const base={width:'720',height:'400',kind:'bar',ink:'#2563eb',data:'<script>,12\n二月,20'};
 const rendered=api.chart(base);
 assert.match(rendered,/&lt;script&gt;/);
 assert.doesNotMatch(rendered,/<script>/);
 assert.match(api.chart({...base,kind:'line'}),/<polyline/);
 assert.throws(()=>api.chart({...base,width:'20000'}),/宽度/);
 assert.throws(()=>api.chart({...base,data:'x,Infinity'}),/数值/);
 assert.throws(()=>api.chart({...base,data:Array(31).fill('a,1').join('\n')}),/1–30/);
});
test('SVG shapes and poster escape untrusted text and limit dimensions',()=>{
 const shape={width:'500',height:'300',shape:'text',ink:'#2563eb',bg:'#ffffff',label:'</text><script>alert(1)</script>'};
 assert.doesNotMatch(api.shapes(shape),/<script>/);
 assert.match(api.shapes(shape),/&lt;\/text&gt;/);
 assert.match(api.shapes({...shape,shape:'circle'}),/<circle/);
 assert.throws(()=>api.shapes({...shape,ink:'red'}),/颜色/);
 const poster={width:'600',height:'800',bg:'#172554',ink:'#ffffff',title:'你好\n&lt;',subtitle:'<script>'};
 assert.match(api.poster(poster),/&lt;script&gt;/);
 assert.throws(()=>api.poster({...poster,title:'a\nb\nc\nd\ne'}),/四行/);
});
test('captcha uses cryptographic random and labels output for testing only',()=>{
 const result=api.captcha({length:'6'});
 assert.match(result.code,/^[A-HJ-NP-Z2-9]{6}$/);
 assert.match(result.markup,/<svg/);
 assert.throws(()=>api.captcha({length:'500'}),/长度/);
 assert.match(source,/仅供界面样式测试；不能用于登录、注册或防滥用验证/);
});
test('solar terms 2024 include known dates and enforce range',()=>{
 const result=api.terms('2024');
 assert.equal(result.length,24);
 assert.match(result[0],/^小寒 1月6日 /);
 assert.match(result[2],/^立春 2月4日 /);
 assert.match(result[11],/^夏至 6月21日 /);
 assert.match(result[23],/^冬至 12月21日 /);
 assert.throws(()=>api.terms('2100'),/年份/);
});
test('periodic table reaches 118 and reports correctly aligned elements',()=>{
 assert.equal(api.symbols.length,118);
 assert.equal(api.names.length,118);
 assert.equal(api.lookupElement('1'),'1 · H · 氢 · 第 1 周期');
 assert.equal(api.lookupElement('Fe'),'26 · Fe · 铁 · 第 4 周期');
 assert.equal(api.lookupElement('118'),'118 · Og · 鿫 · 第 7 周期');
  assert.equal(api.findElements('').length,118);
  assert.equal(api.findElements('铁')[0].symbol,'Fe');
  assert.equal(api.findElements('og')[0].number,118);
  assert.equal(api.findElements('1').length,1);
  assert.equal(api.elementDetails('氦').period,1);
 assert.throws(()=>api.lookupElement('119'),/未找到/);
 assert.equal(api.lookupStroke('汉'),'汉：5 画（简体字）');
  assert.ok(api.findStrokes('5').includes('汉：5 画'));
  assert.ok(api.findStrokes('').length>50);
 assert.throws(()=>api.lookupStroke('龘'),/暂无/);
});
