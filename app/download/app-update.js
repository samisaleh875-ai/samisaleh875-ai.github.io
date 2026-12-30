/* إشارة «فيه نسخة جديدة» وزرار تحديث شغال جوّه الـWebView — ٣٠ ديسمبر ٢٠٢٦
   ------------------------------------------------------------------
   ليه كان الزرار مبيعملش حاجة: اللينك كان نسبي (quran-qibla.apk) وعليه download.
   جوّه التطبيق الصفحة بتتقدم من https://appassets.androidplatform.net/app/، فاللينك
   النسبي بيتحوّل لـ appassets/androidplatform.net/app/download/quran-qibla.apk — ملف
   مش موجود، ونفس الأصل (origin) فـ WebViewClient بيرجّع false وبيحاول هو يفتحه،
   ومفيش DownloadListener، فالنتيجة: ولا حاجة بتحصل.

   الحل: اللينك مطلق على الموقع (أصل تاني) عشان WebViewClient بتاع التطبيق يحوّله
   للمتصفح الخارجي، ومن غير download. وفي الـWebView بنجرّب سلسلة محاولات بالترتيب:
     ١) جسر نيتيف لو النسخة الجديدة فيه
     ٢) window.open(url, "_system")  (كاباسيتور/كوردوفا)
     ٣) تنقّل عادي للّينك المطلق ← ده المسار اللي بيشتغل في تطبيق القرءان والقبلة
     ٤) intent:// بنوع application/vnd.android.package-archive
     ٥) تاب جديد target="_blank" من غير download
   في المتصفح العادي الزرار بينزّل عادي من غير أي محاولات إضافية.
   ------------------------------------------------------------------ */
(function () {
  "use strict";

  var KEY = "sami_app_ver_quran";
  var SITE = "https://samisaleh875-ai.github.io/app/";
  var APK = SITE + "quran-qibla.apk";              /* مطلق دايمًا */
  var MANIFEST = "download/version.json";          /* محلي: بيشتغل في الموقع والتطبيق */
  var LIVE_MANIFEST = SITE + "download/version.json";

  /* هل إحنا جوّه WebView تطبيق؟ */
  function inApp() {
    try {
      if (window.AndroidPrayer) return true;                    /* جسر تطبيق القرءان والقبلة */
      if (window.AndroidApp) return true;
      if (document.referrer && document.referrer.indexOf("android-app://") === 0) return true;
      var ua = navigator.userAgent || "";
      if (/Android/.test(ua) && /\bwv\b/.test(ua)) return true;
    } catch (e) {}
    return false;
  }

  /* سلسلة محاولات فتح/تنزيل الـAPK */
  function openApk(url) {
    /* ١) جسر نيتيف */
    try {
      if (window.AndroidApp && typeof window.AndroidApp.installUpdate === "function") {
        window.AndroidApp.installUpdate(url);
        return;
      }
    } catch (e) {}

    /* ٢) _system */
    try { if (window.open(url, "_system")) return; } catch (e) {}

    /* ٣) تنقّل عادي — WebViewClient بيحوّل أي لينك برّه appassets للمتصفح */
    var left = false;
    function mark() { left = true; }
    try {
      document.addEventListener("visibilitychange", mark);
      document.addEventListener("pagehide", mark);
      window.addEventListener("blur", mark);
    } catch (e) {}
    try { window.location.href = url; } catch (e) {}

    /* ٤) intent:// بنوع APK */
    setTimeout(function () {
      if (left || document.hidden) return;
      var rest = url.replace(/^https?:\/\//, "");
      try {
        window.location.href = "intent://" + rest +
          "#Intent;scheme=https;type=application/vnd.android.package-archive;end";
      } catch (e) {}

      /* ٥) تاب جديد من غير download */
      setTimeout(function () {
        if (left || document.hidden) return;
        try {
          var a = document.createElement("a");
          a.href = url;
          a.target = "_blank";
          a.rel = "noopener";
          document.body.appendChild(a);
          a.click();
          a.remove();
        } catch (e) {}
      }, 900);
    }, 900);
  }

  function show(v) {
    if (document.getElementById("samiUpdBar")) return;
    var bar = document.createElement("div");
    bar.id = "samiUpdBar";
    bar.setAttribute("dir", "rtl");
    bar.style.cssText = "position:fixed;inset-inline:0;bottom:0;z-index:99999;background:#1f2937;color:#fff;font:600 15px/1.6 system-ui,Tahoma,Arial;padding:12px 14px;display:flex;gap:10px;align-items:center;justify-content:center;flex-wrap:wrap;box-shadow:0 -4px 16px rgba(0,0,0,.18)";
    var txt = document.createElement("span");
    txt.textContent = "فيه نسخة جديدة (" + v + ") — دوس تحديث ويتثبت فوق القديمة.";
    var a = document.createElement("a");
    a.href = APK;
    a.textContent = "تحديث";
    a.style.cssText = "background:#fff;color:#1f2937;padding:7px 18px;border-radius:8px;text-decoration:none;font-weight:800";
    /* download في المتصفح بس — الـWebView بيرمي أي تنزيل من غير DownloadListener */
    if (!inApp()) a.setAttribute("download", "quran-qibla-latest.apk");
    a.addEventListener("click", function (ev) {
      if (!inApp()) return;                 /* المتصفح: سيب اللينك ينزّل طبيعي */
      ev.preventDefault();
      txt.textContent = "بنزّل النسخة الجديدة… لما يخلص افتح الإشعار ودوس تثبيت.";
      openApk(APK);
    });
    var x = document.createElement("button");
    x.type = "button";
    x.textContent = "\u00d7";
    x.setAttribute("aria-label", "إغلاق");
    x.style.cssText = "background:transparent;border:0;color:#fff;font-size:22px;line-height:1;cursor:pointer;padding:0 6px";
    x.onclick = function () {
      try { localStorage.setItem(KEY, v); } catch (e) {}
      bar.remove();
    };
    bar.appendChild(txt);
    bar.appendChild(a);
    bar.appendChild(x);
    document.body.appendChild(bar);
  }

  function handle(j) {
    var v = j && j.versionName ? String(j.versionName) : "";
    if (!v) return;
    var seen = "";
    try { seen = localStorage.getItem(KEY) || ""; } catch (e) {}
    if (!seen) { try { localStorage.setItem(KEY, v); } catch (e) {} return; }
    if (seen !== v) show(v);
  }

  function get(url) {
    return fetch(url + (url.indexOf("?") < 0 ? "?" : "&") + "t=" + Date.now(), { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; });
  }

  function run() {
    /* جوّه التطبيق: بيان الموقع الأول (الملف اللي جوّه الـAPK ممكن يكون قديم)، وبعده المحلي */
    var chain = inApp() ? [LIVE_MANIFEST, MANIFEST] : [MANIFEST];
    (function next(i) {
      if (i >= chain.length) return;
      var p;
      try { p = get(chain[i]); } catch (e) { next(i + 1); return; }
      p.then(function (j) {
        if (j && j.versionName) handle(j);
        else next(i + 1);
      }).catch(function () { next(i + 1); });
    })(0);
  }

  if (document.readyState === "complete") setTimeout(run, 1200);
  else window.addEventListener("load", function () { setTimeout(run, 1200); });
})();
