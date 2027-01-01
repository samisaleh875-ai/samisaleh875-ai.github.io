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

  var CSS = ''
    + 'html.jn-read header.hdr,html.jn-read .hdr,html.jn-read .nav,html.jn-read .nav2,'
    + 'html.jn-read .pcrumb,html.jn-read .sura-nav,html.jn-read .samisites,'
    + 'html.jn-read .tools,html.jn-read .pband,html.jn-read .sura-stats,'
    + 'html.jn-read .sura-meta,html.jn-read .jfp-row,html.jn-read .jn-fontpanel,'
    + 'html.jn-read footer,html.jn-read .jn-net{display:none!important}'
    + 'html.jn-read body{background:var(--t-bg1,#f3efe4)}'
    + 'html.jn-read .page-main{padding-top:8px}'
    + 'html.jn-read .sura-text,html.jn-read .pcard{max-width:820px;margin:0 auto}'
    + 'html.jn-read .sura-text p.a,html.jn-read p.a{font-size:1.55em!important;line-height:2.35!important}'
    + 'html.jn-read .wrap{max-width:none}'
    + '#jnReadBtn{position:fixed;inset-inline-start:14px;bottom:14px;z-index:9998;'
    + 'font:inherit;font-size:16px;font-weight:700;padding:10px 16px;min-height:46px;'
    + 'border:1.5px solid #0c7f8a;border-radius:999px;background:#fff;color:#075e66;'
    + 'cursor:pointer;box-shadow:0 2px 10px rgba(0,0,0,.14)}'
    + 'html.jn-read #jnReadBtn{background:#0c7f8a;color:#fff;border-color:#0c7f8a}'
    + '@media print{#jnReadBtn{display:none}}';

  var st = document.createElement('style');
  st.id = 'jnReadCss';
  st.textContent = CSS;
  document.head.appendChild(st);

  var btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'jnReadBtn';
  btn.textContent = 'وضع القراءة';
  btn.setAttribute('aria-pressed', 'false');
  document.body.appendChild(btn);

  function paint() {
    var on = document.documentElement.classList.contains('jn-read');
    btn.textContent = on ? 'خروج' : 'وضع القراءة';
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.setAttribute('aria-label', on ? 'خروج من وضع القراءة والرجوع إلى فهرس السور' : 'تشغيل وضع القراءة');
    try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) {}
  }

  function on() {
    document.documentElement.classList.add('jn-read');
    paint();
    window.scrollTo(0, 0);
  }

  function off() {
    document.documentElement.classList.remove('jn-read');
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

  var q = new URLSearchParams(location.search);
  var want = q.get('read');
  if (want === '1') { on(); }
  else if (want === '0') { off(); }
  else {
    try { if (localStorage.getItem(KEY) === '1') { on(); } } catch (e) {}
  }
  paint();
})();
