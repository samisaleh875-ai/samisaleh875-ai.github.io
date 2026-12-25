/* ندى — عامل الخدمة (أوفلاين) — نسخة محلية غير منشورة
   اللي بيتخزّن: قشرة التطبيق + البيانات + ملفات الشغل، عشان التطبيق يفتح ويشتغل من غير نت.
   الصوت على نطاقات nada-audio* وليه معاملة خاصة (كاش أولاً ثم تحديث في الخلفية). */
var SHELL = "nada-shell-v34";
var AUDIO = "nada-audio-v3";
var ABASE = /^nada-audio(-\d+)?\.pages\.dev$/;

/* [25 Dec 2026] المسارات بقت نسبة لجذر التطبيق نفسه (self.registration.scope) بدل الجذر المطلق.
   قبل كده كل الـregexes كانت مبنية على ^/... فما كانتش بتطابق أي ملف تحت /nada-7q4m9x2pk3/. */
var SCOPE = (function () {
  try { return new URL(self.registration.scope).pathname; } catch (e) { return "/"; }
})();

function under(p) { return SCOPE + p; }         /* مسار كامل جوه التطبيق */
function isUnder(p) { return SCOPE && p.indexOf(SCOPE) === 0; }

var PRECACHE = [
  "./", "./index.html",
  "./app.js", "./data.js", "./links.js", "./tutor.js", "./ai.js", "./tracks.js",
  "./teacher.css", "./teacher.js", "./teacher-svg.js", "./audio-base.js", "./term.css",
  "./img/teacher-3d.webp", "./img/teacher-motion.mp4",
  "./favicon.ico"
];

var CRITICAL = ["app.js", "teacher.js", "data.js", "links.js", "tutor.js", "tracks.js", "teacher.css", "index.html"].map(under);

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(SHELL).then(function (c) {
      /* كل ملف لوحده: فشل ملف مش لازم يمنع التثبيت */
      return Promise.all(PRECACHE.map(function (u) {
        return c.add(new Request(u, { cache: "reload" })).catch(function () { });
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        if (k !== SHELL && k !== AUDIO) return caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

function swr(req, cache) {
  return caches.open(cache).then(function (c) {
    return c.match(req).then(function (hit) {
      var net = fetch(req).then(function (res) {
        if (res && res.ok) { try { c.put(req, res.clone()); } catch (x) { } }
        return res;
      }).catch(function () { return hit || Response.error(); });
      return hit || net;
    });
  });
}

self.addEventListener("fetch", function (e) {
  var r = e.request;
  if (r.method !== "GET") return;
  var u;
  try { u = new URL(r.url); } catch (x) { return; }

  /* الصوت */
  if (ABASE.test(u.hostname)) {
    if (u.pathname.indexOf("/audio/") === -1) return;
    var isJson = /\.json$/i.test(u.pathname);
    e.respondWith(caches.open(AUDIO).then(function (c) {
      if (isJson) {
        return fetch(r, { cache: "no-cache" }).then(function (res) {
          if (res && res.ok) { try { c.put(r, res.clone()); } catch (x) { } }
          return res;
        }).catch(function () { return c.match(r).then(function (h) { return h || Response.error(); }); });
      }
      return c.match(r).then(function (hit) {
        if (hit) return hit;
        return fetch(r).then(function (res) {
          if (res && (res.ok || res.type === "opaque")) { try { c.put(r, res.clone()); } catch (x) { } }
          return res;
        });
      });
    }));
    return;
  }

  if (u.origin !== self.location.origin) return;

  /* فتح صفحة (تنقّل): شبكة أولاً، ولو مفيش نت نفتح القشرة من الكاش */
  if (r.mode === "navigate") {
    e.respondWith(
      fetch(r, { cache: "reload" }).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(SHELL).then(function (c) { try { c.put(r, copy); } catch (x) { } });
        }
        return res;
      }).catch(function () {
        return caches.match(r).then(function (hit) {
          return hit || caches.match("./index.html").then(function (h2) {
            return h2 || new Response("<h1>ندى — مش متصل</h1>", { headers: { "Content-Type": "text/html; charset=utf-8" } });
          });
        });
      })
    );
    return;
  }

  /* ملفات الشغل: من الكاش فورًا وحدّث في الخلفية */
  /* محتوى مادة واحدة: بيتخزن أول ما يتحمّل، وبعدها بيفتح أوفلاين */
  if (isUnder(u.pathname) && /\/split\/data-[a-z]+\.js$/.test(u.pathname)) {
    e.respondWith(swr(r, SHELL));
    return;
  }

  /* الملفات الحرجة (الكود والستايل): شبكة أولاً عشان أي تعديل يوصل فورًا، والكاش بديل لو النت قطع */
  if (CRITICAL.indexOf(u.pathname) >= 0) {
    e.respondWith(
      fetch(r, { cache: "reload" }).then(function (res) {
        if (res && res.ok) {
          var cp = res.clone();
          caches.open(SHELL).then(function (c) { try { c.put(r, cp); } catch (x) { } });
        }
        return res;
      }).catch(function () {
        return caches.match(r).then(function (h) { return h || Response.error(); });
      })
    );
    return;
  }

  if (/\/split\/[a-z0-9_\-]+\.js$/.test(u.pathname) ||
    /\.(css|png|svg|ico|webmanifest|woff2?)$/.test(u.pathname)) {
    e.respondWith(swr(r, SHELL));
    return;
  }
});

self.addEventListener("message", function (e) {
  if (e && e.data === "size") {
    Promise.all([caches.open(SHELL).then(function (c) { return c.keys(); }),
    caches.open(AUDIO).then(function (c) { return c.keys(); })])
      .then(function (r) {
        if (e.source) e.source.postMessage({ shellCached: r[0].length, audioCached: r[1].length });
      });
  }
});
