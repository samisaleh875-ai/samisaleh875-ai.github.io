/* ==========================================================================
   jn-wordtime.js — تظليل الكلمة التي تُتلى مع الصوت · جَنَّة القُرءَان
   --------------------------------------------------------------------------
   بيقرأ توقيتات الكلمات من /data/wordtime/<reciter>/<surah>.json، وبيلفّ كلمات
   الآية في <span> من غير ما يغيّر حرفًا واحدًا، وبيضيء الكلمة مع الصوت.

   الشكل المتوقع:  {"a": {"<ayah>": [[wordIndex, startMs, endMs], ...]}}
   wordIndex هنا هو ترتيب الكلمة في نص المصحف عندنا (علامات الوقف مش كلمات).

   لو مفيش توقيتات لقارئ معيّن: بيسكت وخلاص، وما بيحاولش يخمّن.
   ========================================================================== */
(function () {
  'use strict';
  if (window.JNW) return;

  var DATA = '/data/wordtime/';
  var PAUSE = 'ۣۛۚۖۗۘۙ۠ۢۤۥۦ۪ۭۧۨ۫۬۞۩ٰ۟';
  var cache = {}, missing = {}, styled = false;

  function isPause(t) {
    if (!t) return false;
    for (var i = 0; i < t.length; i++) if (PAUSE.indexOf(t.charAt(i)) < 0) return false;
    return true;
  }

  function style() {
    if (styled) return;
    styled = true;
    var st = document.createElement('style');
    st.id = 'jnw-style';
    st.textContent =
      '.jw{transition:background-color .12s linear}' +
      '.jw.jw-on{background-color:#ffe6a3;color:#12202e;box-shadow:inset 0 0 0 1px #e3b64d;border-radius:6px}' +
      '@media(prefers-reduced-motion:reduce){.jw{transition:none}}';
    document.head.appendChild(st);
  }

  function timings(rec, s) {
    var k = rec + '/' + s;
    if (cache[k]) return Promise.resolve(cache[k]);
    if (missing[k]) return Promise.resolve(null);
    return fetch(DATA + encodeURIComponent(rec) + '/' + s + '.json', { credentials: 'omit' })
      .then(function (r) { if (!r.ok) throw new Error('no timings'); return r.json(); })
      .then(function (d) { cache[k] = d; return d; })
      .catch(function () { missing[k] = 1; return null; });
  }

  /* يلفّ كلمات أول عقدة نصية في العنصر، ويرجّع مصفوفة الكلمات بترتيب نص المصحف */
  function wrap(el) {
    if (!el) return null;
    if (el.__jnwWords) return el.__jnwWords;
    var node = el.firstChild;
    if (!node || node.nodeType !== 3) return null;
    var text = node.nodeValue;
    var parts = text.split(/(\s+)/);
    var frag = document.createDocumentFragment();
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
    el.__jnwWords = words;
    return words;
  }

  function byStart(events) {
    return events.slice().sort(function (a, b) { return a[1] - b[1] || a[0] - b[0]; });
  }

  function pick(ev, ms) {
    var lo = 0, hi = ev.length - 1, best = -1;
    while (lo <= hi) {
      var mid = (lo + hi) >> 1;
      if (ev[mid][1] <= ms) { best = mid; lo = mid + 1; } else { hi = mid - 1; }
    }
    return best >= 0 ? ev[best][0] : -1;
  }

  /* يربط مشغّل صوت بعنصر آية، ويرجّع مقبضًا فيه stop() */
  function attach(audio, el, rec, s, n) {
    style();
    var spans = wrap(el);
    var st = { idx: -1, ev: null, raf: 0, dead: false };

    function set(w) {
      if (w === st.idx) return;
      st.idx = w;
      if (!spans) return;
      for (var i = 0; i < spans.length; i++) spans[i].classList.remove('jw-on');
      if (w >= 0 && spans[w]) spans[w].classList.add('jw-on');
    }
    function tick() {
      st.raf = 0;
      if (st.dead) return;
      if (audio.paused) return;
      if (st.ev) set(pick(st.ev, audio.currentTime * 1000));
      st.raf = requestAnimationFrame(tick);
    }
    function kick() { if (!st.raf && !st.dead && st.ev) st.raf = requestAnimationFrame(tick); }

    if (!spans) return { stop: function () {} };
    timings(rec, s).then(function (d) {
      if (st.dead || !d || !d.a) return;
      var list = d.a[String(n)];
      if (!list || !list.length) return;
      st.ev = byStart(list);
      set(pick(st.ev, audio.currentTime * 1000));
      kick();
    });
    audio.addEventListener('play', kick);
    audio.addEventListener('seeking', function () { if (st.ev) set(pick(st.ev, audio.currentTime * 1000)); });

    return {
      stop: function () {
        st.dead = true;
        if (st.raf) cancelAnimationFrame(st.raf);
        st.raf = 0;
        if (spans) for (var i = 0; i < spans.length; i++) spans[i].classList.remove('jw-on');
      },
      state: function () { return { words: spans ? spans.length : 0, idx: st.idx, events: st.ev ? st.ev.length : 0 }; }
    };
  }

  window.JNW = { timings: timings, wrap: wrap, attach: attach, isPause: isPause };
})();
