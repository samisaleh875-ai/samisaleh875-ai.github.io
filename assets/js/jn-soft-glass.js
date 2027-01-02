/* jn-soft-glass.js — حماية الزجاج في كروم ١٠٩ + تنعيم الانتقال بين الصفحات.
   لا يلمس fresh-check.js ولا __jnLangSwitch ولا الـservice worker. */
(function () {
  'use strict';
  if (window.__jnSoftGlass) return;
  window.__jnSoftGlass = 1;

  function clips(el) {
    for (var n = el.parentElement; n && n !== document.documentElement; n = n.parentElement) {
      var s = getComputedStyle(n);
      if (s.overflow !== 'visible' && s.overflow !== '') return true;
      if (s.overflowX !== 'visible' || s.overflowY !== 'visible') return true;
      if (s.transform && s.transform !== 'none') return true;
      if (s.filter && s.filter !== 'none') return true;
      if (s.contain && s.contain.indexOf('paint') > -1) return true;
    }
    return false;
  }

  function guard() {
    var els = document.querySelectorAll('.jn-glass, .jn-glass--strong, .hero-copy, .jn-drawer, #drawer, .sc-panel, .jn-modal, header.hdr, header.top');
    for (var i = 0; i < els.length; i++) {
      if (clips(els[i])) els[i].classList.add('jn-flat');
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', guard, { once: true });
  } else {
    guard();
  }

  /* أيقونة زر الوضع الليلي: السبرايت i-moon/i-sun مالوش fill ولا stroke،
     فكانت بتطلع شكل أسود جوّه دايرة غامقة (مش باينة). بنخليها currentColor
     على الصفحات اللي بتستخدم i-* بس — صفحات ni-* ألوانها جوّه السيمبول. */
  function themeIcon() {
    var tb = document.getElementById('t-btn');
    if (!tb) return;
    var u = tb.querySelector('use');
    var s = tb.querySelector('svg');
    if (!s) return;
    var href = u ? (u.getAttribute('href') || u.getAttribute('xlink:href') || '') : '';
    if (href.indexOf('#ni-') === 0) return;
    s.style.fill = 'currentColor';
    s.style.stroke = 'currentColor';
    s.style.strokeWidth = href.indexOf('sun') >= 0 ? '1.6' : '0';
    s.style.strokeLinecap = 'round';
  }
  function themeWatch() {
    themeIcon();
    try {
      new MutationObserver(themeIcon).observe(document.documentElement, {
        attributes: true, attributeFilter: ['data-theme']
      });
    } catch (e) {}
  }

  /* تحميل طبقة الهيدر والفوتر الموحّد — ملف واحد، مفيش تعديل على أي صفحة */
  /* jn-no-double-chrome: ٥٦٧٧ صفحة فيها <script src="/js/jn-chrome.js" defer> أصلًا.
     نحقن بس لو مفيش تاج خالص — كان بيتحمّل مرتين في كل صفحة. */
  try {
    if (!document.getElementById('jn-chrome-js') &&
        !document.querySelector('script[src*="jn-chrome.js"]')) {
      var s = document.createElement('script');
      s.id = 'jn-chrome-js';
      s.src = '/js/jn-chrome.js';
      document.head.appendChild(s);
    }
  } catch (e) {}
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', themeWatch, { once: true });
  } else {
    themeWatch();
  }
})();
