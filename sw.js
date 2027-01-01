// Offline cache. Bump VERSION whenever a file in CORE changes.
const VERSION = 'ngay-gio-1';
const CORE = ['./', 'index.html', 'lunar.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png',
  'fonts/alfa-latin.woff2', 'fonts/alfa-vietnamese.woff2',
  ...['400', '600', '700'].flatMap(w => [`fonts/bvp-${w}-latin.woff2`, `fonts/bvp-${w}-vietnamese.woff2`])];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
// Only this page's own caches: other pages on the same address share the storage.
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('ngay-gio-') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Cache first, refresh in the background.
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(VERSION), nav = e.request.mode === 'navigate', key = nav ? 'index.html' : e.request;
    const hit = await cache.match(key, { ignoreSearch: nav });
    const fresh = fetch(e.request).then(r => { if (r.ok) cache.put(key, r.clone()); return r; });
    if (hit) { e.waitUntil(fresh.catch(() => {})); return hit; }
    return fresh;
  })());
});
