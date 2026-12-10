const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, 'tools-games-extra.js'), 'utf8');

function harness(){
 const active = new Map(), keys = new Set();let next=0;
 class Element {
  constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.style={};this.listeners=new Map();this.textContent='';this.disabled=false;this.value=''}
  set innerHTML(html){this.html=html;this.children=[];if(html.includes('data-game')){this.game=new Element('div');this.output=new Element('output');this.children.push(this.game,this.output)}}
  querySelector(selector){return selector==='[data-game]'?this.game:selector==='[data-out]'?this.output:null}
  append(...items){this.children.push(...items)}
  prepend(...items){this.children.unshift(...items)}
  replaceChildren(...items){this.children=items}
  setAttribute(name,value){this[name]=value}
  addEventListener(type,fn){this.listeners.set(type,fn);if(this===window&&type==='keydown')keys.add(fn)}
  removeEventListener(type,fn){if(this.listeners.get(type)===fn)this.listeners.delete(type);if(this===window&&type==='keydown')keys.delete(fn)}
  click(){if(!this.disabled)this.onclick?.()}
  remove(){this.removed=true}
  getContext(){return new Proxy({}, {get(_target,key){return () => {}}})}
 }
 const window=new Element('window');const document={createElement:tag=>new Element(tag)};
 const context={window,document,Math,Date,setInterval:fn=>{let id=++next;active.set(id,fn);return id},clearInterval:id=>active.delete(id),setTimeout:fn=>{let id=++next;active.set(id,fn);return id},clearTimeout:id=>active.delete(id)};
 vm.runInNewContext(source,context,{filename:'tools-games-extra.js'});
 return {window,document,active,keys,root:()=>new Element('section')};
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
  const {window,root,active,keys}=harness(),host=root();const close=window.newGamesExtraTool(id,host);
  if(id==='gx-whack')host.children[0].game.children[0].click();
  if(id==='gx-brick')host.children[0].game.children[0].click();
  assert.ok(active.size>0||id==='gx-jump'||id==='gx-wheel',`${id} should start a timer`);
  close();assert.equal(active.size,0,`${id} timer leaked`);assert.equal(keys.size,0,`${id} key handler leaked`);
 }
});
