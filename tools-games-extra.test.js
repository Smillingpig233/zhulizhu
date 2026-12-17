const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, 'tools-games-extra.js'), 'utf8');

function harness({random=()=>.5,storage=new Map()}={}){
 const active = new Map();let next=0,now=0;
 class Element {
  constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.style={};this.listeners=new Map();this.textContent='';this.disabled=false;this.value=''}
  set innerHTML(html){this.html=html;this.children=[];if(html.includes('data-game')){this.game=new Element('div');this.output=new Element('output');this.children.push(this.game,this.output)}}
  querySelector(selector){return selector==='[data-game]'?this.game:selector==='[data-out]'?this.output:null}
  append(...items){this.children.push(...items)}
  prepend(...items){this.children.unshift(...items)}
  replaceChildren(...items){this.children=items}
  setAttribute(name,value){this[name]=value}
  addEventListener(type,fn){if(!this.listeners.has(type))this.listeners.set(type,new Set());this.listeners.get(type).add(fn)}
  removeEventListener(type,fn){const bucket=this.listeners.get(type);if(bucket?.delete(fn)&&!bucket.size)this.listeners.delete(type)}
  emit(type,props={}){const e={target:this,defaultPrevented:false,preventDefault(){this.defaultPrevented=true},...props};for(const fn of this.listeners.get(type)||[])fn(e);return e}
  click(){if(!this.disabled){this.onclick?.({detail:0});this.emit('click')}}
  remove(){this.removed=true}
  setPointerCapture(id){this.captured=id}
  getBoundingClientRect(){return {left:20,width:this.width/2}}
  getContext(){
   this.frame=[];
   const element=this;
   return new Proxy({
    fillRect(...args){if(args[0]===0&&args[1]===0&&args[2]===element.width&&args[3]===element.height)element.frame=[];element.frame.push(['rect',this.fillStyle,...args])},
    arc(...args){element.frame.push(['arc',...args])}
   },{get(target,key){return target[key]??(()=>{})}});
  }
 }
 const window=new Element('window'),document={createElement:tag=>new Element(tag)};
 window.localStorage={getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,value)};
 const enqueue=(fn,ms,repeat)=>{const id=++next;active.set(id,{fn,ms,next:now+ms,repeat});return id};
 function advance(ms){const end=now+ms;for(;;){const record=[...active].sort((a,b)=>a[1].next-b[1].next)[0];if(!record||record[1].next>end)break;const [id,job]=record;now=job.next;if(job.repeat)job.next+=job.ms;else active.delete(id);job.fn()}now=end}
 const context={window,document,Math:Object.assign(Object.create(Math),{random}),Date:{now:()=>now},setInterval:(fn,ms)=>enqueue(fn,ms,true),clearInterval:id=>active.delete(id),setTimeout:(fn,ms)=>enqueue(fn,ms,false),clearTimeout:id=>active.delete(id)};
 vm.runInNewContext(source,context,{filename:'tools-games-extra.js'});
 const root=()=>new Element('section');
 function mount(id){const host=root(),close=window.newGamesExtraTool(id,host),panel=host.children[0],nodes=panel.game.children;return {close,panel,nodes,output:panel.output,canvas:nodes.find(node=>node.tagName==='CANVAS'),hud:nodes.find(node=>node.className==='gx-stat'),buttons:nodes.find(node=>node.className==='controls')?.children??[]}}
 const key=(name,props={},type='keydown')=>window.emit(type,{key:name,...props});
 return {window,document,active,root,mount,advance,key,storage};
}

test('nine catalog entries have standard six fields, allowed categories, unique ids and handlers',()=>{
 const {window,root}=harness();const catalog=window.newGamesExtraCatalog;
 assert.equal(catalog.length,9);
 assert.equal(new Set(catalog.map(row=>row[0])).size,catalog.length);
 assert.ok(catalog.every(row=>row.length===6&&['小游戏','趣味娱乐'].includes(row[2])&&row.every(Boolean)));
 for(const [id] of catalog){let panel=root(),close=window.newGamesExtraTool(id,panel);assert.equal(typeof close,'function');assert.ok(panel.children[0].game.children.length>0,`${id} must have controls`);close()}
 assert.throws(()=>window.newGamesExtraTool('unknown',root()),/未知工具/);
});

