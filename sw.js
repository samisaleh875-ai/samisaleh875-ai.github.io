/* جَنَّة — service worker v21 (2 يناير 2027) — أيقونات jannat-v2
   HTML: شبكة أولًا دايمًا، والكاش للأوفلاين بس لما الشبكة تفشل.
   CSS/JS/JSON: شبكة أولًا (الكاش للأوفلاين بس) — عشان أي نشر جديد يوصل فورًا.
   الصور والخطوط: stale-while-revalidate (البصمة بتبقى في اسم الملف/الاستعلام).
   الصوت والفيديو: شبكة بس، من غير كاش.
   اسم الكاش = بصمة البناء من build.json، والـactivate بيمسح كل كاش قديم.
   مفتاح إيقاف: انشر ملف /sw-off.txt (أي محتوى) → الـSW بيلغي نفسه ويمسح الكاش. */
const SCOPE = self.registration.scope;
const SCOPE_PATH = new URL(SCOPE).pathname;
const OTHER = ['/miraj/', '/rawabti/', '/rawafed/', '/sanad/', '/apps/', '/projects/', '/withaq/'];
const BOOT = 'jn-boot-20270101a';
let V = BOOT;

/* ── صور المصحف بقت من الـCDN (فرع assets في نفس المستودع) ──
   الكاش هنا هو اللي بيخلي القراءة بالصور شغالة بدون نت.
   كاشين بلا بادئة jn- عشان ما يتمسحوش مع كل بناء جديد (jn-* بتتمسح في activate). */
const MUSHAF_HOSTS = ['cdn.jsdelivr.net', 'raw.githubusercontent.com'];
const MUSHAF_RE = /\/mushaf\/(madani|tajweed|hafs)\//;
const MUSHAF_AUTO = 'mushaf-auto-v1';   // اللي الزائر فتحه — سقف ٦٠ ميجا بـLRU
const MUSHAF_FULL = 'mushaf-full-v1';   // اللي نزّله بنفسه من زرار «حمّل المصحف»
const MUSHAF_AUTO_MAX = 320;            // ≈ ٦٠ ميجا (الصفحة ~١٩٠ ك.ب)

const CORE = [
  '', 'quran/', 'quran/1.html', 'quran/2.html', 'quran/3.html', 'quran/18.html', 'quran/36.html',
  'quran/55.html', 'quran/67.html', 'quran/112.html', 'quran/113.html', 'quran/114.html',
  'adhkar/', 'hadith/', 'tafsir/', 'prayer-times/', 'maktaba/', 'shuyukh/', 'favorites/',
  'sections/', 'ad3iya/', 'asma/', 'asma-ul-husna/', 'seera/', 'sira/', 'maqalat/', 'irth/',
  'fiqh/', 'fatawa/', 'fatwa/', 'qasas/', 'ruqya/', 'tasbih/', 'tajweed/', 'qiraat/', 'qurra/',
  'rights/', 'privacy.html', 'terms.html', 'contact.html', 'offline.html',
  'assets/css/tokens.css', 'assets/css/layer.css',
  'qibla/', 'mushaf/', 'search/', 'books/', 'articles/', 'kids/', 'radio/',
  'assets/css/soft-glass.css', 'assets/css/jn-chrome.css',
  'fonts/KFGQPC-Hafs-V30.woff2', 'fonts/almarai-400.woff2', 'fonts/almarai-700.woff2', 'fonts/amiri-400.woff2',
  'assets/css/system.6d5777c1.css', 'assets/js/system.d6b45b90.js',
  'assets/js/jn-state.a10e4e15.js',
  'wird/', 'js/wirds.js', 'js/jn-share.js',
  'dashboard/', 'report/', 'js/jn-dashboard.js', 'js/jn-report.js',
  'mutashabihat/', 'tasmee3/', 'js/jn-mutash.js', 'js/jn-tasmee.js',
  'riwayat/', 'js/jn-riwayat.js',
  'search/tafsir/', 'js/jn-pf.js',
  /* jn-reader-core */
  '/read/sira1/', '/read/sira2/', '/js/jn-reader.js', '/assets/css/jn-reader.css',
  '/assets/vendor/pdfjs/pdf.min.mjs', '/assets/vendor/pdfjs/pdf.worker.min.mjs',
  '/assets/css/jn-home-fix.css', '/assets/js/jn-home-fix.js',
  'quiz/', 'js/jn-quiz.js', 'data/quiz.json'





];

function isOther(path) {
  if (SCOPE_PATH !== '/') return false;
  for (let i = 0; i < OTHER.length; i++) { if (path.indexOf(OTHER[i]) === 0) return true; }
  return false;
}

