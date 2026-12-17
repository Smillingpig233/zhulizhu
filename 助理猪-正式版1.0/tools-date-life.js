(() => {
'use strict';
const C = '#dce9e0';
const catalog = [
 ['z-world-clock','世界时钟','日期时间','🌍',C,'查看常用城市的当前时间'],
 ['z-stopwatch','在线秒表','日期时间','⏱',C,'计时、暂停与记录圈时'],
 ['z-countdown','在线倒计时','日期时间','⌛',C,'设定秒数并倒计时'],
 ['z-calendar','日历生成器','日期时间','🗓',C,'查看指定年月的月历'],
 ['z-workday','工作日计算器','日期时间','▦',C,'统计区间内周一至周五的天数'],
 ['z-date-format','日期格式化','日期时间','◷',C,'按模板输出日期和时间'],
 ['z-leap-year','闰年查询','日期时间','📅',C,'判断闰年并列出范围内闰年'],
 ['z-bmr','基础代谢计算','生活计算','⚖',C,'估算基础代谢与日常热量消耗'],
 ['z-body-fat','体脂率估算','生活计算','📏',C,'按美国海军围度公式估算体脂率'],
 ['z-shelf-life','保质期计算','生活计算','📅',C,'按生产日期和保质天数推算到期日'],
 ['z-fuel','油耗计算','生活计算','⛽',C,'计算百公里油耗与每公里费用'],
 ['z-loan','贷款利息计算','生活计算','¥',C,'等额本息与等额本金还款估算'],
 ['z-retirement','退休储蓄计算','生活计算','📈',C,'按目标金额倒算每月存款'],
 ['z-social','五险一金估算','生活计算','▤',C,'按个人缴费比例估算缴纳额'],
 ['z-id-card','身份证号码验证','生活计算','▣',C,'校验18位身份证校验码并解析生日性别'],
 ['z-bank-card','银行卡号校验','生活计算','▧',C,'使用 Luhn 算法校验卡号']
];
window.newDateLifeCatalog=catalog;
function mount(id,root){
 const p=document.createElement('div');p.className='extra';root.replaceChildren(p);
 const field=(name,key,type='text',value='')=>`<label>${name}<input data-k="${key}" type="${type}" value="${value}"></label>`;
 const today=new Date(),day=`${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`;
 const forms={
 'z-world-clock':`<label>城市<select data-k="city"><option value="Asia/Shanghai">北京/上海</option><option value="Asia/Tokyo">东京</option><option value="Europe/London">伦敦</option><option value="Europe/Paris">巴黎</option><option value="America/New_York">纽约</option><option value="America/Los_Angeles">洛杉矶</option><option value="Australia/Sydney">悉尼</option><option value="UTC">UTC</option></select></label>`,
 'z-stopwatch':'<p>点击开始，暂停时可以继续，点击“记圈”保存时间。</p>',
 'z-countdown':field('倒计时秒数（1–86400）','seconds','number','60'),
 'z-calendar':field('年份（1900–2100）','year','number',String(today.getFullYear()))+field('月份（1–12）','month','number',String(today.getMonth()+1)),
 'z-workday':field('开始日期','start','date',day)+field('结束日期','end','date',day)+field('额外排除的休假日期（逗号或换行分隔 YYYY-MM-DD）','holidays')+field('周末补班日期（逗号或换行分隔 YYYY-MM-DD）','workingWeekends'),
 'z-date-format':field('日期和时间','time','datetime-local',`${day}T12:00`)+field('模板：YYYY MM DD HH mm ss','template','text','YYYY-MM-DD HH:mm:ss'),
 'z-leap-year':field('开始年份','start','number','2024')+field('结束年份','end','number','2050'),
 'z-bmr':field('体重（kg）','weight','number','65')+field('身高（cm）','height','number','170')+field('年龄（岁）','age','number','30')+'<label>生理性别<select data-k="sex"><option value="male">男</option><option value="female">女</option></select></label>'+field('活动系数（1.2–1.9）','factor','number','1.2'),
 'z-body-fat':field('身高（cm）','height','number','170')+field('腰围（cm）','waist','number','82')+field('颈围（cm）','neck','number','38')+'<label>生理性别<select data-k="sex"><option value="male">男</option><option value="female">女</option></select></label>'+field('臀围（女性，cm）','hip','number','95'),
 'z-shelf-life':field('生产日期','start','date',day)+field('保质期（天）','days','number','30'),
 'z-fuel':field('里程（km）','distance','number','300')+field('加油量（L）','liters','number','25')+field('油价（元/L）','price','number','8'),
 'z-loan':field('贷款本金（元）','principal','number','100000')+field('年利率（%）','rate','number','3.5')+field('期数（月）','months','number','120')+'<label>方式<select data-k="mode"><option value="annuity">等额本息</option><option value="principal">等额本金</option></select></label>',
 'z-retirement':field('储蓄目标（元）','target','number','1000000')+field('已有储蓄（元）','current','number','100000')+field('年收益率（%）','rate','number','3')+field('计划年数','years','number','20'),
 'z-social':field('税前月薪（元）','salary','number','10000')+field('养老个人比例（%）','pension','number','8')+field('医疗个人比例（%）','medical','number','2')+field('失业个人比例（%）','unemployment','number','0.5')+field('公积金个人比例（%）','fund','number','12'),
 'z-id-card':field('身份证号','value'), 'z-bank-card':field('银行卡号','value')
 };
 p.innerHTML=`<div style="display:grid;gap:10px">${forms[id]||''}</div>`;
 const button=document.createElement('button');button.className='primary';button.type='button';button.textContent=id==='z-stopwatch'?'开始':id==='z-countdown'?'开始倒计时':'计算';
 const output=document.createElement('pre');output.setAttribute('role','status');output.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere';p.append(button,output);
 let clock=0,started=0,elapsed=0,laps=[],remaining=0;
 const v=k=>p.querySelector(`[data-k="${k}"]`)?.value??'';
 const n=(k,lo=-Infinity,hi=Infinity)=>{const s=v(k).trim(),x=Number(s);if(!s||!Number.isFinite(x)||x<lo||x>hi)throw Error(`${k} 请输入 ${lo} 到 ${hi} 范围内的数字。`);return x};
 const d=k=>{const s=v(k),x=new Date(`${s}T12:00:00`);if(!/^\d{4}-\d\d-\d\d$/.test(s)||Number.isNaN(+x)||`${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`!==s)throw Error('请输入有效日期。');return x};
 const fmt=x=>Number(x.toFixed(2)).toLocaleString('zh-CN');
 const show=()=>{try{let result='';
 if(id==='z-world-clock')result=new Intl.DateTimeFormat('zh-CN',{timeZone:v('city'),dateStyle:'full',timeStyle:'medium'}).format(new Date());
 if(id==='z-calendar'){const y=n('year',1900,2100),m=n('month',1,12);if(!Number.isInteger(y)||!Number.isInteger(m))throw Error('年月必须是整数。');const first=(new Date(y,m-1,1).getDay()+6)%7,last=new Date(y,m,0).getDate(),cells=Array(first).fill('  ');for(let i=1;i<=last;i++)cells.push(String(i).padStart(2,' '));result=`${y} 年 ${m} 月\n一  二  三  四  五  六  日\n`+Array.from({length:Math.ceil(cells.length/7)},(_,i)=>cells.slice(i*7,i*7+7).join('  ')).join('\n')}
 if(id==='z-workday'){const start=d('start'),end=d('end');if(end<start||(+end-+start)/86400000>36600)throw Error('结束日期须不早于开始日期，区间不能超过100年。');const parseDates=key=>{const values=v(key).split(/[\s,，]+/).filter(Boolean),dates=new Set();if(values.length>36600)throw Error('自定义日期数量过多。');for(const value of values){const parsed=new Date(`${value}T12:00:00`);if(!/^\d{4}-\d\d-\d\d$/.test(value)||Number.isNaN(+parsed)||`${parsed.getFullYear()}-${String(parsed.getMonth()+1).padStart(2,'0')}-${String(parsed.getDate()).padStart(2,'0')}`!==value)throw Error(`无效的自定义日期：${value}`);dates.add(value)}return dates};const holidays=parseDates('holidays'),workingWeekends=parseDates('workingWeekends');if([...holidays].some(date=>workingWeekends.has(date)))throw Error('同一天不能同时设为休假和补班。');let work=0,weekend=0,excluded=0,added=0;for(let day=new Date(start);day<=end;day.setDate(day.getDate()+1)){const key=`${day.getFullYear()}-${String(day.getMonth()+1).padStart(2,'0')}-${String(day.getDate()).padStart(2,'0')}`;if(day.getDay()===0||day.getDay()===6){weekend++;if(workingWeekends.has(key)){work++;added++}}else if(holidays.has(key))excluded++;else work++}result=`工作日 ${work} 天，原周末 ${weekend} 天，排除休假 ${excluded} 天，计入补班 ${added} 天。未内置法定节假日及调休表，请按所需年份填写。`}
 if(id==='z-date-format'){const date=new Date(v('time'));if(Number.isNaN(+date))throw Error('请输入有效日期时间。');const a={YYYY:String(date.getFullYear()),MM:String(date.getMonth()+1).padStart(2,'0'),DD:String(date.getDate()).padStart(2,'0'),HH:String(date.getHours()).padStart(2,'0'),mm:String(date.getMinutes()).padStart(2,'0'),ss:String(date.getSeconds()).padStart(2,'0')};result=v('template').replace(/YYYY|MM|DD|HH|mm|ss/g,k=>a[k])}
 if(id==='z-leap-year'){const a=n('start',1,9999),b=n('end',1,9999);if(!Number.isInteger(a)||!Number.isInteger(b)||b<a||b-a>500)throw Error('请输入有效的年份区间，最多500年。');const years=[];for(let y=a;y<=b;y++)if(y%4===0&&(y%100!==0||y%400===0))years.push(y);result=years.length?`闰年共 ${years.length} 个：${years.join('、')}`:'此范围没有闰年。'}
 if(id==='z-bmr'){const w=n('weight',1,1000),h=n('height',50,300),age=n('age',1,130),factor=n('factor',1.2,1.9);const b=10*w+6.25*h-5*age+(v('sex')==='male'?5:-161);result=`基础代谢约 ${fmt(b)} 千卡/日；每日总消耗约 ${fmt(b*factor)} 千卡/日。（估算值）`}
 if(id==='z-body-fat'){const h=n('height',50,300),w=n('waist',1,400),neck=n('neck',1,200),female=v('sex')==='female',hip=female?n('hip',1,400):0,measure=w-neck+(female?hip:0);if(measure<=0)throw Error('围度数值不合理。');const inches=x=>x/2.54;const body=female?163.205*Math.log10(inches(measure))-97.684*Math.log10(inches(h))-104.912:86.010*Math.log10(inches(measure))-70.041*Math.log10(inches(h))+36.76;if(!Number.isFinite(body)||body<=0||body>=100)throw Error('围度组合超出此估算公式适用范围，请核对单位和测量位置。');result=`体脂率估算 ${fmt(body)}%。围度估算仅供参考。`}
 if(id==='z-shelf-life'){const date=d('start'),days=n('days',0,36500);if(!Number.isInteger(days))throw Error('天数须为整数。');date.setDate(date.getDate()+days);result=`预计到期：${date.toLocaleDateString('zh-CN')}；以包装说明为准。`}
 if(id==='z-fuel'){const distance=n('distance',0.001),liters=n('liters',0),price=n('price',0);result=`百公里油耗 ${fmt(liters/distance*100)} L，费用 ${fmt(liters*price)} 元，每公里 ${fmt(liters*price/distance)} 元。`}
 if(id==='z-loan'){const principal=n('principal',0.01),rate=n('rate',0,100)/1200,months=n('months',1,1200);if(!Number.isInteger(months))throw Error('期数必须是整数。');if(v('mode')==='annuity'){const payment=rate?principal*rate/(1-(1+rate)**(-months)):principal/months;result=`每月 ${fmt(payment)} 元；总利息 ${fmt(payment*months-principal)} 元。`}else{const first=principal/months+principal*rate,last=principal/months+principal/months*rate,total=rate*principal*(months+1)/2;result=`首月 ${fmt(first)} 元，末月 ${fmt(last)} 元；总利息 ${fmt(total)} 元。`}}
 if(id==='z-retirement'){const target=n('target',0),current=n('current',0),rate=n('rate',0,100)/1200,years=n('years',1,100),months=Math.round(years*12),growth=(1+rate)**months,required=rate?(target-current*growth)*rate/(growth-1):(target-current)/months;result=`每月需存约 ${fmt(Math.max(0,required))} 元；按月末存入、月复利估算。`}
 if(id==='z-social'){const salary=n('salary',0),keys=['pension','medical','unemployment','fund'],parts=keys.map(k=>n(k,0,100)),total=parts.reduce((a,b)=>a+b,0);if(total>100)throw Error('合计比例不能超过 100%。');result=`个人缴纳约 ${fmt(salary*total/100)} 元/月；参考税前余额 ${fmt(salary*(1-total/100))} 元（尚未扣个税及其他费用）。`}
 if(id==='z-id-card'){const code=v('value').trim().toUpperCase();if(!/^[1-9]\d{16}[\dX]$/.test(code))throw Error('请输入18位身份证号码。');const date=code.slice(6,14),x=new Date(`${date.slice(0,4)}-${date.slice(4,6)}-${date.slice(6,8)}T12:00:00`);if(Number.isNaN(+x)||`${x.getFullYear()}${String(x.getMonth()+1).padStart(2,'0')}${String(x.getDate()).padStart(2,'0')}`!==date)throw Error('出生日期无效。');const weights=[7,9,10,5,8,4,2,1,6,3,7,9,10,5,8,4,2],check='10X98765432'[[...code.slice(0,17)].reduce((s,ch,i)=>s+Number(ch)*weights[i],0)%11];result=`校验码${check===code[17]?'正确':'错误，应为 '+check}；生日 ${date.slice(0,4)}-${date.slice(4,6)}-${date.slice(6,8)}；${Number(code[16])%2?'男':'女'}。不保存输入。`}
 if(id==='z-bank-card'){const text=v('value').replace(/[\s-]/g,'');if(!/^\d{12,19}$/.test(text))throw Error('请输入12–19位数字卡号。');let sum=0,twice=false;for(let i=text.length-1;i>=0;i--){let digit=Number(text[i]);if(twice){digit*=2;if(digit>9)digit-=9}sum+=digit;twice=!twice}result=`Luhn 校验${sum%10===0?'通过':'未通过'}；这不能证明卡号真实有效。`}
 output.style.color='';output.textContent=result;
 }catch(e){output.style.color='#b42318';output.textContent=e.message||String(e)}};
 if(id==='z-world-clock'){show();clock=setInterval(show,1000);button.onclick=show}
 else if(id==='z-stopwatch'){const render=()=>{output.textContent=`${((elapsed+(started?performance.now()-started:0))/1000).toFixed(2)} 秒`+(laps.length?'\n圈时：'+laps.map((x,i)=>`\n${i+1}. ${x.toFixed(2)} 秒`).join(''):'')};const lap=document.createElement('button');lap.type='button';lap.textContent='记圈';p.append(lap);lap.onclick=()=>{if(started){laps.push((elapsed+performance.now()-started)/1000);render()}};button.onclick=()=>{if(started){elapsed+=performance.now()-started;started=0;clearInterval(clock);button.textContent='继续'}else{started=performance.now();clock=setInterval(render,30);button.textContent='暂停'}render()};render()}
 else if(id==='z-countdown'){button.onclick=()=>{if(clock){clearInterval(clock);clock=0;button.textContent='开始倒计时';return}try{remaining=n('seconds',1,86400);if(!Number.isInteger(remaining))throw Error('秒数须为整数。');const finish=Date.now()+remaining*1000;button.textContent='停止';const render=()=>{remaining=Math.max(0,Math.ceil((finish-Date.now())/1000));output.textContent=`剩余 ${Math.floor(remaining/60)} 分 ${String(remaining%60).padStart(2,'0')} 秒`;if(!remaining){clearInterval(clock);clock=0;button.textContent='开始倒计时'}};render();clock=setInterval(render,250)}catch(e){output.textContent=e.message}}}
 else button.onclick=show;
 return()=>{clearInterval(clock);p.remove()};
}
window.newDateLifeTool=mount;
})();
