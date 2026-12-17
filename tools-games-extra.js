(() => {
'use strict';
// Catalog rows: id, name, category, icon, color, description.
const rows = [
 ['gx-tetris','俄罗斯方块','小游戏','▦','#dcddef','七种方块旋转下落、消行计分'],
 ['gx-tower','叠叠高','小游戏','▤','#f0dfaf','点击落下移动横条，尽量叠得更高'],
 ['gx-brick','彩虹打砖','小游戏','▧','#d7e8e4','移动挡板反弹球，清除彩色砖块'],
 ['gx-whack','打地鼠','小游戏','◉','#f5d6d0','限时敲击地鼠，避开炸弹'],
 ['gx-jump','蓄力跳跳','小游戏','↗','#f0dfaf','按住蓄力，松开后跳到目标平台'],
 ['gx-ttt','井字棋','趣味娱乐','＃','#dcddef','与电脑下井字棋，先连成三格获胜'],
 ['gx-wheel','幸运转盘','趣味娱乐','◌','#f5d6d0','输入选项并转动转盘随机抽取'],
 ['gx-coin','抛硬币','趣味娱乐','◉','#f0dfaf','抛出正反面，记录本局统计'],
 ['gx-muyu','电子木鱼','趣味娱乐','♫','#d7e8e4','点击敲木鱼并记录次数']
];
window.newGamesExtraCatalog = rows;
const known = new Set(rows.map(row => row[0]));
const css = `<style>
.gx{font:14px/1.5 system-ui,sans-serif;max-width:560px;color:#26323c}
.gx button{cursor:pointer;border:1px solid #bbc8d5;border-radius:9px;background:#f1f5f9;color:#182b3b;padding:8px 12px;margin:3px}
.gx button:disabled{cursor:default;opacity:.6}.gx button:focus-visible,.gx canvas:focus-visible{outline:3px solid #2563eb;outline-offset:2px}
.gx .board{display:grid;gap:3px;margin:10px 0;max-width:400px}.gx .tile{min-width:0;height:38px;padding:0;margin:0;font-size:19px}
.gx canvas{display:block;box-sizing:border-box;max-width:100%;height:auto;border:1px solid #cbd5e1;border-radius:12px;background:#f8fafc;touch-action:none;margin:8px 0}
.gx textarea{box-sizing:border-box;width:100%;min-height:80px}.gx output{display:block;margin:10px 0;white-space:pre-wrap}
.gx .controls{display:flex;flex-wrap:wrap;gap:4px;margin:4px 0}.gx .controls button{min-width:44px;min-height:44px;margin:0;touch-action:manipulation}
.gx .gx-hint{margin:5px 0;color:#475569}.gx .gx-stat{font-variant-numeric:tabular-nums;font-weight:600;margin:6px 0}
.gx .gx-holes{gap:6px;max-width:345px}.gx .gx-holes .tile{height:clamp(50px,17vw,78px);background:#f1eee8;color:#26323c;touch-action:manipulation;font-size:27px}
.gx .gx-holes .gx-mole{background:#d1fae5;border-color:#047857}.gx .gx-holes .gx-bomb{background:#fee2e2;border-color:#be123c}
.gx .gx-hold{touch-action:none;user-select:none}.gx progress{width:min(100%,345px);height:10px;accent-color:#2563eb;display:block;margin:6px 0}
</style>`;
function mount(id,root){
 if(!known.has(id)) throw Error('未知工具：'+id);
 const panel=document.createElement('div');panel.className='gx';root.replaceChildren(panel);
 const title=rows.find(row=>row[0]===id)[1];
 panel.innerHTML=css+`<h3>${title}</h3><div data-game></div><output role="status" data-out></output>`;
 const game=panel.querySelector('[data-game]'),output=panel.querySelector('[data-out]');
 const timers=new Set(),listeners=[];let disposed=false;
 const every=(fn,ms)=>{const h=setInterval(()=>{if(!disposed)fn()},ms);timers.add(['interval',h]);return h};
 const later=(fn,ms)=>{const h=setTimeout(()=>{timers.delete(record);if(!disposed)fn()},ms),record=['timeout',h];timers.add(record);return h};
 const cancel=h=>{for(const record of timers)if(record[1]===h){record[0]==='interval'?clearInterval(h):clearTimeout(h);timers.delete(record)}};
 const listen=(target,type,handler)=>{target.addEventListener(type,handler);listeners.push([target,type,handler])};
 const say=text=>{output.textContent=text};
 const random=n=>Math.floor(Math.random()*n);
 const shuffle=values=>{for(let i=values.length-1;i>0;i--){let j=random(i+1);[values[i],values[j]]=[values[j],values[i]]}return values};
 const button=(text,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=fn;return b};
 const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;game.append(c);return [c,c.getContext('2d')]};
 const controls=(...buttons)=>{const bar=document.createElement('div');bar.className='controls';bar.append(...buttons);game.append(bar);return bar};
 const text=(name,value)=>{const item=document.createElement('p');item.className=name;item.textContent=value;game.prepend(item);return item};
 const hint=value=>text('gx-hint',value);
 const stats=()=>text('gx-stat','');
 const clamp=(n,low,high)=>Math.max(low,Math.min(high,n));
 const keyAllowed=e=>!e.defaultPrevented&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.target?.isContentEditable&&!['INPUT','TEXTAREA','SELECT'].includes(e.target?.tagName)&&!((e.key===' '||e.code==='Space')&&['BUTTON','A'].includes(e.target?.tagName));
 const keyActions=(actions,once=[])=>listen(window,'keydown',e=>{
  const key=e.key?.toLowerCase();if(!keyAllowed(e)||!Object.hasOwn(actions,key))return;
  e.preventDefault();if(!e.repeat||!once.includes(key))actions[key]();
 });
 const boardLabel=(c,name)=>{c.tabIndex=0;c.setAttribute('aria-label',name)};
 const fill=(x,color,left,top,w,h)=>{x.fillStyle=color;x.fillRect(left,top,w,h)};
 function bestScore(){
  let best=0;const key='gx-best:'+id;
  try{const persisted=Number(window.localStorage?.getItem(key));if(Number.isSafeInteger(persisted)&&persisted>0)best=persisted}catch{}
  return value=>{if(value>best){best=value;try{window.localStorage?.setItem(key,String(best))}catch{}}return best};
 }
 if(id==='gx-coin'){
  let heads=0,tails=0,last='';game.append(button('抛硬币',()=>{last=Math.random()<.5?'正面':'反面';last==='正面'?heads++:tails++;say(`${last}！正面 ${heads} 次，反面 ${tails} 次（共 ${heads+tails} 次）`)}),button('清零',()=>{heads=tails=0;last='';say('正面 0 次，反面 0 次')}));say('正面 0 次，反面 0 次');
 }else if(id==='gx-muyu'){
  let count=0;game.append(button('敲木鱼 🪵',()=>say(`功德 +1，累计 ${++count} 次`)),button('清零',()=>{count=0;say('累计 0 次')}));say('累计 0 次');
 }else if(id==='gx-ttt'){
  let board=Array(9).fill(''),done=false;const grid=document.createElement('div');grid.className='board';grid.style.gridTemplateColumns='repeat(3,1fr)';game.append(button('重新开始',reset),grid);
  function winner(b){const lines=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];for(const line of lines)if(b[line[0]]&&line.every(i=>b[i]===b[line[0]]))return b[line[0]];return b.every(Boolean)?'平局':''}
  function score(b,turn,depth){const result=winner(b);if(result)return result==='○'?10-depth:result==='×'?depth-10:0;let best=turn==='○'?-Infinity:Infinity;for(let i=0;i<9;i++)if(!b[i]){b[i]=turn;let value=score(b,turn==='○'?'×':'○',depth+1);b[i]='';best=turn==='○'?Math.max(best,value):Math.min(best,value)}return best}
  function finish(){const w=winner(board);if(w){done=true;say(w==='平局'?'平局！':w==='×'?'你赢了！':'电脑赢了！');return true}return false}
  function paint(){grid.replaceChildren();board.forEach((value,i)=>{const tile=button(value||'　',()=>{if(done||board[i])return;board[i]='×';if(!finish()){let best=-Infinity,move=-1;for(let j=0;j<9;j++)if(!board[j]){board[j]='○';const v=score(board,'×',0);board[j]='';if(v>best){best=v;move=j}}if(move>=0)board[move]='○';finish()}paint()});tile.className='tile';tile.disabled=done||!!value;tile.setAttribute('aria-label',`第${i+1}格${value||'空'}`);grid.append(tile)})}
  function reset(){board=Array(9).fill('');done=false;say('你执 ×，电脑执 ○');paint()}reset();
 }else if(id==='gx-wheel'){
  const box=document.createElement('textarea');box.value='吃火锅\n看电影\n去散步\n读一本书';box.setAttribute('aria-label','转盘选项，每行一项');const [c,x]=canvas(320,320);game.prepend(box);let spin=null,angle=0;
  function options(){return [...new Set(box.value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean))].slice(0,24)}
  function draw(items){x.clearRect(0,0,320,320);const n=items.length;if(!n)return;items.forEach((text,i)=>{const a=angle+i*2*Math.PI/n,b=a+2*Math.PI/n;x.beginPath();x.moveTo(160,160);x.arc(160,160,132,a,b);x.closePath();x.fillStyle=`hsl(${i*360/n} 75% 77%)`;x.fill();x.save();x.translate(160,160);x.rotate((a+b)/2);x.fillStyle='#142435';x.font='13px sans-serif';x.fillText(text.slice(0,10),45,5);x.restore()});x.fillStyle='#b42318';x.beginPath();x.moveTo(160,20);x.lineTo(150,4);x.lineTo(170,4);x.closePath();x.fill()}
  const go=button('转动',()=>{const items=options();if(items.length<2){say('至少输入两个不同选项。');return}if(spin)return;go.disabled=true;let frames=0,velocity=.32+Math.random()*.15;spin=every(()=>{angle+=velocity;velocity*=.97;draw(items);if(++frames>=100){cancel(spin);spin=null;go.disabled=false;const index=((Math.floor(((Math.PI*1.5-angle)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)/(Math.PI*2/items.length)))%items.length);say(`结果：${items[index]}`)}},20)});game.append(go);box.oninput=()=>{if(!spin)draw(options())};draw(options());say('每行输入一个选项，点击转动。');
  }else if(id==='gx-whack'){
   const board=document.createElement('div');board.className='board gx-holes';board.style.gridTemplateColumns='repeat(3,1fr)';
   const hud=stats(),best=bestScore(),countdown=document.createElement('progress');countdown.max=60;countdown.value=60;countdown.setAttribute('aria-label','剩余秒数');
   hint('点地鼠得分，炸弹扣 2 分。连续命中可加分；也可用数字键 1–9。');
   const go=button('开始 60 秒',start);controls(go);game.append(countdown,board);
   let target=-1,previous=-1,bomb=false,score=0,combo=0,end=0,clock,spawn,playing=false;
   const tiles=Array.from({length:9},(_,i)=>button('',()=>hit(i)));board.append(...tiles);
   function paint(){tiles.forEach((tile,i)=>{const kind=i===target?(bomb?'炸弹':'地鼠'):'空';tile.textContent=i===target?(bomb?'💣':'🐹'):'·';tile.className='tile'+(i===target?(bomb?' gx-bomb':' gx-mole'):'');tile.setAttribute('aria-label',`第 ${i+1} 个洞：${kind}`)})}
   function update(left){countdown.value=left;hud.textContent=`得分 ${score} · 连击 ${combo} · 纪录 ${best(score)} · 剩余 ${left} 秒`}
   function finish(){playing=false;target=-1;go.textContent='再来 60 秒';cancel(spawn);cancel(clock);paint();update(0);say(`时间到！最终得分 ${score} · 纪录 ${best(score)}`)}
   function next(){
    if(Date.now()>=end){finish();return}
    if(target!==-1&&!bomb)combo=0;
    const draw=random(previous<0?9:8);target=previous>=0&&draw>=previous?draw+1:draw;previous=target;
    bomb=Math.random()<.2;paint();update(Math.ceil((end-Date.now())/1000));
    spawn=later(next,Math.max(430,850-Math.floor((60000-(end-Date.now()))/1000)*7));
   }
   function hit(i){
    if(!playing)return;if(Date.now()>=end){finish();return}if(i!==target)return;
    if(bomb){score=Math.max(0,score-2);combo=0;say('敲到炸弹！连击中断。')}
    else{const earned=1+Math.min(3,Math.floor(++combo/3));score+=earned;say(`命中！+${earned}`)}
    target=-1;paint();update(Math.ceil((end-Date.now())/1000));
   }
   function start(){cancel(clock);cancel(spawn);score=combo=0;target=previous=-1;playing=true;end=Date.now()+60000;go.textContent='重新开始';say('开始！');next();clock=every(()=>{const left=Math.ceil((end-Date.now())/1000);if(left<=0)finish();else update(left)},200)}
   keyActions(Object.fromEntries(tiles.map((_,i)=>[String(i+1),()=>hit(i)])),tiles.map((_,i)=>String(i+1)));paint();update(60);say('点击开始，避开炸弹。');
  }else if(id==='gx-tetris'){
   const shapes=[[[1,1,1,1]],[[1,1],[1,1]],[[0,1,0],[1,1,1]],[[1,0,0],[1,1,1]],[[0,0,1],[1,1,1]],[[1,1,0],[0,1,1]],[[0,1,1],[1,1,0]]];
   const colors=['#22d3ee','#facc15','#c084fc','#60a5fa','#fb923c','#f87171','#4ade80'];
   const [c,x]=canvas(300,400),hud=stats(),best=bestScore(),width=10,height=20;
   hint('方向键移动/旋转，空格落底，C 暂存，P 暂停；也可点击下方按钮。');boardLabel(c,'俄罗斯方块棋盘');
   let field,bag,queue,piece,px,py,timer,points,cleared,level,state,held,canHold;
   const row=()=>Array(width).fill(null);
   function pull(){if(!bag.length)bag=shuffle(shapes.map((_,i)=>i));return bag.pop()}
   function hit(shape,dx=0,dy=0){return shape.some((line,y)=>line.some((v,col)=>v&&(px+col+dx<0||px+col+dx>=width||py+y+dy>=height||(py+y+dy>=0&&field[py+y+dy][px+col+dx]))))}
   function blocks(shape,fn){shape.forEach((line,y)=>line.forEach((v,col)=>{if(v)fn(col,y)}))}
   function cell(col,y,color){fill(x,color,col*20+1,y*20+1,18,18)}
   function preview(kind,y){if(kind!==null)blocks(shapes[kind],(col,line)=>fill(x,colors[kind],214+col*16,y+line*16,14,14))}
   function draw(){
    fill(x,'#0f2033',0,0,300,400);fill(x,'#1e3248',201,0,99,400);
    for(let y=0;y<height;y++)for(let col=0;col<width;col++)cell(col,y,field[y][col]||'#182d42');
    if(piece&&state!=='over'){let fall=0;while(!hit(piece.shape,0,fall+1))fall++;if(fall)blocks(piece.shape,(col,y)=>cell(px+col,py+y+fall,'#43617a'));blocks(piece.shape,(col,y)=>{if(py+y>=0)cell(px+col,py+y,colors[piece.kind])})}
    x.font='14px sans-serif';x.fillStyle='#e2e8f0';x.fillText('下一块',214,28);x.fillText('暂存',214,126);preview(queue,45);preview(held,143);
   }
   function update(){hud.textContent=`得分 ${points} · 消行 ${cleared} · 等级 ${level} · 纪录 ${best(points)}`;pause.textContent=state==='paused'?'继续':'暂停';pause.disabled=state==='over';hold.disabled=state!=='playing'||!canHold}
   function finish(){state='over';cancel(timer);update();draw();say(`游戏结束，得分 ${points}。点击新局重试。`)}
   function spawn(kind){
    if(kind===undefined){kind=queue;queue=pull()}
    piece={kind,shape:shapes[kind].map(line=>line.slice())};px=Math.floor((width-piece.shape[0].length)/2);py=0;
    if(hit(piece.shape))finish();
   }
   function schedule(){cancel(timer);timer=every(()=>drop(false),Math.max(95,720-(level-1)*65))}
   function lock(){
    let above=false;blocks(piece.shape,(col,y)=>{if(py+y<0)above=true;else field[py+y][px+col]=colors[piece.kind]});if(above){finish();return}
    const remaining=field.filter(line=>!line.every(Boolean)),lines=height-remaining.length;
    if(lines){field=Array.from({length:lines},row).concat(remaining);points+=[0,100,300,500,800][lines]*level;cleared+=lines;const nextLevel=1+Math.floor(cleared/5);if(nextLevel!==level){level=nextLevel;schedule()}say(`消除 ${lines} 行！`)}
    canHold=true;spawn();update();draw();
   }
   function drop(soft){if(state!=='playing')return;if(hit(piece.shape,0,1)){lock();return}py++;if(soft){points++;update()}draw()}
   function hard(){if(state!=='playing')return;while(!hit(piece.shape,0,1)){py++;points+=2}lock()}
   function shift(dx){if(state==='playing'&&!hit(piece.shape,dx)){px+=dx;draw()}}
   function rotate(){if(state!=='playing'||piece.kind===1)return;const rotated=piece.shape[0].map((_,i)=>piece.shape.map(line=>line[i]).reverse());for(const [dx,dy] of [[0,0],[-1,0],[1,0],[-2,0],[2,0],[0,-1],[-1,-1],[1,-1],[-2,-1],[2,-1],[0,-2]])if(!hit(rotated,dx,dy)){px+=dx;py+=dy;piece.shape=rotated;draw();break}}
   function store(){if(state!=='playing'||!canHold)return;const prior=held;held=piece.kind;canHold=false;spawn(prior??undefined);update();draw()}
   function toggle(){if(state==='over')return;if(state==='paused'){state='playing';schedule();say('已继续。')}else{state='paused';cancel(timer);say('已暂停。')}update()}
   function reset(){cancel(timer);field=Array.from({length:height},row);bag=[];queue=pull();points=cleared=0;level=1;held=null;canHold=true;state='playing';spawn();update();draw();schedule();say('新局开始。')}
   const pause=button('暂停',toggle),hold=button('暂存',store),left=()=>shift(-1),right=()=>shift(1),down=()=>drop(true);
   const leftButton=button('←',left),rightButton=button('→',right),downButton=button('↓',down);
   leftButton.setAttribute('aria-label','向左移动');rightButton.setAttribute('aria-label','向右移动');downButton.setAttribute('aria-label','加速下落');
   controls(leftButton,button('旋转',rotate),rightButton,downButton,button('落底',hard),hold,pause,button('新局',reset));
   keyActions({arrowleft:left,a:left,arrowright:right,d:right,arrowdown:down,s:down,arrowup:rotate,w:rotate,' ':hard,c:store,p:toggle},['arrowup','w',' ','c','p']);reset();
  }else if(id==='gx-tower'){
   const [c,x]=canvas(320,400),hud=stats(),best=bestScore();let layers,width,pos,direction,run,tick,streak,cut,offset;
   hint('点画面、“落下”或按空格。只保留重合部分；连续 3 次精准落下可拓宽横条。');boardLabel(c,'叠叠高，按空格落下');
   const color=n=>`hsl(${(n*37+191)%360} 70% 57%)`;
   function draw(){
    fill(x,'#eff6ff',0,0,320,400);for(let y=16;y<400;y+=24)fill(x,'#dbeafe',0,y,320,1);
    const top=layers.length-1,from=Math.max(0,top-16);
    for(let i=from;i<=top;i++){const layer=layers[i],y=378-i*22+offset;fill(x,color(i),layer.x,y,layer.w,21);fill(x,'#ffffff55',layer.x,y,layer.w,3)}
    const y=378-(top+1)*22+offset;
    if(run)fill(x,color(top+1),pos,y,width,21);
    if(cut)fill(x,'#f9731699',cut.x,y+22+cut.fall,cut.w,Math.max(0,20-cut.fall/5));
   }
   function update(){hud.textContent=`层数 ${layers.length-1} · 精准连击 ${streak} · 纪录 ${best(layers.length-1)}`;fall.disabled=!run}
   function step(){
    if(run){const speed=Math.min(11,3+(layers.length-1)*.3),max=320-width;pos+=direction*speed;if(pos<0){pos=-pos;direction=1}else if(pos>max){pos=max-(pos-max);direction=-1}}
    offset+=(Math.max(0,layers.length-13)*22-offset)*.25;
    if(cut){cut.speed+=.55;cut.fall+=cut.speed;if(cut.fall>100)cut=null}
    if(!run&&!cut)cancel(tick);draw();
   }
   function reset(){cancel(tick);layers=[{x:100,w:120}];width=120;pos=0;direction=1;run=true;streak=offset=0;cut=null;tick=every(step,16);update();say('对齐下面的横条。');draw()}
   function land(){
    if(!run)return;
    const prev=layers[layers.length-1],left=Math.max(pos,prev.x),right=Math.min(pos+width,prev.x+prev.w),overlap=right-left;
    if(overlap<=0){cut={x:pos,w:width,fall:-22,speed:0};run=false;update();say(`没接住！最终叠高 ${layers.length-1} 层。`);draw();return}
    const perfect=Math.abs(pos-prev.x)<=4;
    let layer;
    if(perfect){streak++;const reward=streak%3===0?Math.min(16,120-prev.w):0;const w=prev.w+reward;layer={x:clamp(prev.x-reward/2,0,320-w),w};say(reward?'连续精准！横条拓宽。':'精准落下！')}
    else{streak=0;layer={x:left,w:overlap};cut={x:pos<left?pos:right,w:width-overlap,fall:0,speed:0};say(`成功叠上！剩余宽度 ${Math.round(overlap/width*100)}%。`)}
    layers.push(layer);width=layer.w;direction=layers.length%2?1:-1;pos=direction>0?0:320-width;update();draw();
   }
   const fall=button('落下 / 空格',land);controls(fall,button('新局',reset));listen(c,'click',land);keyActions({' ':land},[' ']);reset();
  }else if(id==='gx-brick'){
   const [c,x]=canvas(360,420),hud=stats(),best=bestScore(),r=6,paddleY=390;let bricks,ball,paddle,width,state,tick,score,lives,level,pointer=null;
   hint('拖动棋盘或按 ←→ 移动挡板。空格发球，P 暂停；彩色双层砖需击中两次。');boardLabel(c,'彩虹打砖，方向键移动挡板，空格发球');
   function build(){bricks=Array.from({length:40},(_,i)=>({x:7+i%8*44,y:28+Math.floor(i/8)*21,row:Math.floor(i/8),hp:level>1&&(i+level)%3===0?2:1}));width=Math.max(52,76-(level-1)*6);paddle=180-width/2}
   function serve(){ball={x:paddle+width/2,y:paddleY-r-2,vx:2.2,vy:-4.5};state='ready'}
   function reset(){cancel(tick);score=0;lives=3;level=1;pointer=null;build();serve();update();say('准备发球。');draw()}
   function update(){hud.textContent=`关卡 ${level} · 得分 ${score} · 剩余 ${lives} 条命 · 纪录 ${best(score)}`;go.textContent=state==='paused'?'继续':state==='playing'?'暂停':state==='over'?'已结束':'发球';go.disabled=state==='over'}
   function draw(){
    fill(x,'#102234',0,0,360,420);fill(x,'#1f3650',0,407,360,1);
    for(const b of bricks)if(b.hp){fill(x,`hsl(${b.row*55+12} 78% ${b.hp===2?42:65}%)`,b.x,b.y,40,16);if(b.hp===2)fill(x,'#fff',b.x+16,b.y+7,8,2)}
    fill(x,'#e2e8f0',paddle,paddleY,width,10);fill(x,'#7dd3fc',paddle+width*.3,paddleY,width*.4,3);
    x.beginPath();x.arc(ball.x,ball.y,r,0,Math.PI*2);x.fillStyle='#fff';x.fill();
   }
   function move(center){paddle=clamp(center-width/2,0,360-width);if(state==='ready')ball.x=paddle+width/2;draw()}
   function pause(){if(state==='playing'){state='paused';cancel(tick);say('已暂停。');update()}else if(state==='paused')start()}
   function start(){if(state==='over'||state==='playing')return;state='playing';cancel(tick);tick=every(step,16);say('游戏进行中。');update()}
   function step(){
    for(let micro=0;micro<3;micro++){
     const ox=ball.x,oy=ball.y;
     ball.x+=ball.vx/3;ball.y+=ball.vy/3;
     if(ball.x<r||ball.x>360-r){ball.x=clamp(ball.x,r,360-r);ball.vx*=-1}
     if(ball.y<r){ball.y=r;ball.vy=Math.abs(ball.vy)}
     if(ball.vy>0&&oy+r<=paddleY&&ball.y+r>=paddleY&&ball.x+r>=paddle&&ball.x-r<=paddle+width){
      ball.y=paddleY-r;const angle=clamp((ball.x-paddle-width/2)/(width/2),-1,1)*1.05,speed=Math.min(9,Math.hypot(ball.vx,ball.vy)+.25);ball.vx=Math.sin(angle)*speed;ball.vy=-Math.cos(angle)*speed;
     }
     if(ball.y-r>420){
      lives--;cancel(tick);if(lives){serve();say('掉球！点击发球或按空格继续。')}else{state='over';say(`游戏结束，得分 ${score}。`)}update();break;
     }
     for(const b of bricks)if(b.hp&&ball.x+r>b.x&&ball.x-r<b.x+40&&ball.y+r>b.y&&ball.y-r<b.y+16){
      if(ox+r<=b.x||ox-r>=b.x+40){ball.x=ox;ball.vx*=-1}else{ball.y=oy;ball.vy*=-1}
      b.hp--;score+=b.hp?5:10;update();
      if(bricks.every(item=>!item.hp)){score+=100;level++;cancel(tick);build();serve();update();say(`清除全部砖块！第 ${level} 关等你发球。`)}
      break;
     }
     if(state!=='playing')break;
    }
    draw();
   }
   const left=()=>move(paddle+width/2-22),right=()=>move(paddle+width/2+22),go=button('发球',()=>state==='playing'?pause():start());
   const leftButton=button('←',left),rightButton=button('→',right);leftButton.setAttribute('aria-label','挡板左移');rightButton.setAttribute('aria-label','挡板右移');
   controls(go,leftButton,rightButton,button('新局',reset));
   function point(e){const bounds=c.getBoundingClientRect();if(bounds.width>0)move((e.clientX-bounds.left)*360/bounds.width)}
   listen(c,'pointerdown',e=>{if(pointer!==null||e.button>0)return;pointer=e.pointerId;point(e);c.setPointerCapture?.(pointer)});
   listen(c,'pointermove',e=>{if(e.pointerId===pointer||(pointer===null&&e.pointerType==='mouse'))point(e)});
   for(const type of ['pointerup','pointercancel','lostpointercapture'])listen(c,type,e=>{if(e.pointerId===pointer)pointer=null});
   keyActions({arrowleft:left,arrowright:right,a:left,d:right,' ':start,p:pause},[' ','p']);reset();
  }else if(id==='gx-jump'){
   const [c,x]=canvas(360,260),hud=stats(),best=bestScore(),meter=document.createElement('progress'),maxCharge=1100;
   let position,y,base,target,camera,charge,started,tick,points,streak,state,owner;
   meter.max=maxCharge;meter.value=0;meter.setAttribute('aria-label','蓄力进度');
   hint('按住画面、蓄力键或空格，松开跳跃。蓝点是预估落点；落在平台中心可获得精准连击。');boardLabel(c,'蓄力跳跳，按住空格蓄力，松开跳跃');
   const distance=()=>25+charge/maxCharge*285;
   function paint(){
    fill(x,'#eaf4ff',0,0,360,260);fill(x,'#dbeafe',0,223,360,37);
    for(const [platform,color] of [[base,'#475569'],[target,'#047857']]){fill(x,color,platform.left-camera,200,platform.width,20);fill(x,'#ffffff55',platform.left-camera,200,platform.width,3)}
    fill(x,'#bbf7d0',target.left+target.width/2-camera-5,200,10,3);
    if(state==='charging'){x.beginPath();x.arc(position+distance()-camera,196,4,0,2*Math.PI);x.fillStyle='#2563eb';x.fill()}
    x.beginPath();x.arc(position-camera,y,11,0,2*Math.PI);x.fillStyle='#ea580c';x.fill();meter.value=charge;
   }
   function update(){hud.textContent=`成功 ${points} 跳 · 精准连击 ${streak} · 纪录 ${best(points)}`;hold.disabled=state==='over'||state==='flying';hold.textContent=state==='charging'?'松开跳跃':'按住蓄力'}
   function reset(){cancel(tick);position=65;y=189;base={left:20,width:95};target={left:184,width:77};camera=charge=points=streak=0;state='ready';owner=null;update();say('对准绿色平台。');paint()}
   function down(source){if(state!=='ready')return false;state='charging';owner=source;charge=0;started=Date.now();tick=every(()=>{charge=clamp(Date.now()-started,0,maxCharge);paint()},16);update();paint();return true}
   function abort(source){if(state!=='charging'||(source!==undefined&&owner!==source))return;state='ready';owner=null;cancel(tick);charge=0;update();paint()}
   function up(source){
    if(state!=='charging'||owner!==source)return;
    cancel(tick);state='flying';owner=null;charge=clamp(Date.now()-started,0,maxCharge);
    const from=position,to=from+distance(),flight=clamp(320+(to-from)*.75,340,550),begin=Date.now();charge=0;update();
    tick=every(()=>{
     const ratio=clamp((Date.now()-begin)/flight,0,1);position=from+(to-from)*ratio;y=189-77*Math.sin(Math.PI*ratio);
     if(ratio===1){
      cancel(tick);
      if(to>=target.left+6&&to<=target.left+target.width-6){
       points++;const perfect=Math.abs(to-target.left-target.width/2)<=8;streak=perfect?streak+1:0;base=target;
       target={left:base.left+base.width+49+random(65),width:Math.max(39,77-points*3)};camera=base.left-20;state='ready';say(perfect?'精准落地！':'落地成功！');
      }else{state='over';y=231;say(`未落在平台上，最终跳跃 ${points} 次。点击新局重试。`)}
      update();
     }
     paint();
    },16);
   }
   // Native keyboard/pointer input tracks the initiating device. A synthetic button activation
   // (including screen-reader activation) toggles charge without requiring a hold gesture.
   const hold=button('按住蓄力',e=>{if(e?.detail>0)return;if(state==='charging')up('activate');else down('activate')});hold.className='gx-hold';
   controls(hold,button('新局',reset));game.append(meter);
   for(const targetElement of [hold,c]){
    listen(targetElement,'pointerdown',e=>{if(e.button>0||!down(e.pointerId))return;e.preventDefault();targetElement.setPointerCapture?.(e.pointerId)});
    listen(targetElement,'pointerup',e=>{if(owner===e.pointerId){e.preventDefault();up(e.pointerId)}});
    for(const type of ['pointercancel','lostpointercapture'])listen(targetElement,type,e=>abort(e.pointerId));
    listen(targetElement,'contextmenu',e=>e.preventDefault());
   }
   const jumpKey=e=>e.code==='Space'||e.key===' ';
   listen(window,'keydown',e=>{if(!jumpKey(e)||(!keyAllowed(e)&&e.target!==hold)||e.ctrlKey||e.altKey||e.metaKey)return;e.preventDefault();if(!e.repeat)down('space')});
   listen(window,'keyup',e=>{if(jumpKey(e)&&owner==='space'){e.preventDefault();up('space')}});
   listen(window,'blur',()=>abort());reset();
 }
 return ()=>{if(disposed)return;disposed=true;for(const [kind,h] of timers)kind==='interval'?clearInterval(h):clearTimeout(h);timers.clear();for(const [target,type,handler] of listeners)target.removeEventListener(type,handler);panel.remove()};
}
window.newGamesExtraTool=mount;
})();
