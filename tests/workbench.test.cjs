const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.join(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const html=read('index.html');

test('local assets exist and workbench retains the complete catalogue',()=>{
  const scripts=[...html.matchAll(/<script src="([^"]+)"/g)].map(m=>m[1]);
  for(const [,file] of html.matchAll(/(?:<script src|<link rel="stylesheet" href)="([^"]+)"/g)) assert.ok(read(file),file);
  assert.match(html, /<img class="pig" src="studio-pig\.svg"[^>]+alt="[^"]+"/);
  assert.match(read('studio-pig.svg'), /<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 420 300">/);
  assert.match(read('studio.css'), /prefers-reduced-motion:reduce\)\{\.studio-fall\{display:none\}/);
  for(const id of ['filters','cards','catalog-mode','tool-description','work','modal']) assert.ok(html.includes(`id="${id}"`),id);
  const nodes=new Map();
  function node(id){if(!nodes.has(id))nodes.set(id,{value:'',attrs:{},setAttribute(k,v){this.attrs[k]=v},querySelector(){return null},scrollIntoView(){}});return nodes.get(id)}
  const document={baseURI:'file:///workbench/index.html',getElementById:node,querySelectorAll(){return []},querySelector(){return null}};
  const ctx=vm.createContext({document,URL,TextEncoder,TextDecoder,localStorage:{getItem(){return null},setItem(){}},scrollX:0,scrollY:0,console});ctx.window=ctx;
  for(const script of scripts){document.currentScript={src:`file:///workbench/${script}`};vm.runInContext(read(script),ctx,{filename:script});}
  const cards=()=>[...node('cards').innerHTML.matchAll(/data-open="([^"]+)"/g)].map(m=>m[1]);
  const category=name=>node('filters').onclick({target:{closest:()=>({dataset:{category:name}})}});
  const search=value=>{node('q').value=value;node('q').oninput()};
  assert.equal(cards().length,24);
  assert.doesNotMatch(node('filters').innerHTML,/进阶工具|休闲娱乐/);
  category('文档');assert.equal(cards().length,18);assert.ok(cards().includes('office-word-excel'));
  search('PDF 转 Word');assert.deepEqual(cards(),['office-pdf-word']);
  search('Word 转 Excel');assert.deepEqual(cards(),['office-word-excel']);
  category('小游戏');assert.equal(cards().length,10);assert.ok(cards().includes('ff-sudoku'));assert.equal(node('title').textContent,'小游戏乐园');
  search('PDF 转 Word');node('game-jump').onclick();assert.equal(node('q').value,'');assert.equal(cards().length,10);
  node('catalog-mode').onclick();assert.equal(cards().length,336);assert.equal(new Set(cards()).size,336);
  category('休闲娱乐');assert.equal(cards().length,32);
  node('catalog-mode').onclick();assert.equal(cards().length,24);
});
