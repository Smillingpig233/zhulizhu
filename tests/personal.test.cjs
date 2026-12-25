const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const source=require('node:fs').readFileSync(require('node:path').join(__dirname,'..','personal.js'),'utf8');
const tools=[['pdf','合并 PDF','PDF'],['count','字数统计','文本'],['compress','图片压缩','图片'],['fc-qr','QR 码生成','开发']];
const key='zhulizhu.personal',favKey='xiaoqiji.favorites';

class Node {
  constructor(tag) {
    this.tag=tag;
    this.value='';
    this.children=[];
    this.attrs={};
    this.classList={add(){},remove(){}};
  }
  append(...items){this.children.push(...items);}
  replaceChildren(...items){this.children=items;}
  setAttribute(name,value){this.attrs[name]=value;}
  showModal(){this.open=true;}
  close(){this.open=false;this.onclose?.();}
  focus(){}
  click(){if(!this.disabled) this.onclick?.();}
  all(){return [this,...this.children.flatMap(node=>node.all())];}
  querySelectorAll(tag){return this.all().filter(x=>x.tag===tag);}
  querySelector(selector){
    if(selector==='button:last-child')return this.children.at(-1);
    if(selector==='[aria-pressed=true]')return this.all().find(x=>x.attrs['aria-pressed']==='true');
    return null;
  }
}
function desk(storage=new Map()) {
  const nodes={personalDialog:new Node('dialog'),favoriteGroups:new Node('div'),customize:new Node('button')};
  const document={getElementById:id=>nodes[id],createElement:tag=>new Node(tag)};
  const state={storage,changes:0};
  const localStorage={
    getItem:key=>storage.get(key)??null,
    setItem(k,v){if(k===state.denied)throw Error('Storage unavailable');storage.set(k,v);},
    removeItem(k){storage.delete(k);}
  };
  const ctx=vm.createContext({
    localStorage,document,confirm:()=>true,setTimeout(){},Blob,
    URL:{createObjectURL(blob){state.exported=blob;return 'blob:settings';},revokeObjectURL(){}}
  });
  ctx.window=ctx;
  vm.runInContext(source,ctx);
  const savedFav=new Set(JSON.parse(storage.get(favKey) || '["count","compress"]'));
  const fav=new Set(savedFav);
  const api=ctx.createPersonalDesk({
    tools,core:['pdf','count'],savedFav,fav,redraw(){state.changes++;},
    applyView(view){state.view={...view};},
    normalize:q=>q.trim(),matchScore:(id,q)=>Number(id==='fc-qr' && q==='二维码')
  });
  const {customize,personalDialog:dialog,favoriteGroups:groups}=nodes;
  const open=category=>{api.show(category,false);customize.click();};
  const find=fn=>dialog.all().find(fn);
  const click=label=>{
    const item=find(el=>el.tag==='button' && (el.textContent===label || el.attrs['aria-label']===label));
    assert.ok(item,label);
    item.click();
  };
  const input=(type,value)=>{
    const item=find(el=>el.type===type);
    item.value=value;
    item.oninput?.();
    return item;
  };
  const upload=async (text,size=text.length)=>{
    const item=find(el=>el.type==='file');
    item.files=[{size,text:async()=>text}];
    await item.onchange();
  };
  const status=()=>find(el=>el.attrs.role==='status')?.textContent;
  return {api,state,open,dialog,click,find,input,upload,status,groups,fav,savedFav,customize};
}

test('custom home supports alias search, order controls, dragging, reset and cancel',()=>{
  const {api,open,state,find,input,click,customize,dialog}=desk();
  api.show('文档',false);assert.equal(customize.hidden,true);
  api.show('常用',true);assert.equal(customize.hidden,true);
  open('常用');
  input('search','二维码');
  click('添加 QR 码生成');
  click('上移 QR 码生成');
  const rows=find(el=>el.className==='pdList').children;
  const dataTransfer={setData(){}};
  rows[0].ondragstart({dataTransfer});
  rows[2].ondrop({preventDefault(){}});
  click('移出首页 字数统计');
  assert.deepEqual([...api.home()],['pdf','count']);
  click('保存更改');
  assert.deepEqual([...api.home()],['fc-qr','pdf']);
  assert.equal(state.changes,1);
  const restored=desk(state.storage);
  assert.deepEqual([...restored.api.home()],['fc-qr','pdf']);
  open('常用');click('恢复默认');click('取消');
  assert.deepEqual([...api.home()],['fc-qr','pdf']);
  open('常用');click('恢复默认');click('保存更改');
  assert.deepEqual([...api.home()],['pdf','count']);
  open('常用');click('移出首页 合并 PDF');click('移出首页 字数统计');click('保存更改');
  assert.equal(dialog.open,true);
  assert.deepEqual([...api.home()],['pdf','count']);
});

