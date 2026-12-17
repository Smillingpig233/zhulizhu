(() => {
'use strict';
const catalog = [
 ['z-chart','图表生成器','图片生成','📊','#e7e9ff','由数值生成柱状图或折线图 SVG'],
 ['z-svg','SVG生成器','图片生成','◇','#e7e9ff','组合安全的矩形、圆形与文字并下载 SVG'],
 ['z-poster','文字海报','图片生成','🖼','#e7e9ff','生成可下载的文字海报 SVG'],
 ['z-captcha-image','验证码测试图','图片生成','🔤','#e7e9ff','生成仅供界面测试的随机字符图'],
 ['z-solar-terms','节气查询','实用杂项','🌱','#e9f4e9','计算北京时间的二十四节气日期'],
 ['z-periodic-table','元素周期表查询','实用杂项','⚛','#e9f4e9','查询 118 种元素的符号、名称和序数'],
 ['z-strokes','常用汉字笔画','实用杂项','✍','#e9f4e9','查询内置常用字的笔画数']
];
window.newImageMiscCatalog = catalog;
const esc = x => String(x).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[ch]));
const integer = (v,min,max,name) => { const n=Number(v); if(!String(v).trim()||!Number.isSafeInteger(n)||n<min||n>max) throw Error(`${name}须为 ${min}–${max} 的整数。`); return n; };
const color = v => { if(!/^#[0-9a-fA-F]{6}$/.test(v)) throw Error('颜色须为 #RRGGBB。'); return v; };
const text = (v,max,name) => { const s=String(v); if(s.length>max) throw Error(`${name}最多 ${max} 个字符。`); return s; };
const svg = (w,h,body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img">${body}</svg>`;
const background = (w,h,fill) => `<rect width="${w}" height="${h}" fill="${color(fill)}"/>`;
function chart(v) {
 const w=integer(v.width,320,1600,'宽度'), h=integer(v.height,240,1000,'高度');
 const lines=text(v.data,2000,'数据').trim().split(/\r?\n/).filter(Boolean);
 if(!lines.length||lines.length>30) throw Error('请输入 1–30 行标签,数值。');
 const items=lines.map(line=>{ const parts=line.split(/[,，\t]/); if(parts.length!==2) throw Error('每行须为 标签,数值。'); const label=text(parts[0].trim(),20,'标签'), num=Number(parts[1].trim()); if(!label||!parts[1].trim()||!Number.isFinite(num)||num<0||num>1e9) throw Error('数值须在 0–1000000000 之间。'); return {label,num}; });
 const max=Math.max(1,...items.map(x=>x.num)), left=58,right=24,top=35,bottom=70, plotW=w-left-right,plotH=h-top-bottom;
 let body=background(w,h,'#ffffff')+`<path d="M${left} ${top}V${h-bottom}H${w-right}" fill="none" stroke="#64748b" stroke-width="2"/>`;
 for(let i=0;i<=4;i++){ const y=h-bottom-plotH*i/4; body+=`<path d="M${left} ${y}H${w-right}" stroke="#e2e8f0"/><text x="${left-7}" y="${y+4}" text-anchor="end" font-size="11" fill="#334155">${esc(Number((max*i/4).toPrecision(3)))}</text>`; }
 const points=[];
 items.forEach((item,i)=>{ const x=left+plotW*(i+.5)/items.length, y=h-bottom-plotH*item.num/max; points.push([x,y]); if(v.kind==='bar'){ const bw=Math.max(2,plotW/items.length*.65); body+=`<rect x="${x-bw/2}" y="${y}" width="${bw}" height="${h-bottom-y}" fill="${color(v.ink)}"/>`; } body+=`<text x="${x}" y="${h-bottom+20}" text-anchor="middle" font-size="${Math.min(12,Math.max(8,Math.floor(plotW/items.length/2)))}" fill="#334155">${esc(item.label)}</text>`; });
 if(v.kind==='line'){body+=`<polyline fill="none" stroke="${color(v.ink)}" stroke-width="3" points="${points.map(p=>p.join(',')).join(' ')}"/>`; for(const [x,y] of points) body+=`<circle cx="${x}" cy="${y}" r="4" fill="${color(v.ink)}"/>`;}
 else if(v.kind!=='bar') throw Error('图表类型无效。');
 return svg(w,h,body);
}
function shapes(v) {
 const w=integer(v.width,64,1600,'宽度'),h=integer(v.height,64,1600,'高度'),kind=v.shape,fill=color(v.ink); let body=background(w,h,v.bg);
 if(kind==='rect') body+=`<rect x="${w*.15}" y="${h*.15}" width="${w*.7}" height="${h*.7}" rx="18" fill="${fill}"/>`;
 else if(kind==='circle') body+=`<circle cx="${w/2}" cy="${h/2}" r="${Math.min(w,h)*.35}" fill="${fill}"/>`;
 else if(kind==='text') body+=`<text x="${w/2}" y="${h/2}" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="${Math.min(96,Math.floor(w/7))}" fill="${fill}">${esc(text(v.label,80,'文字'))}</text>`;
 else throw Error('图形类型无效。');
 return svg(w,h,body);
}
function poster(v) {
 const w=integer(v.width,240,1600,'宽度'),h=integer(v.height,240,1600,'高度'),title=text(v.title,80,'标题'),subtitle=text(v.subtitle,120,'副标题');
 const rows=title.split(/\r?\n/); if(rows.length>4) throw Error('标题最多四行。');
 const font=Math.min(68,Math.max(20,Math.floor(w/(Math.max(1,...rows.map(s=>Array.from(s).length))*.9))));
 let body=background(w,h,v.bg)+`<rect x="30" y="30" width="${w-60}" height="${h-60}" rx="16" fill="none" stroke="${color(v.ink)}" stroke-width="3"/>`;
 rows.forEach((row,i)=>{body+=`<text x="${w/2}" y="${h/2+(i-(rows.length-1)/2)*font*1.35}" text-anchor="middle" dominant-baseline="middle" font-family="sans-serif" font-size="${font}" font-weight="bold" fill="${color(v.ink)}">${esc(row)}</text>`;});
 body+=`<text x="${w/2}" y="${h-75}" text-anchor="middle" font-family="sans-serif" font-size="${Math.min(25,w/18)}" fill="${color(v.ink)}">${esc(subtitle)}</text>`;
 return svg(w,h,body);
}
function captcha(v) {
 const length=integer(v.length,4,8,'长度'),abc='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',bytes=new Uint8Array(length+18);
 if(!globalThis.crypto?.getRandomValues) throw Error('浏览器不支持安全随机数。');
 globalThis.crypto.getRandomValues(bytes);
 const code=Array.from(bytes.slice(0,length),b=>abc[b%abc.length]).join('');
 let body=background(260,90,'#f1f5f9');
 for(let i=0;i<10;i++)body+=`<path d="M${bytes[length+i]*260/256} 0l${(bytes[length+i+1]%55)-27} 90" stroke="#94a3b8" opacity=".55"/>`;
 for(let i=0;i<length;i++)body+=`<text x="${24+i*220/length}" y="${55+bytes[length+i]%20}" transform="rotate(${bytes[length+i+3]%23-11} ${24+i*220/length} 50)" font-family="monospace" font-weight="bold" font-size="34" fill="#1e293b">${code[i]}</text>`;
 return {code,markup:svg(260,90,body)};
}
// Apparent solar longitude (NOAA/Meeus approximation) and a UTC binary search.
function longitude(ms){const d=ms/86400000+2440587.5,T=(d-2451545)/36525;const L=(280.46646+T*(36000.76983+T*.0003032))%360,M=(357.52911+T*(35999.05029-.0001537*T))*Math.PI/180;const C=(1.914602-T*(.004817+.000014*T))*Math.sin(M)+(.019993-.000101*T)*Math.sin(2*M)+.000289*Math.sin(3*M);return (L+C-.00569-.00478*Math.sin((125.04-1934.136*T)*Math.PI/180)+360)%360;}
const termNames=['小寒','大寒','立春','雨水','惊蛰','春分','清明','谷雨','立夏','小满','芒种','夏至','小暑','大暑','立秋','处暑','白露','秋分','寒露','霜降','立冬','小雪','大雪','冬至'];
function terms(year){year=integer(year,2000,2099,'年份');return termNames.map((name,index)=>{const month=Math.floor(index/2),target=(285+index*15)%360;let lo=Date.UTC(year,month,index%2?14:1)-8*3600000,hi=Date.UTC(year,month,index%2?28:14)-8*3600000;const delta=t=>((longitude(t)-target+540)%360)-180;if(delta(lo)>0||delta(hi)<0)throw Error('节气计算超出预期区间。');for(let i=0;i<42;i++){const mid=(lo+hi)/2;if(delta(mid)<0)lo=mid;else hi=mid;}const local=new Date(hi+8*3600000);return `${name} ${local.getUTCMonth()+1}月${local.getUTCDate()}日 ${String(local.getUTCHours()).padStart(2,'0')}:${String(local.getUTCMinutes()).padStart(2,'0')}`;});}
const symbols='H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og'.split(' ');
const names=Array.from('氢氦锂铍硼碳氮氧氟氖钠镁铝硅磷硫氯氩钾钙钪钛钒铬锰铁钴镍铜锌镓锗砷硒溴氪铷锶钇锆铌钼锝钌铑钯银镉铟锡锑碲碘氙铯钡镧铈镨钕钷钐铕钆铽镝钬铒铥镱镥铪钽钨铼锇铱铂金汞铊铅铋钋砹氡钫镭锕钍镤铀镎钚镅锔锫锎锿镄钔锘铹𬬻𬭊𬭳𬭛𬭶鿏𫟼𬬭鿔鿭𫓧镆𫟷鿬鿫');
const strokes=Object.fromEntries('一:1 二:2 三:3 四:5 五:4 六:4 七:2 八:2 九:2 十:2 人:2 口:3 大:3 小:3 中:4 山:3 水:4 火:4 木:4 土:3 金:8 日:4 月:4 天:4 地:6 上:3 下:3 左:5 右:5 东:5 西:6 南:9 北:5 我:7 你:7 他:5 她:6 是:9 有:6 无:4 好:6 学:8 生:5 文:4 字:6 汉:5 书:4 画:8 国:8 家:10 爱:10 心:4 手:4 目:5 耳:6 头:5 门:3 开:4 关:6 来:7 去:5 吃:6 喝:12 行:6 走:7 看:9 听:7 说:9 写:5 读:10 年:6 时:7 分:4 秒:9 个:3 多:6 少:4 长:4 短:12 高:10 低:7 新:13 老:6 男:7 女:3 子:3 父:4 母:5 朋:8 友:4 大:3'.split(' ').map(s=>s.split(':')));
const periods=[2,10,18,36,54,86,118];
function elementDetails(input){const q=text(String(input).trim(),30,'查询内容');if(!q)throw Error('请输入元素序数、符号或中文名。');const index=/^\d+$/.test(q)?Number(q)-1:symbols.findIndex((symbol,i)=>symbol.toLowerCase()===q.toLowerCase()||names[i]===q);if(!Number.isInteger(index)||index<0||index>=118)throw Error('未找到该元素（序数 1–118）。');return {number:index+1,symbol:symbols[index],name:names[index],period:periods.findIndex(end=>index<end)+1};}
function lookupElement(input){const e=elementDetails(input);return `${e.number} · ${e.symbol} · ${e.name} · 第 ${e.period} 周期`;}
function findElements(input){const q=text(String(input).trim(),30,'搜索内容').toLowerCase();return symbols.map((symbol,i)=>({number:i+1,symbol,name:names[i],period:periods.findIndex(end=>i<end)+1})).filter(e=>!q||(/^\d+$/.test(q)?e.number===Number(q):e.symbol.toLowerCase().includes(q)||e.name.includes(q)));}
function lookupStroke(input){const q=text(String(input).trim(),30,'查询内容');if(!q||Array.from(q).length!==1)throw Error('请输入一个汉字。');if(!Object.hasOwn(strokes,q))throw Error('内置表暂无该字；笔画以通用规范汉字笔顺为参考。');return `${q}：${strokes[q]} 画（简体字）`;}
function findStrokes(input){const q=text(String(input).trim(),30,'搜索内容');return Object.entries(strokes).filter(([char,count])=>!q||char.includes(q)||String(count)===q).map(([char,count])=>`${char}：${count} 画`);}
const forms={
 'z-chart':'<label>类型<select data-k="kind"><option value="bar">柱状图</option><option value="line">折线图</option></select></label><label>每行“标签,数值”（1–30 行）<textarea data-k="data" rows="5">一月,12\n二月,20\n三月,16</textarea></label><label>宽度<input data-k="width" type="number" value="720"></label><label>高度<input data-k="height" type="number" value="400"></label><label>颜色<input data-k="ink" type="color" value="#2563eb"></label>',
 'z-svg':'<label>图形<select data-k="shape"><option value="rect">圆角矩形</option><option value="circle">圆形</option><option value="text">文字</option></select></label><label>文字<input data-k="label" value="你好 SVG" maxlength="80"></label><label>宽度<input data-k="width" type="number" value="500"></label><label>高度<input data-k="height" type="number" value="300"></label><label>背景<input data-k="bg" type="color" value="#ffffff"></label><label>图形颜色<input data-k="ink" type="color" value="#2563eb"></label>',
 'z-poster':'<label>标题（最多四行）<textarea data-k="title" maxlength="80">保持好奇</textarea></label><label>副标题<input data-k="subtitle" maxlength="120" value="把想法变成作品"></label><label>宽度<input data-k="width" type="number" value="600"></label><label>高度<input data-k="height" type="number" value="800"></label><label>背景<input data-k="bg" type="color" value="#172554"></label><label>文字<input data-k="ink" type="color" value="#ffffff"></label>',
 'z-captcha-image':'<p>仅供界面样式测试；不能用于登录、注册或防滥用验证。</p><label>字符数（4–8）<input data-k="length" type="number" value="6"></label>',
 'z-solar-terms':'<label>年份（2000–2099）<input data-k="year" type="number" value="2026"></label><label>节气名称（留空显示全年）<input data-k="query" placeholder="如：立春" maxlength="10"></label><p>北京时间，近似天文算法可能有分钟级误差；重要日期请核对官方历书。</p>',
 'z-periodic-table':'<label>序数 / 符号 / 中文名（留空列出全部）<input data-k="query" value="26" maxlength="30"></label><p>收录 1–118 号元素的序数、符号、中文名与周期；部分扩展汉字需字体支持。符号及中文名可模糊搜索。</p>',
 'z-strokes':'<label>单个简体字或笔画数（留空列出收录字）<input data-k="query" value="汉" maxlength="30"></label><p>仅收录内置常用字的简体笔画数；笔画数可筛选，未收录的字会明确提示。</p>'
};
function mount(id,root){const entry=catalog.find(x=>x[0]===id);if(!entry)throw Error('未知工具');const p=document.createElement('div');p.className='extra';root.replaceChildren(p);p.innerHTML=`<div style="display:grid;gap:10px">${forms[id]}</div>`;const button=document.createElement('button'),out=document.createElement('pre');button.type='button';button.textContent='生成 / 查询';out.setAttribute('role','status');out.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere';p.append(button,out);const preview=document.createElement('img'),download=document.createElement('a');preview.alt='生成预览';preview.style.cssText='display:none;max-width:100%;max-height:500px';download.textContent='下载 SVG';download.download=`${id}.svg`;download.style.display='none';p.append(preview,download);if(['z-solar-terms','z-periodic-table','z-strokes'].includes(id)){const copy=document.createElement('button');copy.type='button';copy.textContent='复制查询结果';p.append(copy);copy.onclick=async()=>{try{if(!out.textContent||out.style.color)throw Error('暂无可复制的结果。');if(!globalThis.navigator?.clipboard?.writeText)throw Error('当前环境不支持剪贴板，请手动选择结果复制。');await globalThis.navigator.clipboard.writeText(out.textContent);copy.textContent='已复制';}catch(e){copy.textContent=e.message||'复制失败';}};}let objectUrl;const value=k=>p.querySelector(`[data-k="${k}"]`)?.value??'';button.onclick=()=>{try{let result='',markup='';const v=Object.fromEntries([...p.querySelectorAll('[data-k]')].map(el=>[el.dataset.k,el.value]));if(id==='z-chart')markup=chart(v);else if(id==='z-svg')markup=shapes(v);else if(id==='z-poster')markup=poster(v);else if(id==='z-captcha-image'){const generated=captcha(v);markup=generated.markup;result=`测试字符：${generated.code}（仅供测试）`;}else if(id==='z-solar-terms'){const query=value('query').trim();result=terms(value('year')).filter(row=>row.startsWith(query));if(!result.length)throw Error('没有匹配节气；请输入完整节气名称。');result=result.join('\n');}else if(id==='z-periodic-table'){const query=value('query').trim();const matches=findElements(query);if(!matches.length)throw Error('未找到该元素（序数 1–118）。');result=matches.map(e=>lookupElement(String(e.number))).join('\n');}else{const query=value('query').trim();if(query&&!/^\d+$/.test(query))result=lookupStroke(query);else result=findStrokes(query).join('、')||'没有匹配笔画数。';}if(objectUrl){URL.revokeObjectURL(objectUrl);objectUrl=undefined;}preview.removeAttribute('src');preview.style.display=download.style.display='none';if(markup){objectUrl=URL.createObjectURL(new Blob([markup],{type:'image/svg+xml;charset=utf-8'}));preview.src=download.href=objectUrl;preview.style.display=download.style.display='block';}out.style.color='';out.textContent=result||'生成成功，可下载 SVG。';}catch(error){out.style.color='#b42318';out.textContent=error.message||String(error);}};return()=>{if(objectUrl)URL.revokeObjectURL(objectUrl);p.remove();};}
window.newImageMiscTool=mount;
})();
