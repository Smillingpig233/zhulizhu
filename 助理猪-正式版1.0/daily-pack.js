(() => {
  'use strict';
  const catalog = [
    ['bmi','BMI 计算器','生活计算','⚖️','#4b7bec','按身高体重计算 BMI 与健康区间'],
    ['tip','小费计算器','生活计算','💳','#e67e22','计算小费、总额与人均分摊'],
    ['split','账单分摊','生活计算','🧾','#16a085','多人分摊账单并处理小数'],
    ['discount','折扣计算器','生活计算','🏷️','#9b59b6','计算折后价与节省金额'],
    ['percent','百分比工具','数学','％','#2980b9','求百分比、增减幅度与占比'],
    ['average','平均数计算器','数学','∑','#8e44ad','计算一组数的平均值、中位数和总和'],
    ['quadratic','一元二次方程','数学','x²','#c0392b','求解 ax²+bx+c=0 的根'],
    ['fraction','分数运算','数学','½','#2c3e50','进行分数加减乘除并约分'],
    ['prime','质数检测','数学','🔢','#27ae60','判断整数是否为质数并列出因数'],
    ['age','年龄计算器','日期时间','🎂','#d35400','根据出生日期计算周岁与下次生日'],
    ['dateadd','日期加减','日期时间','📅','#3498db','在日期上加减天数得到新日期'],
    ['weekday','星期查询','日期时间','🗓️','#1abc9c','查询日期是星期几和年内第几天'],
    ['compound','复利计算器','生活计算','📈','#2ecc71','估算定期投入的复利终值'],
    ['unitprice','单价比较','生活计算','🛒','#f39c12','比较不同包装的每单位价格'],
    ['randompick','随机选择','随机','🎲','#8e44ad','从候选列表中公平随机抽取一项']
  ];
  window.dailyPackCatalog = catalog;
  const gcd = (a,b) => { a=Math.abs(a); b=Math.abs(b); while(b){const t=a%b;a=b;b=t;} return a||1; };
  const num = (v, name) => { if (String(v).trim()==='') throw Error(name+'请输入有效数字。'); const n=Number(v); if (!Number.isFinite(n)) throw Error(name+'请输入有效数字。'); return n; };
  const date = v => { const d=new Date(v+'T00:00:00'); if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(d.getTime()) || new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10)!==v) throw Error('请输入有效日期。'); return d; };
  const fmt = n => Number(n.toFixed(6)).toLocaleString('zh-CN');
  function field(label, key, type='number', value='') { return `<label>${label}<input data-k="${key}" type="${type}" value="${value}" ${type==='number'?'step="any"':''}></label>`; }
  function mount(id, root) {
    const panel=document.createElement('div'); panel.className='extra daily-pack'; root.replaceChildren(panel);
    const inputs=()=>Object.fromEntries([...panel.querySelectorAll('[data-k]')].map(e=>[e.dataset.k,e.value]));
    const result=document.createElement('output'); result.setAttribute('role','status'); result.setAttribute('aria-live','polite');
    const run=document.createElement('button'); run.type='button'; run.className='primary'; run.textContent='计算';
    const set=(text, bad=false)=>{ result.textContent=text; result.style.color=bad?'#b42318':''; };
    let body='';
    if(id==='bmi') body=field('身高（厘米）','h','number','170')+field('体重（公斤）','w','number','65');
    if(id==='tip') body=field('账单金额','bill','number','100')+field('小费比例（%）','rate','number','15')+field('人数','people','number','1');
    if(id==='split') body=field('账单总额','bill','number','100')+field('人数','people','number','2')+field('每人额外服务费','extra','number','0');
    if(id==='discount') body=field('原价','price','number','100')+field('折扣（%）','rate','number','20');
    if(id==='percent') body=field('数值 A','a','number','20')+field('数值 B','b','number','80')+`<select data-k="mode"><option value="of">A 是 B 的百分之</option><option value="change">从 A 到 B 的变化率</option><option value="add">A 增加 B%</option></select>`;
    if(id==='average') body=`<label>数字列表（逗号或空格分隔）<textarea data-k="list" rows="4" placeholder="例如 12, 8, 15, 10"></textarea></label>`;
    if(id==='quadratic') body=field('a（不能为 0）','a','number','1')+field('b','b','number','-3')+field('c','c','number','2');
    if(id==='fraction') body=field('分子 1','a','number','1')+field('分母 1','b','number','2')+field('分子 2','c','number','1')+field('分母 2','d','number','3')+`<select data-k="op"><option>+</option><option>-</option><option>×</option><option>÷</option></select>`;
    if(id==='prime') body=field('整数','n','number','97');
    const today=new Date(), localDay=new Date(today.getTime()-today.getTimezoneOffset()*60000).toISOString().slice(0,10);
    if(id==='age') body=field('出生日期','birth','date',`${today.getFullYear()-30}-${localDay.slice(5)}`);
    if(id==='dateadd') body=field('起始日期','start','date',localDay)+field('增加天数（可负）','days','number','30');
    if(id==='weekday') body=field('日期','day','date',localDay);
    if(id==='compound') body=field('每期投入','deposit','number','1000')+field('年利率（%）','rate','number','3')+field('年数','years','number','10')+field('每年投入次数','times','number','12');
    if(id==='unitprice') body=`<label>商品 A（名称可选）<input data-k="nameA" value="商品 A"></label>`+field('A 的价格','priceA','number','10')+field('A 的数量','qtyA','number','500')+`<label>商品 B（名称可选）<input data-k="nameB" value="商品 B"></label>`+field('B 的价格','priceB','number','15')+field('B 的数量','qtyB','number','800');
    if(id==='randompick') body=`<label>候选项（每行一项）<textarea data-k="items" rows="6" placeholder="输入候选项"></textarea></label>`;
    panel.innerHTML=`<div style="display:grid;gap:10px">${body}</div>`;
    panel.append(run,result);
    const calculate=()=>{ try { const v=inputs(); let out='';
      if(id==='bmi'){const h=num(v.h,'身高');const w=num(v.w,'体重');if(h<=0||w<=0)throw Error('身高和体重必须大于 0。');const b=w/(h/100)**2;out=`BMI ${fmt(b)}：${b<18.5?'偏瘦':b<24?'正常':b<28?'超重':'肥胖'}`;}
      if(id==='tip'){const b=num(v.bill,'账单');const r=num(v.rate,'比例');const p=num(v.people,'人数');if(b<0||r<0||!Number.isSafeInteger(p)||p<=0)throw Error('账单、比例不能为负，人数须为正整数。');out=`小费 ${fmt(b*r/100)}，合计 ${fmt(b*(1+r/100))}，每人 ${fmt(b*(1+r/100)/p)}`;}
      if(id==='split'){const b=num(v.bill,'账单');const p=num(v.people,'人数');const e=num(v.extra,'额外费用');if(b<0||e<0||!Number.isSafeInteger(p)||p<=0)throw Error('账单及额外费用不能为负，人数须为正整数。');out=`每人应付 ${fmt((b+e*p)/p)}（含每人额外费用 ${fmt(e)}）`}
      if(id==='discount'){const p=num(v.price,'原价');const r=num(v.rate,'折扣');if(p<0||r<0||r>100)throw Error('原价不能为负，折扣须在 0–100。');out=`折后价 ${fmt(p*(1-r/100))}，节省 ${fmt(p*r/100)}`;}
      if(id==='percent'){const a=num(v.a,'A');const b=num(v.b,'B');if(v.mode==='of'){if(b===0)throw Error('B 不能为 0。');out=`A 是 B 的 ${fmt(a/b*100)}%。`;}else if(v.mode==='change'){if(a===0)throw Error('A 不能为 0。');out=`变化率 ${fmt((b-a)/Math.abs(a)*100)}%。`;}else out=`增加后为 ${fmt(a*(1+b/100))}。`;}
      if(id==='average'){const arr=v.list.split(/[ ,，\s]+/).filter(Boolean).map(x=>num(x,'列表'));if(!arr.length)throw Error('请至少输入一个数字。');const s=[...arr].sort((a,b)=>a-b);out=`总和 ${fmt(arr.reduce((x,y)=>x+y,0))}，平均数 ${fmt(arr.reduce((x,y)=>x+y,0)/arr.length)}，中位数 ${fmt(s.length%2?s[(s.length-1)/2]:(s[s.length/2-1]+s[s.length/2])/2)}`;}
      if(id==='quadratic'){const a=num(v.a,'a'),b=num(v.b,'b'),c=num(v.c,'c');if(a===0)throw Error('a 不能为 0。');const d=b*b-4*a*c;if(d<0)out='无实数根。';else if(d===0)out=`重根 x = ${fmt(-b/(2*a))}`;else out=`x₁ = ${fmt((-b+Math.sqrt(d))/(2*a))}，x₂ = ${fmt((-b-Math.sqrt(d))/(2*a))}`;}
      if(id==='fraction'){let a=num(v.a,'分子 1'),b=num(v.b,'分母 1'),c=num(v.c,'分子 2'),d=num(v.d,'分母 2');if(![a,b,c,d].every(x=>Number.isSafeInteger(x)&&Math.abs(x)<=1000000))throw Error('分子与分母必须是绝对值不超过 100 万的整数。');if(!b||!d)throw Error('分母不能为 0。');let n, q;if(v.op==='+'){n=a*d+c*b;q=b*d}else if(v.op==='-'){n=a*d-c*b;q=b*d}else if(v.op==='×'){n=a*c;q=b*d}else{if(c===0)throw Error('不能除以 0。');n=a*d;q=b*c;}const g=gcd(n,q);q/=g;n/=g;if(q<0){q=-q;n=-n;}out=`结果 ${n}/${q}${q===1?'（即 '+n+'）':''}`;}
      if(id==='prime'){const n=num(v.n,'整数');if(!Number.isSafeInteger(n)||n<2||n>1e9)throw Error('请输入 2 到 10 亿之间的整数。');let factors=[];for(let i=1;i*i<=n;i++)if(n%i===0){factors.push(i);if(i*i!==n)factors.push(n/i);}out=(factors.length===2?`${n} 是质数。`:`${n} 不是质数，因数：${factors.sort((a,b)=>a-b).join('、')}`);}
      if(id==='age'){const b=date(v.birth), now=new Date();if(b>now)throw Error('出生日期不能晚于今天。');let years=now.getFullYear()-b.getFullYear();const before= new Date(now.getFullYear(),b.getMonth(),b.getDate())>now;if(before)years--;const next=new Date(now.getFullYear()+(before?0:1),b.getMonth(),b.getDate());out=`周岁 ${years} 岁；下次生日：${next.toLocaleDateString('zh-CN')}`;}
      if(id==='dateadd'){const d=date(v.start), days=num(v.days,'天数');if(!Number.isInteger(days))throw Error('天数须为整数。');d.setDate(d.getDate()+days);out=`结果日期：${d.toLocaleDateString('zh-CN')}`;}
      if(id==='weekday'){const d=date(v.day), ordinal=Math.round((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-Date.UTC(d.getFullYear(),0,1))/86400000)+1;out=`${d.toLocaleDateString('zh-CN',{weekday:'long'})}，今年第 ${ordinal} 天。`;}
      if(id==='compound'){const p=num(v.deposit,'投入'),r=num(v.rate,'利率')/100,y=num(v.years,'年数'),n=num(v.times,'次数');if(p<0||r<0||r>1||y<0||y>100||!Number.isSafeInteger(n)||n<1||n>365||!Number.isSafeInteger(y))throw Error('投入非负；年利率 0–100%；年数为 0–100 整数；每年次数为 1–365 整数。');const periods=n*y, rate=r/n, principal=p*periods, total=rate?p*Math.expm1(periods*Math.log1p(rate))/rate:principal;out=`预计终值 ${fmt(total)}，本金 ${fmt(principal)}，收益 ${fmt(total-principal)}`;}
      if(id==='unitprice'){const pa=num(v.priceA,'A 价格'),qa=num(v.qtyA,'A 数量'),pb=num(v.priceB,'B 价格'),qb=num(v.qtyB,'B 数量');if(pa<0||pb<0||qa<=0||qb<=0)throw Error('价格不能为负，数量须大于 0。');const ua=pa/qa,ub=pb/qb;out=`${v.nameA||'商品 A'} 单价 ${fmt(ua)}；${v.nameB||'商品 B'} 单价 ${fmt(ub)}。更划算：${ua<=ub?(v.nameA||'商品 A'):(v.nameB||'商品 B')}`;}
      if(id==='randompick'){const arr=v.items.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);if(!arr.length)throw Error('请至少输入一个候选项。');out=`抽中：${arr[Math.floor(Math.random()*arr.length)]}（共 ${arr.length} 项）`;}
      set(out);
    } catch(e){set(e.message||'输入有误。',true);} };
    run.onclick=calculate; return () => panel.remove();
  }
  window.dailyPackTool = mount;
})();
