(() => {
  'use strict';
  window.creativePackCatalog = [
    ['palette','随机配色','设计','◉','#f2d9c7','生成五色方案，点击色块复制色号。'],
    ['gradient','渐变配色','设计','◒','#dfdfed','挑选双色，预览并复制 CSS 渐变。'],
    ['contrast','文字对比度','设计','Aa','#e3e9cf','检查两种颜色的文字对比度。'],
    ['initials','首字母头像','设计','◎','#ead5e2','制作并导出圆形字母头像。'],
    ['randomnum','随机数字','随机','#','#d8e8dc','在指定整数范围内生成随机数。'],
    ['dice','掷骰子','随机','⚄','#e8e0c8','随机掷骰子并统计点数。'],
    ['coin','抛硬币','随机','◐','#e9dabd','随机抛硬币并统计正反面。'],
    ['randompick','随机抽取','随机','✦','#efd7d0','从逐行名单中随机抽取一项。']
  ];
  const color = () => '#' + [...crypto.getRandomValues(new Uint8Array(3))].map(x => x.toString(16).padStart(2,'0')).join('');
  const random = n => {if (!Number.isInteger(n) || n < 1) throw Error('范围须为正整数。');const max = Math.floor(4294967296 / n) * n;const b = new Uint32Array(1);do {crypto.getRandomValues(b);} while(b[0] >= max);return b[0] % n;};
  const button = '<button type="button" class="primary" data-run>生成</button>';
  const output = '<output data-result aria-live="polite"></output>';
  const copy = async (text, status) => {try {await navigator.clipboard.writeText(text);status.textContent='已复制。';}catch {status.textContent='自动复制不可用，请手动复制结果。';}};
  window.creativePackTool = (id, root) => {
    const shell = document.createElement('div');shell.className='extra creative-pack';root.replaceChildren(shell);
    const q = selector => shell.querySelector(selector);
    let url='', closed=false, tries=0, heads=0;
    if(id==='palette') shell.innerHTML=`<p>生成五种随机颜色；点击色块复制 HEX 色号。</p>${button}<div data-palette class="palette-strip"></div>${output}`;
    else if(id==='gradient') shell.innerHTML=`<label>颜色一<input data-a type="color" value="#f0a6a2"></label><label>颜色二<input data-b type="color" value="#c5dfd2"></label><label>角度<input data-angle type="range" min="0" max="360" value="120"></label><div class="color-swatch" data-preview></div><code data-css></code><button type="button" data-copy>复制 CSS</button>${output}`;
    else if(id==='contrast') shell.innerHTML=`<label>文字颜色<input data-a type="color" value="#22352b"></label><label>背景颜色<input data-b type="color" value="#fff7e4"></label><div class="contrast-sample" data-preview>欢迎总裁回家 · 字体效果预览</div>${output}`;
    else if(id==='initials') shell.innerHTML=`<label>头像文字（最多 2 个字符）<input data-text maxlength="2" value="猪"></label><label>背景颜色<input data-bg type="color" value="#f3b7ae"></label><label>文字颜色<input data-fg type="color" value="#203e34"></label><canvas data-canvas width="320" height="320" style="width:160px;height:160px;border-radius:50%"></canvas><a data-download class="primary" download="助理猪-头像.png">下载头像</a>${output}`;
    else if(id==='randomnum') shell.innerHTML=`<label>最小整数<input data-min type="number" step="1" value="1"></label><label>最大整数<input data-max type="number" step="1" value="100"></label>${button}${output}`;
    else if(id==='dice') shell.innerHTML=`<label>骰子个数（1–12）<input data-count type="number" min="1" max="12" value="2"></label>${button}${output}`;
    else if(id==='coin') shell.innerHTML=`<label>抛掷次数（1–100）<input data-count type="number" min="1" max="100" value="1"></label>${button}${output}`;
    else if(id==='randompick') shell.innerHTML=`<label>备选项（每行一项）<textarea data-list rows="7" placeholder="草莓\n苹果\n香蕉"></textarea></label>${button}${output}`;
    else throw Error('未知创意工具');
    const status=q('[data-result]');
    function update(){
      if(id==='gradient'){const css=`linear-gradient(${q('[data-angle]').value}deg, ${q('[data-a]').value}, ${q('[data-b]').value})`;q('[data-preview]').style.background=css;q('[data-css]').textContent=`background: ${css};`;status.textContent=`角度：${q('[data-angle]').value}°`;}
      if(id==='contrast'){const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);const luminance=hex=>rgb(hex).reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0);const a=luminance(q('[data-a]').value), b=luminance(q('[data-b]').value),ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);q('[data-preview]').style.color=q('[data-a]').value;q('[data-preview]').style.background=q('[data-b]').value;status.textContent=`对比度 ${ratio.toFixed(2)} : 1 · ${ratio>=4.5?'满足普通文字 AA 标准':'未达到普通文字 AA 标准（需 4.5 : 1）'}`;}
      if(id==='initials'){const canvas=q('[data-canvas]'),ctx=canvas.getContext('2d');ctx.clearRect(0,0,320,320);ctx.fillStyle=q('[data-bg]').value;ctx.beginPath();ctx.arc(160,160,160,0,Math.PI*2);ctx.fill();ctx.fillStyle=q('[data-fg]').value;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 146px sans-serif';ctx.fillText(q('[data-text]').value||'猪',160,168,272);if(url) URL.revokeObjectURL(url);url='';const revision=++tries;canvas.toBlob(blob=>{if(!blob||closed||revision!==tries)return;url=URL.createObjectURL(blob);q('[data-download]').href=url;status.textContent='头像已生成，可下载 PNG。';},'image/png');}
    }
    if(['gradient','contrast','initials'].includes(id)){shell.addEventListener('input',update);update();if(id==='gradient')q('[data-copy]').onclick=()=>copy(q('[data-css]').textContent,status);}
    if(q('[data-run]')) q('[data-run]').onclick=async()=>{
      try {
        if(id==='palette'){const box=q('[data-palette]');box.replaceChildren(...Array.from({length:5},()=>{const hex=color(),b=document.createElement('button');b.type='button';b.style.background=hex;b.textContent=hex;b.setAttribute('aria-label','复制颜色 '+hex);b.onclick=()=>copy(hex,status);return b;}));status.textContent='已生成五种随机颜色。';}
        else if(id==='dice'){const count=Number(q('[data-count]').value);if(!Number.isInteger(count)||count<1||count>12)throw Error('请输入 1 到 12 的整数。');const values=Array.from({length:count},()=>random(6)+1);status.textContent=`点数：${values.join('、')} · 合计 ${values.reduce((a,b)=>a+b,0)}`;}
        else if(id==='coin'){const count=Number(q('[data-count]').value);if(!Number.isInteger(count)||count<1||count>100)throw Error('请输入 1 到 100 的整数。');heads=Array.from({length:count},()=>random(2)).reduce((a,b)=>a+b,0);status.textContent=`正面 ${heads} 次 · 反面 ${count-heads} 次`;}
        else if(id==='randompick'){const items=q('[data-list]').value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);if(!items.length)throw Error('至少输入一项。');status.textContent=`抽中：${items[random(items.length)]}`;}
        else if(id==='randomnum'){
          const low=Number(q('[data-min]').value),high=Number(q('[data-max]').value);
          if(!Number.isSafeInteger(low)||!Number.isSafeInteger(high)||high<low||high-low>=4294967296)throw Error('请输入有效整数，最大值不小于最小值，范围不超过 4294967296 个数。');
          status.textContent=`随机数字：${low+random(high-low+1)}`;
        }
      }catch(error){status.textContent=error.message||'生成失败，请检查输入。';}
    };
    return()=>{closed=true;tries++;if(url)URL.revokeObjectURL(url);shell.remove();};
  };
})();
