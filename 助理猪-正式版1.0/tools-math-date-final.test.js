const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(__dirname+'/tools-math-date-final.js','utf8').replace('window.newMathDateFinalTool=(id,root)=>{','globalThis.__run=run; window.newMathDateFinalTool=(id,root)=>{');
const context={window:{},crypto:require('node:crypto').webcrypto,Date,Math,Number,String,JSON,Error,console};
vm.runInNewContext(source,context);
const run=context.__run;
function storage(){const m=new Map();return {getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,String(v))}}
test('catalog uses standard six-tuples and categories',()=>{
 const c=context.window.newMathDateFinalCatalog;
 assert.equal(c.length,2); assert.equal(new Set(c.map(x=>x[0])).size,2);
 assert.deepEqual(Array.from(c,x=>x.length),[6,6]); assert.deepEqual(Array.from(c,x=>x[2]),['数学','日期时间']);
});
test('expression parser handles precedence and rejects code injection',()=>{
 assert.equal(run('md-expression',{expr:'2+3*4'}),'14');
 assert.equal(run('md-expression',{expr:'(2+3)^2'}),'25');
 assert.equal(run('md-expression',{expr:'sqrt(9)+sin(0)'}),'3');
 assert.equal(run('md-expression',{expr:'1e3+2'}),'1002');
 assert.equal(run('md-expression',{expr:'-2^2'}),'-4');
 assert.equal(run('md-expression',{expr:'2^-3'}),'0.125');
 assert.equal(run('md-expression',{expr:'log10(1000)+log2(8)+cbrt(27)+trunc(-2.9)'}),'7');
 assert.throws(()=>run('md-expression',{expr:'1/0'}),/除数/);
 assert.throws(()=>run('md-expression',{expr:'1+alert(1)'}),/未知常量|语法/);
 assert.throws(()=>run('md-expression',{expr:'2;process.exit()'}),/不支持|语法/);
});
test('annual events recur on next matching date and leap days wait for leap years',()=>{
 const s=storage();run('md-date-events',{action:'add',title:'周年',date:'2020-12-12',annual:true},s);
 assert.match(run('md-date-events',{action:'list',now:'2030-12-11T12:00:00'},s),/每年重复.*还有 1 天/);
 assert.match(run('md-date-events',{action:'list',now:'2030-12-13T12:00:00'},s),/每年重复.*还有 364 天/);
 run('md-date-events',{action:'add',title:'闰日',date:'2020-02-29',annual:true},s);
 assert.match(run('md-date-events',{action:'list',now:'2025-02-28T12:00:00'},s),/闰日.*还有 1096 天/);
 assert.equal(JSON.parse(s.getItem('newMathDateFinal.events'))[1].annual,true);
 assert.throws(()=>run('md-date-events',{action:'add',title:'bad',date:'2020-01-01',annual:'yes'},s),/每年重复/);
});
test('date events validate, persist and safely render',()=>{
 const s=storage();
 assert.match(run('md-date-events',{action:'add',title:'<纪念日>',date:'2030-01-02'},s),/<纪念日>/);
 const listed=run('md-date-events',{action:'list',now:'2030-01-01T12:00:00'},s);
 assert.match(listed,/&lt;纪念日&gt;|<纪念日>/); assert.match(listed,/还有 1 天/);
 assert.throws(()=>run('md-date-events',{action:'add',title:'x',date:'2030-02-30'},s),/日期不存在/);
 const raw=JSON.parse(s.getItem('newMathDateFinal.events')); assert.equal(raw[0].title,'<纪念日>');
 assert.equal(run('md-date-events',{action:'remove',id:raw[0].id},s),'暂无事件。');
 assert.equal(JSON.parse(s.getItem('newMathDateFinal.events')).length,0);
});
