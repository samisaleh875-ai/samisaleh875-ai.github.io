/* إشارة «فيه نسخة جديدة» وزرار تحديث شغال جوّه الـWebView — نسخة ١.٥.١ (٣٠ ديسمبر ٢٠٢٦)
   ------------------------------------------------------------------
   ١) المقارنة على versionCode رقميًا مش على نص versionName — أي فرق في التسمية
      بين الـAPK والموقع ما يعملش شريط كاذب.
   ٢) الزرار بيفضّل جسر نيتيف (AndroidApp.installUpdate) اللي بينزّل بـDownloadManager
      ويفتح شاشة التثبيت. لو الجسر مش موجود (نسخة قديمة أو متصفح) بيكمّل بتنبيه عادي
      للّينك المطلق على الموقع، وده اللي الـWebViewClient بيحوّله للمتصفح الخارجي.
   ٣) اللينك مطلق دايمًا — النسبي بيقع على appassets/androidplatform.net جوه التطبيق.
   ------------------------------------------------------------------ */
(function () {
  "use strict";

  var KEY = "sami_app_ver_quran";                  /* بقى بيخزّن versionCode رقم */
  var SITE = "https://samisaleh875-ai.github.io/app/";
  var APK = SITE + "quran-qibla.apk";
  var MANIFEST = "download/version.json";
  var LIVE_MANIFEST = SITE + "download/version.json";

  function inApp() {
    try {
      if (window.AndroidPrayer || window.AndroidApp) return true;
      if (document.referrer && document.referrer.indexOf("android-app://") === 0) return true;
      var ua = navigator.userAgent || "";
      if (/Android/.test(ua) && /\bwv\b/.test(ua)) return true;
    } catch (e) {}
    return false;
  }

  function openApk(url) {
    /* ١) جسر نيتيف: تنزيل بـDownloadManager + شاشة تثبيت */
    try {
      if (window.AndroidApp && typeof window.AndroidApp.installUpdate === "function") {
        window.AndroidApp.installUpdate(url);
        return;
      }
    } catch (e) {}

    /* ٢) تنقّل عادي للّينك المطلق — WebViewClient بيحوّله للمتصفح الخارجي */
    var left = false;
    function mark() { left = true; }
    try {
      document.addEventListener("visibilitychange", mark);
      document.addEventListener("pagehide", mark);
      window.addEventListener("blur", mark);
    } catch (e) {}
    try { window.location.href = url; } catch (e) {}

    /* ٣) intent:// بنوع APK (للـWebViews اللي بتفهمه) */
    setTimeout(function () {
      if (left || document.hidden) return;
      var rest = url.replace(/^https?:\/\//, "");
      try {
        window.location.href = "intent://" + rest +
          "#Intent;scheme=https;type=application/vnd.android.package-archive;end";
      } catch (e) {}

      /* ٤) تاب جديد من غير download */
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

  function show(name, code) {
    if (document.getElementById("samiUpdBar")) return;
    var bar = document.createElement("div");
    bar.id = "samiUpdBar";
    bar.setAttribute("dir", "rtl");
    bar.style.cssText = "position:fixed;inset-inline:0;bottom:0;z-index:99999;background:#1f2937;color:#fff;font:600 15px/1.6 system-ui,Tahoma,Arial;padding:12px 14px;display:flex;gap:10px;align-items:center;justify-content:center;flex-wrap:wrap;box-shadow:0 -4px 16px rgba(0,0,0,.18)";
    var txt = document.createElement("span");
    txt.textContent = "فيه نسخة جديدة (" + (name || code) + ") — دوس تحديث ويتثبت فوق القديمة.";
    var a = document.createElement("a");
    a.href = APK;
    a.textContent = "تحديث";
    a.style.cssText = "background:#fff;color:#1f2937;padding:7px 18px;border-radius:8px;text-decoration:none;font-weight:800";
    if (!inApp()) a.setAttribute("download", "quran-qibla-latest.apk");
    a.addEventListener("click", function (ev) {
      if (!inApp()) return;                 /* المتصفح: اللينك بينزّل طبيعي */
      ev.preventDefault();
      txt.textContent = "بنزّل النسخة الجديدة… لما يخلص هتفتح شاشة التثبيت لوحدها.";
      openApk(APK);
    });
    var x = document.createElement("button");
    x.type = "button";
    x.textContent = "\u00d7";
    x.setAttribute("aria-label", "إغلاق");
    x.style.cssText = "background:transparent;border:0;color:#fff;font-size:22px;line-height:1;cursor:pointer;padding:0 6px";
    x.onclick = function () {
      try { localStorage.setItem(KEY, String(code)); } catch (e) {}
      bar.remove();
    };
    bar.appendChild(txt);
    bar.appendChild(a);
    bar.appendChild(x);
    document.body.appendChild(bar);
  }

  function handle(j) {
    if (!j) return;
    var code = parseInt(j.versionCode, 10);
    if (!code || isNaN(code)) return;
    var name = j.versionName ? String(j.versionName) : "";
    var seen = 0;
    try { seen = parseInt(localStorage.getItem(KEY) || "0", 10) || 0; } catch (e) {}
    if (!seen) { try { localStorage.setItem(KEY, String(code)); } catch (e) {} return; }
    if (code > seen) show(name, code);
  }

  function get(url) {
    return fetch(url + (url.indexOf("?") < 0 ? "?" : "&") + "t=" + Date.now(), { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; });
  }

  function run() {
    /* جوّه التطبيق: بيان الموقع الأول، وبعده الملف اللي جوّه الـAPK */
    var chain = inApp() ? [LIVE_MANIFEST, MANIFEST] : [MANIFEST];
    (function next(i) {
      if (i >= chain.length) return;
      var p;
      try { p = get(chain[i]); } catch (e) { next(i + 1); return; }
      p.then(function (j) {
        if (j && j.versionCode) handle(j);
        else next(i + 1);
      }).catch(function () { next(i + 1); });
    })(0);
  }

  if (document.readyState === "complete") setTimeout(run, 1200);
  else window.addEventListener("load", function () { setTimeout(run, 1200); });
})();
