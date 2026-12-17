const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname,'tools-fun-four.js'),'utf8');
function harness(){
 const timers=new Map();let next=0;
 class Element{
  constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.style={};this.listeners=new Map();this.textContent='';this.value='';this.disabled=false;this.clientWidth=450;this.offsetWidth=200}
  append(...items){this.children.push(...items)}
  prepend(...items){this.children.unshift(...items)}
  replaceChildren(...items){this.children=items}
  setAttribute(name,value){this[name]=value}
  addEventListener(type,fn){const list=this.listeners.get(type)||[];list.push(fn);this.listeners.set(type,list)}
  removeEventListener(type,fn){this.listeners.set(type,(this.listeners.get(type)||[]).filter(listener=>listener!==fn))}
  fire(type){for(const fn of this.listeners.get(type)||[])fn({target:this})}
  click(){if(!this.disabled)this.fire('click')}
  remove(){this.removed=true}
  set innerHTML(content){this.html=content;this.children=[]}
 }
 const document={createElement:tag=>new Element(tag)};const window={};
 vm.runInNewContext(source,{document,window,Math,setInterval:fn=>{const id=++next;timers.set(id,fn);return id},clearInterval:id=>timers.delete(id)},{filename:'tools-fun-four.js'});
 return {window,timers,root:()=>new Element('section')};
}
function mounted(id){const env=harness(),host=env.root(),close=env.window.newFunFourTool(id,host),panel=host.children[0],game=panel.children[2],output=panel.children[3];return {...env,host,close,panel,game,output}}
function findButton(root,label){const queue=[root];while(queue.length){const node=queue.shift();if(node.tagName==='BUTTON'&&node.textContent===label)return node;queue.push(...node.children)}throw Error(`Missing button: ${label}`)}
test('six-field catalog has four unique ids and every tool mounts and disposes',()=>{
 const {window,root}=harness(),catalog=window.newFunFourCatalog;
 assert.equal(catalog.length,4);assert.equal(new Set(catalog.map(row=>row[0])).size,4);
 assert.ok(catalog.every(row=>row.length===6&&row.every(Boolean)&&['小游戏','趣味娱乐'].includes(row[2])));
 for(const [id] of catalog){const host=root(),close=window.newFunFourTool(id,host);assert.equal(typeof close,'function');assert.ok(host.children[0].children[2].children.length);close();assert.equal(host.children[0].removed,true)}
 assert.throws(()=>window.newFunFourTool('missing',root()),/未知工具/);
});
test('sudoku gives a valid board, detects bad entries, hints and recognizes completion',()=>{
 const {game,output,close}=mounted('ff-sudoku');const board=game.children[1];
 assert.equal(board.children.length,81);
 const given=board.children.filter(cell=>cell.disabled);assert.ok(given.length>=30&&given.length<=60);
 const candidates=board.children.map((cell,i)=>cell.disabled?i:-1).filter(i=>i>=0);
 function valid(indices){const nums=indices.map(i=>Number(board.children[i].textContent)).filter(Boolean);assert.equal(new Set(nums).size,nums.length)}
 for(let row=0;row<9;row++)valid(Array.from({length:9},(_,col)=>row*9+col));
 for(let col=0;col<9;col++)valid(Array.from({length:9},(_,row)=>row*9+col));
 for(let row=0;row<9;row+=3)for(let col=0;col<9;col+=3)valid(Array.from({length:9},(_,k)=>(row+Math.floor(k/3))*9+col+k%3));
 const open=board.children.findIndex(cell=>!cell.disabled);const hint=findButton(game,'提示');hint.click();assert.match(output.textContent,/提示：/);
 const target=board.children.findIndex((cell,i)=>i!==open&&!cell.disabled&&cell.textContent==='·');
 const row=Math.floor(target/9),used=new Set();for(let k=0;k<9;k++)used.add(Number(board.children[row*9+k].textContent));const conflicting=[...used].find(n=>n>0);
  board.children[target].click();findButton(game.children[2],String(conflicting)).click();findButton(game,'检查').click();assert.match(output.textContent,/填写有误/);
  findButton(game,'撤销').click();assert.equal(board.children[target].textContent,'·');
  findButton(game.children[2],String(conflicting)).click();findButton(game,'擦除').click();findButton(game,'检查').click();assert.match(output.textContent,/目前已填写的数字正确/);
 for(let i=0;i<81;i++)if(board.children.some(cell=>cell.textContent==='·'))hint.click();
 findButton(game,'检查').click();assert.match(output.textContent,/恭喜，数独完成/);
 const difficulty=game.children[0].children[0].children[0];difficulty.value='45';
 findButton(game,'新局').click();assert.equal(board.children.length,81);assert.equal(board.children.filter(cell=>cell.disabled).length,45);assert.equal(findButton(game,'撤销').disabled,true);close();
});
test('barrage updates text safely and clears active interval when paused or disposed',()=>{
 const {game,output,timers,close,panel}=mounted('ff-barrage');const input=game.children[0].children[0],color=game.children[1].children[0],marquee=game.children[3].children[0];
 input.value='<img src=x onerror=alert(1)>';input.fire('input');assert.equal(marquee.textContent,input.value);assert.equal(marquee.children.length,0);
 color.value='#123456';color.fire('input');assert.equal(marquee.style.color,'#123456');
 findButton(game,'播放').click();assert.equal(timers.size,1);const prior=marquee.style.left;[...timers.values()][0]();assert.notEqual(marquee.style.left,prior);
 findButton(game,'暂停').click();assert.equal(timers.size,0);assert.match(output.textContent,/已暂停/);
 findButton(game,'播放').click();close();assert.equal(timers.size,0);assert.equal(panel.removed,true);
});
test('color vision responds to a chosen tile and can advance or reset',()=>{
 const {game,output,close}=mounted('ff-color-vision');const board=game.children[1];assert.equal(board.children.length,4);
  findButton(game,'下一题').click();assert.match(output.textContent,/先选择/);assert.equal(board.children.length,4);
 const odd=board.children.find(cell=>board.children.filter(other=>other.style.background===cell.style.background).length===1);
 odd.click();assert.match(output.textContent,/找对了/);assert.ok(board.children.length>=4);
 findButton(game,'重新开始').click();assert.equal(board.children.length,4);close();
});
test('personality quiz responds to answers, shows scores and restarts',()=>{
 const {game,output,close}=mounted('ff-personality');const question=game.children[0],choices=game.children[1];
 for(let i=0;i<12;i++){assert.equal(choices.children.length,3);choices.children[0].click()}
 assert.match(question.textContent,/探索型/);assert.match(output.textContent,/探索 12/);assert.match(output.textContent,/仅供娱乐/);
 findButton(game,'重新测试').click();assert.match(question.textContent,/第 1\/12 题/);close();
});