async function resolveV() {
  try {
    const r = await fetch(new URL('build.json', SCOPE).href + '?t=' + Date.now(), { cache: 'no-store' });
    const j = await r.json();
    if (j && j.build) { V = 'jn-' + j.build; return; }
  } catch (err) {}
  V = BOOT;
}

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil((async () => {
    await resolveV();
    try {
      const k = await fetch(new URL('sw-off.txt', SCOPE).href + '?t=' + Date.now(), { cache: 'no-store' });
      if (k && k.ok) {
        try { await self.registration.unregister(); } catch (err) {}
        const ks = await caches.keys();
        await Promise.all(ks.map((n) => ((n.indexOf('jn-') === 0 || n === MUSHAF_AUTO || n === MUSHAF_FULL) ? caches.delete(n) : null)));
        return;
      }
    } catch (err) {}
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

/* jn-sw-nav-20270102: تخزين صفحة تنقّل ناجحة بمفتاحين — الطلب الأصلي والمسار بلا query */
async function putDoc(req, url, res) {
  try {
    const c = await caches.open(V);
    try { await c.put(req, res.clone()); } catch (e) {}
    const key = new URL(url.pathname, url.origin).href;
    if (key !== req.url) { try { await c.put(key, res.clone()); } catch (e) {} }
  } catch (err) {}
}

async function offlinePage() {
  const c = await caches.open(V);
  return (await c.match(new URL('offline.html', SCOPE).href)) || (await caches.match(new URL('offline.html', SCOPE).href)) || null;
}

const FALLBACK = '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>لا يوجد اتصال</title><body style="background:#050a18;color:#f1f5f9;font-family:sans-serif;text-align:center;padding:48px 20px"><h1 style="font-size:24px">لا يوجد اتصال بالإنترنت</h1><p style="color:#94a3b8">جرّب تعيد المحاولة بعد ما النت يرجع.</p><button onclick="location.reload()" style="padding:12px 22px;border-radius:12px;border:0;background:#fbbf24;color:#0b1220;font-size:16px">إعادة المحاولة</button></body></html>';

function isMushafAsset(url) {
  return MUSHAF_HOSTS.indexOf(url.hostname) !== -1 && MUSHAF_RE.test(url.pathname);
}

let trimming = false;
async function trimAuto(c) {
  if (trimming) return;
  trimming = true;
  try {
    const keys = await c.keys();
    const extra = keys.length - MUSHAF_AUTO_MAX;
    for (let i = 0; i < extra; i++) await c.delete(keys[i]);
  } catch (err) {} finally { trimming = false; }
}

/* صفحة مصحف من الـCDN: المنزَّل الأول، وبعده اللي اتفتح قبل كده، وبعدين الشبكة.
   ردود الصور بتيجي no-cors (opaque, status 0) — بتتخزن وتتقدم عادي. */
async function mushafAsset(req) {
  const full = await caches.open(MUSHAF_FULL);
  const hitFull = await full.match(req, { ignoreVary: true });
  if (hitFull) return hitFull;
  const auto = await caches.open(MUSHAF_AUTO);
  const hit = await auto.match(req, { ignoreVary: true });
  const net = fetch(req).then((res) => {
    if (res && (res.ok || res.type === 'opaque')) {
      auto.put(req, res.clone()).then(() => trimAuto(auto)).catch(() => {});
    }
    return res;
  }).catch(() => null);
  if (hit) { net.then(() => {}); return hit; }
  const res = await net;
  if (res) return res;
  return new Response('', { status: 504, statusText: 'offline' });
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) {
    /* صور المصحف من الـCDN: كاش للأوفلاين بدل ما تتساب للشبكة */
    if (isMushafAsset(url)) e.respondWith(mushafAsset(req));
    return;
  }
  if (url.pathname.indexOf(SCOPE_PATH) !== 0) return;
  if (isOther(url.pathname)) return;
  if (/\.(mp3|ogg|wav|m4a|mp4|webm|m3u8|zip|apk)$/.test(url.pathname)) return;
  /* فهرس Pagefind: يتخزّن بعد أول بحث، فالبحث يشتغل أوفلاين بعد أول زيارة */
  if (url.pathname.indexOf('/search/pagefind/') !== -1) {
    e.respondWith(caches.open('jn-pf-v1').then(async (c) => {
      const hit = await c.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) c.put(req, res.clone());
      return res;
    }));
    return;
  }

  /* build.json: شبكة بس — ما يتخزنش ولا يتقدم من الكاش أبدًا */
  if (/(^|\/)build\.json$/.test(url.pathname)) return;

  const isDoc = req.mode === 'navigate';
  const isAsset = /\.(css|js|mjs|json|webmanifest|webp|png|jpg|jpeg|gif|svg|avif|ico|woff2?|ttf)$/.test(url.pathname);

  if (isDoc) {
    /* jn-sw-nav-20270102: تخزين صفحة التنقّل بعد نجاح الشبكة، والرجوع للكاش أولًا */
    e.respondWith((async () => {
      if (V === BOOT) await resolveV();
      try {
        const res = await fetch(req, { cache: 'reload' });
        if (res && res.ok) await putDoc(req, url, res);
        return res;
      } catch (err) {
        const hit = (await caches.match(req)) ||
                    (await caches.match(req, { ignoreSearch: true })) ||
                    (await caches.match(new URL(url.pathname, url.origin).href));
        if (hit) return hit;
        const off = await offlinePage();
        if (off) return off;
        return new Response(FALLBACK, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
      }
    })());
    return;
  }

  /* CSS/JS/JSON: شبكة أولًا دايمًا. الكاش للأوفلاين بس لما الشبكة تفشل.
     (كان stale-while-revalidate → أول فتح بعد أي نشر بيرجّع الشكل القديم.) */
  const isCode = /\.(css|js|mjs|json|webmanifest)$/.test(url.pathname);
  if (isCode) {
    e.respondWith((async () => {
      if (V === BOOT) await resolveV();
      try {
        const res = await fetch(req, { cache: 'reload' });
        if (res && res.ok) put(req, res);
        return res;
      } catch (err) {
        const hit = (await caches.match(req)) || (await caches.match(req, { ignoreSearch: true }));
        if (hit) return hit;
        return new Response('', { status: 504, statusText: 'offline' });
      }
    })());
    return;
  }

  if (isAsset) {
    e.respondWith((async () => {
      if (V === BOOT) await resolveV();
      const hit = await caches.match(req);
      const net = fetch(req).then((res) => { if (res && res.ok) put(req, res); return res; }).catch(() => null);
      if (hit) { net.then(() => {}); return hit; }
      const res = await net;
      if (res) return res;
      return new Response('', { status: 504, statusText: 'offline' });
    })());
  }
});
