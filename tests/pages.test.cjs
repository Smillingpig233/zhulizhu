'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {sitePlan}=require('../scripts/site.mjs');
const {pages,siteOrigin}=require('../scripts/pages.mjs');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const guides=JSON.parse(read('scripts/tool-guides.json'));
const plan=sitePlan(read('index.html'));
const build=(items=guides)=>pages(plan,items,'https://kit.example/','preview-1',read('sw.js'),read('robots.txt'));

test('every standalone tool has a unique route, guide, schema and link from the homepage',()=>{
  const files=build(), index=files.get('index.html');
  assert.equal(index.match(/data-guide=/g).length,24);
  assert.equal(files.get('sitemap.xml').match(/<loc>/g).length,25);
  assert.ok(files.get('robots.txt').includes('Sitemap: https://kit.example/sitemap.xml'));
  assert.ok(index.includes('rel="canonical" href="https://kit.example/"'));
  for (const {id,slug,name,steps,faq} of guides) {
    const url='https://kit.example/tools/'+slug;
    const html=files.get('tools/'+slug+'.html');
    assert.ok(index.includes('data-guide="'+id+'" href="/tools/'+slug+'"'));
    assert.ok(html.includes('rel="canonical" href="'+url+'"'));
    assert.ok(html.includes('data-tool-page="'+id+'"'));
    assert.ok(html.includes('<base href="/">'));
    assert.ok(html.includes('id="work"'));
    assert.equal(html.match(/<script src=/g).length,5);
    assert.equal(html.match(/<li>/g).length,steps.length);
    assert.equal(html.match(/<details>/g).length,faq.length);
    const data=JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1]);
    assert.equal(data.name,name);
    assert.equal(data.url,url);
    assert.ok(files.get('sitemap.xml').includes('<loc>'+url+'</loc>'));
  }
});

test('offline build lists only public assets, including every tool and its bundled dependencies',()=>{
  const files=build();
  const worker=files.get('sw.js');
  const list=JSON.parse(worker.match(/const PRECACHE=(\[.*?\]);/)[1]);
  assert.equal(list.length,new Set(list).size);
  assert.ok(worker.includes('const VERSION="preview-1"'));
  for (const name of list) {
    assert.ok(name.startsWith('/'));
    const path=name.slice(1);
    assert.ok(files.has(path) || plan.standalone.includes(path) || Object.hasOwn(plan.assets,path));
    assert.doesNotMatch(path,/^(?:sw\.js|_headers|tests|scripts|\.git)/);
  }
  for (const key of [...files.keys(),...plan.standalone,...Object.keys(plan.assets)]) {
    if (/\.(?:html|js|css|svg|webmanifest|png)$/.test(key) && key!=='sw.js') assert.ok(list.includes('/'+key),key);
    if (key==='index.html' || key.startsWith('tools/')) assert.ok(files.get(key).includes('name="site-build" content="preview-1"'));
  }
});

test('invalid domains, duplicate paths and incomplete guides stop the build',()=>{
  assert.equal(siteOrigin('https://demo.pages.dev/'),'https://demo.pages.dev');
  for(const value of ['http://demo.example','https://example.org/tools','https://user@host.example']) assert.throws(()=>siteOrigin(value),/SITE_URL/);
  assert.throws(()=>build([...guides,guides[0]]),/Invalid tool guide/);
  assert.throws(()=>build([{...guides[0],slug:'../file'}]),/Invalid tool guide/);
  assert.throws(()=>build(guides.slice(1)),/24 tool guides/);
});
