/* فحص نسخة الموقع عند التحميل — ٢٥ ديسمبر ٢٠٢٦
   GitHub Pages بيبعت cache-control: max-age=600 على HTML نفسه، فالمتصفح بيعرض نسخة قديمة ١٠ دقايق.
   السكربت بياخد مساره من مكانه هو (currentScript) فيشتغل في أي موقع من غير تعديل،
   ويقارن بصمة الصفحة بملف build.json المجاور (no-store) ويعمل reload مرة واحدة لو فيه أحدث. */
(function () {
  'use strict';
  var s = document.currentScript;
  var m = document.querySelector('meta[name="build"]');
  var cur = m && m.getAttribute('content');
  if (!cur || !s || !s.src) return;
  var url = s.src.replace(/fresh-check\.js(\?.*)?$/, 'build.json') + '?t=' + Date.now();
  fetch(url, { cache: 'no-store' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (j) {
      if (!j || !j.build || j.build === cur) return;
      var k = 'fresh.reloaded.' + j.build;
      try { if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, '1'); } catch (e) {}
      location.reload();
    })
    .catch(function () {});
})();

/* تسجيل service worker الموقع (٣٠ ديسمبر ٢٠٢٦)
   كان هنا ستَب بيعطّل التسجيل في كل الصفحات ما عدا /app/ و/shuyukh/.
   الستَب اتشال: sw.js بقى بيعمل HTML شبكة-أولًا، فمفيش خطر نسخة قديمة.
   /app/ عنده SW بتاعه، و/shuyukh/ مستثنى زي الأول. */
(function () {
  try {
    var p = location.pathname;
    if (/^\/(app|shuyukh|prayer-times)(\/|$)/.test(p)) return;
    if (!('serviceWorker' in navigator)) return;
    var go = function () {
      try {
        navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' }).catch(function () {});
      } catch (e) {}
    };
    if (document.readyState === 'complete') go();
    else window.addEventListener('load', go);
  } catch (e) {}
})();
/* مبدّل اللغة: تحميل سكربت واحد على كل صفحة (٢٨ ديسمبر ٢٠٢٦) */
(function () {
  try {
    var me = document.currentScript || document.querySelector('script[src*="fresh-check.js"]');
    if (!me || !me.src) return;
    if (window.__jnLangSwitch) return;
    var root = me.src.replace(/fresh-check\.js(\?.*)?$/, '');
    var el = document.createElement('script');
    el.src = root + 'js/lang-switch.js?v=20261229a';
    el.defer = true;
    (document.head || document.documentElement).appendChild(el);
  } catch (e) {}
})();
