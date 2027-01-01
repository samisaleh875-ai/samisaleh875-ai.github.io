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
  var LATRE = /[A-Za-z]/;
  function dirAttr(txt) { return LATRE.test(String(txt || '')) ? ' dir="ltr"' : ''; }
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

  /* ── فهرس الترجمة الإنجليزية (بند ١٨) — بيتحمّل أول ما الزائر يكتب كلمة لاتينية ── */
  var TR = { man: null, parts: {}, loading: false, ready: false, missing: false };
  var SEQ = 0;
  var LAT = /[A-Za-z]/;

  function trLoad() {
    if (TR.ready) return Promise.resolve();
    if (TR.loading) return TR.p;
    TR.loading = true;
    TR.missing = false;
    TR.p = fetch('/search/trans/index.json?v=20270102a').then(function (r) { return r.json(); }).then(function (man) {
      TR.man = man;
      /* لازم الأربع أجزاء كلهم قبل ما نعدّ — أي جزء ناقص = عدّ ناقص */
      return Promise.all(man.parts.map(function (x) {
        return fetch(x.file).then(function (r) { return r.json(); })
          .then(function (d) { TR.parts[x.file] = d.items; })
          .catch(function () { TR.missing = true; });
      }));
    }).then(function () {
      TR.ready = !TR.missing;
      TR.loading = false;
      return TR.ready;
    }).catch(function () { TR.loading = false; TR.ready = false; return false; });
    return TR.p;
  }

  function trSearch(q) {
    var t0 = Date.now(), lq = q.toLowerCase(), hits = [], my = ++SEQ;
    el('pfMsg').textContent = T('بنحمّل فهرس الترجمة…', 'Loading translation index…');
    trLoad().then(function (ok) {
      if (ok === false) {
        /* جزء أو أكتر ما وصلش — نعيد المحاولة مرة واحدة قبل ما نعرض رقم ناقص */
        el('pfMsg').textContent = T('بنعيد تحميل الفهرس…', 'Reloading index…');
        TR.ready = false; TR.loading = false;
        return trLoad().then(function (ok2) {
          if (ok2 === false) {
            if (my === SEQ) el('pfMsg').textContent = T('الفهرس مش مكتمل — جرّب تاني بعد لحظة.', 'Index incomplete — try again.');
            return;
          }
          return trSearch(q);
        });
      }
      if (my !== SEQ) return;
      var man = TR.man || { parts: [] };
      if (man.parts.length && Object.keys(TR.parts).length < man.parts.length) return;
      man.parts.forEach(function (x) {
        (TR.parts[x.file] || []).forEach(function (it) {
          var txt = it[2];
          if (txt && txt.toLowerCase().indexOf(lq) !== -1) {
            hits.push({ s: it[0], a: it[1], t: txt });
          }
        });
      });
      el('pfRes').innerHTML = '';
      el('pfMore').hidden = true;
      if (!hits.length) {
        el('pfMsg').textContent = T('مفيش نتائج لـ «' + q + '» في الترجمة.', 'No results.');
        return;
      }
      el('pfMsg').textContent = T(num(hits.length) + ' نتيجة في الترجمة لـ «' + q + '» · ' + num(((Date.now() - t0) / 1000).toFixed(1)) + ' ثانية',
        hits.length + ' results · ' + ((Date.now() - t0) / 1000).toFixed(1) + 's');
      TR.hits = hits; TR.shown = 0;
      renderTr();
      el('pfMore').hidden = hits.length <= TR.shown;
      el('pfMore').onclick = function () { renderTr(); el('pfMore').hidden = TR.shown >= TR.hits.length; };
      if (false) el('pfRes').innerHTML = hits.slice(0, 20).map(function (h) {
        return '<article class="pf-item"><a class="pf-t" dir="ltr" style="text-align:left" href="/quran/' + h.s + '.html#a' + h.a + '">Quran <b>' + h.s + ':' + h.a + '</b></a>' +
          '<p class="pf-x" dir="ltr" style="text-align:left">' + esc(h.t) + '</p></article>';
      }).join('');

    });
  }

  function renderTr() {
    var hits = TR.hits || [], from = TR.shown || 0, slice = hits.slice(from, from + 20);
    el('pfRes').insertAdjacentHTML('beforeend', slice.map(function (h) {
      return '<article class="pf-item"><a class="pf-t" dir="ltr" style="text-align:left" href="/quran/' + h.s + '.html#a' + h.a + '">Quran <b>' + h.s + ':' + h.a + '</b></a>' +
        '<p class="pf-x" dir="ltr" style="text-align:left">' + esc(h.t) + '</p></article>';
    }).join(''));
    TR.shown = from + slice.length;
    if (el('pfMsg') && TR.hits) {
      el('pfMsg').textContent = T('إجمالي ' + num(TR.hits.length) + ' نتيجة (' + TR.hits.length + ') في الترجمة · معروض ' + num(TR.shown),
        'Total ' + TR.hits.length + ' · showing ' + TR.shown);
    }
  }

  function search(q) {
    if (LAT.test(q)) { trSearch(q); return; }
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
        var ttl = esc(d.meta && d.meta.title ? d.meta.title : d.url), ex = d.excerpt || '';
        return '<article class="pf-item"><a class="pf-t"' + dirAttr(ttl) + ' href="' + d.url + '">' + ttl + '</a>' +
          '<p class="pf-x"' + dirAttr(ex.replace(/<[^>]+>/g, '')) + '>' + ex + '</p></article>';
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
