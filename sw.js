/* جَنَّة — service worker v17 (30 ديسمبر 2026)
   النطاق: مسار الموقع نفسه (SCOPE) بس. مشاريع تانية على نفس الدومين متلمسش.
   HTML/CSS/JS: شبكة أولًا (الكاش للأوفلاين). الصور: كاش أولًا.
   أوفلاين: الصفحات المحفوظة، ولو مش موجودة صفحة offline.html برسالة واضحة. */
const V = 'jn-v170-20261230';
const SCOPE = self.registration.scope;
const SCOPE_PATH = new URL(SCOPE).pathname;
const OTHER = ['/miraj/', '/rawabti/', '/rawafed/', '/sanad/', '/apps/', '/projects/', '/withaq/'];

const CORE = [
  '', 'quran/', 'quran/1.html', 'quran/2.html', 'quran/3.html', 'quran/18.html', 'quran/36.html',
  'quran/55.html', 'quran/67.html', 'quran/112.html', 'quran/113.html', 'quran/114.html',
  'adhkar/', 'hadith/', 'tafsir/', 'prayer-times/', 'maktaba/', 'shuyukh/', 'favorites/',
  'sections/', 'ad3iya/', 'asma/', 'asma-ul-husna/', 'seera/', 'sira/', 'maqalat/', 'irth/',
  'fiqh/', 'fatawa/', 'fatwa/', 'qasas/', 'ruqya/', 'tasbih/', 'tajweed/', 'qiraat/', 'qurra/',
  'rights/', 'privacy.html', 'terms.html', 'contact.html', 'offline.html',
  'assets/css/tokens.css', 'assets/css/layer.css',
  'assets/css/system.6d5777c1.css', 'assets/js/system.d6b45b90.js',
  'assets/js/jn-state.a10e4e15.js'
];

function isOther(path) {
  if (SCOPE_PATH !== '/') return false;
  for (let i = 0; i < OTHER.length; i++) { if (path.indexOf(OTHER[i]) === 0) return true; }
  return false;
}

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil((async () => {
    const c = await caches.open(V);
    await Promise.all(CORE.map((p) => {
      const url = new URL(p, SCOPE).href;
      return fetch(url, { cache: 'reload' }).then((r) => (r && r.ok ? c.put(url, r) : null)).catch(() => null);
    }));
  })());
});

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

async function offlinePage() {
  const c = await caches.open(V);
  return (await c.match(new URL('offline.html', SCOPE).href)) || (await caches.match(new URL('offline.html', SCOPE).href)) || null;
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;

  let url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return;
  if (url.pathname.indexOf(SCOPE_PATH) !== 0) return;
  if (isOther(url.pathname)) return;

  const isDoc = req.mode === 'navigate';
  const isCode = /\.(css|js|mjs|json|webmanifest)$/.test(url.pathname);
  const isImg = /\.(webp|png|jpg|jpeg|gif|svg|avif|ico|woff2?|ttf)$/.test(url.pathname);

  if (isDoc) {
    e.respondWith((async () => {
      try {
        const res = await fetch(req, { cache: 'reload' });
        if (res && res.ok) put(req, res);
        return res;
      } catch (err) {
        const hit = await caches.match(req);
        if (hit) return hit;
        const off = await offlinePage();
        if (off) return off;
        return new Response('<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>لا يوجد اتصال</title><body style="background:#050a18;color:#f1f5f9;font-family:sans-serif;text-align:center;padding:48px 20px"><h1 style="font-size:24px">لا يوجد اتصال بالإنترنت</h1><p style="color:#94a3b8">جرّب تعيد المحاولة بعد ما النت يرجع.</p><button onclick="location.reload()" style="padding:12px 22px;border-radius:12px;border:0;background:#fbbf24;color:#0b1220;font-size:16px">إعادة المحاولة</button></body></html>', { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
      }
    })());
    return;
  }

  if (isCode) {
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
