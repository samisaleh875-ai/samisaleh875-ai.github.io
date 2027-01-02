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
  /* jn-lang-icon: أيقونة لغة واحدة في الهيدر على كل صفحة + تحميل محرّك اللغات */
  function ensureLangIcon() {
    try {
      if (!window.__jnI18nBoot && !document.getElementById('jn-i18n-boot')) {
        var bs = document.createElement('script');
        bs.id = 'jn-i18n-boot';
        bs.src = '/i18n/boot.js';
        bs.async = true;
        document.head.appendChild(bs);
      }
    } catch (e) { }
    var sw = document.getElementById('jnLangSwitch');
    if (sw && sw.getAttribute('data-jn-lang-open') === null) sw.setAttribute('data-jn-lang-open', '1');
    wireLangDoc();
    if (document.getElementById('jn-lang-btn')) return;
    var cands = document.querySelectorAll('#l-open, .lang-btn');
    for (var i = 0; i < cands.length; i++) {
      var r = cands[i].getBoundingClientRect();
      if (r.width > 4 && r.height > 4) return;
    }
    var host = document.querySelector('header .hdr-in') || document.querySelector('.hdr-in') ||
               document.querySelector('header .tools') || document.querySelector('.hdr .tools') ||
               document.querySelector('header');
    if (!host) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.id = 'jn-lang-btn';
    b.className = 'ibtn jn-langbtn';
    b.setAttribute('data-jn-lang-open', '1');
    b.setAttribute('aria-label', 'اللغة');
    b.setAttribute('title', 'اللغة');
    b.innerHTML = '<svg class="ico" aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" ' +
      'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
      '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/>' +
      '<path d="M12 3c2.6 2.7 3.9 5.9 3.9 9s-1.3 6.3-3.9 9c-2.6-2.7-3.9-5.9-3.9-9S9.4 5.7 12 3z"/></svg>';
    if (/hdr-in/.test(host.className || '')) host.appendChild(b);
    else host.insertBefore(b, host.firstChild);
    try {
      var hr = host.closest('header') ? host.closest('header').getBoundingClientRect() : null;
      var br = b.getBoundingClientRect();
      if (hr && (br.top < hr.top - 4 || br.top > hr.bottom + 4 || br.left < 0 || br.right > window.innerWidth)) {
        var hd = document.querySelector('header') || document.querySelector('.hdr');
        if (hd) hd.appendChild(b);
      }
    } catch (e) { }
  }

  /* فتح اللوحة مباشرة — بعض الصفحات بتوقف انتشار الدوسة قبل الزرار،
     فبنسمعها على المستند في capture (اللي بيوصل فعلًا) وبنفتح إحنا. */
  function openI18nPanel() {
    try {
      if (window.JN_BOOT && window.JN_BOOT.load) { window.JN_BOOT.load(); }
      else if (!window.JN_I18N && !document.getElementById('jn-i18n-engine')) {
        var s = document.createElement('script');
        s.id = 'jn-i18n-engine';
        s.src = '/i18n/jn-i18n.js';
        s.async = true;
        document.head.appendChild(s);
      }
    } catch (e) { }
    var n = 0;
    var t = setInterval(function () {
      n++;
      if (window.JN_I18N && window.JN_I18N.panel) {
        /* بنعيد النداء كل تيك: بعض الصفحات بتشيل اللوحة من الشجرة أو بتقفلها */
        try { window.JN_I18N.panel(); } catch (e) { }
        if (n > 13) { clearInterval(t); }
      } else if (n > 60) { clearInterval(t); }
    }, 250);
  }
  function wireLangDoc() {
    if (wireLangDoc._w) return;
    wireLangDoc._w = 1;
    function onEvt(e) {
      var t = e.target;
      if (!t || !t.closest) return;
      var hit = t.closest('[data-jn-lang-open]');
      if (!hit) return;
      /* بنوقف الدوسة هنا: بعض الصفحات بتعمل reload من handler تاني على نفس الزرار */
      try { e.preventDefault(); e.stopPropagation(); } catch (err) { }
      if (wireLangDoc._t) return;
      wireLangDoc._t = 1;
      /* بدون setTimeout: بعض الصفحات بتستبدل المؤقتات أو بتعمل reload سريع */
      openI18nPanel();
      var _rt = setInterval(function () {
        if (document.getElementById('jnLangPanel')) { clearInterval(_rt); wireLangDoc._t = 0; }
      }, 400);
      setTimeout(function () { wireLangDoc._t = 0; }, 1500);
    }
    document.addEventListener('pointerdown', onEvt, true);
    document.addEventListener('click', onEvt, true);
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
  function isHome() {
    var p = location.pathname;
    return p === '/' || p === '/index.html';
  }
  function stripHomeOnlyLines() {
    var kill = document.querySelectorAll('.jn-rights, .jn-sadaqa, .jn-sadaqa-line, .jn-supervised');
    for (var k = 0; k < kill.length; k++) {
      if (kill[k].parentNode) kill[k].parentNode.removeChild(kill[k]);
    }
  }
  function ensureFooter() {
    /* قاعدة سامي (٢٢ ديسمبر): جملة الصدقة وسطر الحقوق على الرئيسية بس */
    if (!isHome()) { stripHomeOnlyLines(); return; }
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
    try { ensureLangIcon(); } catch (e) { }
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

/* ── تحديث الـservice worker: الصفحة تتحدّث لوحدها مرة واحدة بعد أي نشر ──
   الـSW بيعمل skipWaiting + clients.claim ويبعت JN_SW_UPDATED.
   هنا بنعمل reload مرة واحدة بس في الجلسة (علم في sessionStorage) عشان ما يحصلش لوب،
   وبس لو الصفحة كانت متحكَّم فيها من SW قديم أصلًا (مش أول زيارة). */
(function () {
  'use strict';
  try {
    if (!('serviceWorker' in navigator)) return;
    /* هل الصفحة كانت متحكَّم فيها من SW قبل التحميل ده؟
       على أول زيارة الإجابة لا — الـSW بيسجل ويعمل claim في نفس الزيارة،
       ورسالة JN_SW_UPDATED كانت بتخلي الصفحة تعمل reload وتنزّل كل حاجة مرتين
       (الرئيسية كانت بتنزل ٢× ≈ ٣٫٦ ميجا بدل ١٫٨). مفيش داعي للـreload ده:
       الـSW بيعمل HTML شبكة-أولًا، فالنسخة الجديدة بتوصل من غير reload. */
    var hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('message', function (ev) {
      var d = ev && ev.data;
      if (!d || d.type !== 'JN_SW_UPDATED') return;
      if (!hadController) return;
      if (!navigator.serviceWorker.controller) return;
      try {
        if (sessionStorage.getItem('jn.sw.reloaded') === '1') return;
        sessionStorage.setItem('jn.sw.reloaded', '1');
      } catch (e) { return; }
      location.reload();
    });
  } catch (e) {}
})();

/* ===== v386 (٢ يناير ٢٠٢٧): مؤشر «محتاج نت» للصوت + رجوع تلقائي لما النت يرجع =====
   من غير أي طلب خارجي إضافي: بيسمع أخطاء عناصر الصوت الموجودة، ويوري شريط صغير،
   وأول ما يرجع الاتصال بيحاول يشغّل تاني من نفسه. */
(function () {
  if (window.__jnAudioNet) return; window.__jnAudioNet = 1;
  var box = null, hideT = null;
  function badge() {
    if (box && document.body && document.body.contains(box)) return box;
    if (!document.body) return null;
    box = document.createElement('div');
    box.id = 'jn-audio-net';
    box.setAttribute('role', 'status');
    box.setAttribute('aria-live', 'polite');
    box.hidden = true;
    box.style.cssText = 'position:fixed;z-index:9999;inset-inline:0;bottom:18px;margin:auto;width:max-content;' +
      'max-width:92vw;padding:10px 18px;border-radius:999px;font:600 15px/1.6 system-ui,-apple-system,"Segoe UI",sans-serif;' +
      'background:#1f2a37;color:#fff;box-shadow:0 6px 24px rgba(0,0,0,.28);text-align:center';
    document.body.appendChild(box);
    return box;
  }
  function show(t) {
    var b = badge(); if (!b) return;
    b.textContent = t || 'التلاوة محتاجة نت';
    b.hidden = false;
    clearTimeout(hideT);
  }
  function hide() { if (box) box.hidden = true; clearTimeout(hideT); }
  function isMedia(t) { return t && (t.tagName === 'AUDIO' || t.tagName === 'VIDEO' || t.tagName === 'SOURCE'); }
  document.addEventListener('error', function (e) {
    if (!isMedia(e.target)) return;
    if (navigator.onLine === false) { show(); try { e.target.pause(); } catch (_) {} }
  }, true);
  document.addEventListener('playing', function (e) { if (isMedia(e.target)) hide(); }, true);
  window.addEventListener('online', function () {
    hide();
    try {
      [].forEach.call(document.querySelectorAll('audio,video'), function (m) {
        if (m.error || m.networkState === 3) { try { m.load(); } catch (_) {} }
      });
    } catch (_) {}
  });
})();

/* ── بلوك الإفصاح والترخيص (بند ٦٧) ────────────────────────────────────────
   سطر واحد آخر محتوى الصفحات اللي بتعرض نصًا من مصدر خارجي (قرآن · تفسير ·
   حديث · أذكار · كتب · قراءات). مش بيتحط في الرئيسية ولا في صفحات التعريف،
   ومش بيمسّ الفوتر ولا قاعدة «سطر الحقوق في الرئيسية بس». */
(function () {
  'use strict';
  try {
    var p = location.pathname;
    var SEC = /^\/(mushaf|quran|surah|tafsir|hadith|adhkar|ruqya|books|maktaba|qiraat|asma|duaa|ad3iya|arbain|nawawi|qudsi|mutashabihat|tasmee3)\//;
    if (!SEC.test(p)) return;
    if (/^\/en(\/|$)/.test(p)) return;
    if (document.querySelector('.jn-lic')) return;
    var main = document.querySelector('main') || document.querySelector('#main');
    if (!main) return;
    var el = document.createElement('p');
    el.className = 'jn-lic';
    el.setAttribute('dir', 'rtl');
    el.style.cssText = 'margin:22px auto 8px;max-width:720px;padding:10px 12px;border-top:1px solid rgba(201,162,74,.35);' +
      'font:400 13px/1.9 Tahoma,Arial,sans-serif;color:#5b6b7c;text-align:center';
    el.innerHTML = 'الإفصاح والترخيص: النص القرآني من مشروع تنزيل برخصة CC BY 3.0 · ' +
      'الحديث والتلاوات: الرخصة غير موثّقة عندنا بعد · ' +
      'التفاصيل الكاملة لكل مصدر ورخصته وبصمة ملفه في <a href="/rights/">صفحة الحقوق</a>.';
    main.appendChild(el);
  } catch (e) {}
})();
