/* عدّادا التطبيق: زيارات + تنزيلات — من عدّادنا (sami-counters)، مفيش أي خدمة خارجية.
   الزيارات: نبضة واحدة في اليوم لكل زائر. التنزيلات: عند الضغط على لينك الـAPK فقط. */
(function () {
  "use strict";
  var BASE = "https://sami-counters.samisaleh875.workers.dev/api/count";
  var V = BASE + "?site=app";
  var D = BASE + "?site=app-dl";
  var LS = "qapp.counters.v2";
  var APK = "/app/quran-qibla.apk";

  function vid() {
    var K = "qapp.vid", v = "";
    try { v = localStorage.getItem(K) || ""; } catch (e) {}
    if (!v) {
      v = "v" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      try { localStorage.setItem(K, v); } catch (e) {}
    }
    return v;
  }
  function day() { var d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
  function fmt(n) { try { return Number(n).toLocaleString("ar-EG"); } catch (e) { return String(n); } }
  function el(id) { return document.getElementById(id); }
  function paint(v, d) {
    var a = el("aCntVisits"), b = el("aCntDl");
    if (a) a.textContent = "الزيارات " + fmt(v || 0);
    if (b) b.textContent = "التنزيلات " + fmt(d || 0);
    var box = el("aCounts"); if (box) box.hidden = false;
  }
  function cached() { try { var o = JSON.parse(localStorage.getItem(LS) || "null"); if (o && o.day === day()) return o; } catch (e) {} return null; }
  function save(v, d) { try { localStorage.setItem(LS, JSON.stringify({ day: day(), v: v, d: d })); } catch (e) {} }
  function get(url) {
    return fetch(url, { mode: "cors", cache: "no-store" }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  }
  function num(o, keys) { if (!o) return null; for (var i = 0; i < keys.length; i++) if (typeof o[keys[i]] === "number") return o[keys[i]]; return null; }

  function run() {
    var c = cached();
    if (c) { paint(c.v, c.d); return; }
    var out = { v: null, d: null };
    var pv = get(V + "&hit=1&vid=" + encodeURIComponent(vid())).then(function () {
      /* نبضة الزيارة بترجع القيمة قبل الزيادة، فبنقرأ الرقم الحقيقي بعدها */
      return get(V);
    }).then(function (o) { var n = num(o, ["real", "views", "total"]); if (n !== null) out.v = n; });
    var pd = get(D).then(function (o) { var n = num(o, ["downloads", "dlTotal", "total"]); if (n !== null) out.d = n; });
    Promise.all([pv, pd]).then(function () {
      /* مفيش رقم حقيقي؟ ما نعرضش صفر كدّاب — السطر يفضل مخفي */
      if (out.v === null && out.d === null) { var bx = el("aCounts"); if (bx) bx.hidden = true; return; }
      var v = out.v === null ? 0 : out.v, d = out.d === null ? 0 : out.d;
      paint(v, d); save(v, d);
    });
  }

  /* تنزيل الـAPK: زيادة واحدة لكل جلسة */
  function countApk(a) {
    var u; try { u = new URL(a.getAttribute("href"), location.href); } catch (e) { return; }
    if (u.pathname !== APK) return;
    var K = "qapp.dl.counted";
    try { if (sessionStorage.getItem(K) === "1") return; sessionStorage.setItem(K, "1"); } catch (e) {}
    var box = el("aCntDl");
    var cur = box ? Number(String(box.textContent).replace(/[^\d]/g, "")) || 0 : 0;
    if (box) box.textContent = "التنزيلات " + fmt(cur + 1);
    var q = D + "&hit=1&vid=" + encodeURIComponent(vid()) + "&type=download&f=quran-qibla.apk";
    try { if (!navigator.sendBeacon || !navigator.sendBeacon(q)) fetch(q, { mode: "cors", cache: "no-store", keepalive: true }); } catch (e) {}
  }
  document.addEventListener("click", function (ev) {
    var a = ev.target && ev.target.closest ? ev.target.closest('a[href]') : null;
    if (a) countApk(a);
  }, true);

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run); else run();
})();