test('coin toss updates count and reset clears the game state',()=>{
 const {window,root}=harness(),host=root();const close=window.newGamesExtraTool('gx-coin',host),panel=host.children[0],buttons=panel.game.children;
 buttons[0].click();assert.match(panel.output.textContent,/共 1 次/);
 buttons[1].click();assert.match(panel.output.textContent,/正面 0 次，反面 0 次/);
 close();assert.equal(panel.removed,true);
});

test('tic tac toe accepts a move, makes a response, and resets',()=>{
 const {window,root}=harness(),host=root();const close=window.newGamesExtraTool('gx-ttt',host),panel=host.children[0],grid=panel.game.children[1];
 grid.children[0].click();assert.equal(grid.children.filter(cell=>['×','○'].includes(cell.textContent)).length,2);
 panel.game.children[0].click();assert.equal(grid.children.filter(cell=>['×','○'].includes(cell.textContent)).length,0);close();
});

test('timed games cancel timers and remove keyboard handlers on close',()=>{
 for(const id of ['gx-tetris','gx-tower','gx-brick','gx-whack','gx-jump','gx-wheel']){
  const {window,active,mount,key}=harness(),view=mount(id);
  if(id==='gx-whack'||id==='gx-brick')view.buttons[0].click();
  if(id==='gx-jump')key(' ');
  if(id==='gx-wheel')view.nodes.find(node=>node.tagName==='BUTTON').click();
  assert.ok(active.size>0,`${id} should start a timer`);
  view.close();view.close();assert.equal(active.size,0,`${id} timer leaked`);assert.equal(window.listeners.size,0,`${id} window listener leaked`);
  assert.equal(view.canvas?.listeners.size??0,0,`${id} canvas listener leaked`);
 }
});

test('Tetris holds one piece per turn, paints a ghost, and pauses without a timer',()=>{
 const h=harness({random:()=>0}),{canvas,buttons,hud,close}=h.mount('gx-tetris');
 const ghost=()=>canvas.frame.filter(([kind,color])=>kind==='rect'&&color==='#43617a');
 assert.equal(ghost().length,4);
 assert.ok(canvas.frame.some(([,color,x,y])=>color==='#22d3ee'&&x<200&&y===1));
 h.key('c');assert.equal(buttons[5].disabled,true);
 assert.ok(canvas.frame.some(([,color,x,y])=>color==='#22d3ee'&&x>=214&&y===143));
 const paused=buttons[6];paused.click();const frame=canvas.frame;
 h.advance(3000);h.key(' ');assert.equal(canvas.frame,frame);assert.equal(h.active.size,0);
 paused.click();h.key(' ',{repeat:true});assert.match(hud.textContent,/得分 0/);
 buttons[4].click();assert.match(hud.textContent,/得分 [1-9]\d*/);assert.equal(buttons[5].disabled,false);
 assert.equal(h.key('ArrowLeft',{target:{tagName:'INPUT'}}).defaultPrevented,false);close();
});

test('Tetris completes a deterministic row, and tops out without leaking gravity timers',()=>{
 const rolls=[0,.55,.9];const h=harness({random:()=>rolls.shift()??0}),{buttons,hud,output,close}=h.mount('gx-tetris');
 for(let i=0;i<5;i++)buttons[0].click();buttons[4].click(); // I block in columns 0–3
 buttons[2].click();buttons[4].click(); // J block in columns 4–6
 for(let i=0;i<5;i++)buttons[2].click();buttons[4].click(); // L block in columns 7–9
 assert.match(hud.textContent,/消行 1/);assert.match(output.textContent,/消除 1 行/);
 for(let i=0;i<40;i++)buttons[4].click();
 assert.match(output.textContent,/游戏结束/);assert.equal(h.active.size,0);
 buttons[7].click();assert.match(hud.textContent,/得分 0 · 消行 0/);assert.equal(h.active.size,1);close();
});

test('tower supports canvas drops, precision records, and trims off overhangs',()=>{
 const h=harness(),{buttons,canvas,hud,output,close}=h.mount('gx-tower');
 h.advance(16*33);canvas.click();assert.match(output.textContent,/精准落下/);assert.match(hud.textContent,/层数 1 · 精准连击 1 · 纪录 1/);
 h.advance(16*35);buttons[0].click();assert.match(output.textContent,/剩余宽度 87%/);assert.match(hud.textContent,/层数 2 · 精准连击 0/);
 h.key(' ',{repeat:true});assert.match(hud.textContent,/层数 2/);
 h.advance(16*59);h.key(' ');assert.match(output.textContent,/没接住/);assert.equal(buttons[0].disabled,true);
 h.advance(500);assert.equal(h.active.size,0);close();
 const reopened=h.mount('gx-tower');assert.match(reopened.hud.textContent,/纪录 2/);reopened.close();
});

