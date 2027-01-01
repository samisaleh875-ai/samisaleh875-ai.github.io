/* ============================================================
   جَنَّة القرءان — البحث في آيات القرآن
   فهرس FlexSearch مبني وقت البناء (assets/data/search) ويُحمَّل عند أول بحث.
   كل شيء محلي: لا CDN ولا طلب خارجي. النتائج: السورة + رقم الآية + النص.
   ============================================================ */
(function () {
  'use strict';

  /* يُعلِم app.js أن البحث صار هنا (وإلا تسجّل الصفحة الرئيسية بحثًا ثانيًا) */
  window.JN_QURAN_SEARCH = true;

  var ROOT = window.JN_ROOT || '';
  var $ = function (s) { return document.querySelector(s); };
  var NORM = window.JN_NORM || function (s) { return String(s || ''); };

  var box = $('#jnSearch');
  var input = $('#jnSearchInput');
  var results = $('#jnSearchResults');
  var statusEl = $('#jnSearchStatus');
  var openBtn = $('#jnSearchBtn');
  var closeBtn = $('#jnSearchClose');
  var heroInput = $('#jnHeroSearch');
  if (!box || !input || !results) return;

  var INDEX_URL = ROOT + 'assets/data/search-index.json';
  var SURAHS_URL = ROOT + 'assets/data/surahs.json';
  var VENDOR = ROOT + 'assets/js/vendor/flexsearch.bundle.min.js';

  var state = {
    ready: false,
    loading: null,
    groups: [],
    offsets: [],
    names: [],
    total: 0,
    textCache: {},
    lastFocus: null,
    seq: 0
  };

  function fetchJSON(url) {
    return fetch(url, { credentials: 'same-origin' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.onload = function () { resolve(); };
      s.onerror = function () { reject(new Error('script')); };
      document.head.appendChild(s);
    });
  }

  function prepare() {
    if (state.ready) return Promise.resolve();
    if (state.loading) return state.loading;
    state.loading = Promise.all([loadScript(VENDOR), fetchJSON(SURAHS_URL)])
      .then(function (res) {
        var meta = res[1] || [];
        var acc = 0;
        state.names = meta.map(function (s) {
          state.offsets.push(acc);
          acc += s.ayahs;
          return s;
        });
        state.total = acc;
        return fetchJSON(INDEX_URL);
      })
      .then(function (manifest) {
        return Promise.all((manifest.groups || []).map(function (g) {
          return Promise.all(g.files.map(function (f) {
            return fetchJSON(ROOT + 'assets/data/search/' + f.file);
          })).then(function (parts) {
            var idx = new window.FlexSearch.Index({
              tokenize: 'strict',
              resolution: 1,
              cache: false,
              encode: function (str) { return str.split(/\s+/).filter(Boolean); }
            });
            g.files.forEach(function (f, i) { idx.import(f.key, parts[i]); });
            return { kind: g.kind === 'name' ? 'name' : 'ayah', index: idx };
          });
        })).then(function (indexes) {
          state.groups = indexes;
          state.ready = true;
        });
      });
    return state.loading;
  }

  /* معرّف الآية → {chapter, verse} من عدد آيات كل سورة */
  function refOf(id) {
    var lo = 0, hi = state.offsets.length - 1;
    while (lo < hi) {
      var mid = (lo + hi + 1) >> 1;
      if (state.offsets[mid] < id) lo = mid; else hi = mid - 1;
    }
    return { chapter: lo + 1, verse: id - state.offsets[lo] };
  }

  function surahOf(n) {
    return state.names[n - 1] || { n: n, name: 'سورة ' + n, ayahs: 0 };
  }

  function arNum(n) {
    try { return new Intl.NumberFormat('ar-EG', { useGrouping: false }).format(n); }
    catch (e) { return String(n); }
  }

  /* كلمة واحدة: اتحاد صيغها. أكثر من كلمة: تقاطع بين الكلمات (كل الكلمات معًا) */
  function hitsFor(term, kind) {
    var out = new Set();
    state.groups.forEach(function (g) {
      if (g.kind !== kind) return;
      var hits = g.index.search(term, { limit: 2000 });
      for (var i = 0; i < hits.length; i++) out.add(Number(hits[i]));
    });
    return out;
  }

  function termHits(term) {
    var variants = NORM.queryVariants ? NORM.queryVariants(term) : [NORM(term)];
    var ayat = new Set(), names = new Set();
    variants.forEach(function (v) {
      if (!v) return;
      hitsFor(v, 'ayah').forEach(function (id) { ayat.add(id); });
      hitsFor(v, 'name').forEach(function (id) { names.add(id); });
    });
    return { ayat: ayat, names: names };
  }

  function searchAll(q) {
    var tokens = NORM(q).split(' ').filter(Boolean);
    if (tokens.length <= 1) {
      var one = termHits(q);
      return { ayat: Array.from(one.ayat), names: Array.from(one.names) };
    }
    var ayat = null, names = null;
    tokens.forEach(function (t) {
      var r = termHits(t);
      ayat = ayat ? new Set([...ayat].filter(function (id) { return r.ayat.has(id); })) : r.ayat;
      names = names ? new Set([...names].filter(function (id) { return r.names.has(id); })) : r.names;
    });
    return { ayat: Array.from(ayat || []), names: Array.from(names || []) };
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  /* ---------------- الطبقة الثانية: بحث يتحمّل غلطات الكتابة ---------------- */
  function loadFuzzy() {
    if (state.fuse) return Promise.resolve();
    if (state.fuseLoading) return state.fuseLoading;
    state.fuseLoading = Promise.all([
      loadScript(ROOT + 'assets/js/vendor/fuse.min.js'),
      fetchJSON(ROOT + 'assets/data/search/vocab.json')
    ]).then(function (res) {
      state.fuse = new window.Fuse(res[1].tokens || [], {
        threshold: 0.3,
        ignoreLocation: true,
        minMatchCharLength: 3,
        includeScore: true,
        shouldSort: true
      });
    });
    return state.fuseLoading;
  }

  /* تصحيح كل كلمة إلى أقرب كلمة موجودة فعلًا في المصحف — ثم بحث حرفي عليها،
     فلا ترجع النتيجة إلا آية تحتوي الكلمة المصحَّحة نفسها. */
  function correctTokens(tokens) {
    var out = [], map = [];
    tokens.forEach(function (t) {
      var best = null;
      if (t.length >= 3) {
        var hits = state.fuse.search(t);
        for (var i = 0; i < hits.length; i++) {
          if (hits[i].score <= 0.3) { best = hits[i].item; break; }
        }
      }
      if (best && best !== t) { map.push([t, best]); out.push(best); }
      else out.push(t);
    });
    return { tokens: out, map: map };
  }

  function show(found, note) {
    var surahHits = found.names.sort(function (a, b) { return a - b; });
    var ayahHits = found.ayat.sort(function (a, b) { return a - b; });
    if (statusEl) {
      statusEl.textContent = (note ? note + ' · ' : '') + arNum(ayahHits.length) + ' آية' +
        (surahHits.length ? ' · ' + arNum(surahHits.length) + ' سورة' : '');
    }

    var frag = document.createDocumentFragment();
    surahHits.slice(0, 6).forEach(function (id) {
      var s = surahOf(id);
      var a = el('a', 'jn-res');
      a.href = ROOT + 'surah/' + s.n + '.html';
      a.appendChild(el('span', 'jn-res-t', s.name));
      a.appendChild(el('span', 'jn-res-tag', 'سورة'));
      a.addEventListener('click', close);
      frag.appendChild(a);
    });

    var rows = [];
    ayahHits.slice(0, 20).forEach(function (id) {
      var ref = refOf(id);
      var s = surahOf(ref.chapter);
      var a = el('a', 'jn-res jn-res--ayah');
      a.href = ROOT + 'surah/' + ref.chapter + '.html#a' + ref.verse;
      var body = el('span', 'jn-res-t');
      body.appendChild(el('b', 'jn-res-ref', s.name + ' · الآية ' + arNum(ref.verse)));
      var txt = el('span', 'jn-res-txt');
      txt.textContent = '…';
      body.appendChild(txt);
      a.appendChild(body);
      a.appendChild(el('span', 'jn-res-tag', 'آية'));
      a.addEventListener('click', close);
      frag.appendChild(a);
      rows.push({ chapter: ref.chapter, verse: ref.verse, node: txt });
    });
    results.appendChild(frag);

    /* نص الآية يُقرأ من ملف سورتها — لا نحمّل المصحف كله في البحث */
    var chapters = [];
    rows.forEach(function (r) {
      if (chapters.indexOf(r.chapter) < 0) chapters.push(r.chapter);
    });
    chapters.slice(0, 5).forEach(function (ch) {
      var key = String(ch);
      var p = state.textCache[key] || (state.textCache[key] = fetchJSON(ROOT + 'assets/data/surah/' + ch + '.json'));
      p.then(function (data) {
        var map = {};
        (data.ayahs || []).forEach(function (a) { map[a.n] = a.text; });
        rows.forEach(function (r) {
          if (r.chapter === ch && map[r.verse]) r.node.textContent = map[r.verse];
        });
      }).catch(function () {});
    });
  }

  function render(q) {
    var seq = ++state.seq;
    results.innerHTML = '';
    var nq = (q || '').trim();
    if (nq.length < 2) {
      if (statusEl) statusEl.textContent = 'اكتب حرفين على الأقل للبحث في الآيات.';
      return;
    }
    if (statusEl) statusEl.textContent = 'جارٍ البحث…';

    prepare().then(function () {
      if (seq !== state.seq) return;
      var found = searchAll(nq);
      if (found.ayat.length || found.names.length) { show(found, ''); return; }

      /* لا نتيجة حرفية → طبقة Fuse: صحّح الكلمة ثم ابحث حرفيًا من جديد */
      if (statusEl) statusEl.textContent = 'لا نتائج حرفية — بحث تقريبي…';
      return loadFuzzy().then(function () {
        if (seq !== state.seq) return;
        var tokens = NORM(nq).split(' ').filter(Boolean);
        var fix = correctTokens(tokens);
        if (!fix.map.length) { if (statusEl) statusEl.textContent = 'لا نتائج مطابقة.'; return; }
        var again = searchAll(fix.tokens.join(' '));
        if (!again.ayat.length && !again.names.length) {
          if (statusEl) statusEl.textContent = 'لا نتائج مطابقة.';
          return;
        }
        var note = 'بحث تقريبي: ' + fix.map.map(function (pair) {
          return '«' + pair[0] + '» ← «' + pair[1] + '»';
        }).join(' · ');
        show(again, note);
      });
    }).catch(function () {
      if (statusEl) statusEl.textContent = 'تعذّر تحميل فهرس البحث. أعد تحميل الصفحة.';
    });
  }

  var timer = null;
  function onInput() {
    clearTimeout(timer);
    var v = input.value;
    timer = setTimeout(function () { render(v); }, 120);
  }

  function open() {
    state.lastFocus = document.activeElement;
    box.hidden = false;
    box.classList.add('is-open');
    input.value = '';
    if (statusEl) statusEl.textContent = '';
    results.innerHTML = '';
    input.focus();
    prepare().catch(function () {});
  }

  function close() {
    box.hidden = true;
    box.classList.remove('is-open');
    if (state.lastFocus && state.lastFocus.focus) state.lastFocus.focus();
  }

  if (openBtn) openBtn.addEventListener('click', open);
  if (closeBtn) closeBtn.addEventListener('click', close);
  if (heroInput) heroInput.addEventListener('focus', function () { heroInput.blur(); open(); });
  input.addEventListener('input', onInput);
  box.addEventListener('click', function (e) { if (e.target === box) close(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !box.hidden) close();
    if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) {
      e.preventDefault();
      if (box.hidden) open(); else close();
    }
  });
})();
