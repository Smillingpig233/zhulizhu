'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const workerSource = read('sw.js'), installSource = read('pwa.js');
const origin = 'https://app.example';
const assets = ['/index.html', '/404.html', '/pwa.js', '/ui.js', '/tools/resize.html', '/tools/crop/index.html', '/vendor/pdf.js', '/mark.svg'];

function worker({fail = '', cleanURLs = true} = {}) {
  const store = new Map([['other-site', new Map()], ['zhulizhu-static-old', new Map()]]);
  const calls = [], events = {};
  const self = {
    location: {origin},
    clients: {claim: async () => { self.claimed = true; }},
    addEventListener(name, fn) { events[name] = fn; }
  };
  const caches = {
    async open(key) {
      if (!store.has(key)) store.set(key, new Map());
      const cache = store.get(key);
      return {
        async put(path, response) { cache.set(path, response); },
        async match(path) { return cache.get(path); }
      };
    },
    async keys() { return [...store.keys()]; },
    async delete(key) { return store.delete(key); }
  };
  async function fetch(path, options) {
    calls.push(path);
    if (typeof path==='object') return {network:path.url};
    assert.equal(options.credentials, 'omit');
    assert.equal(options.redirect, 'error');
    const missing = path === '/404' || path === '/404.html' || path === fail || path === (cleanURLs ? '/tools/resize.html' : '/tools/resize');
    return {path, ok: !missing, status: missing ? 404 : 200, headers: {get: () => path.startsWith('/tools/') || path.startsWith('/404') || path === '/' ? 'text/html' : 'application/javascript'}};
  }
  const build = 'const VERSION="v2";const PRECACHE=' + JSON.stringify(assets) + ';';
  vm.runInNewContext(workerSource.replace('/*__BUILD__*/', build), {self, URL, caches, fetch});
  function dispatch(event) {
    let result;
    events[event]({waitUntil(value) { result = value; }});
    assert.ok(result);
    return result;
  }
  function request(path, method = 'GET', range = false) {
    let response;
    const headers = {has: name => range && name === 'range'};
    events.fetch({
      request: {url: new URL(path, origin).href, method, headers},
      respondWith(promise) { response = promise; }
    });
    return response;
  }
  return {store, calls, self, dispatch, request, caches};
}

test('an unavailable cache falls back to the original network request',async()=>{
  const env=worker();
  await env.dispatch('install');
  env.caches.open=async()=>{throw Error('storage unavailable');};
  assert.equal((await env.request('/tools/resize')).network,origin+'/tools/resize');
});

test('manifest names and installable icons match the root application', () => {
  const manifest = JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.start_url, '/');
  assert.equal(manifest.scope, '/');
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.short_name, '助理猪');
  for (const size of [192, 512]) {
    assert.ok(manifest.icons.some(icon => icon.sizes === size + 'x' + size && icon.src === '/icon-' + size + '.png' && icon.type === 'image/png'));
  }
  assert.throws(() => vm.runInNewContext(workerSource), /未生成/);
});

test('offline activation keeps the new build and unrelated caches, with both HTML path styles', async () => {
  for (const cleanURLs of [true, false]) {
    const env = worker({cleanURLs});
    await env.dispatch('install');
    assert.ok(env.store.has('zhulizhu-static-old'));
    assert.equal(env.store.get('zhulizhu-static-v2').size, assets.length);
    await env.dispatch('activate');
    assert.ok(!env.store.has('zhulizhu-static-old'));
    assert.ok(env.store.has('other-site'));
    assert.ok(env.self.claimed);
    const count = env.calls.length;
    for (const route of ['/', '/index.html', '/#tool=resize']) {
      assert.equal((await env.request(route)).path, '/');
    }
    for (const route of ['/tools/resize', '/tools/resize/', '/tools/resize.html']) {
      assert.equal((await env.request(route)).path, cleanURLs ? '/tools/resize' : '/tools/resize.html');
    }
    for (const route of ['/tools/crop', '/tools/crop/', '/tools/crop/index.html']) {
      assert.equal((await env.request(route)).path, '/tools/crop/');
    }
    assert.equal((await env.request('/404.html')).status, 404);
    assert.equal((await env.request('/vendor/pdf.js')).path, '/vendor/pdf.js');
    assert.equal(env.calls.length, count);
  }
});