test('brick breaker handles scaled touch dragging, brick hits, pause, and life loss',()=>{
 const h=harness(),{buttons,canvas,hud,output,close}=h.mount('gx-brick');
 const ball=()=>canvas.frame.findLast(([type])=>type==='arc');
 canvas.emit('pointerdown',{pointerId:3,pointerType:'touch',button:0,clientX:100});assert.equal(canvas.captured,3);assert.equal(ball()[1],160);
 canvas.emit('pointermove',{pointerId:4,pointerType:'touch',clientX:140});assert.equal(ball()[1],160);
 canvas.emit('pointermove',{pointerId:3,pointerType:'touch',clientX:110});assert.equal(ball()[1],180);
 canvas.emit('pointerup',{pointerId:3});h.key(' ');h.advance(1200);assert.match(hud.textContent,/得分 [1-9]\d*/);
 h.key('p');const frame=canvas.frame;h.advance(400);assert.equal(canvas.frame,frame);assert.equal(h.active.size,0);
 buttons[0].click();
 for(let i=0;i<500&&!/掉球/.test(output.textContent);i++){
  canvas.emit('pointermove',{pointerType:'mouse',pointerId:1,clientX:ball()[1]>180?20:200});h.advance(16);
 }
 assert.match(output.textContent,/掉球/);assert.match(hud.textContent,/剩余 2 条命/);assert.equal(buttons[0].textContent,'发球');assert.equal(h.active.size,0);
 buttons[0].click();assert.equal(h.active.size,1);close();
});

test('whack preserves tile identity, chains hits, punishes bombs, and expires at 60 seconds',()=>{
 const rolls=[0,.9,0,.9,0,.9,0,.1];const h=harness({random:()=>rolls.shift()??.5}),{nodes,buttons,hud,output,close}=h.mount('gx-whack');
 const tiles=nodes.find(node=>node.className==='board gx-holes').children;
 buttons[0].click();assert.equal(tiles[0].textContent,'🐹');tiles[0].click();tiles[0].click();assert.match(hud.textContent,/得分 1 · 连击 1/);
 h.advance(850);assert.equal(tiles[1].textContent,'🐹');h.key('2');h.advance(850);tiles[0].click();assert.match(hud.textContent,/得分 4 · 连击 3/);
 h.advance(850);assert.equal(tiles[1].textContent,'💣');tiles[1].click();assert.match(hud.textContent,/得分 2 · 连击 0 · 纪录 4/);
 h.advance(60000-2550);assert.match(output.textContent,/时间到.*最终得分 2/);assert.equal(tiles.every(node=>node.textContent==='·'),true);assert.equal(h.active.size,0);close();
});

test('jump cancels touch charge safely, animates a precise landing, then handles a short jump',()=>{
 const h=harness(),{canvas,nodes,buttons,hud,output,close}=h.mount('gx-jump');
 const meter=nodes.find(node=>node.tagName==='PROGRESS'),hold=buttons[0];
 canvas.emit('pointerdown',{pointerId:9,button:0});h.advance(320);assert.equal(meter.value,320);
 hold.emit('pointerup',{pointerId:11});assert.equal(h.active.size,1);
 canvas.emit('pointercancel',{pointerId:9});assert.equal(meter.value,0);assert.equal(h.active.size,0);
 h.key(' ');h.advance(512);h.key(' ',{},'keyup');assert.equal(hold.disabled,true);
 h.advance(160);assert.ok(canvas.frame.findLast(([type])=>type==='arc')[2]<160);
 h.advance(400);assert.match(output.textContent,/精准落地/);assert.match(hud.textContent,/成功 1 跳 · 精准连击 1/);
 hold.click();h.advance(10);hold.click();h.advance(600);assert.match(output.textContent,/未落在平台.*1 次/);assert.equal(hold.disabled,true);
 buttons[1].click();assert.match(hud.textContent,/成功 0 跳 · 精准连击 0 · 纪录 1/);close();
});
