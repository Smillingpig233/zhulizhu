(() => {
  const tools = [
    ['compress','图片压缩','图片','▧','#d5e7cf','指定 KB 上限，调整画质、留白与底色。'],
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
  // 每个目录项都必须对应一个能打开和运行的工具。
  const packs = [
    [window.imagePackCatalog, window.imagePackTool],
    [window.devPackCatalog, window.devPackTool],
    [window.creativePackCatalog, window.creativePackTool],
    [window.textPackCatalog, window.textPackTool],
    [window.dailyPackCatalog, window.dailyPackTool],
    [window.documentPackCatalog, window.documentPackTool],
    [window.mediaPackCatalog, window.mediaPackTool],
    [window.utilityPackCatalog.filter(tool => new Set(['u-text-split','u-text-join','u-text-filter','u-text-trim','u-text-unique-words','u-text-indent','u-text-wrap','u-text-findline','u-number-seq','u-factors','u-gcd','u-circle','u-rectangle','u-triangle','u-temperature','u-byte','u-birthday-days','u-year-progress','u-week-number','u-timestamp','u-timezone','u-data-url']).has(tool[0])), window.utilityPackTool]
  ];
  const selectedPacks = [8, 8, 8, 12, 11, 15, 25, 22];
  const packTool = new Map();
  packs.forEach(([catalog, mount], index) => {
    if (!Array.isArray(catalog) || typeof mount !== 'function') throw Error(`第 ${index + 1} 组工具未加载`);
    for (const tool of catalog.slice(0, selectedPacks[index])) {
      if (tools.some(existing => existing[0] === tool[0])) throw Error(`重复的工具 ID：${tool[0]}`);
      tools.push(tool);
      packTool.set(tool[0], mount);
    }
  });
  if (tools.length !== 128) throw Error(`原有工具数量异常：${tools.length}`);
  const additions = [
    [window.newTextEncodeCatalog, window.newTextEncodeTool],
    [window.newDevMathCatalog, window.newDevMathTool],
    [window.newDateLifeCatalog, window.newDateLifeTool],
    [window.newVisualSecurityCatalog?.map(({id,category,name}) => [`vs-${id}`,name,category,'✦','#d7e8e4',`本地运行的${name}`]), (id,root) => window.newVisualSecurityTool(id.slice(3),root)],
    [window.newWritingSeoCatalog, window.newWritingSeoTool],
    [window.newRemainingCatalog, window.newRemainingTool],
    [window.newGamesExtraCatalog, window.newGamesExtraTool],
    [window.newFunFourCatalog, window.newFunFourTool],
    [window.newLocaleCodeCatalog, window.newLocaleCodeTool],
    [window.newFormatsCodesCatalog, window.newFormatsCodesTool],
    [window.newImageMiscCatalog, window.newImageMiscTool],
    [window.newNetworkQueriesCatalog, window.newNetworkQueriesTool],
    [window.newSecurityImageCatalog, window.newSecurityImageTool],
    [window.newDevFinalCatalog, window.newDevFinalTool],
    [window.newMathDateFinalCatalog, window.newMathDateFinalTool],
    [window.newMiscFinalCatalog, window.newMiscFinalTool],
    [window.officeExcelWordCatalog, window.officeExcelWordTool],
    [window.officeWordPdfCatalog, window.officeWordPdfTool],
    [window.officeSpreadsheetPdfCatalog, window.officeSpreadsheetPdfTool],
    [window.officeWordExcelCatalog, window.officeWordExcelTool],
    [window.officePdfWordCatalog, window.officePdfWordTool]
  ];
  additions.forEach(([catalog,mount]) => {
    if (!catalog) return;
    if (!Array.isArray(catalog) || typeof mount !== 'function') throw Error('新增工具包未完整加载');
    for (const tool of catalog) {
      if (!Array.isArray(tool) || tool.length !== 6 || tools.some(existing => existing[0] === tool[0])) throw Error(`新增工具目录异常或重复：${tool?.[0]}`);
      tools.push(tool); packTool.set(tool[0], mount);
    }
  });
  if (tools.length < 128) throw Error('工具目录未完整加载');
  const el = id => document.getElementById(id);
  const groups = ['PDF','图片','图片生成','视频','音频','文本','开发','设计','随机','数学','换算','生活计算','日期时间','专注','网络SEO','密码安全','写作内容','趣味娱乐','实用杂项','小游戏'];
  const unknownGroups = [...new Set(tools.map(tool => tool[2]))].filter(group => !groups.includes(group));
  if (unknownGroups.length) throw Error(`未配置的工具分类：${unknownGroups.join('、')}`);
  const filters = ['全部', ...groups.filter(group => tools.some(tool => tool[2] === group))];
  let fav = new Set(), category = '全部', favoritesOnly = false, cleanup;
  try { fav = new Set(JSON.parse(localStorage.getItem('xiaoqiji.favorites') || '[]')); } catch {}
  function draw() {
    el('title').textContent = favoritesOnly ? '我的收藏' : '工具库';
    el('n').textContent = fav.size;
    document.querySelectorAll('[data-tool-count]').forEach(node => { node.textContent = tools.length; });
    el('favorites').setAttribute('aria-pressed', String(favoritesOnly));
    el('filters').innerHTML = filters.map(x => `<button aria-pressed="${x === category}">${x}</button>`).join('');
    const term = el('q').value.trim().toLowerCase();
    const list = tools.filter(([id,name,group,,,text]) => (!favoritesOnly || fav.has(id)) && (category === '全部' || category === group) && `${name} ${group} ${text}`.toLowerCase().includes(term)).sort((a,b) => groups.indexOf(a[2]) - groups.indexOf(b[2]));
    el('resultSummary').textContent = favoritesOnly ? `已收藏 ${list.length} 个工具` : category === '全部' && !term ? `全部工具 · ${list.length} 个` : `${category === '全部' ? '搜索结果' : category} · ${list.length} 个工具`;
    el('cards').innerHTML = list.map(([id,name,group,icon,color,text]) => `<article class="card"><button class="open" data-open="${id}" aria-label="打开${name}，${group}分类"><span class="icon" style="--tone:${color}" aria-hidden="true">${icon}</span><span class="card-category">${group}</span><h3>${name}</h3><p>${text}</p></button><button class="star" data-fav="${id}" aria-label="${fav.has(id)?'取消收藏':'收藏'}${name}" aria-pressed="${fav.has(id)}">${fav.has(id)?'★':'☆'}</button></article>`).join('');
    el('empty').hidden = list.length > 0;
    el('empty').textContent = favoritesOnly && !fav.size ? '还没有收藏。回到工具库，点卡片右上角的 ☆ 即可收藏。' : '没有匹配的工具，试试换个关键词或分类。';
  }
  function switchView(only) {
    favoritesOnly = only; category = '全部'; el('q').value = ''; draw();
  }
  document.querySelectorAll('a[href="#library"],.brand').forEach(a => a.addEventListener('click', () => switchView(false)));
  el('favorites').onclick = () => { switchView(!favoritesOnly); el('library').scrollIntoView(); };
  el('filters').onclick = e => { if (e.target.tagName === 'BUTTON') { category = e.target.textContent; draw(); } };
  el('q').oninput = draw;
  el('cards').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.fav) {
      const id = b.dataset.fav;
      if (fav.has(id)) fav.delete(id); else fav.add(id);
      try { localStorage.setItem('xiaoqiji.favorites',JSON.stringify([...fav])); } catch {}
      draw(); el('cards').querySelector(`[data-fav="${id}"]`)?.focus(); return;
    }
    const id = b.dataset.open;
    el('toolName').textContent = tools.find(x => x[0] === id)[1];
    el('work').replaceChildren(); el('modal').showModal();
    const mount = id === 'compress' ? window.compressTool : ['imgpdf','pdfimg','pdftext','pdfpages'].includes(id) ? window.pdfTool : ['resize','pdf'].includes(id) ? window.fileTool : ['units','dates','lines'].includes(id) ? window.extraTool : ['password','base64','urlcode'].includes(id) ? window.securityTool : ['sortlines','replace','colors'].includes(id) ? window.moreTool : packTool.get(id) || window.dailyTool;
    cleanup = mount(id,el('work'));
  };
  el('close').onclick = () => el('modal').close();
  el('modal').setAttribute('aria-labelledby','toolName');
  el('modal').onclose = () => { if (typeof cleanup === 'function') cleanup(); cleanup = null; el('work').replaceChildren(); };
  draw();
})();