test('an incomplete installation never removes the last working build', async () => {
  const env = worker({fail: '/ui.js'});
  await assert.rejects(env.dispatch('install'), /ui\.js/);
  assert.ok(env.store.has('zhulizhu-static-old'));
  assert.ok(!env.store.has('zhulizhu-static-v2'));
  assert.ok(!env.self.claimed);
});

test('requests with user data, unknown URLs and byte ranges bypass the offline worker', async () => {
  const env = worker();
  await env.dispatch('install');
  const count = env.calls.length;
  for (const route of ['/api', '/unknown', '/ui.js?value=1', '/?q=text', 'blob:https://app.example/file', 'https://other.example/ui.js']) {
    assert.equal(env.request(route), undefined);
  }
  assert.equal(env.request('/ui.js', 'POST'), undefined);
  assert.equal(env.request('/ui.js', 'GET', true), undefined);
  assert.equal(env.calls.length, count);
});

function setup({build = 'v2', protocol = 'https:', ios = false, available = true} = {}) {
  const nodes = new Map(), registrations = [];
  function node(key) {
    if (!nodes.has(key)) nodes.set(key, {
      setAttribute(name, value) { this[name] = value; },
      querySelector(selector) { return selector === 'svg' ? null : node(selector); },
      addEventListener(name, handler) { this['on' + name] = handler; },
      replaceChildren(...items) { this.children = items; },
      showModal() { this.open = true; },
      close() { this.open = false; }
    });
    return nodes.get(key);
  }
  const document = {getElementById: node, createElement: node, querySelector: () => ({content: build})};
  const window = Object.assign(node('window'), {isSecureContext: true});
  const registration = Object.assign(node('registration'), {
    active: {state: 'activated'}, update: async () => { registration.checked = true; }
  });
  const serviceWorker = Object.assign(node('serviceWorker'), {
    async register(path, options) { registrations.push({path, options}); return registration; }
  });
  const navigator = {userAgent: ios ? 'iPhone' : 'Chrome', serviceWorker: available ? serviceWorker : null, onLine: true};
  vm.runInNewContext(installSource, {window, navigator, document, location: {protocol, hostname: 'app.example'}});
  return {node, registrations, registration, window};
}

test('local source, file URLs and unsupported browsers do not register workers', () => {
  for (const options of [{build: ''}, {protocol: 'file:'}, {protocol: 'http:'}, {available: false}]) {
    assert.equal(setup(options).registrations.length, 0);
  }
  const ios = setup({ios: true});
  assert.match(ios.node('[data-install-help]').textContent, /Safari/);
});

test('retry replaces a failed first registration that has no active worker',async()=>{
  const {node,registration,registrations}=setup();
  await new Promise(resolve=>setImmediate(resolve));
  registration.active=null;
  const first=node('installing');
  registration.installing=first;
  registration.onupdatefound();
  first.state='redundant';
  registration.installing=null;
  first.onstatechange();
  assert.equal(node('[data-install-check]').textContent,'重试');
  await node('[data-install-check]').onclick();
  assert.equal(registrations.length,2);
  assert.equal(registration.checked,undefined);
});

test('install prompt is consumed once, appinstalled updates UI, waiting worker never forces reload', async () => {
  const {node, window, registration, registrations} = setup();
  await Promise.resolve();
  assert.equal(registrations[0].path, '/sw.js');
  assert.equal(registrations[0].options.updateViaCache, 'none');
  node('installApp').onclick();
  assert.ok(node('installDialog').open);
  const native = node('[data-install-native]');
  let prompts = 0;
  window.onbeforeinstallprompt({preventDefault() {}, async prompt() { prompts++; }, userChoice: Promise.resolve({outcome: 'accepted'})});
  assert.equal(native.hidden, false);
  await native.onclick();
  await native.onclick();
  assert.equal(prompts, 1);
  window.onappinstalled();
  assert.ok(native.hidden);
  assert.match(node('[data-install-heading]').textContent, /已安装/);
  await node('[data-install-check]').onclick();
  assert.ok(registration.checked);
  registration.waiting = {state: 'installed'};
  window.ononline();
  assert.match(node('[data-install-status]').textContent, /先保存结果/);
  node('[data-install-close]').onclick();
  assert.equal(node('installDialog').open, false);
});