test('favorites groups keep original favorites and filter only selected members',()=>{
  const {api,open,find,input,click,status,groups,fav}=desk();
  open('我的收藏');
  input('text','周报');click('创建');
  const box=find(el=>el.type==='checkbox');
  box.checked=true;box.onchange();
  click('新建分组');input('text','周报');click('创建');
  assert.match(status(),/已存在/);
  click('保存更改');
  api.show('我的收藏',false);
  groups.children[1].click();
  assert.equal(api.includes('count'),true);
  assert.equal(api.includes('compress'),false);
  groups.children[2].click();
  assert.equal(api.includes('compress'),true);
  assert.equal(api.includes('count'),false);
  open('我的收藏');input('text','月报');click('重命名');click('保存更改');
  api.show('我的收藏',false);
  assert.match(groups.children[1].textContent,/月报/);
  open('我的收藏');click('删除');click('保存更改');
  api.show('我的收藏',false);
  assert.equal(groups.hidden,true);
  assert.deepEqual([...fav],['count','compress']);
});

test('settings exclude history and files, import requires explicit confirmation and supports undo',async()=>{
  const storage=new Map([['zhulizhu.recent','["pdf"]'],['unrelated','private input']]);
  const {state,open,click,upload,api,fav,savedFav}=desk(storage);
  open('常用');click('备份与恢复');click('导出设置');
  const text=await state.exported.text();
  assert.doesNotMatch(text,/recent|private input/);
  const data=JSON.parse(text);
  assert.deepEqual(Object.keys(data).sort(),['app','favorites','folded','groups','home','list','theme','version']);
  Object.assign(data,{home:['compress'],favorites:['pdf'],groups:[{name:'办公',ids:['pdf']}],theme:'moon',list:true,folded:true});
  await upload(JSON.stringify(data));
  assert.equal(storage.has(key),false);
  click('确认导入');
  assert.deepEqual([...api.home()],['compress']);
  assert.deepEqual([...fav],['pdf']);
  assert.deepEqual([...savedFav],['pdf']);
  assert.deepEqual(state.view,{theme:'moon',list:true,folded:true});
  open('常用');click('备份与恢复');click('恢复上次导入前的设置');click('确认恢复');
  assert.deepEqual([...api.home()],['pdf','count']);
  assert.deepEqual([...fav],['count','compress']);
  assert.equal(storage.get('zhulizhu.recent'),'["pdf"]');
});

test('tabs reload saved layouts, preserve independent changes and reject conflicting edits',()=>{
  const storage=new Map();
  const a=desk(storage), b=desk(storage);
  a.open('常用');
  b.open('我的收藏');
  a.click('移出首页 字数统计');
  b.input('text','办公');b.click('创建');
  a.click('保存更改');
  b.click('保存更改');
  assert.deepEqual(JSON.parse(storage.get(key)),{home:['pdf'],groups:[{name:'办公',ids:[]}]});
  a.open('常用');b.open('常用');
  a.click('恢复默认');a.click('保存更改');
  b.input('search','二维码');b.click('添加 QR 码生成');b.click('保存更改');
  assert.equal(b.dialog.open,true);
  assert.match(b.status(),/其他标签页/);
  assert.deepEqual(JSON.parse(storage.get(key)),{home:['pdf','count'],groups:[{name:'办公',ids:[]}]});
});

test('export and undo use the most recently saved layout across tabs',async()=>{
  const storage=new Map();
  const a=desk(storage), b=desk(storage);
  b.open('常用');b.click('备份与恢复');
  a.open('常用');a.click('移出首页 字数统计');a.click('保存更改');
  b.click('导出设置');
  const data=JSON.parse(await b.state.exported.text());
  assert.deepEqual(data.home,['pdf']);
  await b.upload(JSON.stringify({...data,home:['compress']}));
  a.open('常用');a.click('恢复默认');a.click('保存更改');
  b.click('确认导入');
  assert.deepEqual(JSON.parse(storage.get(key+'.beforeImport')).home,['pdf','count']);
});

test('invalid import cannot overwrite saved settings; storage failure rolls back',async()=>{
  const {state,open,click,upload,status,find,api,dialog}=desk();
  open('常用');click('备份与恢复');click('导出设置');
  const original=JSON.parse(await state.exported.text());
  for (const bad of [{theme:'bad'},{home:['unavailable']},{home:[]},{home:['count','count']},
    {groups:[{name:'报表',ids:['pdf']}]},{version:2},{recent:[]},{favorites:'pdf'}]) {
    await upload(JSON.stringify({...original,...bad}));
    assert.ok(status());
    assert.ok(!find(el=>el.textContent==='确认导入'));
  }
  await upload('{}',999999);assert.match(status(),/512 KB/);
  await upload('broken');assert.match(status(),/JSON/);
  await upload(JSON.stringify({...original,home:['compress'],list:true}));
  state.denied='zhulizhu.list';
  click('确认导入');
  assert.equal(dialog.open,true);
  assert.match(status(),/存储/);
  assert.equal(state.storage.size,0);
  assert.deepEqual([...api.home()],['pdf','count']);
});
