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
const css = `<style>.gx{font:14px system-ui,sans-serif;max-width:560px;color:#26323c}.gx button{cursor:pointer;border:1px solid #bbc8d5;border-radius:7px;background:#f1f5f9;color:#182b3b;padding:8px 12px;margin:3px}.gx button:disabled{cursor:default;opacity:.6}.gx .board{display:grid;gap:3px;margin:10px 0;max-width:400px}.gx .tile{min-width:0;height:38px;padding:0;margin:0;font-size:19px}.gx canvas{max-width:100%;border:1px solid #cbd5e1;background:#f8fafc;touch-action:none}.gx textarea{box-sizing:border-box;width:100%;min-height:80px}.gx output{display:block;margin:10px 0;white-space:pre-wrap}.gx .controls{display:flex;flex-wrap:wrap;gap:4px}</style>`;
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
  const board=document.createElement('div');board.className='board';board.style.gridTemplateColumns='repeat(3,1fr)';game.append(button('开始 60 秒',start),board);let target=-1,bomb=false,score=0,end=0,clock=null,spawn=null,playing=false;
  function paint(){board.replaceChildren();for(let i=0;i<9;i++){const tile=button(i===target?(bomb?'💣':'🐹'):'·',()=>{if(!playing||i!==target)return;score+=bomb?-2:1;target=-1;paint();say(`得分 ${score} · 剩余 ${Math.max(0,Math.ceil((end-Date.now())/1000))} 秒`)});tile.className='tile';tile.setAttribute('aria-label',`第${i+1}个洞${i===target?(bomb?'炸弹':'地鼠'):'空'}`);board.append(tile)}}
  function start(){cancel(clock);cancel(spawn);score=0;target=-1;playing=true;end=Date.now()+60000;function next(){target=random(9);bomb=Math.random()<.2;paint()}next();spawn=every(next,700);clock=every(()=>{const left=Math.max(0,Math.ceil((end-Date.now())/1000));say(`得分 ${score} · 剩余 ${left} 秒`);if(!left){playing=false;target=-1;cancel(spawn);cancel(clock);paint();say(`时间到！最终得分 ${score}`)}},200);say('得分 0 · 剩余 60 秒')};paint();say('点击开始，避开炸弹。');
 }else if(id==='gx-tetris'){
  const shapes=[[[1,1,1,1]],[[1,1],[1,1]],[[0,1,0],[1,1,1]],[[1,0,0],[1,1,1]],[[0,0,1],[1,1,1]],[[1,1,0],[0,1,1]],[[0,1,1],[1,1,0]]];
  const colors=['#06b6d4','#eab308','#a855f7','#3b82f6','#f97316','#ef4444','#22c55e'];const [c,x]=canvas(240,400);let field,piece,px,py,timer,points,ended;
  function hit(shape,dx=0,dy=0){return shape.some((row,y)=>row.some((v,col)=>v&&(px+col+dx<0||px+col+dx>=12||py+y+dy>=20||(py+y+dy>=0&&field[py+y+dy][px+col+dx]))))}
  function draw(){x.fillStyle='#152537';x.fillRect(0,0,240,400);for(let y=0;y<20;y++)for(let col=0;col<12;col++)if(field[y][col])cell(col,y,field[y][col]);if(piece)piece.shape.forEach((row,y)=>row.forEach((v,col)=>{if(v&&py+y>=0)cell(px+col,py+y,colors[piece.kind])}))}
  function cell(col,y,color){x.fillStyle=color;x.fillRect(col*20+1,y*20+1,18,18)}
  function spawn(){piece={kind:random(7)};piece.shape=shapes[piece.kind].map(row=>row.slice());px=Math.floor((12-piece.shape[0].length)/2);py=0;if(hit(piece.shape)){ended=true;cancel(timer);say(`游戏结束，得分 ${points}`)}draw()}
  function drop(){if(ended)return;if(!hit(piece.shape,0,1)){py++;draw();return}piece.shape.forEach((row,y)=>row.forEach((v,col)=>{if(v)field[py+y][px+col]=colors[piece.kind]}));let lines=0;for(let y=19;y>=0;y--)if(field[y].every(Boolean)){field.splice(y,1);field.unshift(Array(12).fill(null));y++;lines++}points+=[0,100,300,500,800][lines];say(`得分 ${points} · ←→移动 ↑旋转 ↓加速 空格落底`);spawn();if(lines){cancel(timer);timer=every(drop,Math.max(130,650-Math.floor(points/500)*45))}}
  function move(key){if(ended)return;if(key==='ArrowLeft'||key==='a'){if(!hit(piece.shape,-1,0))px--}else if(key==='ArrowRight'||key==='d'){if(!hit(piece.shape,1,0))px++}else if(key==='ArrowDown'||key==='s')drop();else if(key==='ArrowUp'||key==='w'){const rotated=piece.shape[0].map((_,i)=>piece.shape.map(row=>row[i]).reverse());if(!hit(rotated))piece.shape=rotated}else if(key===' '){while(!hit(piece.shape,0,1))py++;drop()}draw()}
  function reset(){cancel(timer);field=Array.from({length:20},()=>Array(12).fill(null));points=0;ended=false;spawn();say('得分 0 · ←→移动 ↑旋转 ↓加速 空格落底');timer=every(drop,650)}
  game.prepend(button('新局',reset));const controls=document.createElement('div');controls.className='controls';[['←','ArrowLeft'],['旋转','ArrowUp'],['→','ArrowRight'],['↓','ArrowDown'],['落底',' ']].forEach(([label,key])=>controls.append(button(label,()=>move(key))));game.append(controls);listen(window,'keydown',e=>{if(['INPUT','TEXTAREA','SELECT'].includes(e.target?.tagName))return;if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' ','a','s','d','w'].includes(e.key)){e.preventDefault();move(e.key)}});reset();
 }else if(id==='gx-tower'){
  const [c,x]=canvas(320,400);let layers,width,pos,direction,run,tick;
  function draw(){x.clearRect(0,0,320,400);x.fillStyle='#f1f5f9';x.fillRect(0,0,320,400);const visible=layers.slice(-15);visible.forEach((layer,i)=>{x.fillStyle=`hsl(${(i*38+195)%360} 65% 58%)`;x.fillRect(layer.x,380-i*20,layer.w-1,19)});if(run){x.fillStyle='#f97316';x.fillRect(pos,380-visible.length*20,width,19)}}
  function reset(){cancel(tick);layers=[{x:100,w:120}];width=120;pos=0;direction=3;run=true;tick=every(()=>{pos+=direction;if(pos<=0||pos+width>=320)direction*=-1;draw()},20);say('点击“落下”让移动横条与下方重合');draw()}
  function land(){if(!run)return;const prev=layers[layers.length-1],left=Math.max(pos,prev.x),right=Math.min(pos+width,prev.x+prev.w),overlap=right-left;if(overlap<=0){run=false;cancel(tick);say(`没接住！最终叠高 ${layers.length-1} 层`);draw();return}const perfect=Math.abs(pos-prev.x)<5&&Math.abs(width-prev.w)<5;layers.push({x:perfect?prev.x:left,w:perfect?prev.w:overlap});width=layers[layers.length-1].w;pos=direction>0?0:320-width;direction*= -1;say(`${perfect?'精准落下！':'成功叠上！'} 当前 ${layers.length-1} 层`);draw()}
  game.prepend(button('新局',reset),button('落下 / 空格',land));listen(window,'keydown',e=>{if(e.key===' '&&!['INPUT','TEXTAREA','SELECT'].includes(e.target?.tagName)){e.preventDefault();land()}});reset();
 }else if(id==='gx-brick'){
  const [c,x]=canvas(360,420);let bricks,ball,paddle,active,tick,score,lives;
  function reset(){cancel(tick);bricks=Array.from({length:5},()=>Array(8).fill(true));ball={x:180,y:340,vx:2.6,vy:-3.5};paddle=145;score=0;lives=3;active=false;say('移动鼠标或使用 ←→ 控制挡板，点击开始');draw()}
  function draw(){x.fillStyle='#102234';x.fillRect(0,0,360,420);for(let row=0;row<5;row++)for(let col=0;col<8;col++)if(bricks[row][col]){x.fillStyle=`hsl(${row*55} 80% 60%)`;x.fillRect(7+col*44,26+row*21,40,16)}x.fillStyle='#e2e8f0';x.fillRect(paddle,390,70,10);x.beginPath();x.arc(ball.x,ball.y,6,0,Math.PI*2);x.fillStyle='#fff';x.fill()}
  function step(){ball.x+=ball.vx;ball.y+=ball.vy;if(ball.x<6||ball.x>354)ball.vx*=-1;if(ball.y<6)ball.vy=Math.abs(ball.vy);if(ball.vy>0&&ball.y>=384&&ball.y<=400&&ball.x>=paddle&&ball.x<=paddle+70){ball.vy=-Math.abs(ball.vy);ball.vx=(ball.x-(paddle+35))/10||.6}if(ball.y>420){lives--;if(!lives){active=false;cancel(tick);say(`游戏结束，得分 ${score}`)}else{ball={x:paddle+35,y:355,vx:2.6,vy:-3.5};say(`得分 ${score} · 剩余 ${lives} 条命`)}}const col=Math.floor((ball.x-7)/44),row=Math.floor((ball.y-26)/21);if(row>=0&&row<5&&col>=0&&col<8&&bricks[row][col]&&ball.y<26+row*21+19){bricks[row][col]=false;ball.vy*=-1;score+=10;say(`得分 ${score} · 剩余 ${lives} 条命`);if(bricks.every(line=>line.every(v=>!v))){active=false;cancel(tick);say(`全部清除！得分 ${score}`)}}draw()}
  const start=()=>{if(active||lives<=0)return;active=true;tick=every(step,16)};game.prepend(button('开始',start),button('新局',reset));listen(c,'pointermove',e=>{const bounds=c.getBoundingClientRect();paddle=Math.max(0,Math.min(290,(e.clientX-bounds.left)*360/bounds.width-35));draw()});listen(window,'keydown',e=>{if(['INPUT','TEXTAREA','SELECT'].includes(e.target?.tagName))return;if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();paddle=Math.max(0,Math.min(290,paddle+(e.key==='ArrowLeft'?-23:23)));draw()}});reset();
 }else if(id==='gx-jump'){
  const [c,x]=canvas(360,260);let position=60,target=190,charge=0,charging=false,tick=null,points=0,finished=false;
  function paint(){x.fillStyle='#f8fafc';x.fillRect(0,0,360,260);x.fillStyle='#64748b';x.fillRect(20,200,95,20);x.fillStyle='#16a34a';x.fillRect(target,200,76,20);x.fillStyle='#f97316';x.beginPath();x.arc(position,190,12,0,2*Math.PI);x.fill();x.fillStyle='#2563eb';x.fillRect(20,20,Math.min(300,charge*2.4),10)}
  function reset(){cancel(tick);position=60;target=190;charge=0;charging=false;points=0;finished=false;say('按住“蓄力”或空格，松开后跳跃；目标为绿色平台。');paint()}
  function down(){if(finished||charging)return;charge=0;charging=true;tick=every(()=>{charge=Math.min(charge+1,125);paint()},16)}
  function up(){if(!charging)return;charging=false;cancel(tick);tick=null;const landing=position+charge*2.3;if(landing>=target+12&&landing<=target+64){points++;position=60;target=155+random(100);say(`落地成功！已跳 ${points} 次`)}else{position=Math.max(12,Math.min(348,landing));finished=true;say(`未落在平台上，最终跳跃 ${points} 次。点击新局重试。`)}charge=0;paint()}
  const hold=button('按住蓄力，松开跳跃',()=>{});game.prepend(button('新局',reset),hold);listen(hold,'pointerdown',e=>{e.preventDefault();hold.setPointerCapture?.(e.pointerId);down()});listen(hold,'pointerup',up);listen(hold,'pointercancel',()=>{charging=false;cancel(tick);charge=0;paint()});listen(window,'keydown',e=>{if(e.code==='Space'&&!['INPUT','TEXTAREA','SELECT'].includes(e.target?.tagName)){e.preventDefault();down()}});listen(window,'keyup',e=>{if(e.code==='Space'){e.preventDefault();up()}});reset();
 }
 return ()=>{if(disposed)return;disposed=true;for(const [kind,h] of timers)kind==='interval'?clearInterval(h):clearTimeout(h);timers.clear();for(const [target,type,handler] of listeners)target.removeEventListener(type,handler);panel.remove()};
}
window.newGamesExtraTool=mount;
})();
