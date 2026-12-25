const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.join(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const html=read('index.html');

const scripts=[...html.matchAll(/<script src="([^"]+)"/g)].map(m=>m[1]);

// Simulate only the workbench shell. Real catalogue scripts run, tool contents are stubbed.
function workbench({skip=[],hash='',storage=new Map(),inline,links=[],custom=false}={}) {
  const nodes=new Map(), events={}, mounted=[], released=[], warnings=[];
  function makeNode(id) {
    return {
      value:'',attrs:{},open:false,
      setAttribute(k,v){this.attrs[k]=v;},
      querySelector(){return null;},querySelectorAll(){return [];},
      replaceChildren(){},focus(){},select(){this.selected=true;},append(element){this.child=element;},
      cloneNode(){return makeNode(id);},replaceWith(other){nodes.set(id,other);},
      showModal(){this.open=true;},
      close(){if (this.open) {this.open=false;this.onclose?.();}}
    };
  }
  function node(id){if(!nodes.has(id)) nodes.set(id,makeNode(id));return nodes.get(id);}
  const document={
    body:{dataset:inline ? {toolPage:inline.id,toolUrl:'/tools/'+inline.slug} : {}},
    baseURI:'https://tools.example/index.html',getElementById:node,
    querySelectorAll(selector){return selector==='[data-guide]' ? links.map(({id,slug})=>({dataset:{guide:id},getAttribute:()=>'/tools/'+slug})) : [];},
    querySelector(){return null;},
    addEventListener(name,fn){events[name]=fn;},createElement:makeNode
  };
  if (inline) node('toolName').textContent=inline.name;
  if (custom) node('personalDialog').addEventListener=()=>{};
  const location={protocol:'https:',origin:'https://tools.example',hash,get href(){return document.baseURI+'?ref=test'+this.hash;}};
  let index=0;
  const stack=[{hash,state:null}];
  const history={
    get state(){return stack[index].state;},
    pushState(state,_,url){const hash=url.match(/#.*/)?.[0] || '';location.hash=hash;stack.splice(++index,Infinity,{state,hash});},
    replaceState(state,_,url){location.hash=url.startsWith('#')?url:'';stack[index]={state,hash:location.hash};},
    go(n){
      assert.ok(stack[index+n],'navigation must stay inside this workbench');
      index+=n;
      location.hash=stack[index].hash;
      events.popstate?.();
      events.hashchange();
    }
  };
  const localStorage={getItem(key){return storage.get(key)??null;},setItem(key,value){storage.set(key,value);}};
  const ctx=vm.createContext({
    document,URL,TextEncoder,TextDecoder,localStorage,location,history,console:{warn:error=>warnings.push(error)},
    addEventListener(name,fn){events[name]=fn;},navigator:{clipboard:{writeText(url){ctx.copied=url;}}}
  });
  ctx.window=ctx;
  for(const script of scripts) {
    if (skip.includes(script)) continue;
    if (script==='ui.js') {
      for (const key of Object.keys(ctx)) if (key.endsWith('Tool') && typeof ctx[key]==='function') {
        ctx[key]=(id,root)=>{
          if (id===ctx.fail) throw Error('simulated mount failure');
          mounted.push(id);
          root.mounted=id;
          return ()=>released.push(id);
        };
      }
      ctx.deskFlow={attach(id,work,open,available){ctx.flow={id,work,open,available};},detach(){ctx.flow=null;}};
    }
    document.currentScript={src:document.baseURI.replace('index.html',script)};
    vm.runInContext(read(script),ctx,{filename:script});
  }
  const cards=()=>[...node('cards').innerHTML.matchAll(/data-open="([^"]+)"/g)].map(m=>m[1]);
  const category=name=>node('filters').onclick({target:{closest:()=>({dataset:{category:name}})}});
  const search=value=>{node('q').value=value;node('q').oninput();return cards();};
  const click=data=>node('cards').onclick({target:{closest:()=>({dataset:data})}});
  node('cards').querySelector=selector=>selector==='[data-open]' && cards().length ? {click:()=>click({open:cards()[0]})} : null;
  return {ctx,node,cards,category,search,click,events,mounted,released,warnings};
}

test('local assets exist and workbench retains the complete catalogue',()=>{
  for(const [,file] of html.matchAll(/(?:<script src|<link rel="(?:stylesheet|icon)" href|<img[^>]* src)="([^"]+)"/g)) assert.ok(read(file),file);
  assert.match(html, /<img class="pig" src="studio-pig\.svg"[^>]+alt="[^"]+"/);
  assert.match(read('studio-pig.svg'), /<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 420 300">/);
  assert.match(read('desk.css'), /prefers-reduced-motion:\s*reduce/);
  for(const id of ['filters','cards','catalog-mode','tool-description','work','modal','shareTool','shareStatus','toolPrivacy','loadNotice','suggestions']) assert.ok(html.includes('id="'+id+'"'),id);
  const {node,cards,category,search,click}=workbench();
  assert.equal(node('loadNotice').hidden,true);
  node('help').onclick();
  assert.equal(node('guide').open,true);
  node('guideClose').onclick();
  assert.equal(node('guide').open,false);
  assert.equal(cards().length,24);
  const badges=[...node('cards').innerHTML.matchAll(/<span class="tile">(.*?)<\/span>/g)].map(m=>m[1]);
  assert.equal(new Set(badges).size,24,'each featured tool has a distinct icon');
  assert.doesNotMatch(node('filters').innerHTML,/进阶工具|休闲娱乐/);
  category('文档');assert.equal(cards().length,18);assert.ok(cards().includes('office-word-excel'));
  search('PDF 转 Word');assert.deepEqual(cards(),['office-pdf-word']);
  search('Word 转 Excel');assert.deepEqual(cards(),['office-word-excel']);
  category('小游戏');assert.equal(cards().length,10);assert.ok(cards().includes('ff-sudoku'));assert.equal(node('title').textContent,'小游戏乐园');
  search('PDF 转 Word');node('game-jump').onclick();assert.equal(node('q').value,'');assert.equal(cards().length,10);
  node('catalog-mode').onclick();assert.equal(cards().length,336);assert.equal(new Set(cards()).size,336);
  category('休闲娱乐');assert.equal(cards().length,32);
  node('catalog-mode').onclick();assert.equal(cards().length,24);
  node('listMode').onclick();assert.equal(node('cards').className,'rows');
  node('gridMode').onclick();assert.equal(node('cards').className,'');
  click({fav:'count'});node('favorites').onclick();assert.deepEqual(cards(),['count']);
  search('PDF 转 Word');assert.deepEqual(cards(),['office-pdf-word']);
  node('home').onclick();
  for(const open of ['count','compress','count']){
    click({open});
    assert.equal(node('modal').attrs['data-wide'],String(open==='compress'));
    assert.equal(node('modal').attrs['data-full'],'false');
    node('maximize').onclick();assert.equal(node('modal').attrs['data-full'],'true');
    node('modal').close();
  }
  assert.equal(node('resume').hidden,false);
  assert.match(node('history').innerHTML,/data-shortcut="count".*data-shortcut="compress"/);
  click({shortcut:'compress'});node('saveTool').onclick();node('modal').close();
  node('favorites').onclick();assert.deepEqual(cards(),['compress','count']);
  click({open:'count'});node('modal').close();
  node('recent').onclick();assert.deepEqual(cards(),['count','compress']);
  node('clearRecent').onclick();assert.deepEqual(cards(),[]);
  node('theme').onclick();assert.match(node('theme').title,/当前：浅色/);
  category('音视频');node('subgroups').onclick({target:{closest:()=>({dataset:{group:'音频'}})}});
  assert.ok(cards().includes('medtrim'));assert.ok(!cards().includes('medvtrim'));
});

test('search ranks names and aliases ahead of descriptions; Enter opens the first match',()=>{
  const {search,node,events}=workbench();
  for(const [query,id] of [
    ['Excel转PDF','office-xlsx-pdf'],['.xlsx → PDF','office-xlsx-pdf'],['excel pdf','office-xlsx-pdf'],
    ['Word to Excel','office-word-excel'],['docx转xlsx','office-word-excel'],['PDF转换为Word','office-pdf-word'],
    ['PDF 合并','pdf'],['拆分PDF','docpdfsplit'],['PDF转PNG','pdfimg'],['二维码','fc-qr'],
    ['生成二维码','fc-qr'],['jpg转png','imgformat'],['MP4转MP3','medextract'],['压缩照片','compress'],
    ['生日倒计时','u-birthday-days'],['倒计时','z-countdown'],['像素画','vs-pixel-art'],['2048','vs-game-2048']
  ]) assert.equal(search(query)[0],id,query);
  events.keydown({key:'Enter',target:node('q'),isComposing:true});
  assert.equal(node('modal').open,false);
  events.keydown({key:'Enter',target:node('q')});
  assert.equal(node('toolName').textContent,'2048');
  node('modal').close();
  assert.deepEqual(search('PDF转Excel'),[]);
  assert.equal(node('suggestions').hidden,false);
  assert.match(node('suggestions').innerHTML,/data-shortcut=/);
  assert.deepEqual(search('识别二维码'),[]);
  search('二维码');
  assert.equal(node('suggestions').hidden,true);
});

test('unavailable scripts leave other tools usable and preserve saved favorites',()=>{
  const storage=new Map([['xiaoqiji.favorites','["compress"]']]);
  for(const [file,absent] of [
    ['desk.js',[]],['daily.js',['count','json','timer']],['utility-pack.js',['u-byte']],
    ['tools-writing-seo.js',[]],['office-excel-word.js',['office-excel-word','office-xlsx-pdf']],
    ['office-word-pdf.js',['office-word-pdf','office-word-excel']],['office-spreadsheet-pdf.js',['office-xlsx-pdf']]
  ]) {
    const {node,cards,click}=workbench({skip:[file]});
    assert.equal(node('loadNotice').hidden,false,file);
    node('catalog-mode').onclick();
    const list=cards();
    assert.ok(list.length>=290,file);
    for(const id of absent) assert.ok(!list.includes(id),id);
    click({open:'compress'});
    assert.equal(node('modal').open,true,file);
  }
  const {node,cards,click}=workbench({skip:['compressor.js'],storage});
  click({fav:'count'});
  node('favorites').onclick();
  assert.deepEqual(cards(),['count']);
  const restored=workbench({storage});
  restored.node('favorites').onclick();
  assert.deepEqual(restored.cards(),['compress','count']);
});

test('tool links, sharing, back and forward restore the correct dialog and cleanup',async()=>{
  const {node,click,ctx,released}=workbench();
  click({open:'count'});
  assert.equal(ctx.location.hash,'#tool=count');
  assert.equal(node('toolPrivacy').textContent,'本机处理');
  assert.equal(node('toolPrivacy').attrs['data-mode'],'local');
  await node('shareTool').onclick();
  assert.equal(ctx.copied,'https://tools.example/index.html#tool=count');
  assert.match(node('shareStatus').textContent,/已复制/);
  ctx.navigator.clipboard=undefined;
  await node('shareTool').onclick();
  assert.equal(node('shareStatus').child.value,ctx.copied);
  assert.equal(node('shareStatus').child.selected,true);
  ctx.history.go(-1);
  assert.equal(node('modal').open,false);
  assert.deepEqual(released,['count']);
  ctx.history.go(1);
  assert.equal(node('modal').open,true);
  assert.equal(node('toolName').textContent,'字数统计');
  node('close').onclick();
  assert.equal(ctx.location.hash,'');
  const direct=workbench({hash:'#tool=office-pdf-word'});
  assert.equal(direct.node('modal').open,true);
  assert.equal(direct.node('work').mounted,'office-pdf-word');
  assert.equal(direct.ctx.flow.open('count'),true);
  direct.node('modal').close();
  assert.equal(direct.ctx.location.hash,'');
  const unknown=workbench({hash:'#tool=%GG'});
  assert.equal(unknown.node('modal').open,false);
  assert.equal(unknown.node('loadNotice').hidden,false);
});

test('a delayed hashchange from the previous tool cannot reopen a closing dialog',()=>{
  const {node,click,events,ctx,released}=workbench();
  click({open:'z-leap-year'});
  node('close').onclick();
  const oldURL=ctx.location.href;
  click({open:'z-workday'});
  const modal=node('modal');
  // The browser sets open=false before dispatching the native close event.
  modal.open=false;
  events.hashchange({type:'hashchange',newURL:oldURL});
  modal.onclose();
  assert.equal(modal.open,false);
  assert.equal(ctx.location.hash,'');
  assert.deepEqual(released,['z-leap-year','z-workday']);
});

test('network labels and transfer preserve the previous tool when the destination fails',()=>{
  const {ctx,node,search,click,released,warnings}=workbench();
  for (const [id,name,label] of [['nq-fx','汇率','需要联网'],['nq-ip','IP查询','需要联网'],['pdfimg','PDF转PNG','可能联网'],['te-speech','浏览器朗读','可能联网']]) {
    search(name);
    assert.match(node('cards').innerHTML,/class="card-network"/);
    click({open:id});
    assert.equal(node('toolPrivacy').textContent,label);
    assert.equal(node('toolPrivacy').attrs['data-mode'],label==='需要联网'?'online':'possible');
    node('modal').close();
  }
  click({open:'compress'});
  const old=node('work');
  assert.equal(ctx.flow.available('missing-id'),false);
  assert.equal(ctx.flow.open('missing-id'),false);
  ctx.fail='resize';
  assert.equal(ctx.flow.open('resize'),false);
  assert.equal(warnings.length,1);
  assert.equal(node('work'),old);
  assert.equal(ctx.location.hash,'#tool=compress');
  ctx.fail='';
  assert.equal(ctx.flow.open('resize'),true);
  assert.equal(node('work').mounted,'resize');
  assert.equal(released.at(-1),'compress');
  assert.equal(ctx.flow.work,node('work'));
  assert.equal(ctx.location.hash,'#tool=resize');
  ctx.history.go(-1);
  assert.equal(node('work').mounted,'compress');
  ctx.history.go(1);
  assert.equal(node('work').mounted,'resize');
  node('modal').close();
  assert.equal(ctx.location.hash,'');
  assert.equal(ctx.flow,null);
});

test('personal tools affect the home order without changing global search or removing the catalogue',()=>{
  const storage=new Map([['zhulizhu.personal',JSON.stringify({home:['count','json','compress'],groups:[]})]]);
  const {cards,node,search}=workbench({storage,custom:true});
  assert.deepEqual(cards(),['count','json','compress']);
  assert.equal(node('customize').hidden,false);
  assert.equal(search('PDF 合并')[0],'pdf');
  assert.equal(node('customize').hidden,true);
  node('catalog-mode').onclick();
  assert.equal(cards().length,336);
  node('home').onclick();
  assert.deepEqual(cards(),['count','json','compress']);
});

test('tool pages open immediately and a handoff can return to the initial guide',async()=>{
  const guides=JSON.parse(read('scripts/tool-guides.json'));
  const desk=workbench({links:guides});
  assert.deepEqual(desk.cards(),guides.map(g=>g.id));
  desk.click({open:'compress'});
  assert.equal(desk.node('toolGuideLink').href,'https://tools.example/tools/image-compress');
  await desk.node('shareTool').onclick();
  assert.equal(desk.ctx.copied,desk.node('toolGuideLink').href);
  for (const inline of guides) {
    const {ctx,node,mounted}=workbench({inline});
    assert.equal(node('work').mounted,inline.id);
    assert.equal(node('modal').open,false);
    assert.equal(node('toolName').textContent,inline.name);
    await node('shareTool').onclick();
    assert.equal(ctx.copied,'https://tools.example/tools/'+inline.slug);
    assert.equal(ctx.flow.open('json'),true);
    assert.equal(node('instructions').hidden,true);
    await node('shareTool').onclick();
    assert.equal(ctx.copied,'https://tools.example/#tool=json');
    ctx.history.go(-1);
    assert.equal(node('instructions').hidden,false);
    assert.deepEqual(mounted,[inline.id,'json',inline.id]);
  }
});

test('failed writes do not claim a favorite was saved or recent history cleared',()=>{
  const storage=new Map([['zhulizhu.recent','["compress"]'],['xiaoqiji.favorites','["pdf"]']]);
  const {ctx,node,click,cards}=workbench({storage});
  const set=ctx.localStorage.setItem;
  ctx.localStorage.setItem=()=>{throw Error('quota');};
  click({fav:'pdf'});
  assert.equal(node('n').textContent,1);
  assert.match(node('loadNotice').textContent,/存储/);
  click({open:'count'});
  node('saveTool').onclick();
  assert.equal(node('saveTool').attrs['aria-pressed'],'false');
  assert.match(node('shareStatus').textContent,/收藏/);
  node('close').onclick();
  node('recent').onclick();
  node('clearRecent').onclick();
  assert.deepEqual(cards(),['compress']);
  assert.match(node('loadNotice').textContent,/存储/);
  ctx.localStorage.setItem=set;
  node('clearRecent').onclick();
  assert.deepEqual(cards(),[]);
  assert.equal(node('loadNotice').hidden,true);
});

test('workbench updates its home and view when another tab saves or clears settings',()=>{
  const storage=new Map();
  const {events,cards,node}=workbench({storage,custom:true});
  storage.set('zhulizhu.personal',JSON.stringify({home:['count'],groups:[]}));
  events.storage({key:'zhulizhu.personal'});
  assert.deepEqual(cards(),['count']);
  storage.set('zhulizhu.list','true');
  events.storage({key:'zhulizhu.list'});
  assert.equal(node('cards').className,'rows');
  storage.clear();
  events.storage({key:null});
  assert.equal(cards().length,24);
  assert.equal(node('cards').className,'');
});

test('a favorite added on another tool page stays saved when a workbench tab adds another',()=>{
  const storage=new Map();
  const desk=workbench({storage});
  const tool=workbench({storage,inline:{id:'count',slug:'word-count',name:'字数统计'}});
  tool.node('saveTool').onclick();
  desk.events.storage({key:'xiaoqiji.favorites'});
  desk.events.storage({key:'zhulizhu.recent'});
  assert.equal(desk.node('n').textContent,1);
  assert.match(desk.node('history').innerHTML,/data-shortcut="count"/);
  desk.click({fav:'compress'});
  assert.deepEqual(JSON.parse(storage.get('xiaoqiji.favorites')),['count','compress']);
  tool.events.storage({key:'xiaoqiji.favorites'});
  assert.equal(tool.node('saveTool').attrs['aria-pressed'],'true');
});
