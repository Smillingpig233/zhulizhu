(() => {
'use strict';
const catalog = [
 ['ff-sudoku','数独','小游戏','▦','#dcddef','三档难度、触屏数字键盘、撤销与提示'],
 ['ff-barrage','手持弹幕','趣味娱乐','▰','#f5d6d0','输入文字，调节速度和颜色，播放滚动弹幕'],
 ['ff-color-vision','色觉测试','趣味娱乐','◉','#d7e8e4','在色块中寻找颜色不同的一格，逐级挑战'],
 ['ff-personality','趣味心理测试','趣味娱乐','♡','#f0dfaf','回答情境问题，查看本次趣味性格画像']
];
window.newFunFourCatalog = catalog;
const style = `<style>.ff{font:14px system-ui,sans-serif;color:#243243;max-width:620px}.ff button,.ff input,.ff select{font:inherit}.ff button{cursor:pointer;border:1px solid #bdc9d6;border-radius:6px;background:#f1f5f9;color:#182c3e;padding:7px 11px;margin:3px}.ff button:disabled{opacity:.55;cursor:default}.ff input,.ff select{box-sizing:border-box;max-width:100%;padding:6px;border:1px solid #aebccd;border-radius:5px}.ff label{display:inline-flex;gap:5px;align-items:center;margin:5px}.ff output{display:block;white-space:pre-wrap;margin:10px 0}.ff .ff-board{display:grid;gap:2px;max-width:450px}.ff .ff-cell{min-width:0;margin:0;padding:0;aspect-ratio:1;font-size:19px}.ff .ff-given{background:#dbe6f2;font-weight:bold}.ff .ff-error{background:#fbcaca}.ff .ff-stage{height:140px;position:relative;overflow:hidden;background:#172233;color:white;border-radius:8px;margin:10px 0}.ff .ff-marquee{position:absolute;top:35%;left:100%;white-space:nowrap;font-size:38px;font-weight:bold;line-height:1.3;max-width:none}.ff .ff-stage:fullscreen{height:100vh;display:flex;align-items:center}.ff .ff-stage:fullscreen .ff-marquee{top:45%}.ff .ff-options{display:grid;gap:6px}</style>`;
const random = n => Math.floor(Math.random() * n);
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=random(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
function puzzle(target=37){
 const digits=shuffle([1,2,3,4,5,6,7,8,9]);
 const axis=()=>shuffle([0,1,2]).flatMap(b=>shuffle([0,1,2]).map(i=>b*3+i));
 const rows=axis(),cols=axis();
 const solved=Array.from({length:81},(_,i)=>digits[(rows[Math.floor(i/9)]*3+Math.floor(rows[Math.floor(i/9)]/3)+cols[i%9])%9]);
 const clues=solved.slice();
 // Count solutions after each removal; retain only moves that preserve a unique solution.
 function count(board){let found=0;function walk(){if(found>=2)return;let best=-1,choices=null;for(let i=0;i<81;i++)if(!board[i]){const used=new Set();const row=Math.floor(i/9),col=i%9;for(let k=0;k<9;k++){used.add(board[row*9+k]);used.add(board[k*9+col]);used.add(board[(Math.floor(row/3)*3+Math.floor(k/3))*9+Math.floor(col/3)*3+k%3])}const possible=[];for(let n=1;n<=9;n++)if(!used.has(n))possible.push(n);if(!possible.length)return;if(!choices||possible.length<choices.length){choices=possible;best=i;if(choices.length===1)break}}if(best<0){found++;return}for(const n of choices){board[best]=n;walk();board[best]=0;if(found>=2)break}}walk();return found}
  for(const i of shuffle(Array.from({length:81},(_,n)=>n))){const old=clues[i];clues[i]=0;if(count(clues)!==1)clues[i]=old;if(clues.filter(Boolean).length<=target)break}
 return {solved,clues};
}
const questions=[
 {text:'周末意外多出一整天空闲，你更想？',choices:[['约朋友去探索新地方','explore'],['独自读书或看电影','reflect'],['整理并完成搁置的计划','organize']]},
 {text:'面对一个全新的难题，你通常先？',choices:[['直接尝试几个办法','explore'],['观察、收集线索','reflect'],['列步骤与优先级','organize']]},
 {text:'朋友想请你参与活动，你最看重？',choices:[['能体验新鲜事物','explore'],['能深入交流感受','reflect'],['时间安排清晰','organize']]},
 {text:'旅行到陌生城市，你会先？',choices:[['跟着好奇心随处走走','explore'],['找个安静地方感受氛围','reflect'],['查好路线并安排景点','organize']]},
  {text:'收到一个陌生领域的邀请，你会先？',choices:[['试着参与一小部分','explore'],['了解对方的目标和背景','reflect'],['核对时间与所需资源','organize']]},
  {text:'一本新书最容易让你翻开的部分是？',choices:[['书里未见过的想法','explore'],['人物的经历与心情','reflect'],['目录与章节脉络','organize']]},
  {text:'要和朋友共同准备晚餐，你更愿意？',choices:[['尝试一种新菜式','explore'],['照顾大家的口味','reflect'],['列购物单并分配步骤','organize']]},
  {text:'计划临时变化时，你通常会？',choices:[['看看新安排能带来什么','explore'],['先听听大家的感受','reflect'],['重新排列优先顺序','organize']]},
  {text:'参观展览时，你首先注意？',choices:[['没见过的作品形式','explore'],['作品背后的故事','reflect'],['展区的主题和路线','organize']]},
  {text:'学习一项技能时，你倾向于？',choices:[['先做小练习试水','explore'],['观察别人怎样完成','reflect'],['制定可执行的练习表','organize']]},
  {text:'团队讨论遇到分歧，你会先？',choices:[['提出另一种尝试','explore'],['确认每个人的顾虑','reflect'],['整理当前共识与待办','organize']]},
  {text:'整理一段旅行回忆，你更想？',choices:[['寻找下一站的新点子','explore'],['写下最有感触的时刻','reflect'],['按时间线整理照片','organize']]}
];
const profiles={explore:['探索型','你喜欢新体验，遇到变化往往愿意先迈出一步。'],reflect:['观察型','你乐于留意细节，也愿意花时间理解自己和他人。'],organize:['规划型','你重视条理，擅长把想法拆成可以实行的步骤。']};
function mount(id,root){
 const row=catalog.find(item=>item[0]===id);if(!row)throw Error('未知工具：'+id);
 const panel=document.createElement('div');panel.className='ff';root.replaceChildren(panel);
 const sheet=document.createElement('div');sheet.innerHTML=style;panel.append(sheet);
 const title=document.createElement('h3');title.textContent=row[1];panel.append(title);
 const game=document.createElement('div'),output=document.createElement('output');output.setAttribute('role','status');panel.append(game,output);
 let disposed=false;const timers=new Set(),listeners=[];
 const say=s=>{if(!disposed)output.textContent=s};
 const element=(tag,text='',parent=game)=>{const node=document.createElement(tag);node.textContent=text;parent.append(node);return node};
 const button=(label,fn,parent=game)=>{const b=element('button',label,parent);b.type='button';b.addEventListener('click',fn);return b};
 const on=(node,type,fn)=>{node.addEventListener(type,fn);listeners.push([node,type,fn])};
 const stop=()=>{for(const timer of timers)clearInterval(timer);timers.clear()};
 const tick=(fn,ms)=>{const timer=setInterval(()=>{if(!disposed)fn()},ms);timers.add(timer);return timer};
 if(id==='ff-sudoku'){
   game.className='ff-sudoku';
   const toolbar=element('div'),board=element('div'),pad=element('div'),progress=element('p');
   toolbar.className='ff-actions';board.className='ff-board';pad.className='ff-pad';progress.className='ff-progress';board.style.gridTemplateColumns='repeat(9,minmax(0,1fr))';
   let solved,clues,entries,active=-1,history=[],wrong=new Set();
   const label=element('label','难度',toolbar),difficulty=element('select','',label);
   for(const [value,name] of [['45','轻松'],['37','标准'],['30','挑战']])element('option',name,difficulty).value=value;
   difficulty.value='37';
   const cells=Array.from({length:81},(_,i)=>button('',()=>{active=i;render();say('选好格子后，点下方数字填写。');},board));
   function render(){
    cells.forEach((cell,i)=>{const row=Math.floor(i/9),col=i%9;cell.textContent=String(entries[i]||'·');cell.className='ff-cell'+(clues[i]?' ff-given':'')+(wrong.has(i)?' ff-error':'')+(i===active?' ff-picked':'');cell.disabled=!!clues[i];cell.setAttribute('aria-label',`第 ${row+1} 行第 ${col+1} 列，${entries[i]||'空'}${clues[i]?'，题目数字':''}`);cell.setAttribute('aria-pressed',String(i===active));cell.style.borderRightWidth=col===2||col===5?'3px':'';cell.style.borderBottomWidth=row===2||row===5?'3px':'';});
    undo.disabled=!history.length;progress.textContent=`已填 ${entries.filter(Boolean).length} / 81 格`;
   }
   function fill(n,i=active){if(i<0||clues[i]){say('先选择一格可填写的位置。');return false;}if(entries[i]===n)return false;history.push([i,entries[i]]);entries[i]=n;wrong.clear();active=i;render();say(entries.every((v,k)=>v===solved[k])?'恭喜，数独完成！':n?`已填写 ${n}`:'已擦除。');return true;}
   for(let n=1;n<=9;n++)button(String(n),()=>fill(n),pad);
   button('擦除',()=>fill(0),pad);
   const undo=button('撤销',()=>{const last=history.pop();if(!last)return;const [i,n]=last;entries[i]=n;active=i;wrong.clear();render();say('已撤销上一步。');},toolbar);
   button('检查',()=>{wrong=new Set(entries.map((n,i)=>n&&n!==solved[i]?i:-1).filter(i=>i>=0));render();say(wrong.size?`有 ${wrong.size} 格填写有误。`:entries.every(Boolean)?'恭喜，数独完成！':'目前已填写的数字正确，继续完成数独。');},toolbar);
   button('提示',()=>{const candidates=entries.map((v,i)=>!clues[i]&&v!==solved[i]?i:-1).filter(i=>i>=0);const i=candidates.includes(active)?active:candidates[0];if(i===undefined){say('当前没有需要提示的格子。');return;}fill(solved[i],i);say(entries.every((v,k)=>v===solved[k])?'恭喜，数独完成！':`提示：第 ${Math.floor(i/9)+1} 行第 ${i%9+1} 列应为 ${solved[i]}。`);},toolbar);
   on(game,'keydown',e=>{if(e.target?.tagName==='SELECT'||e.altKey||e.ctrlKey||e.metaKey)return;if(/^[1-9]$/.test(e.key)){e.preventDefault();fill(Number(e.key));}else if(['Backspace','Delete','0'].includes(e.key)){e.preventDefault();fill(0);}});
   button('新局',reset,toolbar);function reset(){({solved,clues}=puzzle(Number(difficulty.value)||37));entries=clues.slice();active=-1;history=[];wrong.clear();render();say('先点选一格，再用屏幕下方的数字填写。');}reset();
 }else if(id==='ff-barrage'){
  const label=element('label','弹幕文字');const input=element('input','',label);input.value='你好，世界！';input.maxLength=80;
  const colorLabel=element('label','文字颜色');const color=element('input','',colorLabel);color.type='color';color.value='#ffdf65';
  const speedLabel=element('label','速度');const speed=element('input','',speedLabel);speed.type='range';speed.min='1';speed.max='10';speed.value='5';
  const stage=element('div');stage.className='ff-stage';const marquee=element('div','',stage);marquee.className='ff-marquee';let pos=0,playing=false;
  function paint(){marquee.textContent=input.value.slice(0,80)||' ';marquee.style.color=color.value;marquee.style.left=`${pos}px`}
  function start(){if(!input.value.trim()){say('请输入弹幕文字。');return}stop();playing=true;pos=stage.clientWidth||500;paint();tick(()=>{pos-=Number(speed.value)*1.6+1;if(pos<-(marquee.offsetWidth||Math.max(90,input.value.length*38)))pos=stage.clientWidth||500;paint()},30);say('弹幕播放中，可实时修改文字、颜色和速度。')}
  button('播放',start);button('暂停',()=>{stop();playing=false;say('已暂停。')});button('重播',start);
  button('全屏显示',()=>{if(stage.requestFullscreen)stage.requestFullscreen().catch(()=>say('无法进入全屏，请检查浏览器权限。'));else say('浏览器不支持全屏。')});
  on(input,'input',paint);on(color,'input',paint);paint();say('输入文字后点击播放，可将展示区域全屏。');
 }else if(id==='ff-color-vision'){
  const board=element('div');board.className='ff-board';let level=1,score=0,answer=-1,locked=false;
  const restart=button('重新开始',()=>{level=1;score=0;round()});game.prepend(restart);
  function round(){locked=false;board.replaceChildren();const size=Math.min(7,2+Math.floor((level-1)/2));board.style.gridTemplateColumns=`repeat(${size},minmax(0,1fr))`;answer=random(size*size);const hue=random(360),light=42+random(18),delta=Math.max(7,27-level*2);for(let i=0;i<size*size;i++){const b=button(' ',()=>{if(locked)return;locked=true;if(i===answer){score++;level++;round();say(`找对了！得分 ${score}，请挑战第 ${level} 关。`)}else{b.style.outline='3px solid #b91c1c';board.children[answer].style.outline='3px solid #16a34a';say(`选错了，得分 ${score}；绿色边框是正确色块。点击“下一题”继续。`)}},board);b.className='ff-cell';b.style.background=`hsl(${hue} 70% ${i===answer?Math.min(85,light+delta):light}%)`;b.setAttribute('aria-label',`第${i+1}块色块`)}}button('下一题',()=>{if(!locked){say('先选择一块色块，再进入下一题。');return}level++;round();say(`第 ${level} 关：请找出颜色不同的一块。`)});round();say('请找出颜色不同的一块。');
 }else if(id==='ff-personality'){
  const question=element('h4'),choices=element('div');choices.className='ff-options';let index=0,scores;
  function show(){choices.replaceChildren();if(index===questions.length){const order=['explore','reflect','organize'];const winner=order.reduce((a,b)=>scores[b]>scores[a]?b:a);const [name,description]=profiles[winner];question.textContent=`测试结果：${name}`;say(`${description}\n答题倾向：探索 ${scores.explore}、观察 ${scores.reflect}、规划 ${scores.organize}。仅供娱乐，不代表专业心理测评。`);return}const item=questions[index];question.textContent=`第 ${index+1}/${questions.length} 题：${item.text}`;item.choices.forEach(([label,kind])=>button(label,()=>{scores[kind]++;index++;show()},choices));say('请选择最贴近你的选项。')}
  button('重新测试',()=>{index=0;scores={explore:0,reflect:0,organize:0};show()});index=0;scores={explore:0,reflect:0,organize:0};show();
 }
 return ()=>{if(disposed)return;disposed=true;stop();for(const [node,type,fn] of listeners)node.removeEventListener(type,fn);panel.remove()};
}
window.newFunFourTool=mount;
})();
