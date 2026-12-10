(() => {
'use strict';
// Each catalog row has an implemented browser-only handler below.
const entries=[
 ['r-color-convert','颜色格式转换','设计','RGB','HEX、RGB、HSL、HSV、CMYK 双向颜色转换'],
 ['r-color-name','颜色名称查询','设计','色','检索常见 CSS 色名、中英文名称与 HEX'],
 ['r-css-shadow','CSS 阴影生成器','设计','▣','调节阴影并生成 box-shadow 样式'],
 ['r-fraction','分数计算器','数学','½','精确分数四则运算及约分'],
 ['r-prime','素数检测生成','数学','P','检测素数并列出范围内素数'],
 ['r-unit-extra','单位换算扩展','换算','⇄','面积、速度、压力和能量的常用单位换算'],
 ['r-cron','Cron 表达式解析','开发','* *','解析标准五字段 Cron 并展示下一次触发时间'],
 ['r-schulte','舒尔特方格','专注','▦','按顺序点击数字并计时'],
 ['r-reaction','反应速度测试','专注','⚡','等待随机变色后点击记录反应时间'],
 ['r-typing','打字速度测试','专注','⌨','计时统计打字速度与正确率'],
 ['r-dynasty','历史朝代查询','文本','史','中国主要朝代、年代与顺序速查'],
  ['r-shortcuts','浏览器快捷键速查','开发','⌘','Chromium 桌面浏览器常用快捷键，区分 Windows/Linux 与 macOS'],
 ['r-caesar','凯撒密码','开发','ROT','ASCII 英文字母移位加解密'],
 ['r-vigenere','维吉尼亚密码','开发','VIG','按字母密钥加解密 ASCII 英文'],
 ['r-regex-gen','正则表达式生成器','开发','.*','从常见格式选择带锚点的正则表达式'],
 ['r-escape-chars','转义字符速查','开发','\\','查看 JavaScript、HTML、URL 转义示例']
];
window.newRemainingCatalog=entries.map(([id,name,group,icon,description])=>[id,name,group,icon,'#e1e9df',description]);
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const field=(key,label,value='',type='text')=>`<label>${esc(label)}<input data-k="${key}" type="${type}" value="${esc(value)}"></label>`;
const area=(key,label,value='')=>`<label>${esc(label)}<textarea data-k="${key}" rows="5">${esc(value)}</textarea></label>`;
const select=(key,label,options)=>`<label>${esc(label)}<select data-k="${key}">${options.map(([v,t])=>`<option value="${esc(v)}">${esc(t)}</option>`).join('')}</select></label>`;
const rgbHex=rgb=>'#'+rgb.map(n=>Math.round(n).toString(16).padStart(2,'0')).join('').toUpperCase();
function parseColor(s){s=s.trim();if(/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(s)){let h=s.slice(1);if(h.length===3)h=[...h].map(x=>x+x).join('');return [0,2,4].map(i=>parseInt(h.slice(i,i+2),16));}let m=/^rgb\s*\(\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*\)$/i.exec(s);if(m){const a=m.slice(1).map(Number);if(a.every(x=>x<=255))return a;}m=/^(hsl|hsv|cmyk)\s*\(\s*([\d.]+)\s*[, ]\s*([\d.]+)%?\s*[, ]\s*([\d.]+)%?(?:\s*[, ]\s*([\d.]+)%?)?\s*\)$/i.exec(s);if(!m)throw Error('请输入 #RRGGBB、rgb(255,0,0)、hsl(0,100%,50%)、hsv(0,100%,100%) 或 cmyk(0,100%,100%,0%)。');let [,mode,...parts]=m,a=parts.filter(x=>x!==undefined).map(Number);if(!a.every(Number.isFinite))throw Error('颜色值无效。');if(mode.toLowerCase()==='cmyk'){if(a.length!==4||a.some(x=>x>100))throw Error('CMYK 四个分量均需在 0–100。');let [cyan,magenta,yellow,black]=a.map(x=>x/100);return [cyan,magenta,yellow].map(x=>255*(1-x)*(1-black));}if(a.length!==3||a[0]>360||a[1]>100||a[2]>100)throw Error('HSL/HSV 色相须为 0–360，其余须为 0–100。');let [h,saturation,v]=a;h=(h%360)/60;saturation/=100;v/=100;if(mode.toLowerCase()==='hsl'){const lightness=v;v=lightness+saturation*Math.min(lightness,1-lightness);saturation=v===0?0:2*(1-lightness/v);}let chroma=v*saturation,x=chroma*(1-Math.abs(h%2-1)),base= h<1?[chroma,x,0]:h<2?[x,chroma,0]:h<3?[0,chroma,x]:h<4?[0,x,chroma]:h<5?[x,0,chroma]:[chroma,0,x];return base.map(z=>(z+v-chroma)*255);}
function colorFormats(rgb){let [r,g,b]=rgb.map(x=>x/255),max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min,h=0;if(d){h=max===r?((g-b)/d)%6:max===g?(b-r)/d+2:(r-g)/d+4;h=(h*60+360)%360;}let l=(max+min)/2,sH=d===0?0:d/(1-Math.abs(2*l-1)),sV=max===0?0:d/max,k=1-max,c=max===0?0:(max-r)/max,m=max===0?0:(max-g)/max,y=max===0?0:(max-b)/max;return `${rgbHex(rgb)}\nRGB: ${rgb.map(Math.round).join(', ')}\nHSL: ${h.toFixed(1)}°, ${(sH*100).toFixed(1)}%, ${(l*100).toFixed(1)}%\nHSV: ${h.toFixed(1)}°, ${(sV*100).toFixed(1)}%, ${(max*100).toFixed(1)}%\nCMYK: ${[c,m,y,k].map(n=>(n*100).toFixed(1)+'%').join(', ')}`;}
const colors=[['红色','red','#FF0000'],['深红','crimson','#DC143C'],['珊瑚色','coral','#FF7F50'],['橙色','orange','#FFA500'],['金色','gold','#FFD700'],['黄色','yellow','#FFFF00'],['橄榄绿','olive','#808000'],['绿色','green','#008000'],['青柠绿','lime','#00FF00'],['森林绿','forestgreen','#228B22'],['青色','cyan','#00FFFF'],['蓝绿色','teal','#008080'],['天蓝','skyblue','#87CEEB'],['宝蓝','royalblue','#4169E1'],['蓝色','blue','#0000FF'],['藏青','navy','#000080'],['靛蓝','indigo','#4B0082'],['紫色','purple','#800080'],['紫罗兰','violet','#EE82EE'],['粉色','pink','#FFC0CB'],['玫红','deeppink','#FF1493'],['棕色','brown','#A52A2A'],['米色','beige','#F5F5DC'],['白色','white','#FFFFFF'],['银色','silver','#C0C0C0'],['灰色','gray','#808080'],['黑色','black','#000000']];
const dynasties=[['夏','约前2070—前1600'],['商','约前1600—前1046'],['西周','前1046—前771'],['东周','前770—前256'],['秦','前221—前207'],['西汉','前202—公元8'],['东汉','25—220'],['三国','220—280'],['西晋','265—316'],['东晋','317—420'],['南北朝','420—589'],['隋','581—618'],['唐','618—907'],['五代十国','907—979'],['北宋','960—1127'],['南宋','1127—1279'],['元','1271—1368'],['明','1368—1644'],['清','1636—1912']];
// 速查仅列主要政权；并行政权年代重叠，夏商早期年代约数且有学术争议。
const dynastyNote='主要政权速查，部分时期政权并存，年代会重叠；夏商早期为约数，不等于唯一统一王朝年表。';
const shortcuts=[['新建标签页','Ctrl+T','⌘+T'],['关闭标签页','Ctrl+W','⌘+W'],['恢复关闭的标签页','Ctrl+Shift+T','⌘+Shift+T'],['切换下一标签页','Ctrl+Tab','Control+Tab'],['切换上一标签页','Ctrl+Shift+Tab','Control+Shift+Tab'],['刷新页面','Ctrl+R','⌘+R'],['页面内查找','Ctrl+F','⌘+F'],['打开地址栏','Ctrl+L','⌘+L'],['打开历史记录','Ctrl+H','⌘+Y'],['打开下载记录','Ctrl+J','⌘+Option+L'],['打开新窗口','Ctrl+N','⌘+N']];
function findShortcuts(query){const term=String(query).trim().toLowerCase();return shortcuts.filter(row=>row.join(' ').toLowerCase().includes(term));}
const unitGroups={面积:{'平方米':1,'平方千米':1e6,'平方厘米':.0001,'公顷':10000,'亩':2000/3,'平方英尺':.09290304},速度:{'米/秒':1,'千米/时':1/3.6,'英里/时':.44704,'节':.514444},压力:{Pa:1,kPa:1000,bar:100000,psi:6894.757293168,'标准大气压':101325},能量:{J:1,kJ:1000,kcal:4184,kWh:3600000}};
const gcd=(a,b)=>{a=a<0n?-a:a;b=b<0n?-b:b;while(b)[a,b]=[b,a%b];return a;};
const fraction=s=>{let m=/^([+-]?\d+)(?:\/([+-]?\d+))?$/.exec(s.trim());if(!m)throw Error('请输入整数或 a/b 形式的分数。');let n=BigInt(m[1]),d=BigInt(m[2]??1);if(!d)throw Error('分母不能为零。');if(d<0n)n=-n,d=-d;let g=gcd(n,d);return [n/g,d/g];};
const smallPrime=n=>{if(n<2)return false;for(let k=2;k*k<=n;k++)if(n%k===0)return false;return true;};
function cronField(s,minimum,maximum){const found=new Set();for(const part of s.split(',')){let m=/^(\*|\d+)(?:-(\d+))?(?:\/(\d+))?$/.exec(part);if(!m)throw Error('Cron 字段无效：'+part);let start=m[1]==='*'?minimum:+m[1],end=m[2]===undefined?(m[1]==='*'?maximum:start):+m[2],step=m[3]===undefined?1:+m[3];if(start<minimum||end>maximum||start>end||step<1)throw Error('Cron 数值超出范围：'+part);if(m[3]!==undefined&&m[1]!=='*'&&m[2]===undefined)end=maximum;for(let n=start;n<=end;n+=step)found.add(n);}return found;}
const regexSamples={邮箱:'^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$',IPv4:'^(?:(?:25[0-5]|2[0-4]\\d|1?\\d?\\d)\\.){3}(?:25[0-5]|2[0-4]\\d|1?\\d?\\d)$',日期:'^\\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\\d|3[01])$',数字:'^[+-]?(?:\\d+)(?:\\.\\d+)?$',十六进制颜色:'^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$'};
function secure(max){if(max<1||max>4294967296)throw Error('随机范围不合理。');let a=new Uint32Array(1),limit=Math.floor(4294967296/max)*max;do crypto.getRandomValues(a);while(a[0]>=limit);return a[0]%max;}
function mount(id,root){if(!entries.some(e=>e[0]===id))throw Error('未知工具：'+id);const panel=document.createElement('div');panel.className='extra';root.replaceChildren(panel);let form='';
switch(id){
case 'r-color-convert':form=field('a','颜色格式','#3B82F6');break;
case 'r-color-name':form=field('a','搜索中英文色名或 HEX（留空显示全部）')+'<p>仅收录下列 27 种常见 CSS 色名，不覆盖全部 CSS 命名颜色；颜色名称的中文译名仅供速查。</p>';break;
 case 'r-dynasty':form=field('a','搜索朝代或年代（留空显示全部）')+`<p>${dynastyNote}</p>`;break;
 case 'r-shortcuts':form=field('a','搜索操作或按键（留空显示全部）')+'<p>仅列出常见 Chromium 桌面浏览器快捷键；浏览器版本、系统和扩展可能覆盖按键。</p>';break;
case 'r-css-shadow':form=field('x','水平偏移 px','4','number')+field('y','垂直偏移 px','8','number')+field('blur','模糊 px','16','number')+field('spread','扩展 px','0','number')+field('color','阴影颜色','#334455','color')+field('alpha','透明度 0–1','0.3','number');break;
case 'r-fraction':form=field('a','分数 A','1/2')+field('b','分数 B','1/3')+select('op','运算',[['+','加法'],['-','减法'],['*','乘法'],['/','除法']]);break;
case 'r-prime':form=field('a','最大整数（2–1000000）','100','number')+field('b','待检测整数（2–1000000）','97','number');break;
case 'r-unit-extra':form=select('kind','单位类别',Object.keys(unitGroups).map(x=>[x,x]))+field('a','数值','100','number')+field('b','来源单位','平方米')+field('c','目标单位','亩');break;
case 'r-cron':form=field('a','五字段 Cron（分 时 日 月 星期）','*/15 9-17 * * 1-5');break;
case 'r-schulte':form=select('a','方格大小',[['3','3 × 3'],['4','4 × 4'],['5','5 × 5']]);break;
case 'r-reaction':form='<p>点击开始，等待颜色变绿后立即点击色块；过早点击需重试。</p>';break;
case 'r-typing':form='<p data-prompt>今日阳光正好，适合开始一个小小的计划。</p>'+area('a','照着上面的句子输入');break;
case 'r-caesar':case 'r-vigenere':form=area('a','英文文本','Hello World')+(id==='r-caesar'?field('b','位移（0–25）','3','number'):field('b','字母密钥','KEY'))+select('mode','方向',[['encode','加密'],['decode','解密']]);break;
case 'r-regex-gen':form=select('a','格式',Object.keys(regexSamples).map(x=>[x,x]))+field('b','测试文本','hello@example.com');break;
case 'r-escape-chars':form=field('a','搜索关键词（留空显示全部）');break;
}
panel.innerHTML=`<div style="display:grid;gap:10px">${form}</div><button type="button" class="primary" data-run>${id==='r-reaction'?'开始测试':id==='r-schulte'?'新局':id==='r-typing'?'开始计时':'运行'}</button><pre role="status" data-out style="white-space:pre-wrap;overflow-wrap:anywhere"></pre>`;
const q=k=>panel.querySelector(`[data-k="${k}"]`),v=k=>q(k)?.value??'',output=panel.querySelector('[data-out]'),run=panel.querySelector('[data-run]');let cleanup=()=>{},timer=0,running=false,started=0,react=0;
 if(['r-color-name','r-dynasty','r-shortcuts','r-escape-chars','r-color-convert'].includes(id)){const copy=document.createElement('button');copy.type='button';copy.textContent='复制结果';panel.append(copy);copy.onclick=async()=>{try{if(!output.textContent||output.style.color)throw Error('暂无可复制的结果。');if(!globalThis.navigator?.clipboard?.writeText)throw Error('当前环境不支持剪贴板，请手动选择结果复制。');await globalThis.navigator.clipboard.writeText(output.textContent);copy.textContent='已复制';}catch(e){copy.textContent=e.message||'复制失败';}};}
function number(k,min,max){const raw=v(k).trim(),n=Number(raw);if(!raw||!Number.isFinite(n)||n<min||n>max)throw Error(`${k} 请输入 ${min}–${max} 范围内的数字。`);return n;}
function render(){try{let result='';const search=v('a').trim().toLowerCase();
switch(id){
case 'r-color-convert':result=colorFormats(parseColor(v('a')));break;
case 'r-color-name':result=colors.filter(row=>row.join(' ').toLowerCase().includes(search)).map(([zh,en,hex])=>`${zh} / ${en}  ${hex}`).join('\n')||'未找到匹配颜色。';break;
case 'r-css-shadow':{let x=number('x',-500,500),y=number('y',-500,500),b=number('blur',0,500),s=number('spread',-500,500),a=number('alpha',0,1),hex=v('color'),rgb=parseColor(hex);result=`box-shadow: ${x}px ${y}px ${b}px ${s}px rgba(${rgb.map(Math.round).join(', ')}, ${a});`;const preview=document.createElement('div');preview.style.cssText='height:65px;width:130px;background:#fff;margin:20px;border-radius:8px;box-shadow:'+result.slice(12);panel.querySelector('[data-preview]')?.remove();preview.setAttribute('data-preview','');panel.insertBefore(preview,output);break;}
case 'r-fraction':{let [a,b]=fraction(v('a')),[c,d]=fraction(v('b')),op=v('op'),n=op==='+'?a*d+c*b:op==='-'?a*d-c*b:op==='*'?a*c:a*d,den=op==='+'||op==='-'?b*d:op==='*'?b*d:b*c;if(den===0n)throw Error('除数不能为零。');[n,den]=fraction(`${n}/${den}`);result=`${n}/${den} ≈ ${(Number(n)/Number(den)).toPrecision(12)}`;break;}
case 'r-prime':{let max=number('a',2,1000000),target=number('b',2,1000000);if(!Number.isInteger(max)||!Number.isInteger(target))throw Error('请输入整数。');let sieve=new Uint8Array(max+1),all=[];for(let i=2;i<=max;i++)if(!sieve[i]){all.push(i);if(i*i<=max)for(let j=i*i;j<=max;j+=i)sieve[j]=1;}result=`${target} ${smallPrime(target)?'是':'不是'}素数。\n2–${max} 范围共有 ${all.length} 个素数：\n${all.slice(0,300).join('、')}${all.length>300?'\n仅显示前 300 个，请缩小范围。':''}`;break;}
case 'r-unit-extra':{let group=unitGroups[v('kind')],a=number('a',-1e15,1e15),from=v('b').trim(),to=v('c').trim();if(!Object.hasOwn(group,from)||!Object.hasOwn(group,to))throw Error(`请选择${v('kind')}类别单位：${Object.keys(group).join('、')}`);result=`${a} ${from} = ${Number((a*group[from]/group[to]).toPrecision(12))} ${to}`;break;}
case 'r-cron':{let tokens=v('a').trim().split(/\s+/);if(tokens.length!==5)throw Error('Cron 必须是分、时、日、月、星期五字段。');let sets=tokens.map((x,i)=>cronField(x,...[[0,59],[0,23],[1,31],[1,12],[0,7]][i]));if(sets[4].has(7))sets[4].add(0);let cursor=new Date(),found=[];cursor.setSeconds(0,0);cursor.setMinutes(cursor.getMinutes()+1);for(let i=0;i<527040&&found.length<5;i++,cursor.setMinutes(cursor.getMinutes()+1)){let dom=sets[2].has(cursor.getDate()),dow=sets[4].has(cursor.getDay()),day=tokens[2]==='*'?dow:tokens[4]==='*'?dom:dom||dow;if(sets[0].has(cursor.getMinutes())&&sets[1].has(cursor.getHours())&&sets[3].has(cursor.getMonth()+1)&&day)found.push(cursor.toLocaleString('zh-CN'));}result=found.length?`未来五次触发（浏览器本地时区）：\n${found.join('\n')}`:'未来约一年没有匹配时间。';break;}
case 'r-caesar':case 'r-vigenere':{let text=v('a'),key=v('b'),decode=v('mode')==='decode';if(text.length>100000)throw Error('文本不能超过 100000 字符。');let i=0,shift;if(id==='r-caesar')shift=number('b',0,25);else if(!/^[a-zA-Z]+$/.test(key))throw Error('密钥只能包含英文字母。');result=text.replace(/[A-Za-z]/g,c=>{let step=id==='r-caesar'?shift:key.toUpperCase().charCodeAt(i++%key.length)-65,base=c>='a'&&c<='z'?97:65;return String.fromCharCode(base+(c.charCodeAt(0)-base+(decode?26-step:step))%26)});break;}
case 'r-regex-gen':{const pattern=regexSamples[v('a')],tested=v('b');result=`/${pattern}/\n测试结果：${new RegExp(pattern).test(tested)?'匹配':'不匹配'}。日期模板仅检查格式与范围，不验证具体公历日期。`;break;}
case 'r-dynasty':result=dynasties.map(([name,years],index)=>({name,years,index})).filter(row=>`${row.name} ${row.years}`.includes(search)).map(({name,years,index})=>`${index+1}. ${name}：${years}`).join('\n')||'没有匹配朝代。';break;
 case 'r-shortcuts':result=findShortcuts(search).map(([label,win,mac])=>`${label}：Windows/Linux ${win} ｜ macOS ${mac}`).join('\n')||'没有匹配快捷键。';break;
case 'r-escape-chars':result=[['换行','JavaScript','\\n'],['制表符','JavaScript','\\t'],['反斜杠','JavaScript','\\\\'],['双引号','JavaScript','\\"'],['小于号','HTML','&lt;'],['大于号','HTML','&gt;'],['和号','HTML','&amp;'],['空格','URL','%20'],['中文“中”','URL','%E4%B8%AD']].filter(row=>row.join(' ').toLowerCase().includes(search)).map(row=>`${row[0]} · ${row[1]}：${row[2]}`).join('\n')||'没有匹配内容。';break;
}output.style.color='';output.textContent=result;
}catch(e){output.style.color='#b42318';output.textContent=e.message||String(e);}}
if(id==='r-schulte'){run.onclick=()=>{let n=Number(v('a')),numbers=Array.from({length:n*n},(_,i)=>i+1);for(let i=numbers.length-1;i>0;i--){let j=secure(i+1);[numbers[i],numbers[j]]=[numbers[j],numbers[i]];}panel.querySelector('[data-grid]')?.remove();let grid=document.createElement('div');grid.setAttribute('data-grid','');grid.style.cssText=`display:grid;grid-template-columns:repeat(${n},minmax(40px,1fr));gap:5px;max-width:400px;margin:10px 0`;let next=1;started=performance.now();output.textContent='请按 1 开始。';numbers.forEach(x=>{let b=document.createElement('button');b.type='button';b.textContent=x;b.onclick=()=>{if(x!==next)return;b.disabled=true;b.style.opacity='.4';next++;output.textContent=next>n*n?`完成！用时 ${((performance.now()-started)/1000).toFixed(2)} 秒。`:`请点击 ${next}`;};grid.append(b)});panel.insertBefore(grid,output)};}
else if(id==='r-reaction'){let target=document.createElement('button');target.type='button';target.textContent='请先点击开始';target.style.cssText='display:block;width:100%;height:90px;background:#888;color:white;margin:10px 0';panel.insertBefore(target,output);run.onclick=()=>{clearTimeout(timer);running=false;react=0;target.style.background='#e3a535';target.textContent='等待绿色出现…';output.textContent='等待信号';timer=setTimeout(()=>{react=performance.now();running=true;target.style.background='#2f9b62';target.textContent='现在点击！'},1000+secure(2501));};target.onclick=()=>{if(running){output.textContent=`反应时间 ${Math.round(performance.now()-react)} ms`;running=false;target.style.background='#888';target.textContent='再测一次请点击开始';}else if(timer){clearTimeout(timer);timer=0;target.textContent='过早点击，请重新开始';output.textContent='过早点击，结果无效。';}};cleanup=()=>clearTimeout(timer);}
else if(id==='r-typing'){run.onclick=()=>{started=performance.now();running=true;output.textContent='计时开始，请输入示例句子。';q('a').focus()};q('a').oninput=()=>{if(!running)return;let text=panel.querySelector('[data-prompt]').textContent,typed=v('a'),correct=[...typed].reduce((count,ch,i)=>count+(ch===text[i]),0),elapsed=Math.max(1,(performance.now()-started)/1000),words=correct/5*60/elapsed;output.textContent=`用时 ${elapsed.toFixed(1)} 秒；速度约 ${words.toFixed(1)} WPM（每 5 字符为 1 词）；正确率 ${typed.length?(correct/typed.length*100).toFixed(1):'0'}%。`;if(typed===text){running=false;output.textContent+='\n完成！';}};}
else run.onclick=render;
return()=>{cleanup();panel.remove()};}
window.newRemainingTool=mount;
})();
