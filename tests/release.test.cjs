const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {sitePlan, bundle} = require('../scripts/site.mjs');
const read = name => fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const html = read('index.html');

test('Pages includes every local asset and only runtime files', () => {
  const {index,assets,standalone} = sitePlan(html);
  const shipped = new Set([...Object.keys(assets),...standalone]);
  for (const [,name] of index.matchAll(/(?:src|href)="([^"]+)"/g)) {
    if (name.startsWith('https://') || name.startsWith('#')) continue;
    assert.ok(shipped.has(name),name);
  }
  for (const name of standalone) assert.ok(read(name).length,name);
  for (const name of shipped) assert.doesNotMatch(name,/test|\.log|\.md|\.git|fixture|\.py/);
  assert.ok(shipped.has('_headers') && shipped.has('404.html'));
  assert.equal(index.match(/<script /g).length,5);
  assert.equal(index.match(/rel="stylesheet"/g).length,1);
  assert.throws(()=>sitePlan(html.replace('desk.js','other.js')),/Missing required asset/);
});

test('built bundles initialize the complete catalogue in original order', () => {
  const {assets} = sitePlan(html);
  const nodes = new Map();
  function node(id) {
    if (!nodes.has(id)) nodes.set(id,{value:'',setAttribute(){},querySelector(){return null;}});
    return nodes.get(id);
  }
  const document={baseURI:'https://example.invalid/',getElementById:node,querySelectorAll(){return [];},querySelector(){return null;}};
  const context = vm.createContext({document, URL, TextEncoder, TextDecoder, console,
    localStorage:{getItem(){return null;},setItem(){}}});
  context.window = context;
  for (const [name,files] of Object.entries(assets)) {
    const source = bundle(name, files, read);
    if (!name.endsWith('.js')) continue;
    document.currentScript={src:document.baseURI+name};
    vm.runInContext(source,context,{filename:name});
  }
  const cards = () => [...node('cards').innerHTML.matchAll(/data-open="([^"]+)"/g)].map(match=>match[1]);
  assert.equal(node('loadNotice').hidden,true);
  assert.equal(cards().length,24);
  node('catalog-mode').onclick();
  assert.equal(new Set(cards()).size,336);
  for (const [term,expected] of [['PDF合并','pdf'],['Excel转PDF','office-xlsx-pdf'],['2048','vs-game-2048'],['照片变小','compress'],['去重复','lines']]) {
    node('q').value=term;
    node('q').oninput();
    assert.equal(cards()[0],expected,term);
  }
});
