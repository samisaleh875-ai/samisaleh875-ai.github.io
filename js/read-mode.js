/* ==========================================================================
   read-mode.js — وضع القراءة لصفحات السور · جَنَّة القُرءَان
   --------------------------------------------------------------------------
   بيشتغل في /quran/<n>.html و /surah/<n>.html بس. بيضيف زرار واحد:
   «وضع القراءة» يخفي الهيدر والفوتر والتنقّل والمسارات، ويكبّر خط المصحف،
   والزرار نفسه بيتحول لـ«خروج» اللي بيرجّع لفهرس السور.
   مفيش أي تغيير في نص المصحف ولا في ترتيب الصفحة: إخفاء عناصر + كلاس على <html>.
   ========================================================================== */
(function () {
  'use strict';
  var m = location.pathname.match(/\/(?:quran|surah)\/(\d{1,3})\.html$/);
  if (!m) { return; }
  var S = parseInt(m[1], 10);
  if (!(S >= 1 && S <= 114)) { return; }

  var KEY = 'jn_read_mode';

  var CHROME = 'header.hdr,#hdr,.hdr,.nav,.nav2,.pcrumb,.sura-nav,.samisites,.tools,.pband,.sura-stats,.sura-meta,.jfp-row,.jn-fontpanel,footer,.jn-net';

  var CSS = ''
    + 'html.jn-read .page-main{padding-top:8px}'
    + 'html.jn-read body{background:var(--t-bg1,#f3efe4)}'
    + 'html.jn-read .sura-text,html.jn-read .pcard{max-width:820px;margin:0 auto}'
    + 'html.jn-read .sura-text p.a,html.jn-read p.a{font-size:1.55em!important;line-height:2.35!important}'
    + 'html.jn-read .wrap{max-width:none}'
    + '#jnReadBtn{position:fixed;inset-inline-start:14px;bottom:14px;z-index:9999;'
    + 'font:inherit;font-size:16px;font-weight:700;padding:10px 16px;min-height:46px;'
    + 'border:1.5px solid #0c7f8a;border-radius:999px;background:#fff;color:#075e66;'
    + 'cursor:pointer;box-shadow:0 2px 10px rgba(0,0,0,.14)}'
    + 'html.jn-read #jnReadBtn{background:#0c7f8a;color:#fff;border-color:#0c7f8a}'
    + '@media print{#jnReadBtn{display:none}}';

  var st = document.createElement('style');
  st.id = 'jnReadCss';
  st.textContent = CSS;
  document.head.appendChild(st);

  /* الإخفاء بأنماط سطرية !important على كل عنصر كروم.
     الصفحة بتبني الـbody من جديد بعد التحميل، فبنعيد التطبيق مع كل تغيير في الـDOM. */
  function hideChrome() {
    var nodes = document.querySelectorAll(CHROME);
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (el.id === 'jnReadBtn') { continue; }
      if (!el.hasAttribute('data-jn-read-hidden')) {
        el.setAttribute('data-jn-read-prev', el.getAttribute('style') || '');
        el.setAttribute('data-jn-read-hidden', '1');
      }
      if (el.style.getPropertyValue('display') !== 'none') {
        el.style.setProperty('display', 'none', 'important');
      }
    }
  }
  function showChrome() {
    var nodes = document.querySelectorAll(CHROME);
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (el.hasAttribute('data-jn-read-hidden')) {
        var prev = el.getAttribute('data-jn-read-prev') || '';
        el.removeAttribute('data-jn-read-hidden');
        el.removeAttribute('data-jn-read-prev');
        if (prev) { el.setAttribute('style', prev); } else { el.removeAttribute('style'); }
      }
    }
  }
  function reading() {
    return document.documentElement.classList.contains('jn-read');
  }

  var btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'jnReadBtn';
  btn.textContent = 'وضع القراءة';
  btn.setAttribute('aria-pressed', 'false');

  function mount() {
    if (document.getElementById('jnReadBtn')) { return; }
    var host = document.body || document.documentElement;
    if (host) { host.appendChild(btn); }
  }

  function sync() {
    if (reading()) { hideChrome(); }
    mount();
  }

  function paint() {
    var on = document.documentElement.classList.contains('jn-read');
    btn.textContent = on ? 'خروج' : 'وضع القراءة';
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.setAttribute('aria-label', on ? 'خروج من وضع القراءة والرجوع إلى فهرس السور' : 'تشغيل وضع القراءة');
    try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) {}
  }

  function on() {
    document.documentElement.classList.add('jn-read');
    sync();
    paint();
    window.scrollTo(0, 0);
  }

  function off() {
    document.documentElement.classList.remove('jn-read');
    showChrome();
    paint();
  }

  btn.addEventListener('click', function () {
    if (document.documentElement.classList.contains('jn-read')) {
      off();
      location.href = '/surah/';
    } else {
      on();
    }
  });

  mount();
  var syncTimer = null;
  function schedule() {
    if (syncTimer) { return; }
    syncTimer = setTimeout(function () { syncTimer = null; sync(); }, 80);
  }
  try {
    new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });
  } catch (e) {}
  window.addEventListener('load', sync);
  setTimeout(sync, 400);
  setTimeout(sync, 1200);

  var q = new URLSearchParams(location.search);
  var want = q.get('read');
  if (want === '1') { on(); }
  else if (want === '0') { off(); }
  else {
    try { if (localStorage.getItem(KEY) === '1') { on(); } } catch (e) {}
  }
  paint();
})();
