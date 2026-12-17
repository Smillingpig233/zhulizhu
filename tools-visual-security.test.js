const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, 'tools-visual-security.js'), 'utf8');

test('standalone script parses and exports only implemented catalog entries', () => {
  const context = { window: {}, document: {} };
  vm.runInNewContext(source, context, { filename: 'tools-visual-security.js' });
  const catalog = context.window.newVisualSecurityCatalog;
  assert.equal(catalog.length, 22);
  assert.equal(new Set(catalog.map(t => t.id)).size, catalog.length);
  assert.ok(catalog.every(t => t.implemented === true));
  assert.equal(typeof context.window.newVisualSecurityTool, 'function');
  assert.deepEqual(Object.values(context.window.newVisualSecurityComparison.implementedByCategory).reduce((a,b) => a+b, 0), 22);
});

test('generated CSS selectors remain within the tool panel', () => {
  const stylesheet = source.match(/const style = `(<style>[^`]+<\/style>)`/)[1];
  const selectors = [...stylesheet.matchAll(/(?:^|\})([^{}]+)\{/g)].map(m => m[1].replace(/^<style>/, '').trim());
  assert.ok(selectors.length >= 10);
  assert.ok(selectors.every(s => s.startsWith('.vsec')));
  const classicStylesheet = source.match(/const classicStyle = `(<style>[^`]+<\/style>)`/)[1];
  const classicSelectors = [...classicStylesheet.matchAll(/(?:^|\})([^{}]+)\{/g)].map(m => m[1].replace(/^<style>/, '').trim());
  assert.ok(classicSelectors.length >= 10);
  assert.ok(classicSelectors.every(s => s.startsWith('.vsec') || s.startsWith(':is(#work .vsec,.vsec)')));
});

test('image and pixel input limits are applied before allocation', () => {
  assert.match(source, /bounded\(panel\.querySelector\('\[data-w\]'\)\.value,1,2048,0\)/);
  assert.match(source, /bounded\(panel\.querySelector\('\[data-h\]'\)\.value,1,2048,0\)/);
  assert.match(source, /bounded\(panel\.querySelector\('\[data-s\]'\)\.value,16,2048,0\)/);
  assert.match(source, /bounded\(panel\.querySelector\('\[data-n\]'\)\.value,2,32,0\)/);
  assert.match(source, /if\(!w\|\|!h\).*?return;\}c\.width=w;c\.height=h/);
  assert.match(source, /if\(!next\).*?return;\}n=next/);
});

