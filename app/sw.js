/* service worker — نسخة ٤ (٢٥ ديسمبر ٢٠٢٦، بعد إصلاح ٦:٣٨م)
   القوقعة بس في الكاش (عشان الصفحة تفتح من غير نت)، ونصوص القرآن والتفسير
   مش هنا خالص — دي بتتخزن في IndexedDB من زرار «نزّل للقراءة من غير نت»،
   فبتفضل موجودة حتى لو الـservice worker اتشال أو الكاش اتمسح.

   ممنوع يتكاش: العدّادات، وأي طلب Range (الصوت)، وأي حاجة مش من نفس الموقع. */

const CACHE = 'qapp4-20261225c';
const OLD = /^qapp[1-4]-/;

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
  './js/offline-pack.js',
  './manifest.webmanifest',
  './fonts/tajawal-400.woff2',
  './fonts/tajawal-700.woff2',
  './fonts/scheherazade-new-ar.woff2',
  './icons/logo-64.png',
  './icons/icon-192.png',
  './favicon.ico'
];

const NO_CACHE = /(^|\/)(counters?|stats|visits?|hit)(\.|\/|$)|^\/app\/data\//i;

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
  let u;
  try { u = new URL(req.url); } catch (err) { return; }
  /* http/https بس: بلوب وداتا (الصوت المحمّل) مايتلمسوش */
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return;
  if (u.origin !== location.origin) return;
  if (NO_CACHE.test(u.pathname)) return;
  if (req.headers.get('range')) return;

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
