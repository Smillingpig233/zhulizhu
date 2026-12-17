(() => {
  'use strict';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const make = (tag, attrs = {}, html = '') => { const e = document.createElement(tag); Object.entries(attrs).forEach(([k,v]) => e.setAttribute(k,v)); e.innerHTML = html; return e; };
  const tools = [
    ['avatar','图片生成','头像生成器'],['placeholder','图片生成','占位图生成'],['gradient-image','图片生成','渐变图生成'],['palette-image','图片生成','调色板生成'],['emoji-png','图片生成','Emoji PNG'],['pixel-art','图片生成','像素画'],['paint','图片生成','在线画板'],['aes-gcm','密码安全','AES-GCM 加密解密'],['rsa','密码安全','RSA 密钥工具'],['totp','密码安全','TOTP 验证码'],['password-strength','密码安全','密码规则检查'],['random-key','密码安全','随机密钥生成'],['game-2048','小游戏','2048'],['minesweeper','小游戏','扫雷'],['snake','小游戏','贪吃蛇'],['memory','小游戏','记忆翻牌'],['color-match','趣味娱乐','颜色匹配'],['dice','趣味娱乐','骰子'],['fortune','趣味娱乐','随机签'],['keyboard-test','实用杂项','键盘按键测试'],['contrast-check','实用杂项','颜色对比度检测'],['online-ruler','实用杂项','在线像素尺']
  ];
  const categoryCounts = {'图片生成':13,'密码安全':13,'趣味娱乐':20,'小游戏':9,'实用杂项':13};
  const catalog = tools.map(([id,category,name])=>({id,category,name,implemented:true}));
  // Source category counts are comparison targets, never clickable dummy tools.
  window.newVisualSecurityComparison = {sourceCategoryCounts:categoryCounts, localCatalogCount:128, implementedByCategory:Object.fromEntries(Object.keys(categoryCounts).map(cat=>[cat,tools.filter(t=>t[1]===cat).length]))};
  window.newVisualSecurityCatalog = catalog;

  const bounded = (value, min, max, fallback) => { const n=Number(value); return Number.isFinite(n) && n>=min && n<=max && Number.isInteger(n) ? n : fallback; };
  const style = `<style>.vsec{font:14px system-ui,sans-serif;color:#1f2937;background:#fff;padding:16px;border-radius:12px}.vsec h3{margin:0 0 12px}.vsec label{display:block;margin:8px 0}.vsec input,.vsec textarea,.vsec select{width:100%;box-sizing:border-box;padding:8px;border:1px solid #cbd5e1;border-radius:6px}.vsec button{padding:8px 12px;margin:5px 4px 5px 0;border:0;border-radius:6px;background:#2563eb;color:white;cursor:pointer}.vsec button.secondary{background:#64748b}.vsec canvas{max-width:100%;border:1px solid #cbd5e1;background:#fff}.vsec .grid{display:grid;grid-template-columns:repeat(4,1fr);gap:5px}.vsec .cell{height:48px;font-size:20px;background:#e5e7eb;border:0;border-radius:5px}.vsec output{display:block;margin-top:8px;white-space:pre-wrap}.vsec .good{color:#15803d}.vsec .bad{color:#b91c1c}</style>`;
  const rnd = (n=16) => { const a=new Uint8Array(n); crypto.getRandomValues(a); return [...a].map(x=>x.toString(16).padStart(2,'0')).join(''); };
  const b64 = a => btoa(String.fromCharCode(...new Uint8Array(a))); const unb64 = s => Uint8Array.from(atob(s),c=>c.charCodeAt(0));
  async function derive(pass,salt){return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:120000,hash:'SHA-256'},await crypto.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveKey']),{name:'AES-GCM',length:256},false,['encrypt','decrypt']);}
  function ui(root,title,body){root.innerHTML=style+`<div class="vsec"><h3>${title}</h3>${body}</div>`; return root.querySelector('.vsec');}
  const classicStyle = `<style>
    .vsec .classic-game{max-width:30rem;margin-inline:auto;color:#172033}
    .vsec .classic-game p{margin:0 0 .65rem;line-height:1.55}
    .vsec .classic-controls{display:flex;align-items:end;gap:.5rem;flex-wrap:wrap;margin-bottom:.65rem}
    .vsec .classic-controls label,.vsec .classic-controls button{margin:0}
    .vsec .classic-controls select,.vsec .classic-controls input,.vsec .classic-controls button{min-height:44px}
    .vsec .classic-controls input{width:5rem}
    .vsec .classic-hud{font-weight:650;margin:.25rem 0 .55rem;font-variant-numeric:tabular-nums}
    .vsec .classic-board{max-width:100%;margin-inline:auto}
    .vsec .classic-grid{display:grid;grid-template-columns:repeat(var(--columns,4),minmax(0,1fr));gap:clamp(2px,1vw,6px)}
    :is(#work .vsec,.vsec) .classic-grid .cell{box-sizing:border-box;display:grid;place-items:center;min-width:0;min-height:0;width:100%;height:auto;aspect-ratio:1;margin:0;padding:0;border-radius:clamp(3px,1vw,8px);line-height:1;font-size:clamp(.8rem,4vw,1.35rem);background:#dce6f2;color:#172033;font-weight:700}
    :is(#work .vsec,.vsec) .classic-grid .cell[data-face="open"]{background:#f1f5f9;color:#1e3a8a;box-shadow:inset 0 0 0 1px #d7e1ef}
    :is(#work .vsec,.vsec) .classic-grid .cell[data-face="flag"]{background:#ffedb5;color:#713f12}
    :is(#work .vsec,.vsec) .classic-grid .cell[data-face="mine"]{background:#fee2e2;color:#991b1b}
    :is(#work .vsec,.vsec) .classic-grid .cell[data-face="matched"]{background:#d1fae5;color:#14532d}
    :is(#work .vsec,.vsec) .classic-game .classic-grid .cell[data-face="covered"]{background:#dce6f2}
    .vsec .classic-grid .classic-tile[data-tile]{background:#dbeafe;color:#1e3a8a}
    .vsec .classic-grid .classic-tile[data-level="2"]{background:#bfdbfe;color:#1e3a8a}
    .vsec .classic-grid .classic-tile[data-level="3"]{background:#c4b5fd;color:#312e81}
    .vsec .classic-grid .classic-tile[data-level="4"]{background:#4338ca;color:#fff}
    .vsec .classic-grid .classic-tile[data-level="5"]{background:#581c87;color:#fff}
    .vsec .classic-grid .classic-tile[data-level="6"]{background:#9a3412;color:#fff}
    .vsec .classic-2048,.vsec .classic-memory{width:min(100%,22rem)}
    .vsec .classic-mines{width:min(100%,24rem)}
    .vsec .classic-snake{display:block;width:min(100%,20rem);height:auto;box-sizing:border-box;border-radius:8px}
    .vsec .classic-swipe{touch-action:none;user-select:none}
    .vsec .classic-grid button,.vsec .classic-pad button,.vsec .classic-controls button{touch-action:manipulation}
    .vsec .classic-pad{display:grid;grid-template-columns:repeat(3,minmax(44px,3.4rem));gap:4px;justify-content:center;margin-top:.65rem}
    .vsec .classic-pad button{min-height:44px;margin:0;padding:0;font-size:1.2rem}
    .vsec .classic-pad [data-dir="up"]{grid-column:2}.vsec .classic-pad [data-dir="left"]{grid-column:1;grid-row:2}
    .vsec .classic-pad [data-dir="down"]{grid-column:2;grid-row:2}.vsec .classic-pad [data-dir="right"]{grid-column:3;grid-row:2}
    .vsec .classic-game button:disabled{opacity:.55;cursor:default}
    .vsec .classic-game button:focus-visible,.vsec .classic-game select:focus-visible,.vsec .classic-game input:focus-visible{outline:3px solid #1e40af;outline-offset:2px;position:relative;z-index:1}
    .vsec .classic-game output{min-height:1.5em}
  </style>`;
  const pad = `<div class="classic-pad" role="group" aria-label="方向控制"><button type="button" data-dir="up" aria-label="向上">↑</button><button type="button" data-dir="left" aria-label="向左">←</button><button type="button" data-dir="down" aria-label="向下">↓</button><button type="button" data-dir="right" aria-label="向右">→</button></div>`;
  const arrowKeys = new Map(Object.entries({arrowleft:'left',a:'left',arrowright:'right',d:'right',arrowup:'up',w:'up',arrowdown:'down',s:'down'}));
  function gameUi(root,title,body){
    const game = ui(root,title,classicStyle+`<div class="classic-game">${body}<output data-out aria-live="polite"></output></div>`);
    return selector => game.querySelector(selector);
  }
  function gameDirection(root,board,move){
    const key = e => {
      if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.target?.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName||''))return;
      const direction=arrowKeys.get(e.key?.toLowerCase());
      if(direction&&move(direction)!==false)e.preventDefault();
    };
    const removers=[];
    const listen=(target,event,callback)=>{target.addEventListener(event,callback);removers.push(()=>target.removeEventListener(event,callback));};
    listen(window,'keydown',key);
    root.querySelectorAll('[data-dir]').forEach(button=>listen(button,'click',()=>move(button.getAttribute('data-dir'))));
    let start;
    listen(board,'pointerdown',e=>{
      if(start||e.isPrimary===false||e.button!==0)return;
      start={x:e.clientX,y:e.clientY,id:e.pointerId};
      board.setPointerCapture?.(e.pointerId);
    });
    const cancel=e=>{if(start?.id===e.pointerId)start=undefined;};
    listen(board,'pointercancel',cancel);
    listen(board,'lostpointercapture',cancel);
    listen(board,'pointerup',e=>{
      if(start?.id!==e.pointerId)return;
      const x=e.clientX-start.x,y=e.clientY-start.y;
      start=undefined;
      if(Math.max(Math.abs(x),Math.abs(y))<24)return;
      move(Math.abs(x)>Math.abs(y)?(x>0?'right':'left'):(y>0?'down':'up'));
    });
    return ()=>{if(start&&board.hasPointerCapture?.(start.id))board.releasePointerCapture(start.id);start=undefined;removers.forEach(remove=>remove());};
  }
  function shuffle(items){
    for(let i=items.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[items[i],items[j]]=[items[j],items[i]];}
    return items;
  }
  function mount2048(panel,out){
    const $=gameUi(panel,'2048',`<p>滑动棋盘，或使用方向按钮、方向键、WASD。相同数字相撞时合并，目标是 2048。</p><div class="classic-controls"><button type="button" data-new>新局</button><button type="button" data-undo class="secondary">撤销一步</button></div><div class="classic-hud" data-hud></div><div data-board class="classic-board classic-grid classic-2048 classic-swipe" role="group" aria-label="2048 棋盘"></div>${pad}`);
    const board=$('[data-board]'),undo=$('[data-undo]');
    const cells=Array.from({length:16},()=>{const cell=make('span',{class:'cell classic-tile'});board.append(cell);return cell;});
    let tiles,score,reached,previous;
    const spawn=(initial=false)=>{
      const free=tiles.flatMap((v,i)=>v?[]:[i]);
      if(free.length)tiles[free[Math.floor(Math.random()*free.length)]]=initial||Math.random()<.9?2:4;
    };
    const blocked=()=>!tiles.includes(0)&&!tiles.some((v,i)=>(i%4<3&&tiles[i+1]===v)||(i<12&&tiles[i+4]===v));
    const render=()=>{
      cells.forEach((cell,i)=>{
        const n=tiles[i];cell.textContent=n||'';
        if(n){cell.setAttribute('data-tile',n);cell.setAttribute('data-level',String(Math.min(6,Math.log2(n))));}
        else {cell.removeAttribute('data-tile');cell.removeAttribute('data-level');}
      });
      $('[data-hud]').textContent=`分数 ${score} · 最大方块 ${Math.max(...tiles)}`;
      undo.disabled=!previous;
    };
    const move=direction=>{
      if(blocked())return;
      const next=Array(16),before=tiles;
      let gained=0;
      for(let r=0;r<4;r++){
        const positions=Array.from({length:4},(_,c)=>direction==='left'?r*4+c:direction==='right'?r*4+3-c:direction==='up'?c*4+r:(3-c)*4+r);
        const row=positions.map(i=>before[i]).filter(Boolean),merged=[];
        for(let i=0;i<row.length;i++){
          if(row[i]===row[i+1]){const value=row[i]*2;merged.push(value);gained+=value;i++;}
          else merged.push(row[i]);
        }
        positions.forEach((p,i)=>{next[p]=merged[i]||0;});
      }
      if(next.every((value,i)=>value===before[i]))return;
      previous={tiles:before,score,reached};
      tiles=next;score+=gained;spawn();
      const newlyReached=!reached&&tiles.some(value=>value>=2048);
      reached ||= newlyReached;
      render();
      const message=blocked()?(newlyReached?'已达成 2048！':'')+'没有可用移动，试试撤销或新局。':newlyReached?'恭喜达到 2048！还可以继续挑战。':'';
      if($('[data-out]').textContent!==message)out(message);
    };
    const init=()=>{tiles=Array(16).fill(0);score=0;reached=false;previous=undefined;spawn(true);spawn(true);render();out('新局已开始。');};
    undo.onclick=()=>{if(!previous)return;({tiles,score,reached}=previous);previous=undefined;render();out('已撤销上一步。');};
    $('[data-new]').onclick=init;
    panel._cleanup=gameDirection(panel,board,move);
    init();
  }
  function mountMines(panel,out){
    const $=gameUi(panel,'扫雷',`<p>首翻安全。轻点可翻开；插旗模式下轻点可标记或取消，鼠标也可右键插旗。</p><div class="classic-controls"><label>雷数 <input data-count type="number" min="1" max="25" value="12" inputmode="numeric"></label><button type="button" data-new>新局</button><button type="button" data-flag class="secondary" aria-pressed="false">插旗模式</button></div><div class="classic-hud" data-hud></div><div data-board class="classic-board classic-grid classic-mines" role="group" aria-label="扫雷棋盘" style="--columns:8"></div>`);
    const board=$('[data-board]'),mode=$('[data-flag]');
    const indices=Array.from({length:64},(_,i)=>i);
    const nearby=indices.map(i=>indices.filter(j=>j!==i&&Math.abs(i%8-j%8)<=1&&Math.abs((i>>3)-(j>>3))<=1));
    let mines,revealed,flags,phase,count,flagMode;
    const cells=indices.map(i=>{
      const b=make('button',{type:'button',class:'cell'});
      b.onclick=()=>flagMode?flag(i):reveal(i);
      b.oncontextmenu=e=>{e.preventDefault();flag(i);};
      board.append(b);return b;
    });
    const render=()=>{
      mode.setAttribute('aria-pressed',String(flagMode));mode.textContent=flagMode?'插旗模式：开':'插旗模式';
      $('[data-hud]').textContent=`已插旗 ${flags.size} / ${count} · 安全格 ${revealed.size} / ${64-count}`;
      cells.forEach((b,i)=>{
        const open=revealed.has(i),bomb=phase==='lost'&&mines.has(i),flagged=flags.has(i),n=open?nearby[i].filter(j=>mines.has(j)).length:0;
        b.textContent=bomb?'💣':open?(n||''):flagged?'🚩':'';
        b.setAttribute('data-face',bomb?'mine':open?'open':flagged?'flag':'covered');
        b.setAttribute('aria-label',`第 ${(i>>3)+1} 行第 ${i%8+1} 列，${bomb?'地雷':open?(n?`周围 ${n} 颗雷`:'周围无雷'):flagged?'已插旗':'未翻开'}`);
        b.setAttribute('aria-disabled',String(open||phase==='won'||phase==='lost'));
      });
    };
    const flag=i=>{
      if(phase==='won'||phase==='lost'||revealed.has(i))return;
      if(flags.has(i))flags.delete(i);
      else if(flags.size<count)flags.add(i);
      else {out('插旗数量已达雷数上限，先取消一面旗。');return;}
      render();out('');
    };
    const reveal=i=>{
      if(phase==='won'||phase==='lost'||flags.has(i)||revealed.has(i))return;
      if(phase==='ready'){
        mines=new Set(shuffle(indices.filter(j=>j!==i&&!nearby[i].includes(j))).slice(0,count));phase='playing';
      }
      if(mines.has(i)){phase='lost';render();out('踩到地雷！可以开始新局。');return;}
      const stack=[i];
      while(stack.length){
        const j=stack.pop();
        if(revealed.has(j)||flags.has(j))continue;
        revealed.add(j);
        if(!nearby[j].some(k=>mines.has(k)))stack.push(...nearby[j]);
      }
      if(revealed.size===64-count)phase='won';
      render();out(phase==='won'?'扫雷成功，所有安全格都已翻开！':'');
    };
    mode.onclick=()=>{if(phase==='won'||phase==='lost')return;flagMode=!flagMode;render();out(flagMode?'轻点未翻开的格子插旗。':'轻点未翻开的格子翻开。');};
    const init=()=>{
      const input=$('[data-count]');count=bounded(input.value,1,25,12);input.value=String(count);
      mines=new Set();revealed=new Set();flags=new Set();phase='ready';flagMode=false;render();out('选择任意格开始，首翻及周围不会有雷。');
    };
    $('[data-new]').onclick=init;init();
  }
  function mountMemory(panel,out){
    const $=gameUi(panel,'记忆翻牌',`<p>点按两张牌，找出相同水果。记住翻错的位置，下次更快找到配对。</p><div class="classic-controls"><label>难度 <select data-size><option value="4">轻松 · 4 对</option><option value="6">进阶 · 6 对</option><option value="8" selected>挑战 · 8 对</option></select></label><button type="button" data-new>新局</button></div><div class="classic-hud" data-hud></div><div data-board class="classic-board classic-grid classic-memory" role="group" aria-label="翻牌棋盘"></div>`);
    const board=$('[data-board]'),size=$('[data-size]');
    const symbols=['🍎','🍋','🍇','🍉','🍓','🥝','🍒','🍑'];
    let cards,cells,open,matched,tries,flipTimer;
    const clearFlip=()=>{clearTimeout(flipTimer);flipTimer=undefined;};
    const render=()=>{
      cells.forEach((b,i)=>{
        const done=matched.has(i),show=done||open.includes(i);
        b.textContent=show?cards[i]:'？';
        b.setAttribute('data-face',done?'matched':show?'open':'covered');
        b.setAttribute('aria-label',`第 ${i+1} 张，${done?'已配对 '+cards[i]:show?cards[i]:'未翻开'}`);
        b.setAttribute('aria-disabled',String(show||open.length===2));
      });
      $('[data-hud]').textContent=`已配对 ${matched.size/2} / ${cards.length/2} · 尝试 ${tries} 次`;
    };
    const flip=i=>{
      if(open.length>=2||matched.has(i)||open.includes(i))return;
      open.push(i);
      if(open.length===1){render();out(`已翻开 ${cards[i]}，再选择一张。`);return;}
      tries++;
      if(cards[open[0]]===cards[open[1]]){
        open.forEach(j=>matched.add(j));open=[];render();
        out(matched.size===cards.length?`全部配对，尝试 ${tries} 次。`:'配对成功！');
      }else{
        render();out(`翻出 ${cards[open[0]]} 和 ${cards[open[1]]}，不相同。`);
        flipTimer=setTimeout(()=>{open=[];flipTimer=undefined;render();},850);
      }
    };
    const init=()=>{
      clearFlip();cards=shuffle(symbols.slice(0,Number(size.value)).flatMap(symbol=>[symbol,symbol]));
      open=[];matched=new Set();tries=0;board.replaceChildren();
      cells=cards.map((_,i)=>{
        const b=make('button',{type:'button',class:'cell'});b.onclick=()=>flip(i);board.append(b);return b;
      });
      render();out('翻开任意两张牌。');
    };
    size.onchange=init;$('[data-new]').onclick=init;panel._cleanup=clearFlip;init();
  }
  function mountSnake(panel,out){
    const $=gameUi(panel,'贪吃蛇',`<p>滑动棋盘，或使用方向按钮、方向键、WASD 转向。吃到食物会变长，不能撞墙或撞到自己。</p><div class="classic-controls"><label>速度 <select data-speed><option value="210">慢速</option><option value="145" selected>标准</option><option value="95">快速</option></select></label><button type="button" data-new>开始</button><button type="button" data-pause class="secondary" disabled>暂停</button></div><div class="classic-hud" data-hud></div><canvas data-board class="classic-board classic-snake classic-swipe" width="320" height="320" role="img" aria-label="贪吃蛇棋盘"></canvas>${pad}`);
    const canvas=$('[data-board]'),ctx=canvas.getContext('2d'),speed=$('[data-speed]'),pause=$('[data-pause]'),restart=$('[data-new]');
    const vectors={up:[0,-1],left:[-1,0],down:[0,1],right:[1,0]};
    let snake,food,dir,queue,timer,phase;
    const placeFood=()=>{
      const occupied=new Set(snake.map(([x,y])=>y*20+x));
      const free=Array.from({length:400},(_,i)=>i).filter(i=>!occupied.has(i));
      if(!free.length)return;
      const cell=free[Math.floor(Math.random()*free.length)];
      return [cell%20,Math.floor(cell/20)];
    };
    const paint=()=>{
      ctx.fillStyle='#f1f5f9';ctx.fillRect(0,0,320,320);
      ctx.fillStyle='#e8eef6';
      for(let y=0;y<20;y++)for(let x=y%2;x<20;x+=2)ctx.fillRect(x*16,y*16,16,16);
      if(food){ctx.fillStyle='#c2410c';ctx.fillRect(food[0]*16+3,food[1]*16+3,10,10);}
      snake.forEach(([x,y],i)=>{ctx.fillStyle=i===0?'#14532d':'#15803d';ctx.fillRect(x*16,y*16,15,15);});
    };
    const render=()=>{
      $('[data-hud]').textContent=`得分 ${snake.length-3}`;
      pause.disabled=phase!=='running'&&phase!=='paused';pause.textContent=phase==='paused'?'继续':'暂停';
      restart.textContent=phase==='ready'?'开始':'重来';
      paint();
    };
    const stop=()=>{clearInterval(timer);timer=undefined;};
    const tick=()=>{
      if(phase!=='running')return;
      dir=queue.shift()||dir;
      const [x,y]=snake[0],next=[x+dir[0],y+dir[1]],eat=next[0]===food[0]&&next[1]===food[1];
      const body=eat?snake:snake.slice(0,-1);
      if(next.some(n=>n<0||n>=20)||body.some(([a,b])=>a===next[0]&&b===next[1])){
        stop();phase='over';render();out(`游戏结束，得分 ${snake.length-3}。`);return;
      }
      snake.unshift(next);
      if(eat){
        food=placeFood();
        if(!food){stop();phase='over';render();out('恭喜填满棋盘！');return;}
        $('[data-hud]').textContent=`得分 ${snake.length-3}`;
      }else snake.pop();
      paint();
    };
    const startTimer=()=>{stop();timer=setInterval(tick,Number(speed.value));};
    const reset=()=>{stop();snake=[[10,10],[9,10],[8,10]];food=[15,10];dir=vectors.right;queue=[];phase='ready';};
    const init=()=>{reset();phase='running';startTimer();render();out('游戏进行中。');};
    const toggle=()=>{
      if(phase==='running'){stop();phase='paused';queue=[];render();out('已暂停。');}
      else if(phase==='paused'){phase='running';startTimer();render();out('游戏继续。');}
    };
    const visibility=()=>{if(document.hidden&&phase==='running')toggle();};
    const steer=direction=>{
      if(phase!=='running')return false;
      const next=vectors[direction],last=queue.at(-1)||dir;
      if(queue.length<2&&next!==last&&!(next[0]===-last[0]&&next[1]===-last[1]))queue.push(next);
    };
    const removeDirections=gameDirection(panel,canvas,steer);
    restart.onclick=init;pause.onclick=toggle;speed.onchange=()=>{if(phase==='running')startTimer();};
    document.addEventListener('visibilitychange',visibility);
    panel._cleanup=()=>{stop();removeDirections();document.removeEventListener('visibilitychange',visibility);};
    reset();render();out('点击开始后即可转向。');
  }
  window.newVisualSecurityTool = (id, root) => { let panel = root; const out = s => { const e=panel.querySelector('[data-out]'); if(e.tagName==='TEXTAREA') e.value=s; else e.textContent=s; };
    if(id==='avatar') { ui(panel,'头像生成','<label>文字<input data-text value="A"></label><label>背景<input data-bg type="color" value="#6366f1"></label><button data-run>生成 PNG</button><br><canvas width="256" height="256" data-c></canvas><output data-out></output>'); const c=panel.querySelector('canvas'),x=c.getContext('2d'); panel.querySelector('[data-run]').onclick=()=>{x.fillStyle=panel.querySelector('[data-bg]').value;x.fillRect(0,0,256,256);x.fillStyle='#fff';x.font='bold 120px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(panel.querySelector('[data-text]').value.slice(0,2),128,128);const a=document.createElement('a');a.download='avatar.png';a.href=c.toDataURL();a.click();out('已生成 256×256 PNG');};
    } else if(id==='placeholder'||id==='gradient-image') { ui(panel,id==='gradient-image'?'渐变图生成':'占位图生成','<label>宽度（1–2048）<input data-w type="number" min="1" max="2048" value="800"></label><label>高度（1–2048）<input data-h type="number" min="1" max="2048" value="450"></label><label>颜色<input data-c1 type="color" value="#60a5fa"><input data-c2 type="color" value="#a78bfa"></label><button data-run>生成并下载</button><br><canvas data-c width="800" height="450"></canvas><output data-out></output>'); const c=panel.querySelector('canvas'),x=c.getContext('2d'); panel.querySelector('[data-run]').onclick=()=>{const w=bounded(panel.querySelector('[data-w]').value,1,2048,0),h=bounded(panel.querySelector('[data-h]').value,1,2048,0);if(!w||!h){out('宽高须为 1–2048 的整数。');return;}c.width=w;c.height=h; if(id==='gradient-image'){const g=x.createLinearGradient(0,0,c.width,c.height);g.addColorStop(0,panel.querySelector('[data-c1]').value);g.addColorStop(1,panel.querySelector('[data-c2]').value);x.fillStyle=g;}else{x.fillStyle=panel.querySelector('[data-c1]').value;}x.fillRect(0,0,c.width,c.height);if(id==='placeholder'){x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';x.font=`bold ${Math.max(16,Math.min(c.width,c.height)/8)}px sans-serif`;x.fillText(`${c.width} × ${c.height}`,c.width/2,c.height/2)}const a=document.createElement('a');a.download=`${id}.png`;a.href=c.toDataURL();a.click();out('已生成 PNG');};
    } else if(id==='palette-image') { ui(panel,'调色板','<label>基色<input data-color type="color" value="#3b82f6"></label><button data-run>生成配色</button><div data-swatches></div><output data-out></output>'); panel.querySelector('[data-run]').onclick=()=>{const h=panel.querySelector('[data-color]').value;const box=panel.querySelector('[data-swatches]');box.innerHTML='';const rgb=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255),max=Math.max(...rgb),min=Math.min(...rgb),diff=max-min;let hue=0;if(diff)hue=(max===rgb[0]?(rgb[1]-rgb[2])/diff:max===rgb[1]?(rgb[2]-rgb[0])/diff+2:(rgb[0]-rgb[1])/diff+4)*60;[0,30,60,90,120].forEach(d=>{const e=make('span',{style:`display:inline-block;width:80px;height:60px;margin:4px;background:hsl(${Math.round(hue+d+360)%360} 75% 55%)`,title:`色相 ${Math.round(hue+d+360)%360}°`});box.append(e);});out('已生成 5 色调色板');};
    } else if(id==='emoji-png') { ui(panel,'Emoji PNG','<label>Emoji<input data-e value="😀" maxlength="32" placeholder="输入一个完整 Emoji"></label><label>尺寸（16–2048）<input data-s type="number" min="16" max="2048" value="256"></label><button data-run>导出 PNG</button><canvas data-c></canvas><output data-out></output>'); const c=panel.querySelector('canvas'),x=c.getContext('2d');panel.querySelector('[data-run]').onclick=()=>{const size=bounded(panel.querySelector('[data-s]').value,16,2048,0);if(!size){out('尺寸须为 16–2048 的整数。');return;}const emoji=panel.querySelector('[data-e]').value.trim();const segments=typeof Intl.Segmenter==='function'?[...new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(emoji)]:[...emoji];if(!emoji||segments.length!==1){out('请输入一个完整的 Emoji；可包含肤色或组合符号。');return;}c.width=c.height=size;x.font=`${c.width*.7}px sans-serif`;x.textAlign='center';x.textBaseline='middle';x.fillText(emoji,c.width/2,c.height/2);const a=document.createElement('a');a.download='emoji.png';a.href=c.toDataURL();a.click();out('已导出 PNG');};
    } else if(id==='pixel-art') { ui(panel,'像素画','<label>画布格数（2–32）<input data-n type="number" min="2" max="32" value="16"></label><input data-color type="color" value="#111827"><div data-grid class="grid"></div><button data-clear class="secondary">清空</button><button data-save>导出 PNG</button><output data-out></output>'); const grid=panel.querySelector('[data-grid]');let n=16;const draw=()=>{const next=bounded(panel.querySelector('[data-n]').value,2,32,0);if(!next){out('格数须为 2–32 的整数。');return;}n=next;grid.style.gridTemplateColumns=`repeat(${n},1fr)`;grid.innerHTML='';for(let i=0;i<n*n;i++){const b=make('button',{class:'cell'});b.onclick=()=>b.style.background=panel.querySelector('[data-color]').value;grid.append(b);}};draw();panel.querySelector('[data-clear]').onclick=draw;panel.querySelector('[data-n]').onchange=draw;panel.querySelector('[data-save]').onclick=()=>{const c=document.createElement('canvas');c.width=c.height=n*20;const x=c.getContext('2d');[...grid.children].forEach((b,i)=>{x.fillStyle=b.style.background||'#fff';x.fillRect(i%n*20,Math.floor(i/n)*20,20,20);});const a=document.createElement('a');a.download='pixel-art.png';a.href=c.toDataURL();a.click();out('已导出像素画 PNG');};
    } else if(id==='paint') { ui(panel,'在线画板','<label>颜色<input data-color type="color" value="#111827"></label><label>画笔粗细<input data-size type="range" min="1" max="40" value="5"></label><canvas data-c width="700" height="400"></canvas><button data-clear class="secondary">清空</button><button data-save>保存 PNG</button><output data-out></output>');const c=panel.querySelector('canvas'),x=c.getContext('2d');let down=false;const point=e=>{const r=c.getBoundingClientRect(),sx=c.width/r.width,sy=c.height/r.height;return [(e.clientX-r.left)*sx,(e.clientY-r.top)*sy]};c.style.touchAction='none';c.onpointerdown=e=>{down=true;c.setPointerCapture?.(e.pointerId);const [px,py]=point(e);x.beginPath();x.moveTo(px,py)};c.onpointerup=c.onpointercancel=()=>down=false;c.onpointermove=e=>{if(!down)return;const [px,py]=point(e);x.strokeStyle=panel.querySelector('[data-color]').value;x.lineWidth=+panel.querySelector('[data-size]').value;x.lineCap='round';x.lineTo(px,py);x.stroke();x.beginPath();x.moveTo(px,py)};panel.querySelector('[data-clear]').onclick=()=>x.clearRect(0,0,c.width,c.height);panel.querySelector('[data-save]').onclick=()=>{const a=document.createElement('a');a.download='drawing.png';a.href=c.toDataURL();a.click();out('已保存');};
    } else if(id==='password-strength') { ui(panel,'密码强度','<label>密码<input data-p type="password"></label><meter data-m min="0" max="5" value="0"></meter><output data-out></output>');const p=panel.querySelector('[data-p]');p.oninput=()=>{let s=p.value,classes=[/[a-z]/.test(s),/[A-Z]/.test(s),/\d/.test(s),/[^\w]/.test(s)].filter(Boolean).length,obvious=/(.)\1{2,}|^(?:123456|password|qwerty|admin|abcdef)|(?:1234|abcd|qwer|password|admin)/i.test(s),score=!s?0:obvious?1:Math.min(5,(s.length>=8?1:0)+(s.length>=12?1:0)+(s.length>=16?1:0)+(classes>=2?1:0)+(classes>=3?1:0));panel.querySelector('[data-m]').value=score;out(!s?'输入密码后显示规则检查结果。':`规则检查 ${score}/5：${obvious?'包含常见序列或重复字符，请避免使用。':score>=4?'长度和字符类型较好；结果不能保证密码未泄露。':'优先增加长度并避免常见密码。'} 本检查不上传密码，也不代表真实破解难度。`)};
    } else if(id==='random-key') { ui(panel,'随机密钥','<label>长度<input data-n type="number" value="32" min="8" max="128"></label><button data-run>生成</button><textarea data-out rows="3" readonly></textarea>');panel.querySelector('[data-run]').onclick=()=>out(rnd(Math.min(128,Math.max(8,+panel.querySelector('[data-n]').value||32))));
    } else if(id==='aes-gcm') { ui(panel,'AES-GCM','<label>密码（建议 12 位以上且独特）<input data-p type="password" autocomplete="new-password"></label><label>文本<textarea data-t rows="4"></textarea></label><button data-en>加密</button><button data-de>解密</button><textarea data-out rows="5" readonly></textarea>');const p=panel.querySelector('[data-p]'),t=panel.querySelector('[data-t]');panel.querySelector('[data-en]').onclick=async()=>{if(!p.value){out('请先设置非空密码，建议使用独特的长密码。');return;}const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),k=await derive(p.value,salt),ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},k,new TextEncoder().encode(t.value));out(JSON.stringify({salt:b64(salt),iv:b64(iv),data:b64(ct)}));};panel.querySelector('[data-de]').onclick=async()=>{try{const o=JSON.parse(t.value),k=await derive(p.value,unb64(o.salt)),pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(o.iv)},k,unb64(o.data));out(new TextDecoder().decode(pt));}catch(e){out('解密失败：密码或密文错误');}};
    } else if(id==='rsa') { ui(panel,'RSA 密钥工具','<button data-gen>生成 2048 位密钥</button><label>原文或 Base64 密文<textarea data-input rows="3"></textarea></label><button data-en>公钥加密</button><button data-de>私钥解密</button><textarea data-out rows="8" readonly></textarea>');let pair;panel.querySelector('[data-gen]').onclick=async()=>{pair=await crypto.subtle.generateKey({name:'RSA-OAEP',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['encrypt','decrypt']);const pub=await crypto.subtle.exportKey('jwk',pair.publicKey),priv=await crypto.subtle.exportKey('jwk',pair.privateKey);out(JSON.stringify({publicKey:pub,privateKey:priv},null,2));};panel.querySelector('[data-en]').onclick=async()=>{try{if(!pair)throw Error('先生成密钥');const value=panel.querySelector('[data-input]').value;out(b64(await crypto.subtle.encrypt({name:'RSA-OAEP'},pair.publicKey,new TextEncoder().encode(value))));}catch(e){out('加密失败：'+e.message)}};panel.querySelector('[data-de]').onclick=async()=>{try{if(!pair)throw Error('先生成密钥');out(new TextDecoder().decode(await crypto.subtle.decrypt({name:'RSA-OAEP'},pair.privateKey,unb64(panel.querySelector('[data-input]').value))));}catch(e){out('解密失败：'+e.message)}};
    } else if(id==='totp') { ui(panel,'TOTP 验证码','<label>Base32 密钥<input data-k placeholder="JBSWY3DPEHPK3PXP"></label><button data-run>生成验证码</button><output data-out></output>');panel.querySelector('[data-run]').onclick=async()=>{try{let s=panel.querySelector('[data-k]').value.replace(/=|\s/g,'').toUpperCase(),bits='';if(!s||/[^A-Z2-7]/.test(s))throw Error('无效 Base32');for(const c of s){const v='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(c);bits+=v.toString(2).padStart(5,'0')}const bytes=new Uint8Array(Math.floor(bits.length/8));for(let i=0;i<bytes.length;i++)bytes[i]=parseInt(bits.slice(i*8,i*8+8),2);const ctr=Math.floor(Date.now()/30000),buf=new ArrayBuffer(8),dv=new DataView(buf);dv.setUint32(4,ctr);const key=await crypto.subtle.importKey('raw',bytes,{name:'HMAC',hash:'SHA-1'},false,['sign']),h=new Uint8Array(await crypto.subtle.sign('HMAC',key,buf)),o=h[19]&15,code=((h[o]&127)<<24|(h[o+1]<<16)|(h[o+2]<<8)|h[o+3])%1e6;out(String(code).padStart(6,'0'));}catch(e){out('密钥格式错误');}};
    } else if(id==='game-2048') { mount2048(panel,out);
    } else if(id==='minesweeper') { mountMines(panel,out);
    } else if(id==='memory') { mountMemory(panel,out);
    } else if(id==='snake') { mountSnake(panel,out);
    } else if(id==='color-match') { ui(panel,'颜色匹配','<button data-run>换一题</button><div data-target style="height:70px"></div><div data-options class="grid"></div><output data-out></output>');const play=()=>{let target=Math.random()*360|0,answer=Math.random()*4|0;panel.querySelector('[data-target]').style.background=`hsl(${target} 80% 55%)`;panel.querySelector('[data-options]').innerHTML='';for(let i=0;i<4;i++){const h=i===answer?target:(target+40+i*54)%360,b=make('button',{class:'cell',style:`background:hsl(${h} 80% 55%)`});b.onclick=()=>out(i===answer?'回答正确！':'再试试');panel.querySelector('[data-options]').append(b)}out('选择与上方相同的颜色')};panel.querySelector('[data-run]').onclick=play;play();
    } else if(id==='fortune') { ui(panel,'随机签','<button data-run>抽签</button><output data-out></output>');const lines=['今天适合迈出第一步。','试试换个角度。','重要的事先完成。','给自己一点休息时间。','和朋友分享一个想法。'];panel.querySelector('[data-run]').onclick=()=>out(lines[Math.random()*lines.length|0]);
    } else if(id==='keyboard-test') { ui(panel,'键盘按键测试','<p>按任意键查看按键名称和物理键位；按 Esc 清除记录。</p><div data-list></div><output data-out>等待按键</output>');const seen=new Set(),key=e=>{if(e.key==='Escape')seen.clear();else seen.add(e.code);panel.querySelector('[data-list]').textContent=[...seen].join('、');out(`按键：${e.key} · 位置：${e.code}`)};window.addEventListener('keydown',key);panel._cleanup=()=>window.removeEventListener('keydown',key);
    } else if(id==='contrast-check') { ui(panel,'颜色对比度检测','<label>前景<input data-a type="color" value="#111827"></label><label>背景<input data-b type="color" value="#ffffff"></label><div data-preview style="padding:20px">对比度预览 ABC 123</div><output data-out></output>');const luminance=h=>{const v=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return v[0]*.2126+v[1]*.7152+v[2]*.0722};const check=()=>{const fg=panel.querySelector('[data-a]').value,bg=panel.querySelector('[data-b]').value,p=panel.querySelector('[data-preview]');p.style.color=fg;p.style.background=bg;const l1=luminance(fg),l2=luminance(bg),ratio=((Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05)).toFixed(2);out(`对比度 ${ratio}:1 · 普通文字 AA ${ratio>=4.5?'通过':'未通过'} · AAA ${ratio>=7?'通过':'未通过'}`)};panel.querySelectorAll('input').forEach(e=>e.oninput=check);check();
    } else if(id==='online-ruler') { ui(panel,'在线像素尺','<p>下方刻度以 CSS 像素计；可调整缩放来测量页面元素。</p><label>长度（CSS 像素）<input data-n type="number" min="50" max="1000" value="400"></label><div data-ruler style="height:58px;overflow:hidden;position:relative;border-bottom:2px solid #111"></div><output data-out></output>');const draw=()=>{const ruler=panel.querySelector('[data-ruler]'),n=Math.min(1000,Math.max(50,+panel.querySelector('[data-n]').value||400));ruler.style.width=`${n}px`;ruler.innerHTML='';for(let i=0;i<=n;i+=10){const tick=make('span',{style:`position:absolute;left:${i}px;bottom:0;width:1px;height:${i%50?10:22}px;background:#111`});ruler.append(tick);if(i%50===0){const label=make('small',{style:`position:absolute;left:${i}px;top:5px`});label.textContent=i;ruler.append(label)}}out(`长度 ${n} CSS 像素；屏幕实际物理尺寸取决于设备缩放。`)};panel.querySelector('[data-n]').oninput=draw;draw();
    } else if(id==='dice') { ui(panel,'骰子','<label>数量<input data-n type="number" value="2" min="1" max="20"></label><button data-run>掷骰子</button><output data-out></output>');panel.querySelector('[data-run]').onclick=()=>{const n=+panel.querySelector('[data-n]').value;const r=Array.from({length:n},()=>1+Math.random()*6|0);out(r.join('、')+'，合计 '+r.reduce((a,b)=>a+b,0));};
    } else { ui(panel,'未知工具',`<output data-out>找不到工具：${esc(id)}</output>`); }
    return () => { const cleanup=panel._cleanup;panel._cleanup=undefined;if(cleanup)cleanup();panel.replaceChildren(); };
  };
})();
