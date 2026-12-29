/* جَنَّةُ القُرءَانِ — اختيار خط الموقع (نظام الخطوط العربية)
   عشرة خطوط: التسعة في /fonts/ + الخط الافتراضي (نوتو سانس العربي).
   الزائر يختار الخط من زر «الخطوط»؛ الاختيار بيتحفظ على جهازه ويفضل بعد إعادة التحميل
   وبعد التنقل بين الصفحات. ملفات الخطوط ما بتتحمّلش غير وقت فتح البانل أو بعد الاختيار.
   نص المصحف العثماني خارج النظام — assets/css/fonts.css بيحميه بقواعده الأخيرة. */
(function () {
  'use strict';
  if (window.__jnFonts) return; window.__jnFonts = 1;

    var KEY = 'jn-font';
    var CSS_HREF = '/assets/css/fonts.css?v=20261229g';
    var FONTS = [
      { id: '',             name: 'الخط الافتراضي', note: 'نوتو سانس العربي', stack: '"Noto Sans Arabic","IBM Plex Sans Arabic",Tahoma,Arial,sans-serif' },
      { id: 'amiri',        name: 'أميري',          note: 'نسخي كلاسيكي',    stack: "'Amiri',serif" },
      { id: 'scheherazade', name: 'شهرزاد',         note: 'نسخي للمتون',     stack: "'Scheherazade New',serif" },
      { id: 'lateef',       name: 'لطيف',           note: 'نسخي خفيف',       stack: "'Lateef',serif" },
      { id: 'cairo',        name: 'القاهرة',        note: 'حديث واضح',       stack: "'Cairo',sans-serif" },
      { id: 'tajawal',      name: 'تجوّل',          note: 'حديث رشيق',       stack: "'Tajawal',sans-serif" },
      { id: 'almarai',      name: 'المراعي',        note: 'حديث مريح',       stack: "'Almarai',sans-serif" },
      { id: 'noto-kufi',    name: 'نوتو كوفي',      note: 'كوفي هندسي',      stack: "'Noto Kufi Arabic',sans-serif" },
      { id: 'reem-kufi',    name: 'ريم كوفي',       note: 'كوفي أنيق',       stack: "'Reem Kufi',sans-serif" },
      { id: 'aref-ruqaa',   name: 'عارف رقعة',      note: 'رقعة تحريرية',    stack: "'Aref Ruqaa',serif" }
    ];

    function loadCss() {
      if (document.querySelector('link[data-jn-fonts-css]')) return;
      var l = document.createElement('link');
      l.rel = 'stylesheet';
      l.href = CSS_HREF;
      l.setAttribute('data-jn-fonts-css', '1');
      (document.head || document.documentElement).appendChild(l);
    }
    function saved() { try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } }
    function known(id) {
      for (var i = 0; i < FONTS.length; i++) if (FONTS[i].id === id) return true;
      return false;
    }
    function markRows(id) {
      var rows = document.querySelectorAll('.jn-fontrow');
      for (var i = 0; i < rows.length; i++) {
        rows[i].setAttribute('aria-pressed', rows[i].getAttribute('data-font') === id ? 'true' : 'false');
      }
    }
    function apply(id) {
      if (!known(id)) id = '';
      var h = document.documentElement;
      if (id) h.setAttribute('data-site-font', id); else h.removeAttribute('data-site-font');
      try { if (id) localStorage.setItem(KEY, id); else localStorage.removeItem(KEY); } catch (e) {}
      markRows(id);
    }

    /* زر الخطوط: في صف أيقونات هيدر الرئيسية، وفي شريط جَنَّة في باقي الصفحات */
    function ensureButtons() {
      if (!document.getElementById('jnHeadFontBtn')) {
        var host = document.querySelector('.hact');
        var tools = host ? host.querySelector('#toolsbtn') : null;
        if (host && tools) {
          var b = document.createElement('button');
          b.type = 'button';
          b.className = 'ibtn';
          b.id = 'jnHeadFontBtn';
          b.setAttribute('data-jn-font-btn', '1');
          b.setAttribute('aria-label', 'الخطوط');
          b.title = 'الخطوط';
          b.innerHTML = '<span class="jn-fglyph" aria-hidden="true">خط</span>';
          host.insertBefore(b, tools);
        }
      }
      var btns = document.querySelectorAll('[data-jn-font-btn]');
      for (var i = 0; i < btns.length; i++) {
        if (btns[i].getAttribute('data-jn-font-wired')) continue;
        btns[i].setAttribute('data-jn-font-wired', '1');
        btns[i].setAttribute('aria-haspopup', 'dialog');
        btns[i].setAttribute('aria-expanded', 'false');
        btns[i].addEventListener('click', function (ev) {
          ev.preventDefault();
          openSheet(this);
        });
      }
    }

    var sheetEl = null;
    function buildSheet() {
      if (sheetEl) return sheetEl;
      sheetEl = document.createElement('div');
      sheetEl.className = 'jn-fontsheet';
      sheetEl.id = 'jnFontSheet';
      sheetEl.setAttribute('role', 'dialog');
      sheetEl.setAttribute('aria-modal', 'true');
      sheetEl.setAttribute('aria-label', 'الخطوط');

      var box = document.createElement('div');
      box.className = 'jn-fontbox';

      var head = document.createElement('div');
      head.className = 'jn-fhead';
      var title = document.createElement('h3');
      title.className = 'jn-ftitle';
      title.textContent = 'الخطوط';
      var x = document.createElement('button');
      x.type = 'button';
      x.className = 'jn-fx';
      x.setAttribute('aria-label', 'إغلاق');
      x.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
      x.addEventListener('click', closeSheet);
      head.appendChild(title);
      head.appendChild(x);
      box.appendChild(head);

      var hint = document.createElement('p');
      hint.className = 'jn-fhint';
      hint.textContent = 'اختر خط الموقع — بيتحفظ على جهازك.';
      box.appendChild(hint);

      var list = document.createElement('div');
      list.className = 'jn-flist';
      var cur = saved();
      for (var i = 0; i < FONTS.length; i++) {
        (function (f, idx) {
          var row = document.createElement('button');
          row.type = 'button';
          row.className = 'jn-fontrow';
          row.setAttribute('data-font', f.id);
          row.setAttribute('aria-pressed', f.id === cur ? 'true' : 'false');
          var nm = document.createElement('span');
          nm.className = 'jn-fname';
          nm.textContent = f.name;
          var lb = document.createElement('span');
          lb.className = 'jn-flabel';
          lb.textContent = f.note;
          row.appendChild(nm);
          row.appendChild(lb);
          /* الاسم بخطه نفسه، وبيتحمّل بعد فتح البانل وواحد ورا التاني */
          setTimeout(function () {
            try { nm.style.setProperty('font-family', f.stack, 'important'); }
            catch (e) { nm.style.fontFamily = f.stack; }
          }, 40 + idx * 90);
          row.addEventListener('click', function () {
            apply(f.id);
            closeSheet();
          });
          list.appendChild(row);
        })(FONTS[i], i);
      }
      box.appendChild(list);
      sheetEl.appendChild(box);

      sheetEl.addEventListener('click', function (ev) { if (ev.target === sheetEl) closeSheet(); });
      document.addEventListener('keydown', function (ev) {
        if (ev.key === 'Escape' && sheetEl && sheetEl.classList.contains('on')) closeSheet();
      });
      document.body.appendChild(sheetEl);
      return sheetEl;
    }

    function openSheet(btn) {
      loadCss();
      var el = buildSheet();
      markRows(saved());
      el.classList.add('on');
      document.documentElement.classList.add('jn-font-open');
      var all = document.querySelectorAll('[data-jn-font-btn]');
      for (var i = 0; i < all.length; i++) all[i].setAttribute('aria-expanded', all[i] === btn ? 'true' : 'false');
      var pick = el.querySelector('.jn-fontrow[aria-pressed="true"]') || el.querySelector('.jn-fontrow');
      if (pick) { try { pick.focus({ preventScroll: true }); } catch (e) {} }
      try { el.querySelector('.jn-fontbox').scrollTop = 0; } catch (e) {}
    }
    function closeSheet() {
      if (!sheetEl) return;
      sheetEl.classList.remove('on');
      document.documentElement.classList.remove('jn-font-open');
      var all = document.querySelectorAll('[data-jn-font-btn]');
      for (var i = 0; i < all.length; i++) all[i].setAttribute('aria-expanded', 'false');
    }

    var first = saved();
    if (first && known(first)) {
      loadCss();
      document.documentElement.setAttribute('data-site-font', first);
    }
    ensureButtons();
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ensureButtons);
    setTimeout(ensureButtons, 600);
    setTimeout(ensureButtons, 1600);
    setTimeout(ensureButtons, 2800);
  })();
