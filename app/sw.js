/* Service Worker — نسخة ٣ (٢٥ ديسمبر ٢٠٢٦)
   الهدف: أول فتحة تبقى خفيفة (قوقعة التطبيق بس) والباقي يتكاش وقت الاستخدام،
   والصفحة تفتح بدون إنترنت، ومفيش أي طلب عدّادات بيتكاش.

   قبل كده كان بيعمل precache لـ٦٤ ملف منهم ٩ ميجا بيانات (تفسير وأحاديث وأسباب نزول)
   مرة واحدة وذرّيًا: أي ملف يفشل = الخدمة كلها مابتركبش. ده اللي كان بيكلّف سامي
   ميجابايتات على نت مدفوع، وبيخلي التطبيق يبان مكسور بدون إنترنت. */

const CACHE = 'qapp3-20261225b';
const OLD = /^qapp[23]-/;

/* قوقعة التطبيق: كل اللي أول شاشة بتحتاجه فعلاً (~٦٥٠ كيلو) */
const SHELL = [
  './',
  './index.html',
  './build.json',
  './styles.css',
  './janna-theme.css',
  './css/alive.css',
  './css/extra2.css',
  './css/radio.css',
  './css/hdr-20261225.css',
  './app.js',
  './js/b1.js',
  './js/b2.js',
  './manifest.webmanifest',
  './fonts/tajawal-400.woff2',
  './fonts/tajawal-700.woff2',
  './fonts/scheherazade-new-ar.woff2',
  './icons/logo-64.png',
  './icons/icon-192.png',
  './favicon.ico'
];

/* مسارات ممنوع تتكاش نهائيًا (العدّادات) */
const NO_CACHE = /(^|\/)(counters?|stats|visits?|hit)(\.|\/|$)/i;

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.all(SHELL.map((u) =>
        c.add(new Request(u, { cache: 'reload' })).catch(() => null)
      )))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.map((k) => (OLD.test(k) && k !== CACHE) ? caches.delete(k) : null)))
      .then(() => self.clients.claim())
  );
});

function norm(u) { return u.origin + u.pathname; }

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  /* نطاقنا بس: أي طلب لمضيف تاني (زي عدّاد الزوار) بيمشي على حاله */
  if (u.origin !== location.origin) return;
  if (NO_CACHE.test(u.pathname)) return;
  if (req.headers.get('range')) return; /* الصوت والتلاوات: سيبها للشبكة */

  /* التنقّل: شبكة الأول (عشان أي تحديث يظهر فورًا) وبعدين آخر نسخة محفوظة */
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then((r) => {
        if (r && r.ok) {
          const copy = r.clone();
          caches.open(CACHE).then((c) => c.put('./index.html', copy)).catch(() => {});
        }
        return r;
      }).catch(async () => {
        const hit = await caches.match('./index.html', { ignoreSearch: true })
          || await caches.match('./', { ignoreSearch: true })
          || await caches.match(req, { ignoreSearch: true });
        return hit || Response.error();
      })
    );
    return;
  }

  /* الأصول: من الكاش فورًا + تحديث في الخلفية (stale-while-revalidate) */
  const key = norm(u);
  e.respondWith(
    caches.match(key, { ignoreSearch: true }).then((hit) => {
      const net = fetch(req).then((r) => {
        if (r && r.ok && r.type === 'basic') {
          const copy = r.clone();
          caches.open(CACHE).then((c) => c.put(key, copy)).catch(() => {});
        }
        return r;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
