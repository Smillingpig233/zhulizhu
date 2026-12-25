'use strict';
/*__BUILD__*/

// A source checkout has no build identifier and must never install a partial site.
if (typeof VERSION !== 'string' || !VERSION || typeof PRECACHE === 'undefined' ||
    !Array.isArray(PRECACHE) || !PRECACHE.includes('/index.html')) {
  throw Error('离线资源清单未生成。');
}

const PREFIX = 'zhulizhu-static-';
const CACHE = PREFIX + VERSION;
const routes = new Map();
const pages = new Map();
for (const path of new Set(PRECACHE)) {
  const url = new URL(path, self.location.origin);
  if (url.origin !== self.location.origin || url.pathname !== path || path === '/sw.js') {
    throw Error('离线资源路径无效 ' + path);
  }
  routes.set(path, path);
  // Cloudflare Pages serves extensionless HTML. A static preview server may only
  // serve the corresponding .html file. Both variants share a single cache entry.
  if (path.endsWith('.html')) {
    const clean = path.endsWith('/index.html') ? path.slice(0, -'index.html'.length) : path.slice(0, -'.html'.length);
    pages.set(path, clean);
    routes.set(clean, path);
    if (clean !== '/') routes.set(clean.endsWith('/') ? clean.slice(0, -1) : clean + '/', path);
  }
}

async function download(path) {
  const clean = pages.get(path);
  for (const candidate of clean ? [clean, path] : [path]) {
    try {
      const response = await fetch(candidate, {
        mode: 'same-origin', credentials: 'omit', redirect: 'error', cache: 'reload'
      });
      const html = response.headers.get('content-type')?.includes('text/html');
      // A host may serve its custom error document with the original status.
      const errorPage = path === '/404.html' && response.status === 404 && html;
      if ((!response.ok && !errorPage) || response.redirected || response.status === 206) continue;
      if (Boolean(html) !== path.endsWith('.html')) continue;
      return response;
    } catch { /* Try the physical HTML file if the clean route was unavailable. */ }
  }
  throw Error('未能缓存网站资源 ' + path);
}

async function prepare() {
  const cache = await caches.open(CACHE);
  const files = new Set(routes.values()).values();
  let failure;
  async function fill() {
    while (!failure) {
      const {value: path, done} = files.next();
      if (done) return;
      try { await cache.put(path, await download(path)); }
      catch (error) { failure = error; }
    }
  }
  // Bound concurrency for the full directory. Let pending writes finish before
  // discarding a failed build, leaving the currently active version untouched.
  await Promise.all(Array.from({length: 8}, fill));
  if (failure) {
    await caches.delete(CACHE);
    throw failure;
  }
}

self.addEventListener('install', event => event.waitUntil(prepare()));

// Let browsers activate a new version after the last old tab has closed.
// Never force an update while a tool may still have unsaved local results.
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(PREFIX) && key !== CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('range')) return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.search) return;
  const path = routes.get(url.pathname);
  if (!path) return;
  // No runtime writes: only public files in the build manifest enter this cache.
  event.respondWith(caches.open(CACHE).then(cache => cache.match(path))
    .catch(() => undefined).then(hit => hit || fetch(request)));
});
