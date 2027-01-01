/* Service Worker مولّد — الإصدار يتغير مع كل بناء. HTML دائمًا من الشبكة، والكاش احتياطي فقط. */
var CACHE_VERSION = '20270101-061959-be0a0b';
var CACHE_NAME = 'jannat-' + CACHE_VERSION;
var PRECACHE = ['./', './index.html', './offline.html', './assets/data/sections-manifest.json'];

self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE_NAME).then(function (c) { return c.addAll(PRECACHE).catch(function () {}); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE_NAME; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;
  var isHtml = req.mode === 'navigate' || (req.headers.get('accept') || '').indexOf('text/html') !== -1;

  if (isHtml) {
    /* HTML: الشبكة أولًا، والكاش احتياطي عند انقطاع الشبكة فقط */
    e.respondWith(fetch(req).then(function (res) {
      var copy = res.clone();
      caches.open(CACHE_NAME).then(function (c) { c.put(req, copy); });
      return res;
    }).catch(function () {
      return caches.match(req).then(function (hit) { return hit || caches.match('./offline.html'); });
    }));
    return;
  }

  /* الأصول: الكاش أولًا ثم الشبكة */
  e.respondWith(caches.match(req).then(function (hit) {
    return hit || fetch(req).then(function (res) {
      var copy = res.clone();
      caches.open(CACHE_NAME).then(function (c) { c.put(req, copy); });
      return res;
    });
  }));
});
