/* ============================================================
   جَنَّة القرءان — سكرول ناعم (Lenis)
   يُحمَّل محليًا، ولا يعمل إطلاقًا إذا كان المستخدم طالبًا تقليل الحركة.
   لا يعطّل التنقل بالكيبورد ولا مواضع الـanchor.
   ============================================================ */
(function () {
  'use strict';

  var ROOT = window.JN_ROOT || '';
  var reduce = false;
  try {
    reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  } catch (e) { reduce = false; }
  if (reduce) return;                     /* تقليل الحركة: السكرول الأصلي كما هو */
  if (!('requestAnimationFrame' in window)) return;

  function boot() {
    if (!window.Lenis) return;
    var lenis;
    try {
      lenis = new window.Lenis({
        duration: 0.9,
        smoothWheel: true,
        anchors: { offset: -70 }
      });
    } catch (e) { return; }

    window.__lenis = lenis;
    function raf(time) {
      lenis.raf(time);
      window.requestAnimationFrame(raf);
    }
    window.requestAnimationFrame(raf);

    /* التنقل بالكيبورد يبقى أصليًا: نمرّر مفاتيح الأسهم و PageUp/Down للمتصفح */
    document.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'PageUp' || e.key === 'PageDown' ||
          e.key === 'Home' || e.key === 'End') {
        if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
        e.stopPropagation();
      }
    }, true);

    /* أي scrollIntoView بعد التحميل يمرّ عبر لينيس */
    window.JN_SCROLL_TO = function (node) {
      try { lenis.scrollTo(node, { offset: -70 }); } catch (e) { node.scrollIntoView(); }
    };
  }

  var s = document.createElement('script');
  s.src = ROOT + 'assets/js/vendor/lenis.min.js';
  s.onload = boot;
  s.onerror = function () {};
  document.head.appendChild(s);
})();
