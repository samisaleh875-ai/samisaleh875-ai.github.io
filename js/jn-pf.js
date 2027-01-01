/* ==========================================================================
   jn-pf.js — بحث التفسير والأذكار · جَنَّةُ القُرءَانِ
   --------------------------------------------------------------------------
   المحرك والفهرس من **Pagefind** (github.com/pagefind/pagefind) — مكتبة جاهزة
   بتبني فهرسًا ستاتيكيًا يشتغل بلا خادم وبلا إنترنت بعد أول زيارة.
   اللي مكتوب هنا: واجهة رقيقة (٦٠ سطر) بترسم النتائج بتصميم الموقع فوق
   الـAPI الرسمي pagefind.search() — الواجهة الجاهزة PagefindUI ما اشتغلتش
   في الاختبار (بتفضل "بتدوّر" للأبد)، فاستخدمنا نفس المحرك بواجهة الموقع.
   ========================================================================== */
(function () {
  'use strict';
  var EN = (document.documentElement.lang || 'ar').indexOf('en') === 0;
  function T(a, e) { return EN ? e : a; }
  function ar(n) { return String(n).replace(/[0-9]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'[+c]; }); }
  function num(n) { return EN ? String(n) : ar(n); }

  var pf = null, busy = false, timer = null, more = null, shown = 0;

  function el(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function init() {
    var host = el('pfsearch');
    if (!host) return;
    host.innerHTML =
      '<div class="pf-bar"><input id="pfQ" type="search" inputmode="search" autocomplete="off" ' +
      'placeholder="' + T('ابحث في التفسير والأذكار…', 'Search tafsir and adhkar…') + '" aria-label="' + T('ابحث', 'Search') + '">' +
      '<button type="button" id="pfClear" class="pf-clear" aria-label="' + T('مسح', 'Clear') + '">✕</button></div>' +
      '<p class="pf-msg" id="pfMsg" role="status" aria-live="polite"></p>' +
      '<div id="pfRes" class="pf-res"></div>' +
      '<button type="button" class="pf-more" id="pfMore" hidden>' + T('اعرض نتائج أكتر', 'Show more') + '</button>';

    el('pfQ').addEventListener('input', function () {
      var q = this.value.trim();
      clearTimeout(timer);
      if (q.length < 2) { el('pfRes').innerHTML = ''; el('pfMsg').textContent = ''; el('pfMore').hidden = true; return; }
      timer = setTimeout(function () { search(q); }, 220);
    });
    el('pfClear').onclick = function () { el('pfQ').value = ''; el('pfRes').innerHTML = ''; el('pfMsg').textContent = ''; el('pfMore').hidden = true; el('pfQ').focus(); };
    el('pfMore').onclick = function () { if (more) next(); };

    el('pfMsg').textContent = T('اكتب كلمة — الفهرس بيتحمّل أول ما تكتب.', 'Type a word — the index loads on first search.');
  }

  function boot() {
    if (pf) return Promise.resolve(pf);
    if (!boot.p) {
      boot.p = import('/search/pagefind/pagefind.js').then(function (m) {
        pf = m;
        return pf.options({ basePath: '/search/pagefind/', baseUrl: '/' });
      }).then(function () { return pf; });
    }
    return boot.p;
  }

  function search(q) {
    if (busy) { setTimeout(function () { search(q); }, 300); return; }
    busy = true;
    var t0 = Date.now();
    el('pfMsg').textContent = T('بنحمّل جزء الفهرس الخاص بكلمتك…', 'Loading the index part for your word…');
    boot().then(function () {
      return pf.preload ? pf.preload(q) : null;
    }).then(function () {
      el('pfMsg').textContent = T('بنبحث…', 'Searching…');
      return pf.search(q);
    }).then(function (r) {
      shown = 0;
      el('pfRes').innerHTML = '';
      el('pfMore').hidden = true;
      if (!r.results.length) {
        el('pfMsg').textContent = T('مفيش نتائج لـ «' + q + '» — جرّب كلمة أقصر.', 'No results.');
        busy = false; return;
      }
      el('pfMsg').textContent = T(num(r.results.length) + ' نتيجة لـ «' + q + '» · ' + num(((Date.now() - t0) / 1000).toFixed(1)) + ' ثانية', r.results.length + ' results · ' + ((Date.now() - t0) / 1000).toFixed(1) + 's');
      more = r;
      render(r, 8);
      busy = false;
    }).catch(function () {
      el('pfMsg').textContent = T('حصل خطأ في البحث — جرّب تاني.', 'Search failed.');
      busy = false;
    });
  }

  function render(r, n) {
    var slice = r.results.slice(shown, shown + n);
    Promise.all(slice.map(function (x) { return x.data(); })).then(function (items) {
      var html = items.map(function (d) {
        return '<article class="pf-item"><a class="pf-t" href="' + d.url + '">' + esc(d.meta && d.meta.title ? d.meta.title : d.url) + '</a>' +
          '<p class="pf-x">' + (d.excerpt || '') + '</p></article>';
      }).join('');
      el('pfRes').insertAdjacentHTML('beforeend', html);
      shown += items.length;
      el('pfMore').hidden = shown >= r.results.length;
    });
  }

  function next() {
    render(more, 8);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
