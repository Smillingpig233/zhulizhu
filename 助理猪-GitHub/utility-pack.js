(() => {
'use strict';
const spec = [
 ['u-text-split','文本拆分','文本','✂','按分隔符拆成逐行文本','text'],
 ['u-text-join','文本合并','文本','⌁','将多行文本用指定字符连接','text'],
 ['u-text-filter','逐行筛选','文本','▱','筛出包含指定文字的行','text'],
 ['u-text-trim','逐行修剪','文本','↔','修剪每一行的前后空白','text'],
 ['u-text-unique-words','单词去重','文本','◌','按首次出现顺序去除重复单词','text'],
 ['u-text-spaces','空格转下划线','文本','_','将连续空格转换为下划线','text'],
 ['u-text-indent','代码缩进','开发','⇥','按行增加或移除指定数量的空格','text'],
 ['u-text-wrap','文本换行','文本','↵','按指定列宽换行，保留现有换行','text'],
 ['u-text-hash','文本指纹 SHA-1','开发','⌗','计算 UTF-8 文本的 SHA-1 摘要','text'],
 ['u-text-random','随机打乱行','文本','⇅','使用安全随机数洗牌文本行','text'],
 ['u-text-findline','行号定位','文本','№','显示含关键词的行号及内容','text'],
 ['u-html-strip','提取 HTML 文字','开发','〈〉','解析 HTML 并提取可见文本内容','text'],
 ['u-number-seq','数字序列','数学','1…','按起点终点和步长生成数列','math'],
 ['u-factors','整数因数','数学','÷','列出正整数的所有因数','math'],
 ['u-gcd','最大公约数','数学','∩','求两个整数的最大公约数和最小公倍数','math'],
 ['u-circle','圆形计算器','数学','◯','由半径求周长与面积','math'],
 ['u-rectangle','矩形计算器','数学','▭','由长宽求面积、周长和对角线','math'],
 ['u-triangle','直角三角形','数学','◿','由两直角边求斜边、周长和面积','math'],
 ['u-temperature','温标换算','换算','℃','在摄氏、华氏与开尔文温标间换算','math'],
 ['u-byte','存储容量换算','换算','▥','按 1024 进制换算字节与 KiB/MiB/GiB','math'],
 ['u-speed','速度换算','数学','➜','换算公里每小时、米每秒、英里每小时','math'],
 ['u-pythagorean','勾股定理检验','数学','△','检验三个正数能否组成直角三角形','math'],
 ['u-birthday-days','生日倒计时','日期时间','🎂','计算距下一个生日的天数','date'],
 ['u-year-progress','年度进度','日期时间','◷','计算今日是一年第几天和已过百分比','date'],
 ['u-week-number','ISO 周数','日期时间','▦','查询日期所在的 ISO 周与周所属年','date'],
 ['u-timestamp','Unix 时间戳','日期时间','⌚','日期时间转换为 Unix 秒和毫秒','date'],
 ['u-timezone','时区换算','日期时间','🌐','将 UTC 日期时间显示在选定时区','date'],
 ['u-data-url','文件转 Data URL','开发','⇢','将小文件读取为可复制的 Data URL','file']
];
window.utilityPackCatalog = spec.map(([id,name,group,icon,text]) => [id,name,group,icon,'#dce9e0',text]);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const random=n=>{if(n<1||n>4294967296)throw Error('随机范围须在 1 至 4294967296 内');const a=new Uint32Array(1),lim=Math.floor(4294967296/n)*n;do crypto.getRandomValues(a);while(a[0]>=lim);return a[0]%n;};
const dateOf=s=>{const v=new Date(s+'T00:00:00Z');if(!/^\d{4}-\d\d-\d\d$/.test(s)||Number.isNaN(v.getTime())||v.toISOString().slice(0,10)!==s)throw Error('请填写有效日期。');return v;};
const finite=(s,label)=>{if(String(s).trim()==='')throw Error('请输入'+label);const n=Number(s);if(!Number.isFinite(n))throw Error(label+'必须是有效数字');return n;};
const integer=(s,label)=>{const n=finite(s,label);if(!Number.isSafeInteger(n))throw Error(label+'必须是安全范围内的整数');return n;};
const fmt=n=>Number(n.toPrecision(12)).toLocaleString('zh-CN',{maximumFractionDigits:10});
const field=(name,key,type='text',value='')=>`<label>${esc(name)}<input data-${key} type="${type}" value="${esc(value)}"></label>`;
const textArea=(name,key)=>`<label>${esc(name)}<textarea rows="6" data-${key}></textarea></label>`;
window.utilityPackTool=(id,root)=>{
 const cfg=spec.find(x=>x[0]===id);if(!cfg)throw Error('未知工具：'+id);
 const panel=document.createElement('div');panel.className='extra utility-pack';root.replaceChildren(panel);const get=k=>panel.querySelector(`[data-${k}]`);
 const type=cfg[5];let controls='',labels=['数字 A','数字 B','数字 C'];
 if(type==='text'){
   controls=textArea('输入文字','input');
   if(['u-text-split','u-text-join'].includes(id))controls+=field('分隔符（支持 \\n 代表换行）','sep','text',id==='u-text-split'?',':'，');
   if(['u-text-filter','u-text-findline'].includes(id))controls+=field('关键词（按字面匹配）','key');
   if(id==='u-text-indent')controls+=field('缩进空格数（负数表示移除）','size','number','2');
   if(id==='u-text-wrap')controls+=field('每行最多字符数','size','number','80');
 }else if(type==='math'){
   if(id==='u-number-seq')controls+=field('起点','a','number','1')+field('终点','b','number','10')+field('步长（正数）','c','number','1');
   else if(id==='u-factors')controls+=field('整数（1 至 1000000000）','a','number','60');
   else if(id==='u-circle')controls+=field('半径','a','number','5');
   else if(id==='u-rectangle')controls+=field('长','a','number','6')+field('宽','b','number','4');
   else if(id==='u-triangle')controls+=field('直角边 A','a','number','3')+field('直角边 B','b','number','4');
   else if(id==='u-temperature')controls+=field('摄氏度','a','number','25');
   else if(id==='u-byte')controls+=field('字节数','a','number','1048576');
   else if(id==='u-speed')controls+=field('公里 / 小时','a','number','100');
   else controls+=field(labels[0],'a','number','3')+field(labels[1],'b','number','4')+(id==='u-pythagorean'?field(labels[2],'c','number','5'):'');
 }else if(type==='date'){
   const today=new Date();const local=new Date(today.getTime()-today.getTimezoneOffset()*60000).toISOString().slice(0,10);
   controls+=field(id==='u-birthday-days'?'出生日期':'日期','date','date',local);
   if(id==='u-timestamp'||id==='u-timezone')controls+=field('时间（输入按 UTC 解释）','time','time','12:00');
   if(id==='u-timezone')controls+='<label>显示时区<select data-zone><option value="Asia/Shanghai">北京时间</option><option value="UTC">UTC</option><option value="America/New_York">纽约</option><option value="Europe/London">伦敦</option><option value="Asia/Tokyo">东京</option></select></label>';
 }else controls='<label>选择文件（最大 1 MiB）<input data-file type="file"></label>';
 panel.innerHTML=controls+'<button class="primary" type="button" data-run>处理</button>'+textArea('结果','result')+'<output data-status aria-live="polite"></output>';
 get('result').readOnly=true;let closed=false;
 get('run').onclick=async()=>{
  const val=k=>get(k)?.value, input=val('input')||'', lines=input.split(/\r?\n/);let output='';get('status').textContent='';get('result').value='';
  try{
   if(type==='text'){
    const sep=(val('sep')||'').replace(/\\n/g,'\n');
    switch(id){
     case 'u-text-split':if(!sep)throw Error('分隔符不能为空');output=input.split(sep).join('\n');break;
     case 'u-text-join':output=lines.join(sep);break;
     case 'u-text-filter':if(!val('key'))throw Error('请输入关键词');output=lines.filter(s=>s.includes(val('key'))).join('\n');break;
     case 'u-text-trim':output=lines.map(s=>s.trim()).join('\n');break;
     case 'u-text-unique-words':output=[...new Set(input.match(/[\p{L}\p{N}_]+/gu)||[])].join(' ');break;
     case 'u-text-spaces':output=input.replace(/ +/g,'_');break;
     case 'u-text-indent':{const n=integer(val('size'),'空格数');if(Math.abs(n)>40)throw Error('缩进最多 40 格');output=lines.map(s=>n>=0?' '.repeat(n)+s:s.replace(new RegExp('^ {0,'+(-n)+'}'),'' )).join('\n');break;}
     case 'u-text-wrap':{const n=integer(val('size'),'列宽');if(n<1||n>1000)throw Error('列宽限 1 至 1000');output=lines.flatMap(s=>{const chars=Array.from(s),chunks=[];for(let i=0;i<chars.length;i+=n)chunks.push(chars.slice(i,i+n).join(''));return chunks.length?chunks:[''];}).join('\n');break;}
     case 'u-text-hash':{const b=await crypto.subtle.digest('SHA-1',new TextEncoder().encode(input));output=[...new Uint8Array(b)].map(n=>n.toString(16).padStart(2,'0')).join('');break;}
     case 'u-text-random':{const a=lines.slice();for(let i=a.length-1;i>0;i--){const j=random(i+1);[a[i],a[j]]=[a[j],a[i]];}output=a.join('\n');break;}
     case 'u-text-findline':{if(!val('key'))throw Error('请输入关键词');output=lines.flatMap((s,i)=>s.includes(val('key'))?[`${i+1}: ${s}`]:[]).join('\n');break;}
     case 'u-html-strip':{const doc=new DOMParser().parseFromString(input,'text/html');doc.querySelectorAll('script,style,template,noscript').forEach(e=>e.remove());output=doc.body.textContent.trim();break;}
    }
   }else if(type==='math'){
    const a=finite(val('a'),'数字 A'),b=val('b')===undefined?0:finite(val('b'),'数字 B');
    switch(id){
     case 'u-number-seq':{const c=finite(val('c'),'步长');if(!(c>0))throw Error('步长必须大于零');const count=Math.floor(Math.abs(b-a)/c)+1;if(count>1000)throw Error('最多生成 1000 项');output=Array.from({length:count},(_,i)=>fmt(a+Math.sign(b-a||1)*i*c)).join(', ');break;}
     case 'u-factors':{const n=integer(val('a'),'整数');if(n<1||n>1e9)throw Error('整数限 1 至 1000000000');const factors=[];for(let i=1;i*i<=n;i++)if(n%i===0){factors.push(i);if(i!==n/i)factors.push(n/i)}output=factors.sort((x,y)=>x-y).join(', ');break;}
     case 'u-gcd':{let x=Math.abs(integer(val('a'),'数字 A')),y=Math.abs(integer(val('b'),'数字 B'));const A=x,B=y;while(y)[x,y]=[y,x%y];const l=x?(A/x)*B:0;if(!Number.isSafeInteger(l))throw Error('最小公倍数超出安全整数范围');output=`最大公约数 ${x}\n最小公倍数 ${l}`;break;}
     case 'u-circle':if(a<0)throw Error('半径不能为负');output=`周长 ${fmt(2*Math.PI*a)}\n面积 ${fmt(Math.PI*a*a)}`;break;
     case 'u-rectangle':if(a<0||b<0)throw Error('长宽不能为负');output=`面积 ${fmt(a*b)}\n周长 ${fmt(2*(a+b))}\n对角线 ${fmt(Math.hypot(a,b))}`;break;
     case 'u-triangle':if(a<=0||b<=0)throw Error('两条直角边必须大于零');output=`斜边 ${fmt(Math.hypot(a,b))}\n周长 ${fmt(a+b+Math.hypot(a,b))}\n面积 ${fmt(a*b/2)}`;break;
     case 'u-temperature':if(a< -273.15)throw Error('温度不能低于绝对零度');output=`${fmt(a)} °C\n${fmt(a*9/5+32)} °F\n${fmt(a+273.15)} K`;break;
     case 'u-byte':if(a<0)throw Error('字节数不能为负');output=`${fmt(a)} B\n${fmt(a/1024)} KiB\n${fmt(a/1048576)} MiB\n${fmt(a/1073741824)} GiB`;break;
     case 'u-speed':if(a<0)throw Error('速度不能为负');output=`${fmt(a)} km/h\n${fmt(a/3.6)} m/s\n${fmt(a/1.609344)} mph`;break;
     case 'u-pythagorean':{const c=finite(val('c'),'数字 C');if([a,b,c].some(n=>n<=0))throw Error('三条边必须大于零');const s=[a,b,c].sort((x,y)=>x-y);output=s[0]+s[1]<=s[2]?'不能构成三角形。':Math.abs(s[0]*s[0]+s[1]*s[1]-s[2]*s[2])<=1e-10*s[2]*s[2]?'这三条边组成直角三角形。':'这三条边不组成直角三角形。';break;}
    }
   }else if(type==='date'){
    const date=dateOf(val('date'));const now=new Date(),day=86400000;
    if(id==='u-birthday-days'){const today=new Date(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate()));let next=new Date(Date.UTC(today.getUTCFullYear(),date.getUTCMonth(),date.getUTCDate()));if(next<today)next=new Date(Date.UTC(today.getUTCFullYear()+1,date.getUTCMonth(),date.getUTCDate()));output=`距下一个生日 ${Math.round((next-today)/day)} 天（${next.toISOString().slice(0,10)}）`;}
    else if(id==='u-year-progress'){const start=Date.UTC(date.getUTCFullYear(),0,1),end=Date.UTC(date.getUTCFullYear()+1,0,1);output=`${val('date')} 是当年的第 ${Math.round((date-start)/day)+1} 天\n年度进度 ${fmt((date-start+day)/(end-start)*100)}%`;}
    else if(id==='u-week-number'){const d=new Date(date);d.setUTCDate(d.getUTCDate()+4-(d.getUTCDay()||7));const year=d.getUTCFullYear();const first=Date.UTC(year,0,1);output=`${year} 年 ISO 第 ${Math.ceil((((d-first)/day)+1)/7)} 周`;}
    else {const time=val('time');if(!/^\d\d:\d\d$/.test(time))throw Error('请填写时间');const d=new Date(val('date')+'T'+time+':00Z');if(Number.isNaN(d.getTime()))throw Error('日期时间无效');output=id==='u-timestamp'?`Unix 秒 ${Math.floor(d.getTime()/1000)}\nUnix 毫秒 ${d.getTime()}`:new Intl.DateTimeFormat('zh-CN',{timeZone:val('zone'),dateStyle:'full',timeStyle:'long',hour12:false}).format(d);}
   }else {const file=get('file').files?.[0];if(!file)throw Error('请选择文件');if(file.size>1048576)throw Error('文件不得大于 1 MiB');output=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('文件读取失败'));reader.readAsDataURL(file)});}
   if(closed)return;get('result').value=output;get('status').textContent=output?'处理完成。':'结果为空。';
  }catch(error){if(!closed)get('status').textContent=error.message||'处理失败。';}
 };
 return()=>{closed=true;panel.remove();};
};
})();