/* جَنَّة — تنزيل صفحات المصحف للقراءة بدون إنترنت.
   بينزّل طبعة «حفص» (webp، ~١٠٠ ك.ب للصفحة → ٦٠٤ صفحة ≈ ٦٠ ميجا) في كاش مستقل
   اسمه mushaf-full-v1، والـservice worker بيخدم منه الأول قبل أي شبكة.
   الزائر اللي ما نزّلش: الـSW بيحفظ تلقائيًا كل صفحة يفتحها (سقف ٦٠ ميجا بـLRU). */
(function () {
  "use strict";
  var FULL = "mushaf-full-v1";
  var TOTAL = 604;
  var BATCH = 4;

  function pad(n) { return ("00" + n).slice(-3); }
  function url(p) {
    var rel = "mushaf/hafs/" + pad(p) + ".webp";
    return (typeof window.JNA === "function") ? window.JNA(rel) : "/" + rel;
  }
  function supported() {
    /* الكاش بيتكتب من الصفحة نفسها؛ الـSW بيخدمه أول ما يبقى نشط */
    return (typeof caches !== "undefined") && ("serviceWorker" in navigator);
  }
  function open() { return caches.open(FULL); }

  /* كام صفحة متاحة فعلًا على الجهاز */
  function count() {
    return open().then(function (c) { return c.keys(); }).then(function (keys) {
      var n = 0;
      for (var i = 0; i < keys.length; i++) {
        if (/\/mushaf\/hafs\/\d{3}\.webp$/.test(keys[i].url)) n++;
      }
      return n;
    }).catch(function () { return 0; });
  }

  var running = false, stopped = false;

  /* from/to داخلين، onProgress(تم, الإجمالي, نجح) */
  function download(from, to, onProgress) {
    if (!supported()) return Promise.reject(new Error("unsupported"));
    if (running) return Promise.reject(new Error("busy"));
    running = true;
    stopped = false;
    from = from || 1;
    to = Math.min(TOTAL, to || TOTAL);
    var total = to - from + 1, done = 0, ok = 0, next = from;

    if (navigator.storage && navigator.storage.persist) {
      try { navigator.storage.persist(); } catch (e) {}
    }

    function one(p) {
      return open().then(function (c) {
        return c.match(url(p), { ignoreVary: true }).then(function (hit) {
          if (hit) { ok++; return; }
          return fetch(url(p), { mode: "cors", cache: "no-store" }).then(function (res) {
            if (!res || !res.ok) throw new Error("http " + (res ? res.status : "0"));
            return c.put(url(p), res.clone()).then(function () { ok++; });
          });
        });
      }).catch(function () {}).then(function () {
        done++;
        if (typeof onProgress === "function") onProgress(done, total, ok);
      });
    }

    function step() {
      if (stopped || next > to) {
        running = false;
        return { done: done, total: total, ok: ok, stopped: stopped };
      }
      var jobs = [];
      for (var k = 0; k < BATCH && next <= to; k++, next++) jobs.push(one(next));
      return Promise.all(jobs).then(step);
    }
    return Promise.resolve(step());
  }

  window.JN_OFFLINE = {
    download: download,
    count: count,
    url: url,
    stop: function () { stopped = true; },
    supported: supported,
    TOTAL: TOTAL,
    CACHE: FULL
  };
})();
