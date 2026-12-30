/* جَنَّة — service worker v16.1 (30 ديسمبر 2026)
   نطاق العمل: مسارات جَنَّة بس. المواقع التانية على نفس الدومين متلمسش.
   HTML/CSS/JS: شبكة أولًا (الكاش للأوفلاين بس). الصور: كاش أولًا. */
const V = 'jn-v161-20261230';
const OTHER = ['/miraj/', '/shuyukh/', '/rawabti/', '/rawafed/', '/sanad/', '/apps/', '/projects/', '/withaq/'];

function isOther(path) {
  for (let i = 0; i < OTHER.length; i++) { if (path.indexOf(OTHER[i]) === 0) return true; }
  return false;
}

self.addEventListener('install', (e) => { self.skipWaiting(); });

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    try {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => (k.indexOf('jn-') === 0 && k !== V ? caches.delete(k) : null)));
    } catch (err) {}
    try { await self.clients.claim(); } catch (err) {}
    try { const cs = await self.clients.matchAll({ type: 'window' }); cs.forEach((c) => c.postMessage({ type: 'JN_SW_UPDATED', v: V })); } catch (err) {}
  })());
});

async function put(req, res) {
  try { const c = await caches.open(V); c.put(req, res.clone()); } catch (err) {}
}

self.addEventListener('fetch', (e) => {
  const req = e.request;

  if (req.mode === 'navigate') {
    try {
      const u0 = new URL(req.url);
      if (u0.origin === self.location.origin && u0.pathname.indexOf('/jannat-stage-preview/') === 0) {
        e.respondWith(Response.redirect('/', 302));
        return;
      }
    } catch (err) {}
  }

  if (req.method !== 'GET') return;

  let url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return;
  if (isOther(url.pathname)) return;

  const isDoc = req.mode === 'navigate';
  const isCode = /\.(css|js|mjs|json|webmanifest)$/.test(url.pathname);
  const isImg = /\.(webp|png|jpg|jpeg|gif|svg|avif|ico|woff2?|ttf)$/.test(url.pathname);

  if (isDoc || isCode) {
    e.respondWith((async () => {
      try {
        const res = await fetch(req, { cache: 'reload' });
        if (res && res.ok) put(req, res);
        return res;
      } catch (err) {
        const hit = await caches.match(req);
        if (hit) return hit;
        throw err;
      }
    })());
    return;
  }

  if (isImg) {
    e.respondWith((async () => {
      const hit = await caches.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res && res.ok) put(req, res);
      return res;
    })());
  }
});
