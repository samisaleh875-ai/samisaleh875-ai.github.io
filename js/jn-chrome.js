/* ==========================================================================
   jn-chrome.js — الهيدر والفوتر الموحّد لجَنَّة
   ES5 فقط. كروم ١٠٩. بيشتغل بعد DOMContentLoaded، وبيراقب أي إعادة بناء
   للـbody (٨٦٩ صفحة بتعيد البناء) وبيعيد الحقن مرة واحدة بس.
   لا يلمس: fresh-check.js · window.__jnLangSwitch · أي سكربت تاني.
   ========================================================================== */
(function () {
  'use strict';
  if (window.__jnChrome) return;
  window.__jnChrome = 1;

  var CSS_HREF = '/assets/css/jn-chrome.css';
  var SADAQA = 'صدقة جارية عن سامي صالح ووالديه وإخوته وأخواته وأبنائهم';
  var RIGHTS = '© ٢٠٢٦ سامي صالح — جميع الحقوق محفوظة';
  var SUPERVISED = 'Supervised by Sami Saleh';
  var SADAQA_EN = 'Ongoing charity on behalf of Sami Saleh, his parents, his siblings and their children.';
  var SPRITE = '/assets/img/jn-sprite.svg';
  var BOOK_PATH = '<path d="M12 6.2C9.9 4.9 6.9 4.4 4.3 5.1v12.6c2.6-.7 5.6-.2 7.7 1.1 2.1-1.3 5.1-1.8 7.7-1.1V5.1c-2.6-.7-5.6-.2-7.7 1.1z"/><path d="M12 6.2v12.6"/>';

  function isEn() {
    var l = (document.documentElement.getAttribute('lang') || '').toLowerCase();
    return l.indexOf('en') === 0 || location.pathname.indexOf('/en/') === 0;
  }

  function ensureCss() {
    if (document.getElementById('jn-chrome-css')) return;
    var l = document.createElement('link');
    l.id = 'jn-chrome-css';
    l.rel = 'stylesheet';
    l.href = CSS_HREF;
    document.head.appendChild(l);
  }

  function txt(el) { return (el.textContent || '').replace(/\s+/g, ' ').trim(); }

  /* ---------- الهيدر: يظبط الموجود، وميبنيش هيدر جديد فوق محتوى ---------- */
  function tuneHeader() {
    var h = document.querySelector('header.hdr, header#hdr, header.top, header.jn-bar, .hdr-in');
    if (!h) return;
    var header = h.tagName === 'HEADER' ? h : h.closest('header');
    if (!header) return;
    header.classList.add('jn-hdr');
    var inner = header.querySelector('.hdr-in') || header;
    inner.classList.add('jn-hdr-in');
    var brand = header.querySelector('.brand');
    var nav = header.querySelector('nav.nav') || header.querySelector('nav');
    var tools = header.querySelector('.tools');
    if (brand && nav && tools) {
      if (inner.firstElementChild !== brand) inner.insertBefore(brand, inner.firstElementChild);
      if (nav.previousElementSibling !== brand) inner.insertBefore(nav, brand.nextElementSibling);
      if (tools.previousElementSibling !== nav) inner.insertBefore(tools, nav.nextElementSibling);
    }
  }

  /* ---------- لوحة اللغات ---------- */
  /* jn-lang-wire2: ربط زرار اللغة بشكل مستقل عن بناء اللوحة، وبعيد عن أي
     handler في الصفحة: بنسيب الصفحة تفتح اللوحة، ولو مفتحتش بعد ٦٠ms بنفتحها
     إحنا. كده الزرار شغال حتى بعد إعادة بناء الهيدر أو لو سكربت الصفحة وقع. */
  var LANG_OPEN = null, LANG_CLOSE = null;
  function wireLang(btn) {
    if (!btn || btn.getAttribute('data-jn-wire2') === '1') return;
    btn.setAttribute('data-jn-wire2', '1');
    if (btn.getAttribute('aria-expanded') === null) btn.setAttribute('aria-expanded', 'false');
    btn.addEventListener('click', function () {
      var sh0 = document.getElementById('l-sheet');
      var wasOpen = !!(sh0 && sh0.classList.contains('open'));
      setTimeout(function () {
        var sh = document.getElementById('l-sheet');
        if (!sh || wasOpen || sh.classList.contains('open')) return;
        sh.classList.add('open');
        btn.setAttribute('aria-expanded', 'true');
      }, 60);
    });
    if (!wireLang._esc) {
      wireLang._esc = 1;
      document.addEventListener('keydown', function (e) {
        if (e.key !== 'Escape') return;
        var sh = document.getElementById('l-sheet');
        if (sh && sh.classList.contains('open')) {
          sh.classList.remove('open');
          var b2 = document.getElementById('l-open');
          if (b2) b2.setAttribute('aria-expanded', 'false');
        }
      });
    }
  }
  function ensureLang() {
    var btn = document.getElementById('l-open');
    if (!btn) return;
    if (document.getElementById('l-sheet')) { wireLang(btn); return; }
    var LANGS = [['/', 'العربية', 'ar'], ['/en/', 'English', 'en'], ['/fr/', 'Français', 'fr'],
      ['/de/', 'Deutsch', 'de'], ['/es/', 'Español', 'es'], ['/ru/', 'Русский', 'ru'],
      ['/tr/', 'Türkçe', 'tr'], ['/ur/', 'اردو', 'ur'], ['/fa/', 'فارسی', 'fa'],
      ['/id/', 'Bahasa Indonesia', 'id'], ['/bn/', 'বাংলা', 'bn'], ['/hi/', 'हिन्दी', 'hi'],
      ['/zh/', '中文', 'zh'], ['/ja/', '日本語', 'ja'], ['/pt/', 'Português', 'pt'],
      ['/it/', 'Italiano', 'it'], ['/nl/', 'Nederlands', 'nl'], ['/sv/', 'Svenska', 'sv'],
      ['/sw/', 'Kiswahili', 'sw']];
    var sheet = document.createElement('div');
    sheet.className = 'sheet jn-lang-sheet';
    sheet.id = 'l-sheet';
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-modal', 'true');
    sheet.setAttribute('aria-label', 'كل اللغات');
    var html = '<div class="scrim" data-jn-close></div><div class="panel"><div class="phead">' +
      '<h2>كل اللغات</h2><button class="ibtn x" type="button" data-jn-close aria-label="إغلاق">×</button></div><div class="langs">';
    for (var i = 0; i < LANGS.length; i++) {
      html += '<a href="' + LANGS[i][0] + '" hreflang="' + LANGS[i][2] + '" lang="' + LANGS[i][2] + '">' + LANGS[i][1] + '</a>';
    }
    html += '</div></div>';
    sheet.innerHTML = html;
    document.body.appendChild(sheet);
    function open() { sheet.classList.add('open'); btn.setAttribute('aria-expanded', 'true'); }
    function close() { sheet.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); }
    LANG_OPEN = open; LANG_CLOSE = close;
    wireLang(btn);
    sheet.addEventListener('click', function (e) {
      var t = e.target;
      while (t && t !== sheet) { if (t.getAttribute && t.getAttribute('data-jn-close') !== null) { e.preventDefault(); close(); return; } t = t.parentNode; }
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  }

  /* ---------- الفوتر: سطر الصدقة + الحقوق + الإشراف ---------- */

  /* ٣.٣) زرار اللغة مرة واحدة بس: لو الشريط فيه أكتر من زرار بنفس الاسم، نخفي الزيادة */
  function dedupeLang(){
    try{
      var scope = document.querySelector('.jn-hdr') || document.querySelector('header') || document.body;
      if(!scope) return;
      var cands = scope.querySelectorAll('#jnLangSwitch, .lang-btn, .ibtn.lang-btn, [data-lang-btn]');
      var seen = {};
      for(var i=0;i<cands.length;i++){
        var e = cands[i];
        var t = (e.textContent || '').replace(/\s+/g,' ').trim().toLowerCase();
        if(!t) continue;
        if(seen[t]){ e.setAttribute('data-jn-dup','1'); e.style.display='none'; }
        else { seen[t]=1; if(e.getAttribute('data-jn-dup')){ e.removeAttribute('data-jn-dup'); e.style.display=''; } }
      }
    }catch(err){}
  }
  function ensureFooter() {
    var foot = document.querySelector('footer, .jn-foot, .jn-net, .fgrid');
    if (!foot) return;
    var host = foot;
    if (foot.classList.contains('jn-net') || foot.classList.contains('fgrid')) {
      host = foot.closest('footer') || foot;
    }
    // سطر الحقوق
    var rights = host.querySelector('.jn-rights');
    if (!rights) {
      var all = host.querySelectorAll('p, span, div, small');
      for (var i = 0; i < all.length; i++) {
        var t = txt(all[i]);
        if (t.indexOf('©') > -1 && (t.indexOf('الحقوق') > -1 || t.indexOf('جميع') > -1) && all[i].children.length === 0) {
          all[i].textContent = isEn() ? '© 2026 Sami Saleh — All rights reserved' : RIGHTS;
          all[i].classList.add('jn-rights');
          rights = all[i];
          break;
        }
      }
    }
    if (!rights) {
      rights = document.createElement('p');
      rights.className = 'jn-rights';
      rights.textContent = isEn() ? '© 2026 Sami Saleh — All rights reserved' : RIGHTS;
      host.appendChild(rights);
    }
    // سطر الصدقة
    var sad = host.querySelector('.jn-sadaqa');
    if (!sad) {
      var nodes = host.querySelectorAll('p, div, span');
      for (var j = 0; j < nodes.length; j++) {
        var t2 = txt(nodes[j]);
        if ((t2.indexOf('صدقة جارية') === 0 || t2.indexOf('Ongoing charity') === 0) && nodes[j].children.length === 0) {
          nodes[j].textContent = isEn() ? SADAQA_EN : SADAQA;
          nodes[j].classList.add('jn-sadaqa');
          sad = nodes[j];
          break;
        }
      }
      if (!sad) {
        sad = document.createElement('p');
        sad.className = 'jn-sadaqa';
        sad.textContent = isEn() ? SADAQA_EN : SADAQA;
        if (rights && rights.parentNode) { rights.parentNode.insertBefore(sad, rights); }
        else { host.appendChild(sad); }
      }
    }
    // الإشراف في الإنجليزي
    if (isEn()) {
      var sup = host.querySelector('.jn-supervised');
      if (!sup) {
        sup = document.createElement('p');
        sup.className = 'jn-supervised';
        sup.textContent = SUPERVISED;
        if (rights && rights.parentNode) { rights.parentNode.insertBefore(sup, rights); }
        else { host.appendChild(sup); }
      }
    }
  }

  /* ---------- الرموز: أي <use> لرمز مش معرّف في الصفحة يتحوّل للـsprite المشترك ---------- */
  function fixIcons() {
    var uses = document.querySelectorAll('use');
    for (var i = 0; i < uses.length; i++) {
      var h = uses[i].getAttribute('href') || uses[i].getAttribute('xlink:href');
      if (!h || h.charAt(0) !== '#') continue;
      var id = h.slice(1);
      if (document.getElementById(id)) continue;
      uses[i].setAttribute('href', SPRITE + '#' + id);
      uses[i].setAttribute('xlink:href', SPRITE + '#' + id);
    }
  }

  /* ---------- رمز الكتاب: نسخة تقرأ على ١٦px ---------- */
  function redrawBook() {
    var sym = document.getElementById('i-book');
    if (!sym || sym.getAttribute('data-jn-book')) return;
    sym.innerHTML = BOOK_PATH;
    sym.setAttribute('stroke-width', '1.9');
    sym.setAttribute('data-jn-book', '1');
  }

  function run() {
    try { ensureCss(); } catch (e) { }
    try { tuneHeader();
    dedupeLang(); } catch (e) { }
    try { ensureLang(); } catch (e) { }
    try { ensureFooter(); } catch (e) { }
    try { redrawBook(); } catch (e) { }
    try { fixIcons(); } catch (e) { }
  }

  function boot() {
    run();
    var n = 0;
    var t = setInterval(function () { n++; run(); if (n > 24) clearInterval(t); }, 250);
    window.addEventListener('load', run);
    if (window.MutationObserver) {
      var mo = new MutationObserver(function () { clearTimeout(mo._t); mo._t = setTimeout(run, 120); });
      mo.observe(document.body, { childList: true, subtree: false });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
