/* ==========================================================================
   word-highlight.js — تظليل الكلمة أثناء التلاوة · جَنَّة القُرءَان
   --------------------------------------------------------------------------
   بيشتغل مع مشغّل الآيات في /js/ayah-tools.js من غير ما يلمسه:
   بيسمع عنصر <audio> اللي المشغّل بيعمله، ويعرف منه القارئ والسورة والآية
   من مسار الملف نفسه (everyayah.com/data/<rec>/<sss><aaa>.mp3)، ويجيب توقيت
   الكلمات من /data/wordtime/<rec>/<surah>.json ويحرّك التظليل مع الصوت.

   النص ما بيتغيّرش خالص: بنلفّ كل كلمة في <span> بس، ونفس الحروف والمسافات
   وعلامات الوقف زي ما هي. لو التوقيت غير متاح لقارئ معيّن، بيسكت وخلاص
   والتظليل بيرجع لمستوى الآية زي الأول.

   مصدر التوقيت: github.com/muslimappuz/quran-word-timings — CC BY 4.0.
   ========================================================================== */
(function () {
  'use strict';

  var PAUSE = 'ۣۛۚۖۗۘۙ۠ۢۤۥۦ۪ۭۧۨ۫۬۞۩ٰ۟';
  var DATA = '/data/wordtime/';
  var cache = {};          // "rec/2" -> {a:{...}} | null
  var failed = {};         // rec -> true (مفيش بيانات ليه)
  var cur = null;          // {rec, s, n, events, spans, idx}
  var audio = null;
  var styleDone = false;

  function isPause(t) {
    for (var i = 0; i < t.length; i++) if (PAUSE.indexOf(t.charAt(i)) < 0) return false;
    return t.length > 0;
  }

  function injectStyle() {
    if (styleDone) return;
    styleDone = true;
    var st = document.createElement('style');
    st.id = 'jw-style';
    st.textContent =
      '.jw{transition:background-color .12s linear}' +
      '.jw.jw-on{background-color:#ffe6a3;box-shadow:inset 0 0 0 1px #e3b64d;border-radius:6px}' +
      'html[data-jn-dark="1"] p.a .jw.jw-on,html[data-jn-theme="dark"] p.a .jw.jw-on,body:not(.light) p.a .jw.jw-on{background-color:#e4c778!important;color:#1b1408!important;-webkit-text-fill-color:#1b1408!important;box-shadow:inset 0 0 0 1px #f0dca0;border-radius:6px}' +
      '@media(prefers-reduced-motion:reduce){.jw{transition:none}}';
    document.head.appendChild(st);
  }

  function srcInfo(src) {
    var m = /everyayah\.com\/data\/([^\/]+)\/(\d{3})(\d{3})\.mp3/.exec(src || '');
    if (!m) {
      var q = /api\.mp3quran\.net\/v4\/recitations\/([^\/]+)\/r1\/surahs\/(\d+)\/clip\?ayah=(\d+)/.exec(src || '');
      if (!q) return null;
      return { rec: 'mp3quran:' + q[1], s: parseInt(q[2], 10), n: parseInt(q[3], 10), remote: true };
    }
    return { rec: m[1], s: parseInt(m[2], 10), n: parseInt(m[3], 10) };
  }

  function ayahEl(n) {
    return document.getElementById('a' + n);
  }

  /* لفّ كلمات الآية في spans. بيرجّع مصفوفة الكلمات (بدون علامات الوقف). */
  function wrap(el) {
    if (!el) return null;
    if (el.__jw && el.__jwText !== el.textContent) { el.__jw = null; el.__jwText = null; }
    if (el.__jw) return el.__jw;
    var node = el.firstChild;
    if (!node || node.nodeType !== 3) return null;
    var text = node.nodeValue;
    var frag = document.createDocumentFragment();
    var parts = text.split(/(\s+)/);
    var words = [];
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      if (!p) continue;
      if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); continue; }
      var sp = document.createElement('span');
      sp.className = 'jw';
      sp.textContent = p;
      frag.appendChild(sp);
      if (!isPause(p)) words.push(sp);
    }
    el.replaceChild(frag, node);
    el.__jw = words;
    el.__jwText = el.textContent;
    return words;
  }

  function load(rec, s, cb) {
    if (rec.indexOf('mp3quran:') === 0) {
      var qk = 'q/' + rec + '/' + s;
      if (qk in cache) { cb(cache[qk]); return; }
      fetch('https://api.mp3quran.net/v4/recitations/' + rec.slice(9) + '/r1/surahs/' + s + '/word-timings', { credentials: 'omit' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) {
          var out = { a: {} };
          if (j && j.data && j.data.words && j.data.words.length) {
            var byA = {};
            j.data.words.forEach(function (w) {
              var n = w[0];
              if (!byA[n]) byA[n] = [];
              byA[n].push([w[1], w[2]]);
            });
            Object.keys(byA).forEach(function (n) {
              var list = byA[n].sort(function (x, y) { return x[0] - y[0]; });
              var base = list.length ? list[0][1] : 0;
              out.a[n] = list.map(function (x, i) { return [i, x[1] - base]; });
            });
          }
          cache[qk] = out;
          cb(out);
        })
        .catch(function () { cache[qk] = null; cb(null); });
      return;
    }
    var key = rec + '/' + s;
    if (key in cache) { cb(cache[key]); return; }
    if (failed[rec]) { cb(null); return; }
    var url = DATA + encodeURIComponent(rec) + '/' + s + '.json';
    fetch(url, { credentials: 'omit' }).then(function (r) {
      if (!r.ok) throw new Error('no data');
      return r.json();
    }).then(function (d) {
      cache[key] = d;
      cb(d);
    }).catch(function () {
      cache[key] = null;
      failed[rec] = true;
      cb(null);
    });
  }

  function clear() {
    if (!cur || !cur.spans) return;
    for (var i = 0; i < cur.spans.length; i++) cur.spans[i].classList.remove('jw-on');
    cur.idx = -1;
  }

  function paint(ms) {
    if (!cur || !cur.events || !cur.events.length) return;
    var ev = cur.events, lo = 0, hi = ev.length - 1, best = -1;
    while (lo <= hi) {
      var mid = (lo + hi) >> 1;
      if (ev[mid][1] <= ms) { best = mid; lo = mid + 1; } else { hi = mid - 1; }
    }
    var w = best >= 0 ? ev[best][0] : -1;
    if (w === cur.idx) return;
    if (cur.spans) {
      for (var i = 0; i < cur.spans.length; i++) cur.spans[i].classList.remove('jw-on');
      if (w >= 0 && cur.spans[w]) cur.spans[w].classList.add('jw-on');
    }
    cur.idx = w;
  }

  function start(info) {
    injectStyle();
    var el = info.remote ? (document.getElementById('atext') || ayahEl(info.n)) : ayahEl(info.n);
    var spans = wrap(el);
    cur = { rec: info.rec, s: info.s, n: info.n, events: null, spans: spans, idx: -1 };
    if (!spans) return;
    load(info.rec, info.s, function (d) {
      if (!cur || cur.n !== info.n || cur.s !== info.s) return;
      var list = d && d.a && d.a[String(info.n)];
      cur.events = list || null;
      if (cur.events) paint(audio.currentTime * 1000);
    });
  }

  var raf = 0;
  function tick() {
    raf = 0;
    if (audio && !audio.paused) {
      if (cur && cur.events) paint(audio.currentTime * 1000);
      raf = requestAnimationFrame(tick);
    }
  }
  function loop(on) {
    if (on) { if (!raf) raf = requestAnimationFrame(tick); }
    else if (raf) { cancelAnimationFrame(raf); raf = 0; }
  }

  function onPlay(e) {
    var t = e.target;
    if (!t || t.tagName !== 'AUDIO') return;
    var info = srcInfo(t.getAttribute('src') || t.currentSrc);
    if (!info) return;
    audio = t;
    if (cur && cur.rec === info.rec && cur.s === info.s && cur.n === info.n) { loop(true); return; }
    clear();
    start(info);
    loop(true);
  }

  function onTime() {
    if (!audio || !cur || !cur.events) return;
    paint(audio.currentTime * 1000);
  }

  function onStop() {
    /* التظليل بيفضل على آخر كلمة والصوت واقف؛ الحلقة بس بتقف */
    loop(false);
  }

  document.addEventListener('play', onPlay, true);
  document.addEventListener('timeupdate', onTime, true);
  document.addEventListener('seeking', onTime, true);
  document.addEventListener('ended', onStop, true);
  document.addEventListener('pause', onStop, true);

  /* للمراجعة والقياس */
  window.JW = {
    state: function () {
      if (!cur) return null;
      return { rec: cur.rec, surah: cur.s, ayah: cur.n, idx: cur.idx, words: cur.spans ? cur.spans.length : 0 };
    }
  };
})();
