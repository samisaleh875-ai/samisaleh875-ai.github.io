/* مواقيت الصلاة — عامل خدمة للهيكل فقط (٣١ ديسمبر ٢٠٢٦)
   بيكاش الصفحة والمانيفست والأيقونات عشان التطبيق يفتح من غير نت.
   ممنوع كاش لأي حاجة بتتغيّر: المواقيت والحسابات وأي طلب بيانات بيعدّي زي ما هو. */
const V = 'pt-shell-v1-20261231';
const SHELL = [
  '/prayer-times/',
  '/prayer-times/manifest.webmanifest',
  '/brand/jannat-v1/icon-192.png',
  '/brand/jannat-v1/icon-512.png'
];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(V).then((c) => c.addAll(SHELL)).catch(() => {}));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    try {
      /* نمسح كاشات الهيكل بتاعتنا بس — مش كاشات مواقع تانية على نفس الأصل */
      const ks = await caches.keys();
      await Promise.all(ks.map((k) => (k.indexOf('pt-shell-') === 0 && k !== V ? caches.delete(k) : null)));
    } catch (err) {}
    try { await self.clients.claim(); } catch (err) {}
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  let u;
  try { u = new URL(req.url); } catch (err) { return; }
  if (u.origin !== self.location.origin) return;

  /* التنقّل: الشبكة أولاً، والهيكل المحفوظ بس عند انقطاع النت */
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      try { return await fetch(req, { cache: 'reload' }); }
      catch (err) {
        const hit = await caches.match('/prayer-times/');
        if (hit) return hit;
        throw err;
      }
    })());
    return;
  }

  /* المانيفست والأيقونات فقط: كاش أولاً */
  if (/^\/(prayer-times\/manifest\.webmanifest|brand\/jannat-v1\/icon-(192|512|512-maskable)\.png)$/.test(u.pathname)) {
    e.respondWith((async () => {
      const hit = await caches.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res && res.ok) {
        try { const c = await caches.open(V); c.put(req, res.clone()); } catch (err) {}
      }
      return res;
    })());
  }
  /* أي حاجة تانية (المواقيت، المدن، أي API): بتعدّي من غير كاش */
});
