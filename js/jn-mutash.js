/* ==========================================================================
   jn-mutash.js — المتشابهات · جَنَّةُ القُرءَانِ
   --------------------------------------------------------------------------
   بيعرض الآيات المتشابهة (اللي بتتشابه في كلامها وبتلخبط الحافظ) جنب بعض،
   وبيضوّي الجزء المشترك بينهم عشان الفرق يبان.
   الفهرس بيتولّد من نص المصحف اللي على الموقع نفسه (tools/build-mutashabihat.py).
   مفيش تعديل على نص الآيات — العرض والقراءة بس.
   ========================================================================== */
(function () {
  'use strict';
  var EN = (document.documentElement.lang || 'ar').indexOf('en') === 0;
  function T(a, e) { return EN ? e : a; }
  function ar(n) { return String(n).replace(/[0-9]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'[+c]; }); }
  function num(n) { return EN ? String(n) : ar(n); }
  var PAGE = 20, all = [], shown = PAGE, filter = '';

  var HARAKAT = /[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g;
  function norm(w) {
    return w.replace(HARAKAT, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ئ/g, 'ي').replace(/ؤ/g, 'و')
      .replace(/ة/g, 'ه').replace(/ء/g, '').replace(/[^\u0621-\u064a]/g, '');
  }

  /* أطول تسلسل كلمات متتالي مشترك → [بداية في أ، بداية في ب، الطول] */
  function commonRun(A, B) {
    var best = [0, 0, 0], prev = [];
    for (var j = 0; j <= B.length; j++) prev[j] = 0;
    for (var i = 1; i <= A.length; i++) {
      var cur = [0];
      for (var k = 1; k <= B.length; k++) {
        if (A[i - 1] === B[k - 1]) {
          cur[k] = prev[k - 1] + 1;
          if (cur[k] > best[2]) best = [i - cur[k], k - cur[k], cur[k]];
        } else cur[k] = 0;
      }
      prev = cur;
    }
    return best;
  }

  function renderVerse(item, markRange, other) {
    var words = String(item.t).split(/\s+/);
    var n = words.map(norm);
    var run = other ? commonRun(n, other) : [0, 0, 0];
    var html = words.map(function (w, i) {
      var shared = other && i >= run[0] && i < run[0] + run[2];
      return (other && !shared) ? '<mark class="mt-diff">' + w + '</mark>' : w;
    }).join(' ');
    return '<div class="mt-v">' +
      '<a class="mt-ref" href="/quran/' + item.s + '.html#a' + item.a + '">' +
      T('سورة ', 'Surah ') + surahName(item.s) + ' · ' + T('الآية ', 'ayah ') + num(item.a) + '</a>' +
      '<p class="mt-t">' + html + '</p></div>';
  }

  function surahName(n) {
    try { if (window.WNM && window.WNM[n - 1]) return window.WNM[n - 1]; } catch (e) {}
    return num(n);
  }

  function draw() {
    var host = document.getElementById('mutp');
    if (!host) return;
    var list = all.filter(function (g) {
      return !filter || g.items.some(function (x) { return String(x.s) === filter; });
    });
    var slice = list.slice(0, shown);
    if (!slice.length) {
      host.innerHTML = '<p class="mt-note">' + T('مفيش مجموعات مطابقة للاختيار ده.', 'No groups for this selection.') + '</p>';
      return;
    }
    var out = ['<p class="mt-note">' + T('المجموعات: ' + num(list.length) + ' · الكلمات المختلفة بين الآيتين مضوّية بالذهبي.', 'Groups: ' + list.length + ' · the words that differ are highlighted.') + '</p>'];
    slice.forEach(function (g, idx) {
      var a = g.items[0], b = g.items[1];
      var nb = String(b.t).split(/\s+/).map(norm);
      var na = String(a.t).split(/\s+/).map(norm);
      out.push('<article class="mt-g">' +
        '<div class="mt-h"><span class="mt-score">' + T('تشابه ', 'match ') + num(Math.round(g.score * 100)) + '٪</span>' +
        '<span class="mt-len">' + T('مشترك ' + num(g.shared) + ' كلمة', num(g.shared) + ' shared words') + '</span></div>' +
        renderVerse(a, null, nb) + renderVerse(b, null, na) +
        '</article>');
    });
    if (list.length > shown) {
      out.push('<button type="button" class="mt-more" id="mtMore">' + T('اعرض ' + num(Math.min(PAGE, list.length - shown)) + ' كمان', 'Show more') + '</button>');
    }
    host.innerHTML = out.join('');
    var more = document.getElementById('mtMore');
    if (more) more.onclick = function () { shown += PAGE; draw(); };
  }

  function build() {
    var host = document.getElementById('mutp');
    if (!host) return;
    host.innerHTML = '<p class="mt-note">' + T('جارٍ تحميل فهرس المتشابهات…', 'Loading…') + '</p>';
    fetch('/data/mutashabihat.json?v=20270102a', { credentials: 'omit' })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) {
        all = (d && d.groups) || [];
        var sel = document.getElementById('mtSura');
        if (sel) {
          sel.innerHTML = '<option value="">' + T('كل السور', 'All surahs') + '</option>' +
            Array.from({ length: 114 }, function (_, i) {
              return '<option value="' + (i + 1) + '">' + num(i + 1) + ' · ' + surahName(i + 1) + '</option>';
            }).join('');
          sel.onchange = function () { filter = this.value; shown = PAGE; draw(); };
        }
        draw();
      })
      .catch(function () {
        host.innerHTML = '<p class="mt-note">' + T('تعذّر تحميل الفهرس — تأكد من الاتصال.', 'Could not load the index.') + '</p>';
      });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
