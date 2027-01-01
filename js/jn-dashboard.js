/* ==========================================================================
   jn-dashboard.js — لوحة الزائر · جَنَّةُ القُرءَانِ
   --------------------------------------------------------------------------
   بتجمع اللي محفوظ على جهاز الزائر في مكان واحد:
   آخر سورة قرأها · المفضلة والملاحظات · تقدّم الورد اليومي · تقدّم الحفظ ·
   إعدادات المظهر · وبيان كل مفتاح محفوظ وحجمه.
   وكمان: تصدير نسخة احتياطية (JSON) · استيرادها · مسح المحفوظ.
   كل الحاجة محليّة ١٠٠٪ — مفيش أي طلب شبكة.
   ========================================================================== */
(function () {
  'use strict';
  var EN = (document.documentElement.lang || 'ar').indexOf('en') === 0;
  function T(a, e) { return EN ? e : a; }
  function ar(n) { return String(n).replace(/[0-9]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'[+c]; }); }
  function num(n) { return EN ? String(n) : ar(n); }

  function get(k, d) {
    try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); }
    catch (e) { try { return localStorage.getItem(k); } catch (e2) { return d; } }
  }
  function raw(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

  /* المفاتيح المعروفة: الاسم الظاهر + شرح للزائر */
  var KNOWN = [
    ['sami.lastSura', 'آخر سورة وقفت عندها'],
    ['jn.last', 'آخر موضع قراءة'],
    ['jq_ayah_favs', 'الآيات المحفوظة'],
    ['jq_ayah_notes', 'ملاحظاتك على الآيات'],
    ['jn.favs', 'المفضلة (آيات وأقسام)'],
    ['jq.wirds.v1', 'الورد اليومي وتقدّمه'],
    ['jn_hifz_v1', 'خطة الحفظ وتقدّمه'],
    ['jn.theme', 'الوضع الليلي أو النهاري'],
    ['jn.font', 'الخط المختار'],
    ['jn.fs', 'حجم الخط'],
    ['jannat.lang', 'اللغة المختارة'],
    ['jq_reciter', 'القارئ المختار'],
    ['jq_senior', 'وضع كبار السن']
  ];

  function surahName(n) {
    n = parseInt(n, 10);
    if (!(n >= 1 && n <= 114)) return '';
    try {
      if (window.WNM && window.WNM[n - 1]) return window.WNM[n - 1];
    } catch (e) {}
    return T('سورة رقم ' + num(n), 'Surah ' + n);
  }

  function stat(label, value, sub, href) {
    var h = href ? '<a class="dstat" href="' + href + '">' : '<div class="dstat">';
    var e = href ? '</a>' : '</div>';
    return h + '<span class="dstat-l">' + label + '</span><b class="dstat-v">' + value + '</b>' +
      (sub ? '<span class="dstat-s">' + sub + '</span>' : '') + e;
  }

  function bar(pct, label) {
    return '<div class="dbar"><div class="dbar-f" style="width:' + Math.max(0, Math.min(100, pct)) + '%"></div></div>' +
      (label ? '<div class="dbar-l">' + label + '</div>' : '');
  }

  function bytes(n) {
    if (n < 1024) return num(n) + ' ' + T('بايت', 'B');
    return num((n / 1024).toFixed(1)) + ' ' + T('ك.ب', 'KB');
  }

  function render() {
    var host = document.getElementById('dashp');
    if (!host) return;
    var out = [];

    /* ---- آخر قراءة ---- */
    var last = get('sami.lastSura', null);
    var lastN = parseInt(last && last.n != null ? last.n : last, 10);
    out.push('<section class="dsec"><h2 class="dsec-h">' + T('آخر قراءة', 'Last read') + '</h2><div class="dgrid">');
    if (lastN >= 1 && lastN <= 114) {
      out.push(stat(T('السورة', 'Surah'), surahName(lastN), '', '/quran/' + lastN + '.html'));
    } else {
      out.push(stat(T('السورة', 'Surah'), T('لم تبدأ بعد', 'Not started'), T('افتح المصحف ليُحفظ موضعك', 'Open the mushaf'), '/quran/'));
    }
    var pos = get('jn.last', null);
    var posTxt = '';
    try {
      if (pos && typeof pos === 'object') {
        posTxt = pos.s ? surahName(pos.s) + (pos.a ? ' · ' + T('آية ', 'ayah ') + num(pos.a) : '') : '';
      }
    } catch (e) {}
    if (posTxt) out.push(stat(T('الموضع', 'Position'), posTxt));
    out.push('</div></section>');

    /* ---- المفضلة والملاحظات ---- */
    var ay = get('jq_ayah_favs', []); var notes = get('jq_ayah_notes', []);
    var favs = get('jn.favs', []);
    var ayN = Array.isArray(ay) ? ay.length : 0;
    var noteN = Array.isArray(notes) ? notes.length : 0;
    var favN = Array.isArray(favs) ? favs.length : (favs && typeof favs === 'object' ? Object.keys(favs).length : 0);
    out.push('<section class="dsec"><h2 class="dsec-h">' + T('المفضلة والملاحظات', 'Favourites and notes') + '</h2><div class="dgrid">');
    out.push(stat(T('آيات محفوظة', 'Saved ayahs'), num(ayN), '', '/favorites/'));
    out.push(stat(T('ملاحظات', 'Notes'), num(noteN), '', '/favorites/'));
    out.push(stat(T('محفوظات أخرى', 'Other saves'), num(favN), '', '/favorites/'));
    out.push('</div></section>');

    /* ---- الورد اليومي ---- */
    var w = get('jq.wirds.v1', null);
    var done = 0, total = 7, best = 0;
    try {
      if (w && w.items) {
        Object.keys(w.items).forEach(function (k) {
          total = Math.max(total, Object.keys(w.items).length);
          if (w.items[k].done) done++;
          if ((w.items[k].streak || 0) > best) best = w.items[k].streak || 0;
        });
      }
    } catch (e) {}
    out.push('<section class="dsec"><h2 class="dsec-h">' + T('الورد اليومي', 'Daily portion') + '</h2>');
    out.push('<div class="dgrid">' + stat(T('أوراد النهاردة', 'Done today'), num(done) + ' من ' + num(total), best ? T('أطول سلسلة: ' + num(best) + ' يوم', 'Best streak: ' + best) : '', '/wird/') + '</div>');
    out.push(bar(total ? done / total * 100 : 0));
    out.push('</section>');

    /* ---- الحفظ ---- */
    var hz = get('jn_hifz_v1', null);
    var hzCount = 0, hzStreak = 0;
    try {
      if (hz && typeof hz === 'object') {
        if (Array.isArray(hz.mem)) hzCount = hz.mem.length;
        else if (hz.mem && typeof hz.mem === 'object') hzCount = Object.keys(hz.mem).filter(function (k) { return hz.mem[k]; }).length;
        /* السلسلة محفوظة في stats.days (زي hifz/store.js) — مش في hz.streak */
        var days = (hz.stats && hz.stats.days) || [];
        if (days.length) {
          var d0 = new Date(), n0 = 0;
          function dk(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
          for (var i0 = 0; i0 < 400; i0++) {
            if (days.indexOf(dk(d0)) >= 0) { n0++; } else if (i0 > 0) { break; }
            d0 = new Date(d0.getTime() - 864e5);
          }
          hzStreak = n0;
        }
      }
    } catch (e) {}
    out.push('<section class="dsec"><h2 class="dsec-h">' + T('الحفظ', 'Memorisation') + '</h2><div class="dgrid">');
    out.push(stat(T('سور محفوظة', 'Surahs memorised'), hzCount ? num(hzCount) : T('لم يبدأ', 'Not started'), hzStreak ? T('سلسلة ' + num(hzStreak) + ' يوم', 'streak ' + hzStreak) : '', '/hifz/'));
    out.push(stat(T('الاختبار', 'Quiz'), T('افتح', 'Open'), '', '/hifz/quiz.html'));
    out.push('</div></section>');

    /* ---- المظهر ---- */
    var th = raw('jn.theme') || 'dark';
    var font = raw('jn.font') || T('الافتراضي', 'default');
    var fs = raw('jn.fs') || '100';
    var lang = raw('jannat.lang') || 'ar';
    out.push('<section class="dsec"><h2 class="dsec-h">' + T('المظهر', 'Appearance') + '</h2><div class="dgrid">');
    out.push(stat(T('الوضع', 'Mode'), th === 'light' ? T('نهاري', 'Day') : T('ليلي', 'Night')));
    out.push(stat(T('الخط', 'Font'), String(font).replace(/"/g, '')));
    out.push(stat(T('حجم الخط', 'Text size'), num(parseInt(fs, 10) || 100) + '٪'));
    out.push(stat(T('اللغة', 'Language'), lang === 'ar' ? 'العربية' : String(lang).toUpperCase()));
    out.push('</div><p class="dnote">' + T('تغيير الألوان والخطوط والوضع من أيقونات الهيدر في أي صفحة، وبيتحفظ تلقائيًا هنا.', 'Colours, fonts and day/night are changed from the header icons on any page and saved here automatically.') + '</p></section>');

    /* ---- بيان ما يُحفظ محليًا ---- */
    var rows = [], totalBytes = 0;
    KNOWN.forEach(function (k) {
      var v = raw(k[0]);
      if (v == null) return;
      var sz = 0;
      try { sz = new Blob([v]).size; } catch (e) { sz = v.length; }
      totalBytes += sz;
      rows.push('<tr><td><code>' + k[0] + '</code></td><td>' + k[1] + '</td><td>' + bytes(sz) + '</td></tr>');
    });
    out.push('<section class="dsec"><h2 class="dsec-h">' + T('ما يُحفظ على جهازك', 'What is stored on this device') + '</h2>');
    if (rows.length) {
      out.push('<table class="dtable"><thead><tr><th>' + T('المفتاح', 'Key') + '</th><th>' + T('المعنى', 'Meaning') + '</th><th>' + T('الحجم', 'Size') + '</th></tr></thead><tbody>' +
        rows.join('') + '</tbody></table><p class="dnote">' + T('الإجمالي ' + bytes(totalBytes) + ' · كلها على جهازك وحده، ولا تُرسل إلى أي خادم، وتمسحها في أي وقت.', 'Total ' + bytes(totalBytes) + ' — stored on this device only, never sent anywhere, and you can erase it any time.') + '</p>');
    } else {
      out.push('<p class="dnote">' + T('مفيش حاجة محفوظة لسه.', 'Nothing stored yet.') + '</p>');
    }
    out.push('</section>');

    /* ---- نسخة احتياطية ---- */
    out.push('<section class="dsec"><h2 class="dsec-h">' + T('نسخة احتياطية', 'Backup') + '</h2>' +
      '<p class="dnote">' + T('صدّر كل المحفوظ في ملف واحد، وانقله لجهاز تاني بالاستيراد.', 'Export everything into one file and import it on another device.') + '</p>' +
      '<div class="dbtns"><button type="button" class="dbtn" id="dExp">' + T('تصدير', 'Export') + '</button>' +
      '<label class="dbtn dbtn-file">' + T('استيراد', 'Import') + '<input type="file" id="dImp" accept="application/json,.json"></label>' +
      '<button type="button" class="dbtn dbtn-danger" id="dClr">' + T('مسح المحفوظ', 'Erase stored data') + '</button></div>' +
      '<p class="dnote" id="dMsg" role="status" aria-live="polite"></p></section>');

    host.innerHTML = out.join('');
    bind();
  }

  function bind() {
    var msg = document.getElementById('dMsg');
    function say(t) { if (msg) { msg.textContent = t; clearTimeout(say._t); say._t = setTimeout(function () { msg.textContent = ''; }, 4000); } }

    var exp = document.getElementById('dExp');
    if (exp) exp.onclick = function () {
      var data = {};
      KNOWN.forEach(function (k) { var v = raw(k[0]); if (v != null) data[k[0]] = v; });
      var blob = new Blob([JSON.stringify({ app: 'jannat', v: 1, at: new Date().toISOString(), data: data }, null, 1)], { type: 'application/json' });
      var u = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = u; a.download = 'jannat-backup-' + new Date().toISOString().slice(0, 10) + '.json';
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(u); if (a.parentNode) a.parentNode.removeChild(a); }, 1200);
      say(T('اتصدّر الملف — احفظه في مكان آمن', 'Backup file exported'));
    };

    var imp = document.getElementById('dImp');
    if (imp) imp.onchange = function () {
      var f = this.files && this.files[0];
      if (!f) return;
      var r = new FileReader();
      r.onload = function () {
        try {
          var j = JSON.parse(String(r.result));
          var d = j && j.data ? j.data : j;
          var n = 0;
          Object.keys(d || {}).forEach(function (k) {
            if (KNOWN.some(function (x) { return x[0] === k; })) { localStorage.setItem(k, String(d[k])); n++; }
          });
          say(T('اتستورد ' + num(n) + ' مفتاح — الصفحة هتتحدّث', 'Imported ' + n + ' keys'));
          setTimeout(function () { location.reload(); }, 900);
        } catch (e) { say(T('الملف مش مقروء', 'File could not be read')); }
      };
      r.readAsText(f);
    };

    var clr = document.getElementById('dClr');
    if (clr) clr.onclick = function () {
      if (!confirm(T('هتمسح كل المحفوظ على الجهاز (المفضلة والورد والحفظ والإعدادات). متأكد؟', 'This erases all locally stored data. Continue?'))) return;
      KNOWN.forEach(function (k) { try { localStorage.removeItem(k[0]); } catch (e) {} });
      say(T('اتمسح — الصفحة هتتحدّث', 'Erased'));
      setTimeout(function () { location.reload(); }, 800);
    };
  }

  function boot() {
    if (document.getElementById('dashp')) render();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
