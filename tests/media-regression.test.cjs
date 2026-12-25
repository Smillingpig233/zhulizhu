const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// Delay decoding deterministically so a file can be changed before it finishes.
function deferred() {
  let resolve;
  const promise = new Promise(done => { resolve = done; });
  return {promise, resolve};
}
function harness(script) {
  const nodes = new Map(), urls = new Map(), draws = [], images = [];
  let next = 0;
  class LocalURL extends URL {
    static createObjectURL(blob) {
      const url = 'blob:local/' + ++next;
      urls.set(url, blob);
      return url;
    }
    static revokeObjectURL(url) { urls.delete(url); }
  }
  class Element {
    constructor() {
      this.style = {};
      this.validity = {};
      this.events = {};
      this.children = [];
      this.value = '';
    }
    querySelector(selector) {
      if (!nodes.has(selector)) nodes.set(selector, new Element());
      return nodes.get(selector);
    }
    querySelectorAll() { return [get('format')]; }
    removeAttribute(name) { delete this[name]; }
    replaceChildren(...children) { this.children = children; }
    append(...children) { this.children.push(...children); }
    remove() {}
    addEventListener(name, fn) { this.events[name] = fn; }
    emit(name) { return (this.events[name] || this['on' + name])?.({target: this}); }
    getBoundingClientRect() { return {left: 10, top: 20, width: 400, height: 300}; }
    setPointerCapture(id) { this.captured = id; }
    getContext() { return {drawImage: (img, ...args) => draws.push(args)}; }
    toBlob(done, type) { done(new Blob(['png'], {type})); }
  }
  const root = new Element(), get = key => root.querySelector('[data-' + key + ']');
  const document = {baseURI: 'https://example.invalid/', createElement: () => new Element()};
  class Image {
    constructor() { images.push(this); this.gate = deferred(); }
    decode() { return this.gate.promise; }
  }
  class AudioContext {
    async decodeAudioData(file) {
      if (file.decoding) {
        file.decoding.resolve();
        await file.gate.promise;
      }
      return {
        length: 1, numberOfChannels: 1, duration: 1 / 44100, sampleRate: 44100,
        getChannelData: () => Float32Array.of(file.sample)
      };
    }
    async close() {}
  }
  const window = {AudioContext};
  const source = fs.readFileSync(path.join(__dirname, '..', script), 'utf8');
  vm.runInNewContext(source, {window, document, Image, URL: LocalURL, Blob}, {filename: script});
  get('run').disabled = true;
  function choose(key, file) {
    get(key).files = [file];
    return get(key).emit('change');
  }
  return {window, root, get, urls, draws, images, choose};
}
const photo = {name: '手机.jpg', type: 'image/jpeg', size: 1048576};

test('changing image settings during decode keeps the source and rejects a stale decode', async () => {
  const {window, root, get, urls, images, choose} = harness('image-pack.js');
  const close = window.imagePackTool('imgformat', root);
  const oldRead = choose('file', photo);
  const newRead = choose('file', {...photo, name: '第二张.jpg'});
  get('format').value = 'image/webp';
  get('format').emit('input');
  get('format').emit('change');
  Object.assign(images[1], {naturalWidth: 800, naturalHeight: 600});
  images[1].gate.resolve();
  await newRead;
  assert.equal(get('run').disabled, false);
  assert.match(get('status').textContent, /800 × 600/);
  images[0].gate.resolve();
  await oldRead;
  assert.match(get('status').textContent, /800 × 600/);
  assert.equal(urls.size, 1);
  close();
  assert.equal(urls.size, 0);
});

test('changing the second audio file clears a previous WAV and cancels an in-progress merge', async () => {
  const {window, root, get, urls, choose} = harness('audio-video-pack.js');
  const close = window.mediaPackTool('medmerge', root);
  const sound = sample => ({name: 'clip.wav', size: 46, sample, async arrayBuffer() { return this; }});
  choose('file', sound(0.25));
  choose('second', sound(0.5));
  await get('run').onclick();
  assert.equal(get('result').children.length, 1);
  const waiting = {...sound(0.75), decoding: deferred(), gate: deferred()};
  choose('second', waiting);
  assert.equal(get('result').children.length, 0);
  assert.equal(urls.size, 0);
  const stale = get('run').onclick();
  await waiting.decoding.promise;
  choose('second', sound(-0.5));
  waiting.gate.resolve();
  await stale;
  assert.equal(get('result').children.length, 0);
  await get('run').onclick();
  const wav = urls.get(get('result').children[0].href);
  const view = new DataView(await wav.arrayBuffer());
  assert.equal(view.getInt16(46, true), -16384);
  close();
  assert.equal(urls.size, 0);
});

test('crop maps a reversed drag to original pixels, validates edits and releases URLs', async () => {
  const {window, root, get, urls, draws, choose} = harness('document-pack.js');
  const close = window.documentPackTool('docimgcrop', root);
  Object.assign(get('source'), {naturalWidth: 4032, naturalHeight: 3024, decode: async () => {}});
  await choose('file', photo);
  assert.equal(get('crop').hidden, false);
  assert.equal(get('run').disabled, false);
  const stage = get('stage');
  const point = (clientX, clientY) => ({clientX, clientY, button: 0, isPrimary: true, pointerId: 1});
  stage.onpointerdown(point(310, 245));
  stage.onpointerup(point(110, 95));
  assert.equal(get('selection').style.left, '25%');
  assert.equal(get('selection').style.height, '50%');
  await get('run').onclick();
  assert.deepEqual(draws[0], [1008, 756, 2016, 1512, 0, 0, 2016, 1512]);
  assert.equal(urls.size, 2);
  get('w').value = '4032';
  get('w').emit('input');
  assert.equal(get('run').disabled, true);
  assert.equal(get('result').children.length, 0);
  assert.equal(urls.size, 1);
  get('reset').onclick();
  assert.equal(get('run').disabled, false);
  assert.equal(get('selection').style.width, '100%');
  get('w').value = get('h').value = '200';
  get('w').emit('input');
  await get('run').onclick();
  assert.deepEqual(draws[1], [0, 0, 200, 200, 0, 0, 200, 200]);
  close();
  assert.equal(urls.size, 0);
});

test('crop refuses oversized images and ignores a decode that finishes after close', async () => {
  const {window, root, get, urls, choose} = harness('document-pack.js');
  const close = window.documentPackTool('docimgcrop', root);
  Object.assign(get('source'), {naturalWidth: 5000, naturalHeight: 4000, decode: async () => {}});
  await choose('file', photo);
  assert.equal(get('run').disabled, true);
  assert.equal(urls.size, 0);
  const gate = deferred();
  Object.assign(get('source'), {naturalWidth: 800, naturalHeight: 600, decode: () => gate.promise});
  const read = choose('file', photo);
  close();
  gate.resolve();
  await read;
  assert.equal(get('crop').hidden, true);
  assert.equal(urls.size, 0);
});
