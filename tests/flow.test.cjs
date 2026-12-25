const {test} = require('node:test');
const assert = require('node:assert/strict');
const {File} = require('node:buffer');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '..', 'flow.js'), 'utf8');

class Element {
  constructor(tag) {
    this.tag = tag;
    this.children = [];
    this.classList = new Set();
    this.classList.remove = this.classList.delete;
    this.classList.toggle = (name, on) => on ? this.classList.add(name) : this.classList.delete(name);
    this.listeners = new Map();
  }
  setAttribute(key, value) { this[key] = value; }
  get childElementCount() { return this.children.length; }
  append(...nodes) { for (const node of nodes) { node.parent = this; this.children.push(node); } }
  prepend(node) { node.parent = this; this.children.unshift(node); }
  add(option) { this.append(option); }
  remove() {
    if (this.parent) this.parent.children = this.parent.children.filter(node => node !== this);
    this.parent = null;
  }
  replaceChildren(...nodes) { this.children.forEach(node => node.remove()); this.append(...nodes); }
  contains(node) { return this === node || this.children.some(child => child.contains?.(node)); }
  closest(selector) {
    if (selector === '[hidden]' ? this.hidden : selector.startsWith(this.tag)) return this;
    return this.parent?.closest(selector);
  }
  querySelectorAll(selector) {
    return this.children.flatMap(node => {
      const hit = selector === 'input[type=file]' ? node.tag === 'input' :
        selector === 'a[download][href^="blob:"]' ? node.tag === 'a' && node.download && node.href?.startsWith('blob:') :
        selector === node.tag || selector === '.' + node.className;
      return [...(hit ? [node] : []), ...(node.querySelectorAll?.(selector) || [])];
    });
  }
  querySelector(selector) { return this.querySelectorAll(selector)[0]; }
  addEventListener(name, fn, {signal}) {
    const set = this.listeners.get(name) || new Set();
    this.listeners.set(name, set);
    set.add(fn);
    signal.addEventListener('abort', () => set.delete(fn), {once: true});
  }
  emit(type, target, files) {
    const payload = {files, types: ['Files']};
    const event = {target, dataTransfer: payload, clipboardData: payload, preventDefault() { this.defaultPrevented = true; }};
    this.listeners.get(type)?.forEach(fn => fn(event));
    return !!event.defaultPrevented;
  }
  dispatchEvent(event) {
    if (event.type === 'change') this.changes = (this.changes || 0) + 1;
    if (event.bubbles) this.parent?.emit(event.type, this);
  }
}

function setup(nextAccept = 'image/*') {
  const window = {}, document = new Element('document'), observers = new Set();
  const blobs = new Map(), reads = [], opened = [];
  let work;
  document.createElement = tag => new Element(tag);
  document.getElementById = id => id === 'work' && work;
  class MutationObserver {
    constructor(fn) { this.fn = fn; }
    observe() { observers.add(this.fn); }
    disconnect() { observers.delete(this.fn); }
  }
  class DataTransfer {
    constructor() { this.files = []; this.items = {add: file => this.files.push(file)}; }
  }
  class Option { constructor(text, value) { this.text = text; this.value = value; } }
  function fetch(url) {
    reads.push(url);
    return Promise.resolve({blob: async () => blobs.get(url)});
  }
  const URL = {
    createObjectURL(file) { blobs.set('blob:recovery', file); return 'blob:recovery'; },
    revokeObjectURL(url) { blobs.delete(url); }
  };
  vm.runInNewContext(source, {window, document, MutationObserver, DataTransfer, Option, File, Event, AbortController, fetch, URL});
  function mount(id, accept = 'image/*', available) {
    work = new Element('div');
    const input = Object.assign(new Element('input'), {accept, files: []});
    work.append(input);
    window.deskFlow.attach(id, work, next => {
      opened.push(next);
      mount(next, nextAccept);
      return true;
    }, available);
    return {work, input};
  }
  return {
    mount, document, blobs, reads, opened, observers,
    flush: () => observers.forEach(fn => fn()),
    detach: () => window.deskFlow.detach()
  };
}
const link = (name, href) => Object.assign(new Element('a'), {download: name, href});
const buttons = work => work.querySelectorAll('button').map(node => node.textContent);
const resize = work => work.querySelectorAll('button').find(b => b.textContent === '改尺寸 →');

