'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const {webcrypto,createPublicKey,createPrivateKey}=require('node:crypto');
const source=fs.readFileSync(path.join(__dirname,'tools-security-image.js'),'utf8');
function harness(extra={}){
 const window={};
 const context={window,crypto:webcrypto,TextEncoder,btoa,Uint8Array,Uint32Array,ArrayBuffer,DataView,Blob,...extra};
 vm.runInNewContext(source,context,{filename:'tools-security-image.js'});
 window._testContext=context;
 return {window,context};
}
function mount(window,id,values={}){
 const result={value:''},status={textContent:'',style:{}},button={onclick:null};
 const box={className:'',innerHTML:'',remove(){},querySelector(selector){if(selector==='[data-run]')return button;if(selector==='[data-result]')return result;if(selector==='[data-status]')return status;const key=/^\[data-k="([^"]+)"\]$/.exec(selector)?.[1];return {value:values[key],files:values[key]};}};
 const root={replaceChildren(x){assert.equal(x,box)}};
 window._testContext.document={createElement:()=>box};
 window.newSecurityImageTool('si-'+id,root);
 return {button,result,status,box};
}
test('standard six-field catalog has unique ids and all tools are mounted',()=>{
 const {window}=harness();
 assert.equal(window.newSecurityImageCatalog.length,7);
 assert.equal(new Set(window.newSecurityImageCatalog.map(row=>row[0])).size,7);
 assert.ok(window.newSecurityImageCatalog.every(row=>row.length===6&&row.every(Boolean)));
 for(const row of window.newSecurityImageCatalog){if(row[0]==='si-security-checklist')continue;const {box}=mount(window,row[0].slice(3));assert.ok(box.innerHTML.length>20)}
 assert.throws(()=>window.newSecurityImageTool('si-unknown',{}),/未知工具/);
});
test('Apache {SHA} hashes UTF-8 bytes as unsalted SHA-1 and validates user',async()=>{
 const {window}=harness();
 const {button,result,status}=mount(window,'htpasswd',{user:'alice',password:'password'});
 await button.onclick();
 assert.equal(result.value,'alice:{SHA}W6ph5Mm5Pz8GgiULbPgzG37mj9g=');
 assert.match(status.textContent,/已在本机/);
 const invalid=mount(window,'htpasswd',{user:'a:b',password:'secret'});await invalid.button.onclick();
 assert.match(invalid.status.textContent,/用户名/);assert.equal(invalid.result.value,'');
 assert.match(mount(window,'htpasswd').box.innerHTML,/Argon2id|bcrypt/);
});
test('WebCrypto RSA PEM exports parseable SPKI and PKCS8 with matching keys',async()=>{
 const {window}=harness();
 const {button,result,status}=mount(window,'rsa-pem',{bits:'2048'});
 await button.onclick();assert.equal(status.textContent,'已在本机生成结果。');
 const publicPem=result.value.match(/-----BEGIN PUBLIC KEY-----[\s\S]+?-----END PUBLIC KEY-----/)[0];
 const privatePem=result.value.match(/-----BEGIN PRIVATE KEY-----[\s\S]+?-----END PRIVATE KEY-----/)[0];
 const pub=createPublicKey(publicPem),priv=createPrivateKey(privatePem);
 assert.equal(pub.asymmetricKeyType,'rsa');assert.equal(priv.asymmetricKeyType,'rsa');
 assert.equal(pub.asymmetricKeyDetails.modulusLength,2048);
 assert.equal(createPublicKey(priv).export({type:'spki',format:'pem'}),pub.export({type:'spki',format:'pem'}));
});
test('ICO writes a valid icon directory with PNG frames at six sizes',async()=>{
 const sizes=[];let click;
 const imageCtor=function(){this.naturalWidth=120;this.naturalHeight=100;this.decode=async()=>{}};
 const fakeUrl={createObjectURL(blob){if(blob.type==='image/x-icon')this.generated=blob;return 'blob:local'},revokeObjectURL(){}};
 const {window,context}=harness({Image:imageCtor,URL:fakeUrl,setTimeout(){}});
 const original=global.document;
 const box={className:'',innerHTML:'',remove(){},querySelector(s){if(s==='[data-run]')return button;if(s==='[data-result]')return result;if(s==='[data-status]')return status;if(s==='[data-k="image"]')return {files:[{type:'image/png',size:64}]};return null}};
 const button={},result={value:''},status={textContent:'',style:{}};
 context.document={createElement(tag){if(tag==='div')return box;if(tag==='a')return {click(){click=this.download}};if(tag==='canvas')return {set width(x){this.w=x},set height(x){this.h=x},getContext(){return {drawImage(){}}},toBlob(resolve){sizes.push(this.w);resolve(new Blob([Uint8Array.from([137,80,78,71,13,10,26,10,this.w%256])],{type:'image/png'}))}};throw Error(tag)}};
 try{window.newSecurityImageTool('si-ico',{replaceChildren(){}});await button.onclick()}finally{global.document=original}
 assert.equal(click,'favicon.ico');assert.equal(status.textContent,'已在本机生成结果。');
 assert.deepEqual(sizes,[16,32,48,64,128,256]);
 const bytes=new Uint8Array(await fakeUrl.generated.arrayBuffer()),v=new DataView(bytes.buffer);
 assert.equal(v.getUint16(2,true),1);assert.equal(v.getUint16(4,true),6);
 for(let i=0;i<6;i++){const entry=6+i*16;assert.equal(bytes[entry],sizes[i]%256);assert.equal(v.getUint32(entry+8,true),9);assert.equal(bytes[v.getUint32(entry+12,true)],137)}
});
test('SVG inspection rejects scripts and malformed XML, and labels static inspection limits',async()=>{
 const parser=class {parseFromString(xml){
  const invalid=!/^<svg\b[\s\S]*<\/svg>$/.test(xml);
  const tags=[...xml.matchAll(/<(script|rect)\b([^>]*)>/g)].map(([,name,attrs])=>({localName:name,attributes:[...attrs.matchAll(/([\w:]+)="([^"]*)"/g)].map(([,key,value])=>({name:key,value}))}));
  return {documentElement:{localName:invalid?'parsererror':'svg',namespaceURI:'http://www.w3.org/2000/svg'},querySelector:()=>invalid?{}:null,getElementsByTagName:()=>tags};
 }};
 const {window}=harness({DOMParser:parser});
 const unsafe=mount(window,'svg-check',{svg:'<svg><script>alert(1)</script></svg>'});await unsafe.button.onclick();assert.match(unsafe.result.value,/潜在活动内容/);
 const bad=mount(window,'svg-check',{svg:'<svg>'});await bad.button.onclick();assert.match(bad.status.textContent,/不是有效/);
 const safe=mount(window,'svg-check',{svg:'<svg><rect width="10"/></svg>'});await safe.button.onclick();assert.match(safe.result.value,/不能证明 SVG 安全/);
});
test('passphrase corpus has broad unique choices and rejects invalid counts',async()=>{
  const corpus=source.match(/const words='([^']+)'\.split/)[1].split(' ');
  assert.ok(corpus.length>=180);assert.equal(new Set(corpus).size,corpus.length);
  const {window}=harness();const generated=mount(window,'passphrase',{count:'8'});await generated.button.onclick();
  const parts=generated.result.value.split('-');assert.equal(parts.length,8);assert.ok(parts.every(word=>corpus.includes(word)));
  const invalid=mount(window,'passphrase',{count:'3.5'});await invalid.button.onclick();assert.match(invalid.status.textContent,/4–12/);
});
test('interactive security checklist tracks progress and renders text safely',()=>{
  class Node {constructor(){this.children=[];this.textContent='';this.style={};this.checked=false;this.handlers={}}append(...nodes){this.children.push(...nodes)}addEventListener(type,fn){this.handlers[type]=fn}querySelector(selector){return this.nodes[selector]}replaceChildren(...nodes){this.children=nodes}remove(){}}
  const {window,context}=harness();const box=new Node(),container=new Node(),progress=new Node(),reset=new Node();box.nodes={'[data-checklist]':container,'[data-progress]':progress,'[data-reset]':reset,'[data-run]':null};context.document={createElement:()=>new Node()};
  context.document.createElement=tag=>tag==='div'?box:new Node();window.newSecurityImageTool('si-security-checklist',{replaceChildren(){}});
  assert.equal(container.children.length,3);assert.match(progress.textContent,/0\/9/);
  const first=container.children[0].children[1].children[0];first.checked=true;container.handlers.change();assert.match(progress.textContent,/1\/9/);
  assert.equal(container.children[0].children[1].children[1].textContent.includes('账号'),true);
  reset.onclick();assert.match(progress.textContent,/0\/9/);assert.equal(first.checked,false);
});
test('weak password checker flags known patterns',async()=>{
 const {window}=harness();const weak=mount(window,'weak-check',{password:'password'});
 await weak.button.onclick();assert.match(weak.result.value,/常见弱密码/);
 const empty=mount(window,'weak-check',{password:''});await empty.button.onclick();assert.match(empty.status.textContent,/请输入密码/);
});