// A small DOM double lets the tests run UI logic and time deterministically,
// without external dependencies or launching a browser.
class Element {
  constructor(tag = 'div') { this.tagName = tag.toUpperCase(); this.attrs = new Map(); this.events = new Map(); this.children = []; this.textContent = ''; }
  append(child) { this.children.push(child); }
  replaceChildren() { this.children = []; }
  setAttribute(name, value) { this.attrs.set(name, String(value)); if (name === 'value') this.value = String(value); }
  removeAttribute(name) { this.attrs.delete(name); }
  getAttribute(name) { return this.attrs.get(name); }
  querySelectorAll(selector) {
    const matches = node => selector.startsWith('.') ? node.getAttribute('class')?.split(' ').includes(selector.slice(1)) : node.attrs.has(selector.slice(1,-1));
    return this.children.flatMap(child => [...(matches(child) ? [child] : []), ...child.querySelectorAll(selector)]);
  }
  querySelector(selector) { return this.querySelectorAll(selector)[0]; }
  addEventListener(event, cb) { if (!this.events.has(event)) this.events.set(event, new Set()); this.events.get(event).add(cb); }
  removeEventListener(event, cb) { this.events.get(event)?.delete(cb); }
  fire(type, props = {}) {
    const event = { target: this, preventDefault() { this.defaultPrevented = true; }, ...props };
    if (type === 'click' && this.disabled) return event;
    this[`on${type}`]?.(event);
    this.events.get(type)?.forEach(cb => cb(event));
    return event;
  }
  setPointerCapture(id) { this.pointer = id; }
  hasPointerCapture(id) { return this.pointer === id; }
  releasePointerCapture(id) { this.pointer = undefined; this.fire('lostpointercapture', { pointerId: id }); }
  getContext() { return this.context ??= { fillRect: (...args) => { if (this.context.fillStyle === '#14532d') this.head = args.slice(0,2).map(n => n/16); } }; }
  set innerHTML(markup) {
    this.replaceChildren();
    const stack = [this];
    for (const tag of markup.replace(/<style>[\s\S]*?<\/style>/g, '').matchAll(/<(\/?)(\w+)([^>]*)>/g)) {
      const [, closing, name, attrs] = tag;
      if (closing) { stack.pop(); continue; }
      const node = new Element(name), parent = stack.at(-1);
      parent.append(node);
      for (const [, key, value] of attrs.matchAll(/([^\s=]+)(?:="([^"]*)")?/g)) node.setAttribute(key, value ?? '');
      node.disabled = node.attrs.has('disabled');
      if (name === 'option' && (parent.value === undefined || node.attrs.has('selected'))) parent.value = node.value;
      if (!['input', 'br'].includes(name)) stack.push(node);
    }
  }
}

function game(id, rng = () => 0) {
  const window = new Element(), document = new Element(), root = new Element();
  document.createElement = tag => new Element(tag);
  const math = Object.create(Math); math.random = rng;
  const intervals = new Map(), timeouts = new Map();
  let timerId = 0;
  const start = store => (callback, delay) => { const key = ++timerId; store.set(key, { callback, delay }); return key; };
  vm.runInNewContext(source, { window, document, Math: math,
    setTimeout: start(timeouts), clearTimeout: key => timeouts.delete(key),
    setInterval: start(intervals), clearInterval: key => intervals.delete(key)
  }, { filename: 'tools-visual-security.js' });
  const close = window.newVisualSecurityTool(id, root);
  const $ = selector => root.querySelector(selector);
  const board = $('[data-board]');
  const swipe = (x,y,cancel=false) => {
    board.fire('pointerdown',{ pointerId: 5, button: 0, isPrimary: true, clientX: 100, clientY: 100 });
    if (cancel) board.fire('pointercancel',{ pointerId: 5 });
    board.fire('pointerup',{ pointerId: 5, clientX: 100+x, clientY: 100+y });
    board.releasePointerCapture(5);
  };
  return { $, board, swipes: swipe, window, document, close, intervals, timeouts };
}

test('2048 accepts a direction tap, a swipe, and a keyboard move, with scoring and undo', () => {
  const { $, board, swipes, window, close } = game('game-2048');
  const tiles = () => board.children.map(c => Number(c.textContent)||0);
  assert.deepEqual(tiles().slice(0,4), [2,2,0,0]);
  const undo = $('[data-undo]');
  assert.equal(undo.disabled, true);
  swipes(12,0);
  swipes(60,0,true);
  assert.equal(undo.disabled, true);
  $('.classic-pad').children.find(b => b.getAttribute('data-dir') === 'left').fire('click');
  assert.deepEqual(tiles().slice(0,4), [4,2,0,0]);
  assert.match($('[data-hud]').textContent, /分数 4/);
  undo.fire('click');
  assert.deepEqual(tiles().slice(0,4), [2,2,0,0]);
  assert.match($('[data-hud]').textContent, /分数 0/);
  swipes(55,5);
  assert.deepEqual(tiles().slice(0,4), [2,0,0,4]);
  assert.equal(window.fire('keydown',{ key:'A', target: new Element('input') }).defaultPrevented, undefined);
  assert.equal(window.fire('keydown',{ key:'A' }).defaultPrevented, true);
  board.fire('pointerdown',{ pointerId: 6, button: 0, clientX: 0, clientY: 0 });
  close();
  assert.equal(board.hasPointerCapture(6), false);
  assert.equal(window.events.get('keydown').size, 0);
  assert.equal(board.events.get('pointerup').size, 0);
});

test('mines supports touch flag mode, right click, first-reveal protection and reset', () => {
  const { $, board, close } = game('minesweeper');
  const cells = board.children, face = i => cells[i].getAttribute('data-face');
  assert.equal(cells.length,64);
  $('[data-count]').value = '1.5';
  $('[data-new]').fire('click');
  assert.equal($('[data-count]').value, '12');
  $('[data-flag]').fire('click');
  cells[27].fire('click');
  assert.equal(face(27),'flag');
  $('[data-flag]').fire('click');
  cells[27].fire('click');
  assert.equal(face(27),'flag');
  assert.equal(cells[27].fire('contextmenu').defaultPrevented,true);
  cells[27].fire('click');
  assert.equal(face(27),'open');
  assert.match(cells[27].getAttribute('aria-label'), /周围无雷/);
  for (const i of [18,19,20,26,28,34,35,36]) assert.equal(face(i),'open');
  $('[data-new]').fire('click');
  cells.forEach((_, i) => assert.equal(face(i),'covered'));
  close();
});

test('mines reports loss and win deterministically and limits flag count', () => {
  const { $, board, close } = game('minesweeper', () => .999);
  const cells = board.children, face = i => cells[i].getAttribute('data-face');
  $('[data-count]').value = '1';
  $('[data-new]').fire('click');
  $('[data-flag]').fire('click');
  cells[3].fire('click');
  cells[4].fire('click');
  assert.equal(face(3), 'flag');
  assert.equal(face(4), 'covered');
  assert.match($('[data-out]').textContent, /上限/);
  // The seeded shuffle places the mine at 0; the flagged safe tile prevents a win.
  $('[data-flag]').fire('click');
  cells[2].fire('click');
  cells[0].fire('click');
  assert.equal(face(0), 'mine');
  assert.match($('[data-out]').textContent, /踩到地雷/);
  $('[data-new]').fire('click');
  cells[2].fire('click');
  assert.match($('[data-out]').textContent, /扫雷成功/);
  close();
});

test('memory prevents a third flip, resets pending flips and counts pairs', () => {
  const { $, board, timeouts, close } = game('memory', () => 0.999);
  const face = i => board.children[i].getAttribute('data-face');
  const flip = i => board.children[i].fire('click');
  assert.equal(board.children.length, 16);
  $('[data-size]').value = '4';
  $('[data-size]').fire('change');
  assert.equal(board.children.length, 8);
  flip(0); flip(2); flip(1);
  assert.equal(face(0),'open');
  assert.equal(face(2),'open');
  assert.equal(face(1),'covered');
  assert.equal(timeouts.size,1);
  const [key, { callback }] = [...timeouts][0];
  timeouts.delete(key); callback();
  assert.equal(face(0),'covered');
  flip(0); flip(1);
  assert.equal(face(0),'matched');
  assert.match($('[data-hud]').textContent, /已配对 1 \/ 4 · 尝试 2 次/);
  flip(2); flip(4);
  $('[data-new]').fire('click');
  assert.equal(timeouts.size,0);
  flip(0); flip(2);
  assert.equal(timeouts.size,1);
  close();
  assert.equal(timeouts.size,0);
});

test('snake turns from swipe and buttons, prevents immediate reverse, and clears timers', () => {
  const { $, board, swipes, window, document, intervals, close } = game('snake');
  const tick = () => [...intervals.values()][0].callback();
  assert.deepEqual(board.head,[10,10]);
  assert.equal(intervals.size,0);
  $('[data-new]').fire('click');
  for(let i=0;i<5;i++)tick();
  assert.deepEqual(board.head,[15,10]);
  assert.match($('[data-hud]').textContent, /得分 1/);
  swipes(-50,0); tick();
  assert.deepEqual(board.head,[16,10]);
  swipes(4,-50); tick();
  assert.deepEqual(board.head,[16,9]);
  $('.classic-pad').children.find(b => b.getAttribute('data-dir') === 'left').fire('click');
  tick(); assert.deepEqual(board.head,[15,9]);
  $('[data-pause]').fire('click');
  assert.equal(intervals.size,0);
  assert.equal(window.fire('keydown',{ key:'ArrowUp' }).defaultPrevented,undefined);
  $('[data-speed]').value = '95';
  $('[data-pause]').fire('click');
  assert.equal([...intervals.values()][0].delay,95);
  document.hidden = true; document.fire('visibilitychange');
  assert.equal(intervals.size,0);
  $('[data-pause]').fire('click');
  assert.equal(intervals.size,1);
  close();
  assert.equal(intervals.size,0);
  assert.equal(window.events.get('keydown').size,0);
  assert.equal(document.events.get('visibilitychange').size,0);
});

test('snake terminates on a wall, exposes final score and starts another round', () => {
  const { $, board, intervals, close } = game('snake');
  $('[data-new]').fire('click');
  for(let i=0;i<10;i++) [...intervals.values()][0].callback();
  assert.match($('[data-out]').textContent, /游戏结束，得分 1/);
  assert.equal(intervals.size,0);
  assert.equal($('[data-pause]').disabled,true);
  $('[data-new]').fire('click');
  assert.deepEqual(board.head,[10,10]);
  assert.equal(intervals.size,1);
  close();
});
