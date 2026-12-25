(() => {
  const initial = [
    ['compress','图片压缩','图片','▧','#d5e7cf','一次压缩最多 10 张，成功结果可单独下载或打包 ZIP。'],
    ['resize','图片改尺寸','图片','⤢','#d7e8e4','按像素调整图片宽高。'],
    ['imgpdf','图片转 PDF','PDF','↗','#f6d8c8','把多张 JPG、PNG 合成一本 PDF。'],
    ['pdfimg','PDF 转图片','PDF','▧','#f6d8c8','把选定的一页导出为 PNG 图片。'],
    ['pdftext','PDF 转文本','PDF','Tt','#f6d8c8','提取文字层，保存为 TXT。'],
    ['pdfpages','提取 PDF 页面','PDF','▥','#f6d8c8','按页码范围导出一份新文档。'],
    ['pdf','合并 PDF','PDF','▤','#f6d8c8','将多份文档按顺序合成一份。'],
    ['units','单位换算','换算','⇄','#d7e8e4','换算长度、重量、温度和文件大小。'],
    ['dates','日期间隔','日期时间','▦','#f0dfaf','计算两个日期之间的天数。'],
    ['lines','文本去重','文本','≡','#dcddef','逐行去重，保留首次出现的顺序。'],
    ['count','字数统计','文本','Aa','#ebdfbf','输入或粘贴文字，即时查看字数。'],
    ['json','JSON 格式化','开发','{ }','#dcddef','整理缩进，检查 JSON 格式。'],
    ['timer','番茄钟','专注','◷','#f0dfaf','给手头的事留一段专注时间。'],
    ['password','密码生成器','开发','✦','#ead4b9','生成本机随机密码，支持长度与符号选择。'],
    ['base64','Base64 编解码','开发','B64','#dcddef','在浏览器本机处理中文和 Base64。'],
    ['urlcode','URL 编解码','开发','%','#d7e8e4','编码或还原网址参数和特殊字符。'],
    ['sortlines','逐行排序','文本','☷','#dcddef','按拼音、数字或长度整理文本行。'],
    ['replace','查找替换','文本','↔','#e8ded4','批量替换文字，查看替换次数。'],
    ['colors','颜色速查','设计','◉','#f5d6d0','拾取颜色，查看 HEX 和 RGB 值。']
  ];
  const el = id => document.getElementById(id);
  const groups = ['PDF','图片','图片生成','视频','音频','文本','开发','设计','随机','数学','换算','生活计算','日期时间','专注','网络SEO','密码安全','写作内容','趣味娱乐','实用杂项','小游戏'];
  // 只显示已加载且可打开的工具。完整性由发布测试检查，单个脚本缺失时保留其余入口。
  const tools = [], byId = new Map(), mounts = new Map();
  const missing = new Set();
  function register(entry, mount) {
    if (!Array.isArray(entry) || entry.length!==6 || !groups.includes(entry[2]) ||
        typeof entry[0]!=='string' || byId.has(entry[0]) || typeof mount!=='function') {
      missing.add(entry?.[1] || '工具目录');
      return;
    }
    tools.push(entry);
    byId.set(entry[0],entry);
    mounts.set(entry[0],mount);
  }
  const baseHandlers = {
    compressTool:['compress'], pdfTool:['imgpdf','pdfimg','pdftext','pdfpages'],
    fileTool:['resize','pdf'], extraTool:['units','dates','lines'], dailyTool:['count','json','timer'],
    securityTool:['password','base64','urlcode'], moreTool:['sortlines','replace','colors']
  };
  for (const entry of initial) {
    const key=Object.keys(baseHandlers).find(name=>baseHandlers[name].includes(entry[0]));
    register(entry,window[key]);
  }

  const utilityIds = new Set(['u-text-split','u-text-join','u-text-filter','u-text-trim','u-text-unique-words','u-text-indent','u-text-wrap','u-text-findline','u-number-seq','u-factors','u-gcd','u-circle','u-rectangle','u-triangle','u-temperature','u-byte','u-birthday-days','u-year-progress','u-week-number','u-timestamp','u-timezone','u-data-url']);
  const packs = [
    ['imagePack','图片',8], ['devPack','开发',8], ['creativePack','设计',8],
    ['textPack','文本',12], ['dailyPack','日常',11], ['documentPack','文档',15],
    ['mediaPack','音视频',25], ['utilityPack','实用工具',22],
    ['newTextEncode','文本编码'], ['newDevMath','开发与数学'], ['newDateLife','日期与生活'],
    ['newVisualSecurity','图形与安全'], ['newWritingSeo','写作与 SEO'], ['newRemaining','实用杂项'],
    ['newGamesExtra','休闲娱乐'], ['newFunFour','趣味工具'], ['newLocaleCode','语言转换'],
    ['newFormatsCodes','格式与条码'], ['newImageMisc','图片工具'], ['newNetworkQueries','网络查询'],
    ['newSecurityImage','安全与图片'], ['newDevFinal','开发扩展'], ['newMathDateFinal','数学与日期'],
    ['newMiscFinal','其他扩展'], ['officeExcelWord','Excel 转 Word'], ['officeWordPdf','Word 转 PDF'],
    ['officeSpreadsheetPdf','Excel 转 PDF'], ['officeWordExcel','Word 转 Excel'], ['officePdfWord','PDF 转 Word']
  ];
  for (const [key,label,limit] of packs) {
    let catalog = window[key+'Catalog'];
    const mount = window[key+'Tool'];
    if (!Array.isArray(catalog) || !catalog.length || typeof mount!=='function' ||
        (key==='officeSpreadsheetPdf' && typeof window.officeExcelWordRead!=='function') ||
        (key==='officeWordExcel' && typeof window.officeWordPdfTest?.readDocx!=='function')) {
      missing.add(label);
      continue;
    }
    if (key==='utilityPack') catalog=catalog.filter(tool=>utilityIds.has(tool?.[0]));
    if (limit && catalog.length<limit) missing.add(label);
    for (const tool of catalog.slice(0,limit)) {
      if (key==='newVisualSecurity' && tool) {
        register(['vs-'+tool.id,tool.name,tool.category,'✦','#d7e8e4','本地运行的'+tool.name],(id,root)=>mount(id.slice(3),root));
      } else register(tool,mount);
    }
  }
  const hasIcons = typeof window.deskIcon==='function' && typeof window.deskBadge==='function';
  if (!hasIcons) missing.add('工作台图标');
  if (typeof window.deskFlow?.attach!=='function') missing.add('文件接力');
  function notice(message='') {
    const details = [...missing].slice(0,3).join('、')+(missing.size>3?'等':'');
    const node = el('loadNotice');
    if (!node) return;
    node.textContent=message || (details ? details+'未加载，其他工具仍可使用。请刷新页面重试。' : '');
    node.hidden=!node.textContent;
  }
  notice();
  document.querySelectorAll('#quick [data-shortcut]').forEach(button=>{
    button.hidden=!byId.has(button.dataset.shortcut);
  });
  const sections = {
    文档: ['PDF'], 图片: ['图片','图片生成'], 音视频: ['视频','音频'], 文本: ['文本'],
    日常: ['换算','生活计算','日期时间','专注'],
    进阶工具: ['开发','数学','设计','网络SEO','密码安全','写作内容','实用杂项'],
    休闲娱乐: ['随机','趣味娱乐','小游戏']
  };
  const sectionOf = new Map(Object.entries(sections).flatMap(([name, members]) => members.map(group => [group,name])));
  const shortNames = {
    'office-word-pdf':'Word 转 PDF', 'office-pdf-word':'PDF 转 Word',
    'office-excel-word':'Excel 转 Word', 'office-word-excel':'Word 转 Excel',
    'office-xlsx-pdf':'Excel 转 PDF', medextract:'提取视频音频', medvtrim:'视频裁剪'
  };
  const core = ['pdf','docpdfsplit','pdfpages','office-word-pdf','office-pdf-word','office-excel-word','office-word-excel','office-xlsx-pdf','imgpdf','pdfimg','compress','resize','imgformat','docimgcrop','medextract','medformat','medtrim','medvtrim','lines','count','replace','units','dates','timer'];
  const rank = new Map(core.map((id,i) => [id,i]));
  const icon = hasIcons ? window.deskIcon : key=>({star:'☆',grid:'▦',list:'☰',resize:'⛶',compress:'↙',sun:'☀',moon:'☽',auto:'◐'}[key] || '');
  const glyph = {文档:'file',图片:'image',音视频:'video',文本:'text',日常:'calendar',进阶工具:'code',休闲娱乐:'game',全部:'grid'};
  const special = {pdf:'merge',docpdfsplit:'split',pdfpages:'pages',compress:'compress',resize:'resize',docimgcrop:'crop',medextract:'extract',medtrim:'cut',medvtrim:'filmcut',lines:'dedup',count:'count',replace:'swap',units:'ruler',timer:'focus',dates:'calendar'};
  const groupIcons = {音频:'waveform',密码安全:'shield',数学:'math',设计:'palette',随机:'dice',专注:'focus',换算:'ruler',写作内容:'text',生活计算:'math',图片生成:'palette',网络SEO:'search',实用杂项:'grid'};
  const badge = (id,group) => !hasIcons ? byId.get(id)[3] : window.deskBadge(id,special[id] || groupIcons[group] || glyph[sectionOf.get(group)]);
  function load(key, fallback) {
    try { return JSON.parse(localStorage.getItem('zhulizhu.'+key)) ?? fallback; } catch { return fallback; }
  }
  function save(key,value) {
    try { localStorage.setItem('zhulizhu.'+key,JSON.stringify(value)); return true; }
    catch { return false; }
  }
  const storageHint='请检查浏览器存储权限或剩余空间。';
  // 暂时未加载的收藏与最近记录保留在存储中，待组件恢复后仍能找回。
  const savedFav=new Set(), fav=new Set();
  let recent=[], savedRecent=[];
  function readFavorites() {
    try {
      const ids=JSON.parse(localStorage.getItem('xiaoqiji.favorites') || '[]');
      if (!Array.isArray(ids)) return false;
      savedFav.clear();
      fav.clear();
      for (const id of ids) {
        savedFav.add(id);
        if (byId.has(id)) fav.add(id);
      }
      return true;
    } catch {return false;}
  }
  function readRecent() {
    const ids=load('recent',[]);
    savedRecent=Array.isArray(ids) ? [...new Set(ids)].slice(0,20) : [];
    recent=savedRecent.filter(id=>byId.has(id));
  }
  readFavorites();
  readRecent();
  let category='常用', subgroup='', expanded=false, cleanup;
  const q = el('q');
  const pressed=(id,value)=>el(id).setAttribute('aria-pressed',String(value));
  const privacy = new Map([
    ['nq-ip',['需要联网','查询时会将填写的 IP 地址发送给 ipwho.is。']],
    ['nq-fx',['需要联网','查询时会向 Frankfurter 请求所选货币的参考汇率。']],
    ['te-speech',['可能联网','部分系统语音会将朗读文本发送给语音服务商。']],
    ...['imgpdf','pdfpages'].map(id=>[id,['可能联网','文件在本机处理，本地组件不可用时会尝试从 jsDelivr 加载。']]),
    ...['pdfimg','pdftext'].map(id=>[id,['可能联网','文件在本机处理，可能从 jsDelivr 加载字体、字符映射或 PDF 组件。']])
  ]);
  const inline=document.body?.dataset?.toolPage;
  const links=new Map([...document.querySelectorAll('[data-guide]')].map(a=>[a.dataset.guide,a.getAttribute('href')]));
  const inlineName=inline && el('toolName').textContent;
  if (inline) links.set(inline,document.body.dataset.toolUrl);
  const cleanLink=id=>links.has(id) && /^https?:$/.test(window.location?.protocol) ? window.location.origin+links.get(id) : '';
  const themes=['auto','sun','moon'];
  let theme=Math.max(0,themes.indexOf(load('theme','auto')));
  function applyTheme(){
    document.documentElement?.setAttribute('data-theme',themes[theme]);
    const names=['跟随系统','浅色','深色'];
    const button=el('theme');button.innerHTML=icon(themes[theme]);
    button.title='当前：'+names[theme]+'，切换至'+names[(theme+1)%3];button.setAttribute('aria-label',button.title);
  }
  applyTheme();el('theme').onclick=()=>{theme=(theme+1)%3;applyTheme();save('theme',themes[theme]);};
  function toggleFavorite(id) {
    if (!readFavorites()) return false;
    const next=new Set(savedFav);
    const remove=next.has(id);
    if (remove) next.delete(id); else next.add(id);
    try { localStorage.setItem('xiaoqiji.favorites',JSON.stringify([...next])); }
    catch {return false;}
    if (remove) {fav.delete(id);savedFav.delete(id);}
    else {fav.add(id);savedFav.add(id);}
    return true;
  }
  function syncPin(id) {
    pressed('saveTool',fav.has(id));
    el('saveTool').title=fav.has(id)?'取消收藏':'收藏工具';
    el('saveTool').setAttribute('aria-label',el('saveTool').title);
  }
  function resizeWorkspace(full) {
    el('modal').setAttribute('data-full',String(full));
    const button=el('maximize');
    button.title=full?'还原窗口':'全屏工作区';
    button.setAttribute('aria-label',button.title);
    button.innerHTML=icon(full?'compress':'resize');
    button.onclick=()=>resizeWorkspace(!full);
  }
  let changed=false, activeId='';
  const modal=el('modal');
  const hashFor=id=>'#tool='+encodeURIComponent(id);
  const routeId=()=>{
    const hash=window.location?.hash || '';
    if (!hash.startsWith('#tool=')) return '';
    try { return decodeURIComponent(hash.slice(6)); } catch { return ''; }
  };
  function recordRoute(id) {
    if (!window.history || routeId()===id) return;
    if (inline && id===inline) {
      window.history.pushState(null,'',document.body.dataset.toolUrl);
      return;
    }
    const depth=window.history.state?.deskDepth || 0;
    try {
      const path=inline ? document.body.dataset.toolUrl : '';
      window.history.pushState({deskDepth:depth+1},'',path+hashFor(id));
    } catch {window.location.hash=hashFor(id);}
  }
  function release() {
    try {window.deskFlow?.detach();} catch (error) {console.warn(error);}
    try {if (typeof cleanup==='function') cleanup();} catch (error) {console.warn(error);}
    cleanup=null;
    activeId='';
    el('work').replaceChildren();
    el('shareStatus').textContent='';
  }
  async function copyLink() {
    const id=activeId;
    if (!id) return;
    // 不把页面查询参数、输入或处理结果包含在工具链接中。
    const base=inline ? window.location.origin+'/' : window.location.href.split(/[?#]/)[0];
    const url=cleanLink(id) || base+hashFor(id);
    const status=el('shareStatus');
    try {
      await window.navigator.clipboard.writeText(url);
      if (activeId===id) status.textContent=window.location.protocol==='file:' ? '已复制本机链接，仅此设备可用。' : '已复制工具链接。';
    } catch {
      if (activeId!==id) return;
      const field=document.createElement('input');
      field.readOnly=true;
      field.value=url;
      field.setAttribute('aria-label','工具链接');
      status.textContent='请手动复制链接 ';
      status.append(field);
      field.focus();
      field.select();
    }
  }
  el('shareTool').onclick=copyLink;
  function openTool(id,push=true) {
    const entry=byId.get(id);
    if (!entry) return false;
    if (activeId===id && (inline || modal.open)) return true;
    if (!inline && activeId && !modal.open) release();
    const previous=el('work');
    // 接力时先试挂载，成功后再清理旧工具，避免加载错误丢失已经生成的结果。
    const work=activeId ? previous.cloneNode(false) : previous;
    let dispose;
    try {dispose=mounts.get(id)(id,work);}
    catch (error) {
      console.warn(error);
      const message='无法打开“'+entry[1]+'”，请刷新后重试。';
      if (activeId) el('shareStatus').textContent=message;
      else {work.replaceChildren();notice(message);}
      return false;
    }
    if (activeId) {
      release();
      previous.replaceWith(work);
    }
    cleanup=dispose;
    activeId=id;
    notice();
    if (push) recordRoute(id);
    const section=sectionOf.get(entry[2]);
    modal.setAttribute('data-wide',String(['文档','图片','音视频'].includes(section)));
    el('toolBadge').innerHTML=badge(id,entry[2]);
    if (inline) {
      const original=id===inline;
      el('returnTool').hidden=original;
      el('instructions').hidden=!original;
      if (push) window.scrollTo?.(0,0);
    } else {
      resizeWorkspace(false);
      const intro=el('toolGuideLink');
      if (intro) {
        intro.hidden=!cleanLink(id);
        if (!intro.hidden) intro.href=cleanLink(id);
      }
    }
    syncPin(id);
    el('saveTool').onclick=()=>{
      const saved=toggleFavorite(id);
      changed=true;
      syncPin(id);
      el('shareStatus').textContent=saved?'':'收藏未更新。'+storageHint;
    };
    const [label,explanation]=privacy.get(id) || ['本机处理',''];
    el('toolName').textContent=id===inline ? inlineName : shortNames[id] || entry[1];
    el('toolPrivacy').textContent=label;
    el('toolPrivacy').title=explanation || '在当前浏览器中处理';
    el('toolPrivacy').setAttribute('data-mode',label==='需要联网' ? 'online' : privacy.has(id) ? 'possible' : 'local');
    el('tool-description').textContent=entry[5]+(explanation ? ' '+explanation : '');
    if (!inline && !modal.open) modal.showModal();
    work.scrollTop=0;
    try {window.deskFlow?.attach(id,work,next=>activeId===id && openTool(next),next=>byId.has(next));}
    catch (error) {console.warn(error);}
    readRecent();
    const nextRecent=[id,...savedRecent.filter(x=>x!==id)].slice(0,20);
    if (save('recent',nextRecent)) {
      savedRecent=nextRecent;
      recent=savedRecent.filter(x=>byId.has(x));
    } else el('shareStatus').textContent='最近使用记录未保存。'+storageHint;
    return true;
  }
  // A guide may be open in a separate tab. Keep the underlying workbench up to date.
  window.addEventListener?.('storage',event=>{
    const all=event.key===null;
    if (all || event.key==='xiaoqiji.favorites') {
      readFavorites();
      if (activeId) syncPin(activeId);
    }
    if (all || event.key==='zhulizhu.recent') readRecent();
    if (all || event.key==='zhulizhu.theme') {
      theme=Math.max(0,themes.indexOf(load('theme','auto')));
      applyTheme();
    }
    if (inline) return;
    if (all || event.key==='zhulizhu.list') mode(load('list',false));
    if (all || event.key==='zhulizhu.folded') {
      folded=load('folded',false);
      layout(drawer);
    }
    if (all || event.key==='zhulizhu.personal') personal?.refresh();
    if (all || ['xiaoqiji.favorites','zhulizhu.recent','zhulizhu.personal'].includes(event.key)) {
      if (activeId) changed=true;
      else draw();
    }
  });
  if (inline) {
    const openPage=()=>{
      const target=routeId();
      if (!openTool(byId.has(target) ? target : inline,false) && !activeId) notice('暂时无法加载工具，请刷新或返回工作台。');
    };
    window.addEventListener('hashchange',openPage);
    el('returnTool').onclick=()=>openTool(inline);
    openPage();
    return;
  }
  let personal;
  const aliases = {
    'office-word-pdf':['word转pdf','文档转pdf'],
    'office-pdf-word':['pdf转word','pdf转文档'],
    'office-excel-word':['excel转word','表格转word'],
    'office-word-excel':['word转excel','word转表格'],
    'office-xlsx-pdf':['excel转pdf','表格转pdf'],
    pdf:['pdf合并','拼接pdf','pdf拼接'], docpdfsplit:['拆分pdf','分割pdf','pdf分割'],
    pdfpages:['pdf提取','提取页面','pdf选页','pdf截取'], pdfimg:['pdf转png','pdf转图像'],
    pdftext:['pdf转txt','pdf提取文字','提取pdf文字','pdf转文字'],
    docpdfdelete:['删除pdf页面','pdf删页'], docpdfrotate:['旋转pdf','pdf旋转'],
    docpdfnumber:['pdf加页码','添加页码'], imgpdf:['jpg转pdf','png转pdf','照片转pdf'],
    compress:['照片变小','图片变小','压缩图片','压缩照片','照片压缩','批量压缩图片','图片瘦身'],
    resize:['调整图片尺寸','图片缩放','图片大小','修改分辨率','改像素'],
    docimgcrop:['裁剪图片','剪裁图片','图片剪裁','裁剪照片'], imgwatermark:['图片加水印','添加水印'],
    imgformat:['转换图片格式','图片转换','jpg转png','png转jpg','webp转jpg','webp转png','jpg转webp','png转webp'],
    medextract:['提取音频','提取视频音频','视频提取音频','视频转音频','视频转mp3','mp4转mp3','视频转wav'],
    medformat:['转换音频格式','音频转mp3','wav转mp3','mp3转wav'],
    medtrim:['剪切音频','裁剪音频','音频剪辑'], medmerge:['合并音频','音频合并','拼接音频'],
    medvtrim:['视频裁剪','裁剪视频','视频剪辑','剪切视频'], medvmute:['视频消音','去掉视频声音'],
    count:['统计字数','字数计算','字符统计'], lines:['去重复','去重文本','删除重复行','去重行'],
    json:['格式化json','json美化'], timer:['专注计时','番茄计时器'],
    dates:['日期差','日期相差','相隔天数','计算天数'], 'z-countdown':['倒计时'],
    'te-rmb':['数字转大写','金额转大写'], 'te-speech':['文字朗读','文本朗读'],
    'nq-ip':['ip查询','查ip'], 'nq-fx':['汇率','货币换算'],
    'fc-qr':['二维码','二维码生成','生成二维码','二维码生成器','生成qr码','qrcode']
  };
  function normalize(value) {
    return value.normalize('NFKC').toLowerCase()
      .replace(/\(\.(?:docx|xlsx)\)/g,'').replace(/\.?docx/g,'word').replace(/\.?xlsx/g,'excel')
      .replace(/jpeg/g,'jpg').replace(/(?:→|->|转换成|转换为|转成|转为|\bto\b)/g,'转')
      .replace(/[\s/()·_-]/g,'');
  }
  const searchIndex = new Map(tools.map(([id,name,group,,,description])=>{
    const title=normalize(name);
    const terms=(aliases[id] || []).map(normalize);
    if (id.startsWith('office-')) terms.push(terms[0]?.replace('转','') || title);
    return [id,{title,terms,category:normalize(group+' '+sectionOf.get(group)),detail:normalize(description)}];
  }));
  function matchScore(id,query) {
    const {title,terms,category,detail}=searchIndex.get(id);
    if (title===query) return 6;
    if (terms.includes(query)) return 5;
    if (title.startsWith(query)) return 4;
    if (title.includes(query)) return 3;
    if (terms.some(term=>term.includes(query))) return 2;
    if (category.includes(query) || detail.includes(query)) return 1;
    return 0;
  }
  // 无精确结果时仅推荐相关工具，避免把方向相反或尚不支持的格式转换当成命中。
  function suggest(query) {
    const box=el('suggestions');
    if (!box) return;
    box.hidden=true;
    box.innerHTML='';
    if (!query) return;
    const fragments = query.slice(0,64).match(/[a-z0-9]+|[\u4e00-\u9fff]{2,}/g) || [];
    const related = new Set();
    for (const part of fragments) {
      if (/^[a-z0-9]/.test(part)) related.add(part);
      else for (let i=1;i<Math.min(part.length,32);i++) related.add(part.slice(i-1,i+1));
    }
    const ids=[...new Set([...core,...byId.keys()])].filter(id=>{
      const indexed=searchIndex.get(id);
      return indexed && [...related].some(term=>[indexed.title,...indexed.terms].some(name=>name.includes(term)));
    });
    if (!ids.length) ids.push(...recent,...core.filter(id=>byId.has(id)));
    const choices=[...new Set(ids)].slice(0,3);
    if (!choices.length) return;
    box.innerHTML='<span>可以试试</span>'+choices.map(id=>'<button data-shortcut="'+id+'">'+byId.get(id)[1]+'</button>').join('');
    box.hidden=false;
  }
  function renderHistory() {
    el('resume').hidden = category!=='常用' || !!normalize(q.value) || !recent.length;
    el('history').innerHTML=recent.slice(0,4).map(id=>{
      const [,name,group]=byId.get(id);
      return `<button data-shortcut="${id}">${badge(id,group)}<span>${shortNames[id] || name}</span></button>`;
    }).join('');
  }
  function draw() {
    const query = normalize(q.value);
    const active = query ? '' : category;
    el('welcome').hidden = active !== '常用';
    if (el('guideIndex')) el('guideIndex').hidden=active!=='常用';
    personal?.show(category,!!query);
    const order=active==='常用' && personal ? new Map(personal.home().map((id,i)=>[id,i])) : rank;
    renderHistory();
    el('title').textContent = query ? '搜索结果' : ({常用:'常用工具',小游戏:'小游戏乐园',全部:'全部工具'})[category] || category;
    el('n').textContent = fav.size;
    el('clearRecent').hidden = active !== '最近使用' || !recent.length;
    document.querySelectorAll('[data-tool-count]').forEach(node => { node.textContent = tools.length; });
    pressed('home',active==='常用'); pressed('favorites',active==='我的收藏'); pressed('recent',active==='最近使用'); pressed('game-jump',active==='小游戏');
    const filters = [...Object.keys(sections).slice(0,5), ...(expanded ? ['全部','进阶工具','休闲娱乐'] : [])];
    el('filters').innerHTML = filters.map(x => `<button title="${x}" data-category="${x}" aria-pressed="${x===active}">${icon(glyph[x])}${x}</button>`).join('');
    el('catalog-mode').setAttribute('aria-expanded',String(expanded));
    el('catalog-mode').innerHTML=icon(expanded?'less':'more')+(expanded?'收起完整目录':'展开完整目录');
    const members = active==='全部' ? groups : sections[active];
    el('subgroups').innerHTML = members?.length>1 ? ['',...members].map(x=>`<button data-group="${x}" aria-pressed="${x===subgroup}">${x||'全部'}</button>`).join('') : '';
    const scores = new Map();
    const list = tools.filter(([id,,group]) => {
      if (!query) {
        if (subgroup && subgroup!==group) return false;
        if (category==='我的收藏') return personal?.includes(id) ?? fav.has(id);
        if (category==='最近使用') return recent.includes(id);
        if (category==='常用') return order.has(id);
        if (category==='小游戏') return group==='小游戏';
        return category==='全部' || sectionOf.get(group)===category;
      }
      const score=matchScore(id,query);
      scores.set(id,score);
      return score>0;
    }).sort((a,b) => (query ? scores.get(b[0])-scores.get(a[0]) : 0) ||
      (order.get(a[0]) ?? Infinity) - (order.get(b[0]) ?? Infinity) || groups.indexOf(a[2]) - groups.indexOf(b[2]));
    if (active==='最近使用') list.sort((a,b)=>recent.indexOf(a[0])-recent.indexOf(b[0]));
    el('resultSummary').textContent = list.length+' 个';
    el('cards').innerHTML = list.map(([id,name,group,,,text]) => {
      const section=sectionOf.get(group), network=privacy.get(id)?.[0];
      const label=network ? '<span class="card-network">'+network+'</span> ' : '';
      return `<article class="card" data-kind="${section}"><button class="launch" data-open="${id}" aria-label="打开${name}，${group}分类${network ? "，"+network : ""}"><span class="tile">${badge(id,group)}</span><small class="card-category">${group}</small><h3>${shortNames[id] || name}</h3><span class="detail">${label}${text}</span></button><button class="pin" data-fav="${id}" aria-label="${fav.has(id)?'取消收藏':'收藏'}${name}" aria-pressed="${fav.has(id)}">${icon('star')}</button></article>`;
    }).join('');
    el('empty').hidden = list.length > 0;
    suggest(list.length ? '' : query);
    el('empty').textContent = active==='我的收藏' ? (fav.size ? '这个分组暂无工具，可在「管理分组」中调整。' : '点击工具右上角的星标，即可收藏。') : active==='最近使用' ? '最近打开的 20 个工具会显示在这里。' : '没有找到工具，试试更短的关键词。';
  }
  const mobile=window.matchMedia?.('(max-width: 760px)');
  let folded=load('folded',false), drawer=false;
  function layout(open=false) {
    drawer=!!mobile?.matches && open;
    const visible=mobile?.matches ? drawer : !folded;
    el('desk').className=drawer?'drawer':folded?'folded':'';
    el('rail').inert=!visible;
    const page=document.querySelector('.page');
    if (page) page.inert=drawer;
    el('fold').setAttribute('aria-expanded',String(visible));
    if(drawer) el('home').focus();
  }
  el('fold').onclick=()=>{ if(!mobile?.matches){folded=!folded;save('folded',folded);} layout(!drawer); };
  mobile?.addEventListener('change',()=>layout());
  el('shade').onclick=()=>{layout();el('fold').focus();};
  layout();
  function view(name) {
    category=name; subgroup=''; q.value=''; layout(); draw(); window.scrollTo?.(0,0);
    el('title').focus?.({preventScroll:true});
  }
  document.querySelectorAll('.identity').forEach(a=>a.onclick=()=>view('常用'));
  el('home').onclick=()=>view('常用');
  el('favorites').onclick=()=>view('我的收藏');
  el('recent').onclick=()=>view('最近使用');
  el('clearRecent').onclick=()=>{
    if (!save('recent',[])) return notice('未能清空最近使用记录。'+storageHint);
    recent=[];savedRecent=[];notice();draw();
  };
  el('game-jump').onclick=()=>view('小游戏');
  el('filters').onclick=e=>{const b=e.target.closest('[data-category]');if(b)view(b.dataset.category);};
  el('catalog-mode').onclick=()=>{expanded=!expanded;view(expanded?'全部':'常用');};
  el('subgroups').onclick=e=>{const b=e.target.closest('[data-group]');if(b){subgroup=b.dataset.group;draw();el('subgroups').querySelector('[aria-pressed=true]')?.focus();}};
  q.oninput=()=>{draw();window.scrollTo?.(0,0);};
  document.addEventListener?.('keydown',e=>{
    if(el('modal').open || el('guide')?.open || el('personalDialog')?.open || el('installDialog')?.open || e.isComposing) return;
    if((e.ctrlKey||e.metaKey) && e.key.toLowerCase()==='k'){e.preventDefault();layout();q.focus();q.select();}
    if(e.key==='Escape' && drawer) el('shade').onclick();
    else if(e.key==='Escape' && q.value){q.value='';q.oninput();}
    if(e.key==='Enter' && e.target===q && normalize(q.value)) el('cards').querySelector('[data-open]')?.click();
  });
  const guide = el('guide');
  el('help').onclick=()=>guide.showModal();
  el('guideClose').onclick=()=>guide.close();
  function mode(list){
    el('cards').className=list?'rows':''; pressed('gridMode',!list);pressed('listMode',list);
  }
  mode(load('list',false));
  for(const list of [false,true]) el(list?'listMode':'gridMode').onclick=()=>{mode(list);save('list',list);};
  function launch(e) {
    const b=e.target.closest('button');
    if (!b) return;
    if (b.dataset.fav) {
      const id=b.dataset.fav;
      notice(toggleFavorite(id)?'':'收藏未更新。'+storageHint);
      draw();
      el('cards').querySelector('[data-fav="'+id+'"]')?.focus();
      return;
    }
    openTool(b.dataset.open || b.dataset.shortcut);
  }
  for (const area of ['history','quick','cards','suggestions']) el(area).onclick=launch;
  el('close').onclick=()=>modal.close();
  modal.setAttribute('aria-labelledby','toolName');
  modal.onclose=()=>{
    if (modal.open || !activeId) return;
    const origin=document.activeElement?.dataset;
    const closingId=activeId;
    release();
    if (changed || (category==='最近使用' && !q.value)) {
      draw();
      changed=false;
      if (origin?.open) (el('cards').querySelector('[data-open="'+origin.open+'"]') || el('title')).focus?.({preventScroll:true});
    } else renderHistory();
    if (origin?.shortcut) document.querySelector('[data-shortcut="'+origin.shortcut+'"]')?.focus({preventScroll:true});
    // 从外部直达的链接关闭时留在工作台。工作台内部打开的链接由浏览器恢复上一页。
    if (window.history && routeId()===closingId) {
      const depth=window.history.state?.deskDepth;
      if (depth) window.history.go(-depth);
      else window.history.replaceState(null,'',window.location.href.split('#')[0]);
    }
  };
  function syncRoute(event) {
    // A queued hashchange can arrive after pushState has opened another tool.
    if (event?.type==='hashchange' && event.newURL!==window.location.href) return;
    const id=routeId();
    if (id && byId.has(id)) {
      if (guide.open) guide.close();
      if (!openTool(id,false) && activeId) window.history.replaceState(window.history.state,'',hashFor(activeId));
      return;
    }
    if (modal.open) modal.close();
    notice(window.location?.hash.startsWith('#tool=') ? '没有找到链接中的工具，请搜索其他工具或刷新页面。' : '');
  }
  window.addEventListener?.('popstate',syncRoute);
  window.addEventListener?.('hashchange',syncRoute);
  if (el('personalDialog')?.addEventListener) {
    personal=window.createPersonalDesk?.({
      tools,core,fav,savedFav,redraw:draw,normalize,matchScore,
      applyView(settings) {
        theme=themes.indexOf(settings.theme);
        applyTheme();
        mode(settings.list);
        folded=settings.folded;
        layout();
      }
    });
  }
  const backTop=el('backTop');
  if (backTop) {
    const checkScroll=()=>{backTop.hidden=!(window.scrollY>800);};
    window.addEventListener?.('scroll',checkScroll,{passive:true});
    checkScroll();
    backTop.onclick=()=>{window.scrollTo(0,0);el('title').focus?.({preventScroll:true});};
  }
  draw();
  // 直达链接也保留一个工作台历史项，既可后退关闭，也可在连续处理后一次退出。
  const initialLink=routeId();
  if (byId.has(initialLink) && window.history && !window.history.state?.deskDepth) {
    try {
      window.history.replaceState(null,'',window.location.href.split('#')[0]);
      recordRoute(initialLink);
    } catch {}
  }
  syncRoute();
})();
