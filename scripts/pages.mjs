// Generate the public HTML and offline route list from the same catalogue.
const escape = text => text.replace(/[&<>"']/g, char => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
})[char]);
const pathOf = tool => '/tools/' + tool.slug;
const link = tool => `<a data-guide="${tool.id}" href="${pathOf(tool)}">${escape(tool.name)}</a>`;

export function siteOrigin(value) {
  const site=(value || 'https://zhulizhu.gg-bond.top').trim().replace(/\/$/,'');
  if (!/^https:\/\/(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z0-9-]+$/i.test(site)) {
    throw Error('SITE_URL 应为完整的 HTTPS 域名，例如 https://example.pages.dev');
  }
  return site.toLowerCase();
}

function verify(guides) {
  const ids=new Set(), paths=new Set();
  const valid=s=>typeof s==='string' && s.trim().length;
  for (const {id,slug,name,description,steps,faq} of guides) {
    if (![id,slug].every(s=>valid(s) && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s)) ||
        ids.has(id) || paths.has(slug) || !valid(name) || !valid(description) ||
        !Array.isArray(steps) || steps.length!==3 || !steps.every(valid) ||
        !Array.isArray(faq) || faq.length!==2 || !faq.every(pair=>Array.isArray(pair) && pair.length===2 && pair.every(valid))) {
      throw Error('Invalid tool guide: '+id);
    }
    ids.add(id);
    paths.add(slug);
  }
  if (ids.size!==24) throw Error('Expected 24 tool guides');
}

function related(tools, tool) {
  const sets=[
    ['pdf','docpdfsplit','pdfpages','imgpdf','pdfimg'],
    ['office-word-pdf','office-pdf-word','office-excel-word','office-word-excel','office-xlsx-pdf'],
    ['compress','resize','imgformat','docimgcrop','imgpdf'],
    ['medextract','medformat','medtrim','medvtrim'],
    ['lines','count','replace','timer'],
    ['units','dates','timer','count']
  ];
  const group=sets.find(list=>list.includes(tool.id)) || [];
  return tools.filter(item=>item!==tool && group.includes(item.id)).slice(0,4).map(link).join('\n');
}

function toolPage(tool,guides,origin,meta,scripts) {
  const name=escape(tool.name), description=escape(tool.description), url=origin+pathOf(tool);
  const schema={
    '@context':'https://schema.org','@type':'WebApplication',name:tool.name,url,
    inLanguage:'zh-CN',applicationCategory:'UtilitiesApplication',operatingSystem:'Any',
    description:tool.description,offers:{'@type':'Offer',price:'0',priceCurrency:'CNY'}
  };
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="theme-color" content="#f6f7fc">
  <base href="/">
  <title>${name} · 在线工具与使用指南 | 助理猪</title>
  <meta name="description" content="${description}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${name} · 助理猪">
  <meta property="og:description" content="${description}">
  ${meta(url)}
  <link rel="icon" href="/mark.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="/icon-192.png">
  <link rel="manifest" href="/manifest.webmanifest">
  <link rel="stylesheet" href="/app.css">
  <script type="application/ld+json">${JSON.stringify(schema).replace(/</g,'\\u003c')}</script>
</head>
<body data-tool-page="${tool.id}" data-tool-url="${pathOf(tool)}">
  <header class="toolBar">
    <nav aria-label="工具导航">
      <a class="wordmark" href="/"><img src="/mark.svg" width="36" height="36" alt="">助理猪</a>
      <a class="returnHome" href="/">工作台</a>
      <button id="installApp" hidden>安装与离线</button>
      <button id="theme" title="切换主题" aria-label="切换主题"></button>
    </nav>
  </header>
  <main class="toolPage">
    <noscript>请开启 JavaScript 使用工具，操作指南见下方。</noscript>
    <p id="loadNotice" role="status" hidden></p>
    <button type="button" id="returnTool" hidden>← 返回${name}</button>
    <section id="modal" class="inlineTool" aria-labelledby="toolName" aria-describedby="tool-description toolPrivacy">
      <div class="dialoghead">
        <span class="tile" id="toolBadge"></span>
        <div class="toolHeading">
          <div class="toolTitle"><h1 id="toolName">${name}</h1><span id="toolPrivacy"></span></div>
          <p class="tool-context" id="tool-description">${description}</p>
        </div>
        <button id="shareTool" data-glyph="link" title="复制工具链接" aria-label="复制工具链接"></button>
        <button id="saveTool" data-glyph="star" title="收藏工具" aria-label="收藏工具"></button>
      </div>
      <div id="shareStatus" role="status" aria-live="polite"></div>
      <div id="work"></div>
    </section>
    <div id="instructions">
      <section class="manual">
        <h2>如何使用${name}</h2>
        <p>${description}</p>
        <ol>${tool.steps.map(s=>'<li>'+escape(s)+'</li>').join('')}</ol>
      </section>
      <section class="questions">
        <h2>常见问题</h2>
        ${tool.faq.map(([q,a])=>'<details><summary>'+escape(q)+'</summary><p>'+escape(a)+'</p></details>').join('\n')}
      </section>
    </div>
    <nav class="related" aria-label="相关工具"><h2>相关工具</h2>${related(guides,tool)}</nav>
    <a class="allTools" href="/">返回工具台 →</a>
  </main>
  <dialog id="installDialog"></dialog>
${scripts}
</body>
</html>
`;
}

export function pages({index,assets,standalone},guides,origin,version,worker,robots) {
  verify(guides);
  origin=siteOrigin(origin);
  if (!/^[a-z0-9-]+$/i.test(version) || !worker.includes('/*__BUILD__*/') ||
      !index.includes('<!-- guides -->')) throw Error('Missing build marker');
  const meta=url=>`<link rel="canonical" href="${url}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${origin}/icon-512.png">
  <meta name="site-build" content="${version}">`;
  const directory=`<details id="guideIndex">
        <summary>常用工具与使用指南</summary>
        <nav aria-label="独立工具页">${guides.map(link).join('\n')}</nav>
      </details>`;
  const scripts=Object.keys(assets).filter(name=>name.endsWith('.js')).map(name=>'<script src="/'+name+'" defer></script>').join('\n');
  const files=new Map();
  files.set('index.html',index.replace('<!-- guides -->',()=>directory).replace('</head>',meta(origin+'/')+'\n</head>'));
  for (const tool of guides) {
    files.set('tools/'+tool.slug+'.html',toolPage(tool,guides,origin,meta,scripts));
  }
  const urls=['/',...guides.map(pathOf)].map(path=>'  <url><loc>'+origin+path+'</loc></url>');
  files.set('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.join('\n')+'\n</urlset>\n');
  files.set('robots.txt',robots.trim()+'\nSitemap: '+origin+'/sitemap.xml\n');
  const precache=[...Object.keys(assets),...standalone,...files.keys()]
    .filter(name=>/\.(?:html|js|css|svg|png|webmanifest)$/.test(name)).map(name=>'/'+name);
  const config='const VERSION='+JSON.stringify(version)+';const PRECACHE='+JSON.stringify(precache)+';';
  files.set('sw.js',worker.replace('/*__BUILD__*/',config));
  return files;
}
