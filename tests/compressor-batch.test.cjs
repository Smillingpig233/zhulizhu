const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../compressor.js'), 'utf8');
const file = (name, overrides = {}) => ({name, type: 'image/png', size: 3000, ...overrides});

class Element {
  constructor() {
    this.children = [];
    this.listeners = {};
    this.style = {};
  }
  addEventListener(type, fn, {signal}) {
    this.listeners[type] = {fn, signal};
  }
  dispatch(type, target = this) {
    const listener = this.listeners[type];
    if (listener && !listener.signal.aborted) return listener.fn({target});
  }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = children; }
  setAttribute(name, value) { this[name] = value; }
  removeAttribute(name) { delete this[name]; }
}

function mount({bytes = (img, q) => img.encodeError ? null : img.bytes ?? 800, deferred = false} = {}) {
  const urls = new Map(), order = [], pending = [], canvases = [];
  const elements = new Map();
  const root = new Element(), view = new Element();
  view.querySelector = selector => elements.get(selector.slice(6, -1));
  Object.defineProperty(root, 'innerHTML', {set(html) {
    root.markup = html;
    for (const [, name, attributes] of html.matchAll(/\bdata-([a-z-]+)\b([^>]*?)>/g)) {
      const element = new Element();
      element.disabled = /\bdisabled\b/.test(attributes);
      element.hidden = /\bhidden\b/.test(attributes);
      elements.set(name, element);
    }
    root.firstElementChild = view;
  }});
  class Image extends Element {
    set src(url) {
      this.file = urls.get(url);
      order.push(`read:${this.file.name}`);
      this.naturalWidth = this.file.width ?? 40;
      this.naturalHeight = this.file.height ?? 30;
      queueMicrotask(() => this.file.decodeError ? this.onerror?.() : this.onload?.());
    }
  }
  const document = {createElement(tag) {
    const element = new Element();
    if (tag === 'canvas') {
      canvases.push(element);
      let file;
      element.getContext = () => ({fillRect() {}, drawImage(img) { file = img.file; }});
      element.toBlob = (done, mime, quality) => {
        order.push(`encode:${file.name}`);
        const n = bytes(file, quality, element);
        const complete = () => done(n == null ? null : new Blob([Buffer.alloc(n)], {type: mime}));
        if (deferred) pending.push(complete); else queueMicrotask(complete);
      };
    }
    return element;
  }};
  let nextURL = 0;
  const URL = {
    createObjectURL(value) { const url = `blob:fake/${++nextURL}`; urls.set(url, value); return url; },
    revokeObjectURL(url) { assert.ok(urls.delete(url), `unexpected URL revocation: ${url}`); }
  };
  const window = {};
  vm.runInNewContext(source, {window, document, Image, URL, AbortController, Blob, TextEncoder});
  const close = window.compressTool('compress', root);
  const get = name => elements.get(name);
  const input = get('file'), run = get('run');
  Object.assign(get('target'), {valueAsNumber: 1});
  Object.assign(get('margin'), {valueAsNumber: 0});
  get('quality').value = '85'; get('format').value = 'image/jpeg';
  get('bg').value = '#ffffff'; get('downscale').checked = true;
  return {
    root, get, input, run, close, urls, order, pending, canvases,
    select(files) { input.files = files; return input.dispatch('change'); },
    start() { return run.dispatch('click'); },
    change(name) { view.dispatch('input', get(name)); },
    rows() { return get('queue').children.map(({children: [name, state, result]}) => ({name: name.textContent, state: state.textContent, link: result.children[0]})); }
  };
}

test('allows ten images, rejects eleven without decoding, and clears an earlier batch', async () => {
  const c = mount();
  assert.match(c.root.markup, /data-file[^>]*\bmultiple\b/);
  assert.equal(c.run.disabled, true);
  const ten = Array.from({length: 10}, (_, i) => file(`${i}.png`));
  await c.select(ten.concat(file('overflow.png')));
  assert.equal(c.run.disabled, true);
  assert.equal(c.rows().length, 0);
  assert.match(c.get('status').textContent, /最多选择 10 张/);
  assert.deepEqual(c.order, []);
  await c.select(ten);
  assert.equal(c.run.disabled, false);
  assert.equal(c.rows().length, 10);
  await c.start();
  assert.equal(c.rows().filter(row => row.link).length, 10);
  assert.equal(c.urls.size, 11);
  await c.select(ten.concat(file('overflow.png')));
  assert.equal(c.run.disabled, true);
  assert.equal(c.rows().length, 0);
  assert.equal(c.urls.size, 0);
});

