// kaamdabba service worker: precache shell + tools for offline use.
// Bump CACHE when shipping a new tool or changing cached files.
const CACHE = 'kaamdabba-v2';
const ASSETS = [
  './', 'index.html', 'styles.css', 'app.js', 'icon.svg', 'manifest.webmanifest',
  'i18n/en.json', 'i18n/hi.json', 'i18n/mr.json',
  'packages/tools/registry.json',
  'packages/tools/unit-safe/meta.json',
  'packages/tools/unit-safe/index.html',
  'packages/tools/unit-safe/unit-safe.js',
  'packages/tools/stats-honest/meta.json',
  'packages/tools/stats-honest/index.html',
  'packages/tools/stats-honest/stats-honest.js',
  'packages/math-core/units.js',
  'packages/math-core/stats.js',
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((hit) =>
      hit || fetch(e.request).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return res;
      })));
});
