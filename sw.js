/* جَنَّة — service worker v15.5 (30 ديسمبر 2026) */
const V = 'jn-v155-20261230';
const KEEP = [V];

self.addEventListener('install', (e) => {
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    try {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => (KEEP.indexOf(k) === -1 ? caches.delete(k) : null)));
    } catch (err) {}
    try { await self.clients.claim(); } catch (err) {}
    try {
      const cs = await self.clients.matchAll({ type: 'window' });
      cs.forEach((c) => c.postMessage({ type: 'JN_SW_UPDATED', v: V }));
    } catch (err) {}
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      try {
        const fresh = await fetch(req, { cache: 'reload' });
        return fresh;
      } catch (err) {
        const hit = await caches.match(req);
        if (hit) return hit;
        throw err;
      }
    })());
    return;
  }
  const url = new URL(req.url);
  if (url.origin === location.origin && /\.(webp|png|jpg|jpeg|svg|woff2?|css|js)$/.test(url.pathname)) {
    e.respondWith((async () => {
      const hit = await caches.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res && res.ok) {
        const c = await caches.open(V);
        c.put(req, res.clone());
      }
      return res;
    })());
  }
});