test('decodes and compresses in order, isolates unsupported/decode/encode failures, and produces distinct per-image downloads', async () => {
  const c = mount();
  await c.select([
    file('same.png'), file('notes.txt', {type: 'text/plain'}),
    file('broken.png', {decodeError: true}), file('encoder.png', {encodeError: true}),
    file('Same.webp', {type: '', bytes: 1024})
  ]);
  assert.match(c.rows()[4].state, /等待压缩/);
  await c.start();
  const rows = c.rows();
  assert.match(rows[0].state, /压缩完成.*800 字节 ≤ 1,024 字节/);
  assert.match(rows[1].state, /压缩失败.*仅支持/);
  assert.match(rows[2].state, /压缩失败.*图片读取失败/);
  assert.match(rows[3].state, /压缩失败.*浏览器编码失败/);
  assert.match(rows[4].state, /压缩完成.*1,024 字节 ≤ 1,024 字节/);
  assert.deepEqual(rows.map(row => row.link?.download), ['same-压缩.jpg', undefined, undefined, undefined, 'Same-压缩-2.jpg']);
  assert.deepEqual(c.order, ['read:same.png', 'encode:same.png', 'read:broken.png', 'read:encoder.png', 'encode:encoder.png', 'read:Same.webp', 'encode:Same.webp']);
  assert.deepEqual([...c.urls.values()].filter(blob => blob.type !== 'application/zip').map(blob => [blob.type, blob.size]), [['image/jpeg', 800], ['image/jpeg', 1024]]);
  assert.ok(c.canvases.every(({width, height}) => width === 1 && height === 1));
  assert.match(c.get('status').textContent, /成功 2 张，失败 3 张/);
  c.close();
  assert.equal(c.urls.size, 0);
});

test('offers a valid stored ZIP for successful batch outputs and revokes it on cleanup', async () => {
  const c = mount();
  await c.select([file('a.png', {bytes: 11}), file('b.png', {bytes: 13})]);
  await c.start();
  const zipLink = c.get('result').children[0];
  assert.equal(zipLink.download, '压缩图片.zip');
  const blob = c.urls.get(zipLink.href);
  const bytes = Buffer.from(await blob.arrayBuffer());
  assert.equal(bytes.readUInt32LE(bytes.length - 22), 0x06054b50);
  let p = 0, names = [];
  while (bytes.readUInt32LE(p) === 0x04034b50) {
    const nameLen = bytes.readUInt16LE(p + 26), extra = bytes.readUInt16LE(p + 28), size = bytes.readUInt32LE(p + 18);
    names.push(bytes.subarray(p + 30, p + 30 + nameLen).toString());
    p += 30 + nameLen + extra + size;
  }
  assert.deepEqual(names, ['a-压缩.jpg', 'b-压缩.jpg']);
  c.close();
  assert.equal(c.urls.size, 0);
});

test('preserves single image previews, computes quality under the exact limit and honors output options', async () => {
  const c = mount({bytes: (_img, q) => Math.round(q * 2000)});
  c.get('format').value = 'image/webp';
  c.get('margin').valueAsNumber = 2;
  await c.select([file('example.png')]);
  assert.equal(c.get('before-box').hidden, false);
  assert.match(c.get('before-info').textContent, /40 × 30 px/);
  assert.equal(c.get('queue').hidden, true);
  await c.start();
  const link = c.get('result').children[0];
  assert.equal(link.download, 'example-压缩.webp');
  assert.equal(c.get('after').src, link.href);
  assert.match(c.get('after-info').textContent, /44 × 34 px.*画质 51%/);
  assert.equal(c.urls.get(link.href).size, 1020);
  assert.equal(c.urls.get(link.href).type, 'image/webp');
  c.change('quality');
  assert.equal(c.get('result').children.length, 0);
  assert.equal(c.urls.size, 1);
  assert.equal(c.get('before-box').hidden, false);
  assert.equal(c.get('after-box').hidden, true);
  c.close();
  assert.equal(c.urls.size, 0);
});

test('never offers an oversize download and can downscale only when requested', async () => {
  const c = mount({bytes: (img, _q, canvas) => img.width ? canvas.width * canvas.height : 900});
  const choices = [file('large.png', {width: 80, height: 60}), file('small.png')];
  c.get('downscale').checked = false;
  await c.select(choices);
  await c.start();
  assert.match(c.rows()[0].state, /无法达到目标大小/);
  assert.equal(c.rows()[0].link, undefined);
  assert.ok(c.rows()[1].link);
  c.get('downscale').checked = true;
  c.change('downscale');
  await c.start();
  assert.match(c.rows()[0].state, /压缩完成/);
  assert.doesNotMatch(c.rows()[0].state, /80 × 60/);
  assert.ok([...c.urls.values()].filter(blob => blob.type !== 'application/zip').every(blob => blob.size <= 1024));
  c.close();
});

test('changing settings cancels pending output, and a new run waits for the old encoder', async () => {
  const c = mount({deferred: true});
  await c.select([file('first.png'), file('second.png')]);
  const old = c.start();
  await new Promise(setImmediate);
  assert.equal(c.pending.length, 1);
  assert.equal(c.run.disabled, true);
  assert.match(c.rows()[0].state, /正在试算/);
  assert.deepEqual(c.order, ['read:first.png', 'encode:first.png']);
  c.change('quality');
  assert.match(c.rows()[0].state, /等待压缩/);
  assert.equal(c.run.disabled, true);
  c.pending.shift()();
  await old;
  assert.equal(c.run.disabled, false);
  assert.equal(c.urls.size, 0);
  assert.deepEqual(c.order, ['read:first.png', 'encode:first.png']);
  const rerun = c.start();
  await new Promise(setImmediate);
  c.pending.shift()();
  await new Promise(setImmediate);
  assert.ok(c.rows()[0].link);
  assert.equal(c.pending.length, 1);
  c.close();
  c.pending.shift()();
  await rerun;
  assert.equal(c.urls.size, 0);
  assert.equal(c.rows().length, 0);
});
