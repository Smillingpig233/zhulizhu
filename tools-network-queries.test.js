const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(__dirname+'/tools-network-queries.js','utf8').replace('window.newNetworkQueriesTool = (id,root) => {','globalThis.__query=query; globalThis.__requestJson=requestJson;\nwindow.newNetworkQueriesTool = (id,root) => {');
function setup(fetchStub,setTimeoutStub=setTimeout){
 const context={window:{},fetch:fetchStub,AbortController,URL,setTimeout:setTimeoutStub,clearTimeout,console};
 vm.runInNewContext(source,context);
 return context;
}
const json=(data,ok=true,status=200)=>({ok,status,json:async()=>data});
test('standard six-tuple catalog and public source/privacy disclosures',()=>{
 const {window}=setup(async()=>json({}));
 assert.equal(window.newNetworkQueriesCatalog.length,2);
 assert.deepEqual(Array.from(window.newNetworkQueriesCatalog,x=>x[0]),['nq-ip','nq-fx']);
 assert.ok(window.newNetworkQueriesCatalog.every(row=>row.length===6&&row.every(Boolean)));
 assert.match(window.newNetworkQueriesCatalog[0][5],/IP.*第三方/);
 assert.equal(typeof window.newNetworkQueriesTool,'function');
});
test('IP query validates address, uses HTTPS and explains disclosure',async()=>{
 let called='';const {__query}=setup(async url=>{called=url;return json({success:true,country:'United States',region:'California',city:'San Jose'})});
 const result=await __query('nq-ip',{ip:'8.8.8.8'});
 assert.equal(called,'https://ipwho.is/8.8.8.8');
 assert.match(result,/San Jose/);assert.match(result,/IP 已发送给第三方 ipwho.is/);
 for (const ip of ['example.com','127.0.0.999','8.8.8.8/path','1.2.3.04','']) await assert.rejects(__query('nq-ip',{ip}),/IP|IPv/);
 await assert.rejects(__query('nq-ip',{ip:':::'}),/IP|IPv/);
});
test('IP connection details appear only when service provides valid values',async()=>{const {__query}=setup(async()=>json({success:true,country:'US',connection:{isp:'Example ISP',asn:15169}}));const result=await __query('nq-ip',{ip:'8.8.8.8'});assert.match(result,/网络服务商：Example ISP/);assert.match(result,/自治系统：AS15169/);const missing=setup(async()=>json({success:true,country:'US'}));assert.doesNotMatch(await missing.__query('nq-ip',{ip:'8.8.8.8'}),/网络服务商|自治系统/);});
test('exchange conversion uses service pair and dated rate without fixed fallback',async()=>{
 let called='',requests=0;
 const {__query}=setup(async url=>{called=url;requests++;return json({date:'2026-12-10',base:'USD',quote:'CNY',rate:6.6701})});
 const result=await __query('nq-fx',{amount:'100',base:'usd',quote:'cny'});
 assert.equal(called,'https://api.frankfurter.dev/v2/rate/USD/CNY');
 assert.match(result,/667.01 CNY/);assert.match(result,/反向参考汇率（由同一汇率计算）/);assert.match(result,/2026-12-10/);assert.match(result,/不提供具体更新时间/);
 await __query('nq-fx',{amount:'5',base:'USD',quote:'CNY'});assert.equal(requests,2);
 await assert.rejects(__query('nq-fx',{amount:'0',base:'USD',quote:'CNY'}),/金额/);
 await assert.rejects(__query('nq-fx',{amount:'1',base:'US-D',quote:'CNY'}),/货币代码/);
});
test('HTTP, malformed data, network errors, and timeout are explicit',async()=>{
 const values={amount:'100',base:'USD',quote:'CNY'};
 await assert.rejects(setup(async()=>json({},false,503)).__query('nq-fx',values),/HTTP 503/);
 await assert.rejects(setup(async()=>json({date:'2026-12-10',base:'USD',quote:'EUR',rate:6.67})).__query('nq-fx',values),/货币对不匹配/);
 await assert.rejects(setup(async()=>json({success:false,message:'reserved range'})).__query('nq-ip',{ip:'10.0.0.1'}),/reserved range/);
 await assert.rejects(setup(async()=>{throw new TypeError('failed to fetch')}).__query('nq-fx',values),/网络请求失败/);
 await assert.rejects(setup(async()=>({ok:true,json:async()=>{throw new SyntaxError('unexpected')}})).__query('nq-fx',values),/有效 JSON/);
 let aborted=false;
 const {__query}=setup((_,options)=>new Promise((resolve,reject)=>{options.signal.addEventListener('abort',()=>{aborted=true;reject(new Error('aborted'))})}),callback=>setTimeout(callback,1));
 await assert.rejects(__query('nq-fx',values),/请求超时/);assert.equal(aborted,true);
});
