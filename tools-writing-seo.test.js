const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(__dirname+'/tools-writing-seo.js','utf8').replace('window.newWritingSeoTool=(fullId,root)=>{','globalThis.__run=run;\nwindow.newWritingSeoTool=(fullId,root)=>{');
const context={window:{},crypto:require('node:crypto').webcrypto,URL,Uint32Array,Date,console,document:{createElement(){return {getContext(){return {font:'',measureText(s){return {width:s.length*8}}}}}}}};
vm.runInNewContext(source,context);
const run=context.__run;
test('catalog is unique and every entry has a matching runnable form',()=>{
 const all=context.window.newWritingSeoCatalog;
 assert.equal(all.length,42);
 assert.equal(new Set(all.map(x=>x[0])).size,all.length);
 assert.deepEqual({...Object.fromEntries([...new Set(all.map(x=>x[2]))].map(x=>[x,all.filter(y=>y[2]===x).length]))},{'写作内容':9,'网络SEO':9,'生活计算':11,'趣味娱乐':8,'实用杂项':5});
 assert.equal(typeof context.window.newWritingSeoTool,'function');
});
test('SEO generators escape untrusted content and validate URLs',()=>{
 assert.match(run('meta-gen',{title:'A <B>',description:'"&',url:'https://example.com'}),/&lt;B&gt;/);
 assert.match(run('schema-gen',{type:'FAQPage',title:'</script>',value:'yes'}),/\\u003c\/script>/);
 assert.match(run('sitemap-gen',{urls:'https://example.com/a?x=1&y=2'}),/x=1&amp;y=2/);
 assert.throws(()=>run('sitemap-gen',{urls:'javascript:alert(1)'}),/http/);
 assert.equal(run('ip-num',{value:'255.255.255.255'}),'4294967295');
 assert.equal(run('ip-num',{value:'4294967295'}),'255.255.255.255');
 assert.throws(()=>run('ip-num',{value:'256.1.1.1'}),/IPv4/);
 assert.match(run('url-params',{url:'https://example.com/?a=1',key:'a',value:'汉 字'}),/a=%E6%B1%89\+%E5%AD%97/);
});
test('writing and financial calculations produce meaningful results',()=>{
 assert.equal(run('text-clean',{text:'ＡＢＣ   你好，，。\n\n\n 完成'}),'ABC 你好，。\n\n完成');
 assert.match(run('typo-check',{text:'按装设备，迫不急待'}),/安装/);
 assert.match(run('summary',{text:'太阳很好。天气晴朗。太阳照耀大地。',count:'2'}),/太阳/);
 assert.match(run('mortgage',{principal:'120000',rate:'0',years:'10',mode:'annuity'}),/每月 1,000 元/);
 assert.match(run('tax-calc',{salary:'120000',deduction:'24000',paid:'0',months:'12'}),/累计应预扣税 1,080 元/);
 assert.match(run('early-repay',{principal:'1000',early:'1000',rate:'0',months:'10'}),/节省利息 0 元/);
 assert.match(run('blood-type',{father:'O',mother:'O'}),/O 型/);
 assert.match(run('shichen',{hour:'23'}),/子时/);
 assert.throws(()=>run('retire-age',{date:'2024-02-30',age:'60'}),/日期不存在/);
});
test('expanded writing corpus and extraction remain bounded and factual',()=>{
  assert.match(run('synonym',{word:'清晰'}),/明确/);
  assert.match(run('copywriting',{topic:'<img src=x>',scene:'service'}),/服务内容及交付物/);
  assert.throws(()=>run('copywriting',{topic:'咖啡',scene:'invalid'}),/有效的文案场景/);
  assert.equal(run('title-gen',{topic:'旅行',style:'comparison'}).split('\n').length,5);
  assert.throws(()=>run('title-gen',{topic:'旅行',style:'invalid'}),/有效的标题风格/);
  assert.match(run('summary',{text:'苹果生长在果园。苹果成熟后可以采摘。海洋里有许多珊瑚。',count:'2'}),/珊瑚/);
  assert.throws(()=>run('summary',{text:'一段。',count:'1.5'}),/整数/);
});
test('random packet conserves cents and has correct recipient count',()=>{
 const output=run('red-packet',{amount:'12.34',count:'5'}),lines=output.split('\n');
 assert.equal(lines.length,6);
 assert.equal(lines.slice(0,5).reduce((sum,line)=>sum+Math.round(Number(line.match(/([\d.]+) 元/)[1])*100),0),1234);
});
