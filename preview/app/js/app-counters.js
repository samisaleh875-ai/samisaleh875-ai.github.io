/* عدّاد app: زوار + تنزيلات — من عدّادنا المشترك (sami-counters). مفيش خدمة خارجية.
   بيستخدم عناصر الصفحة الحقيقية: #aCounts / #aCntVisits / #aCntDl.
   لو الـendpoint فشل: السطر كله يختفي — مفيش نقط ولا صفر وهمي. */
(function () {
  "use strict";
  if (window.__appCounters) return; /* مرة واحدة بس — لو اتحمّل في أكتر من مكان */
  window.__appCounters = 1;

  var BASE = "https://sami-counters.samisaleh875.workers.dev/api/count";
  var V = BASE + "?site=app";
  var D = BASE + "?site=app-dl";
  var LS = "app.counters.v3";
  /* ٣١ ديسمبر: مفيش اسم ملف APK ثابت هنا. المصدر /app/jannat-version.json،
     والقيمة دي احتياطي بس لو المانيفست مش موجود. */
  var APK = "jannat-alquran.apk";
  try { fetch("/app/jannat-version.json", { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : null; })
    .then(function (j) { if (j && typeof j.apk === "string" && j.apk.indexOf(".apk") > 0) APK = j.apk.split("/").pop(); })
    .catch(function () {}); } catch (e) {}

  function day() { var d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
  function ar(n) { return String(n).replace(/[0-9]/g, function (c) { return "٠١٢٣٤٥٦٧٨٩"[+c]; }); }
  function box() { return document.getElementById("aCounts"); }
  function sv() { return document.getElementById("aCntVisits"); }
  function sd() { return document.getElementById("aCntDl"); }

  function hide() {
    var b = box();
    if (b) { b.hidden = true; b.style.display = "none"; }
  }

  function paint(v, d) {
    var b = box(), a = sv(), c = sd();
    if (!b || !a || !c) return;
    if (v === null || d === null) { hide(); return; }
    a.textContent = "الزيارات " + ar(v);
    c.textContent = "التنزيلات " + ar(d);
    b.style.display = "";
    b.hidden = false;
  }

  function cached() { try { var o = JSON.parse(localStorage.getItem(LS) || "null"); if (o && o.day === day()) return o; } catch (e) {} return null; }
  /* آخر رقم معروف مهما كان اليوم: لو الخدمة واقعة بنعرضه بدل ما نخفي السطر.
     رقم ثابت أهون عند سامي من سطر بيختفي أو شرطة. */
  function lastAny() { try { var o = JSON.parse(localStorage.getItem(LS) || "null"); return (o && typeof o.v === "number") ? o : null; } catch (e) { return null; } }
  function save(v, d) { try { localStorage.setItem(LS, JSON.stringify({ day: day(), v: v, d: d })); } catch (e) {} }
  function vid() {
    var K = "app.vid", v = "";
    try { v = localStorage.getItem(K) || ""; } catch (e) {}
    if (!v) { v = "v" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); try { localStorage.setItem(K, v); } catch (e) {} }
    return v;
  }
  function get(u) { return fetch(u, { mode: "cors", cache: "no-store" }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); }
  function num(o, keys) { if (!o) return null; for (var i = 0; i < keys.length; i++) if (typeof o[keys[i]] === "number") return o[keys[i]]; return null; }

  function run() {
    var c = cached();
    if (c) { paint(c.v, c.d); return; }
    var id = vid();
    get(V + "&hit=1&vid=" + encodeURIComponent(id) + "&_=" + Date.now()).then(function (o) {
      if (o && typeof o.views === "number") return o;
      return get(V + "&_=" + Date.now()); /* احتياطي: قراءة بدون نبضة */
    }).then(function (o) {
      var v = num(o, ["real", "views", "total"]);
      if (v === null) { hide(); return; }
      return get(D + "&_=" + Date.now()).then(function (dl) {
        var d = num(dl, ["installs", "downloads", "dlTotal"]);
        /* مفتاح app-dl بيفضل صفر لأن التنزيلات الحقيقية بتتسجل على quran.
           ٣٠ ديسمبر ٢٠٢٦: لو الصفر أو مفيش قيمة، نقرا الرقم الحقيقي. */
        if (d === null || d === 0) {
          return get(BASE + "?site=quran&_=" + Date.now()).then(function (q) {
            var qd = num(q, ["downloads", "dlTotal", "installs"]);
            if (qd !== null) { paint(v, qd); save(v, qd); }
            else { paint(v, d); }
          });
        }
        paint(v, d);
        save(v, d);
      });
    }).catch(function () {
      var c = lastAny();
      if (c) paint(c.v, c.d); else hide();
    });
  }

  /* التنزيل: نبضة واحدة في الجلسة + زيادة فورية في الرقم المعروض */
  function countApk(a) {
    var u; try { u = new URL(a.getAttribute("href"), location.href); } catch (e) { return; }
    if (!APK || u.pathname.indexOf(APK) < 0) return;
    var K = "app.dl.counted";
    try { if (sessionStorage.getItem(K) === "1") return; sessionStorage.setItem(K, "1"); } catch (e) {}
    var c = sd();
    if (c) {
      var m = (c.textContent || "").match(/[٠-٩]+/);
      if (m) {
        var cur = Number(m[0].replace(/[٠-٩]/g, function (ch) { return "٠١٢٣٤٥٦٧٨٩".indexOf(ch); })) || 0;
        c.textContent = "التنزيلات " + ar(cur + 1);
      }
    }
    var q = D + "&hit=1&vid=" + encodeURIComponent(vid()) + "&type=download&f=app.apk";
    try { if (!navigator.sendBeacon || !navigator.sendBeacon(q)) fetch(q, { mode: "cors", cache: "no-store", keepalive: true }); } catch (e) {}
  }
  document.addEventListener("click", function (ev) {
    var a = ev.target && ev.target.closest ? ev.target.closest("a[href]") : null;
    if (a) countApk(a);
  }, true);

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run); else run();
})();