test('drop and paste respect file type, count, editable controls and tool lifetime', () => {
  const env = setup(), {document} = env;
  const {input, work} = env.mount('resize', 'image/jpeg,image/png');
  const a = new File(['A'], 'a.jpg', {type: 'image/jpeg'}), b = new File(['B'], 'b.png');
  assert.ok(work.emit('dragover', work, [a]));
  assert.ok(work.classList.has('dropReady'));
  work.emit('drop', work, [a]);
  assert.ok(!work.classList.has('dropReady'));
  assert.equal(input.files[0], a);
  work.emit('drop', work, [new File(['X'], 'x.txt', {type: 'text/plain'})]);
  assert.ok(work.querySelector('.flowHint').classList.has('problem'));
  work.emit('drop', work, [a, b]);
  assert.equal(input.changes, 1);
  assert.equal(document.emit('paste', new Element('textarea'), [b]), false);
  assert.equal(input.files[0], a);
  assert.ok(document.emit('paste', input, [b]));
  assert.equal(input.files[0], b);
  assert.equal(input.changes, 2);
  env.detach();
  assert.equal(env.observers.size, 0);
  assert.equal(document.emit('paste', work, [a]), false);
  assert.equal(work.emit('drop', work, [a]), false);
  assert.equal(input.changes, 2);
});

test('only visible, supported local files receive valid destinations and removal clears actions', () => {
  const env = setup(), {work} = env.mount('compress', 'image/*', id => id !== 'imgformat');
  const picture = link('photo.WEBP', 'blob:photo');
  picture.hidden = true;
  work.append(picture, link('other.zip', 'blob:zip'), link('remote.jpg', 'https://example.invalid/file'));
  env.flush();
  assert.equal(buttons(work).length, 0);
  picture.hidden = false;
  env.flush();
  assert.deepEqual(buttons(work), ['裁剪 →', '改尺寸 →']);
  picture.download = 'photo.jpg';
  env.flush();
  assert.ok(buttons(work).includes('转 PDF →'));
  assert.equal(env.reads.length, 0);
  picture.remove();
  env.flush();
  assert.ok(!work.querySelector('.flowSteps'));
  env.detach();
});

test('batch handoff reads only the selected file and replaces previous listeners', async () => {
  const env = setup(), {work, input} = env.mount('compress');
  const file = new File(['second result'], 'second.jpg', {type: 'image/jpeg'});
  env.blobs.set('blob:b', file);
  work.append(link('first.jpg', 'blob:a'), link('second.jpg', 'blob:b'));
  env.flush();
  const select = work.querySelector('select');
  select.value = '1';
  select.onchange();
  assert.equal(env.reads.length, 0);
  await resize(work).onclick();
  assert.deepEqual(env.reads, ['blob:b']);
  assert.deepEqual(env.opened, ['resize']);
  const next = env.document.getElementById('work').querySelector('input[type=file]');
  assert.equal(next.files[0].name, file.name);
  assert.equal(next.files[0].type, file.type);
  assert.equal(await next.files[0].text(), 'second result');
  assert.equal(next.changes, 1);
  assert.equal(env.observers.size, 1);
  assert.equal(env.document.listeners.get('paste').size, 1);
  assert.ok(!work.querySelector('.flowSteps'));
  assert.equal(work.emit('drop', work, [file]), false);
  assert.equal(input.files.length, 0);
  env.detach();
  assert.equal(env.document.listeners.get('paste').size, 0);
});

test('closing the tool or revoking a result during a read cancels handoff', async () => {
  for (const close of [true, false]) {
    const env = setup(), {work} = env.mount('compress');
    const picture = link('photo.jpg', 'blob:a');
    work.append(picture);
    env.blobs.set(picture.href, new File(['result'], 'photo.jpg', {type: 'image/jpeg'}));
    env.flush();
    const pending = resize(work).onclick();
    if (close) env.detach();
    else { picture.remove(); env.flush(); }
    await pending;
    assert.equal(env.opened.length, 0);
    assert.ok(!work.querySelector('.flowSteps'));
    env.detach();
  }
});

test('a rejected transfer keeps a recovery download until the next tool closes', async () => {
  const env = setup('image/png'), {work} = env.mount('compress');
  env.blobs.set('blob:a', new File(['result'], 'photo.jpg', {type: 'image/jpeg'}));
  work.append(link('photo.jpg', 'blob:a'));
  env.flush();
  await resize(work).onclick();
  env.flush();
  const next = env.document.getElementById('work');
  assert.ok(!next.querySelector('.flowSteps'));
  assert.equal(next.querySelector('.flowHint').querySelector('a').download, 'photo.jpg');
  assert.equal(await env.blobs.get('blob:recovery').text(), 'result');
  env.detach();
  assert.ok(!env.blobs.has('blob:recovery'));
});
