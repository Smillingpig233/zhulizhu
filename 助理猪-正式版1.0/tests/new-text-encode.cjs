const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { webcrypto } = require('node:crypto');
const source = fs.readFileSync(require('node:path').join(__dirname, '..', 'tools-text-encode.js'), 'utf8');
class Element {
  constructor(tag) { this.tagName = tag; this.value = ''; this.children = []; this.listeners = {}; this.style = {}; }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = children; }
  add(option) { this.children.push(option); if (!this.value) this.value = option.value; }
  addEventListener(type, listener) { this.listeners[type] = listener; }
  setAttribute() {}
}
const ctx = { window: {}, document: { createElement: tag => new Element(tag) }, Option: class { constructor(label, value) { this.label=label; this.value=value; } }, TextEncoder, TextDecoder, Uint8Array, Uint32Array, BigInt, URL, Date, crypto:webcrypto, navigator:{clipboard:{writeText:async()=>{}}}, atob, console };
vm.runInNewContext(source,ctx,{filename:'tools-text-encode.js'});
assert.equal(ctx.window.newTextEncodeCatalog.length, 26);
assert.equal(new Set(ctx.window.newTextEncodeCatalog.map(x=>x[0])).size,26);
assert(ctx.window.newTextEncodeCatalog.every(x=>x.length===6));
async function run(id, value, mode='forward', settings={}) {
  const root=new Element('root');const dispose=ctx.window.newTextEncodeTool(id,root);
  const panel=root.children[0];const labels=panel.children.filter(x=>x.tagName==='label');
  const input=labels[0].children[0];input.value=value;
  const select=labels.find(x=>x.children[0].tagName==='select');if(select && mode !== 'forward') select.children[0].value=mode;
  for(const [label,choice] of Object.entries(settings))labels.find(x=>x.children[0].tagName==='select' && x.textContent===label).children[0].value=choice;
  const actions=panel.children.find(x=>x.className==='more-actions');await actions.children[0].onclick();
  const output=labels.find(x=>x.textContent==='结果'||x.textContent==='安全 HTML 结果')?.children[0];const status=panel.children.find(x=>x.tagName==='output')?.textContent;
  const result={output:output?.value,status};dispose();assert.equal(root.children.length,0);return result;
}
(async()=>{
  assert.equal((await run('te-chinese-number','10001')).output,'一万零一');
  assert.equal((await run('te-chinese-number','一万零一','reverse')).output,'10001');
  assert.equal((await run('te-rmb','-1002.05')).output,'负壹仟零贰元零伍分');
  assert.equal((await run('te-base32','foo')).output,'MZXW6===');
  assert.equal((await run('te-base32','MZXW6===','reverse')).output,'foo');
  assert.equal((await run('te-base58','A')).output,'28');
  assert.equal((await run('te-base58','28','reverse')).output,'A');
  assert.equal((await run('te-crc32','123456789')).output,'CBF43926');
  assert.equal((await run('te-hash','abc','forward',{'算法':'SHA-256'})).output,'BA7816BF8F01CFEA414140DE5DAE2223B00361A396177A9CB410FF61F20015AD');
  assert.equal((await run('te-morse','SOS')).output,'... --- ...');
  assert.equal((await run('te-unicode','😀')).output,'\\uD83D\\uDE00');
  assert.equal((await run('te-unicode','\\uD83D\\uDE00','reverse')).output,'😀');
  assert.equal((await run('te-bytes','你好')).output,'E4 BD A0 E5 A5 BD');
  assert.equal((await run('te-bytes','E4 BD A0 E5 A5 BD','reverse')).output,'你好');
  assert.equal((await run('te-extract-date','2024-02-29 2023-02-29')).output,'2024-02-29');
  assert.match((await run('te-base32','BAD!','reverse')).status,/无效/);
  assert.match((await run('te-markdown','<script>alert(1)</script>')).output,/&lt;script&gt;/);
  console.log('new-text-encode: 26 entries and core cases passed');
})().catch(error=>{console.error(error);process.exitCode=1;});
