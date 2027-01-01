/* ==========================================================================
   jn-riwayat.js — مصاحف الروايات · جَنَّةُ القُرءَانِ
   --------------------------------------------------------------------------
   بيعرض نص المصحف برواية مختارة (حفص · ورش · قالون · شعبة · السوسي · الدوري ·
   البزي · قنبل · حفص نستعليق · حفص نصي · التجويد)، مع تبديل الرواية والسورة
   من نفس الصفحة، وروابط قابلة للمشاركة (?r=warsh&s=1).
   • نص حفص الموجود في /quran/ ما بيتغيّرش — دي أقسام مستقلة جانبه.
   • البيانات من «الموسوعة القرآنية — quranpedia.net» إصدار 2026-12-29.
   ========================================================================== */
(function () {
  'use strict';
  var EN = (document.documentElement.lang || 'ar').indexOf('en') === 0;
  function T(a, e) { return EN ? e : a; }
  function ar(n) { return String(n).replace(/[0-9]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'[+c]; }); }
  function num(n) { return EN ? String(n) : ar(n); }

  var IDX = null, CUR = null, curId = 'hafs', curS = 1, cache = {};

  function el(id) { return document.getElementById(id); }

  function loadIndex() {
    return fetch('/qiraat-data/index.json?v=20270102a', { credentials: 'omit' })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
  }
  function loadRiwaya(id) {
    if (cache[id]) return Promise.resolve(cache[id]);
    return fetch('/qiraat-data/' + id + '.json', { credentials: 'omit' })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) { cache[id] = d; return d; });
  }

  function paint() {
    var box = el('rwAyahs');
    if (!box || !CUR) return;
    var s = CUR.surahs[curS - 1];
    if (!s) { box.innerHTML = '<p class="rw-note">' + T('السورة غير موجودة في هذه الرواية.', 'Surah not in this riwaya.') + '</p>'; return; }
    var out = ['<h2 class="rw-sura">' + num(s.n) + ' · ' + s.name + '</h2>'];
    s.ayahs.forEach(function (a) {
      out.push('<p class="rw-a"><span class="rw-t">' + a.t + '</span> <span class="rw-n">۝' + num(a.n) + '</span>' +
        (a.p ? ' <span class="rw-p">' + T('ص ', 'p. ') + num(a.p) + '</span>' : '') + '</p>');
    });
    box.innerHTML = out.join('');
    var meta = el('rwMeta');
    if (meta) meta.textContent = T('الرواية: ' + CUR.name + ' · آيات السورة: ' + num(s.ayahs.length),
      CUR.name + ' · ayahs: ' + s.ayahs.length);
    var note = el('rwCount');
    if (note) note.textContent = T('إجمالي آيات المصحف في هذه الرواية: ' + num(CUR.total_ayahs || 0), 'Total: ' + (CUR.total_ayahs || 0));
  }

  function selectRiwaya(id, s) {
    curId = id; if (s) curS = s;
    var box = el('rwAyahs');
    if (box) box.innerHTML = '<p class="rw-note">' + T('جارٍ تحميل المصحف…', 'Loading…') + '</p>';
    loadRiwaya(id).then(function (d) {
      CUR = d;
      var sel = el('rwSura');
      if (sel && !sel.options.length) {
        sel.innerHTML = d.surahs.map(function (x) { return '<option value="' + x.n + '">' + num(x.n) + ' · ' + x.name + '</option>'; }).join('');
      }
      if (sel) sel.value = String(curS);
      paint();
      try { history.replaceState(null, '', '/riwayat/?r=' + id + '&s=' + curS); } catch (e) {}
    }).catch(function () {
      if (box) box.innerHTML = '<p class="rw-note">' + T('تعذّر تحميل بيانات الرواية — تأكد من الاتصال.', 'Could not load this riwaya.') + '</p>';
    });
  }

  function build() {
    var host = el('rwRoot');
    if (!host) return;
    var q = new URLSearchParams(location.search);
    curId = q.get('r') || 'hafs';
    curS = Math.min(114, Math.max(1, parseInt(q.get('s'), 10) || 1));

    loadIndex().then(function (j) {
      IDX = j;
      var opts = j.items.map(function (x) {
        return '<option value="' + x.id + '">' + x.name + ' — ' + num(x.total_ayahs) + ' ' + T('آية', 'ayahs') + '</option>';
      }).join('');
      host.innerHTML =
        '<div class="rw-pick">' +
        '<label>' + T('الرواية', 'Riwaya') + '<select id="rwSel">' + opts + '</select></label>' +
        '<label>' + T('السورة', 'Surah') + '<select id="rwSura"></select></label>' +
        '</div>' +
        '<p class="rw-meta" id="rwMeta"></p>' +
        '<div id="rwAyahs"></div>' +
        '<p class="rw-note" id="rwCount"></p>' +
        '<p class="rw-src">' + T('المصدر: ', 'Source: ') +
        '<a href="https://quranpedia.net" target="_blank" rel="noopener">الموسوعة القرآنية — quranpedia.net</a> · ' +
        T('إصدار ', 'version ') + '2026-12-29' + '</p>';
      var sel = el('rwSel');
      if (j.items.some(function (x) { return x.id === curId; })) sel.value = curId; else { curId = j.items[0].id; sel.value = curId; }
      sel.onchange = function () { selectRiwaya(this.value, curS); };
      el('rwSura').onchange = function () { curS = parseInt(this.value, 10) || 1; paint(); try { history.replaceState(null, '', '/riwayat/?r=' + curId + '&s=' + curS); } catch (e) {} };
      selectRiwaya(curId, curS);
    }).catch(function () {
      host.innerHTML = '<p class="rw-note">' + T('تعذّر تحميل فهرس الروايات.', 'Could not load the index.') + '</p>';
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
