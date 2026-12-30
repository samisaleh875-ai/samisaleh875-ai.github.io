/* جَنَّةُ القُرءَانِ — قسم القرّاء والتلاوات
   البيانات: /qurra/reciters.json (قائمة mp3quran الرسمية، كل تلاوة مفحوصة).
   التحميل: Cache API باسم jq-audio-v1 (الاسم محفوظ في قائمة sw.js فلا يُحذف). */
(function () {
  'use strict';

  var N = ["الفاتحة","البقرة","آل عمران","النساء","المائدة","الأنعام","الأعراف","الأنفال","التوبة","يونس","هود","يوسف","الرعد","إبراهيم","الحجر","النحل","الإسراء","الكهف","مريم","طه","الأنبياء","الحج","المؤمنون","النور","الفرقان","الشعراء","النمل","القصص","العنكبوت","الروم","لقمان","السجدة","الأحزاب","سبأ","فاطر","يس","الصافات","ص","الزمر","غافر","فصلت","الشورى","الزخرف","الدخان","الجاثية","الأحقاف","محمد","الفتح","الحجرات","ق","الذاريات","الطور","النجم","القمر","الرحمن","الواقعة","الحديد","المجادلة","الحشر","الممتحنة","الصف","الجمعة","المنافقون","التغابن","الطلاق","التحريم","الملك","القلم","الحاقة","المعارج","نوح","الجن","المزمل","المدثر","القيامة","الإنسان","المرسلات","النبأ","النازعات","عبس","التكوير","الانفطار","المطففين","الانشقاق","البروج","الطارق","الأعلى","الغاشية","الفجر","البلد","الشمس","الليل","الضحى","الشرح","التين","العلق","القدر","البينة","الزلزلة","العاديات","القارعة","التكاثر","العصر","الهمزة","الفيل","قريش","الماعون","الكوثر","الكافرون","النصر","المسد","الإخلاص","الفلق","الناس"];

  var CACHE = 'jq-audio-v1';
  var PAGE = 72;

  var $ = function (id) { return document.getElementById(id); };
  function ar(x) { return String(x); } /* أرقام لاتينية زي قاعدة الموقع */
  function pad3(n) { return ('00' + n).slice(-3); }
  function norm(s) {
    return String(s || '')
      .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/\s+/g, ' ').trim();
  }
  function pl(n) {
    if (n === 1) return 'قارئ واحد';
    if (n === 2) return 'قارئين';
    if (n >= 3 && n <= 10) return 'قرّاء';
    return 'قارئًا';
  }
  function mb(bytes) {
    if (!bytes) return '٠ ميجابايت';
    var m = bytes / 1048576;
    return ar(m >= 100 ? Math.round(m) : Math.round(m * 10) / 10) + ' ميجابايت';
  }

  var DATA = null, byId = {};
  var state = { q: '', letter: '', sort: 'alpha', rew: '', shown: PAGE };
  var cur = null;            /* {rec, til, surah} */
  var objUrl = null;
  var dl = {};               /* "recId:tilId:surah" -> bytes */
  var dlRunning = false;

  try { dl = JSON.parse(localStorage.getItem('jq_qurra_dl') || '{}') || {}; } catch (e) { dl = {}; }
  function saveDl() { try { localStorage.setItem('jq_qurra_dl', JSON.stringify(dl)); } catch (e) {} }
  function dlKey(rec, til, s) { return rec.i + ':' + til.i + ':' + s; }

  /* ---------- بيانات ---------- */
  function surahsOf(t) { return t.x ? t.x.split(',').map(Number) : null; }
  function hasSurah(t, s) {
    var l = surahsOf(t);
    return l ? l.indexOf(s) >= 0 : (s >= 1 && s <= 114);
  }
  function countOf(t) { return t.c; }
  function urlOf(t, s) { return t.s + pad3(s) + '.mp3'; }
  function splitName(t) {
    var p = String(t.n).split(' - ');
    return { rew: p[0] || t.n, type: p.slice(1).join(' - ') || '' };
  }
  function recRews(r) {
    var o = {}, a = [];
    for (var i = 0; i < r.t.length; i++) {
      var w = splitName(r.t[i]).rew;
      if (!o[w]) { o[w] = 1; a.push(w); }
    }
    return a;
  }

  /* ---------- أدوات الواجهة ---------- */
  function lettersBar() {
    var alpha = ['ا','ب','ت','ث','ج','ح','خ','د','ذ','ر','ز','س','ش','ص','ض','ط','ظ','ع','غ','ف','ق','ك','ل','م','ن','ه','و','ي'];
    var cnt = {};
    DATA.r.forEach(function (r) {
      var k = norm(r.n).charAt(0);
      if (/[ء-ي]/.test(k)) cnt[k] = (cnt[k] || 0) + 1;
    });
    var box = $('letters');
    box.innerHTML = '';
    var all = document.createElement('button');
    all.type = 'button'; all.className = 'chip'; all.textContent = 'الكل (' + ar(DATA.r.length) + ')';
    all.setAttribute('aria-pressed', 'true'); all.dataset.l = '';
    box.appendChild(all);
    alpha.forEach(function (ch) {
      if (!cnt[ch]) return;
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'chip'; b.dataset.l = ch;
      b.textContent = ch + ' (' + ar(cnt[ch]) + ')';
      b.setAttribute('aria-pressed', 'false');
      box.appendChild(b);
    });
    box.addEventListener('click', function (e) {
      var b = e.target.closest('.chip'); if (!b) return;
      state.letter = b.dataset.l || ''; state.shown = PAGE;
      [].forEach.call(box.children, function (c) { c.setAttribute('aria-pressed', String(c === b)); });
      render();
    });
  }

  function riwayaOptions() {
    var set = {}, list = [];
    DATA.r.forEach(function (r) {
      r.t.forEach(function (t) {
        var w = splitName(t).rew;
        if (!set[w]) { set[w] = 0; list.push(w); }
        set[w]++;
      });
    });
    list.sort(function (a, b) { return a.localeCompare(b, 'ar'); });
    var sel = $('rew');
    list.forEach(function (w) {
      var o = document.createElement('option');
      o.value = w; o.textContent = w + ' (' + ar(set[w]) + ')';
      sel.appendChild(o);
    });
  }

  function filtered() {
    var q = norm(state.q), out = [];
    DATA.r.forEach(function (r) {
      if (state.letter && norm(r.n).charAt(0) !== state.letter) return;
      if (q && norm(r.n).indexOf(q) < 0) return;
      if (state.rew) {
        var ok = false;
        for (var i = 0; i < r.t.length; i++) if (splitName(r.t[i]).rew === state.rew) { ok = true; break; }
        if (!ok) return;
      }
      out.push(r);
    });
    if (state.sort === 'alpha') out.sort(function (a, b) { return a.n.localeCompare(b.n, 'ar'); });
    else if (state.sort === 'surahs') {
      var mx = function (r) { var m = 0; r.t.forEach(function (t) { if (t.c > m) m = t.c; }); return m; };
      out.sort(function (a, b) { return mx(b) - mx(a) || a.n.localeCompare(b.n, 'ar'); });
    } else out.sort(function (a, b) { return String(b.d).localeCompare(String(a.d)); });
    return out;
  }

  function card(r) {
    var el = document.createElement('button');
    el.type = 'button'; el.className = 'rc'; el.dataset.id = r.i;
    var t0 = r.t[0], sp = splitName(t0);
    var nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = r.n;
    var mt = document.createElement('span'); mt.className = 'mt';
    mt.textContent = (r.t.length > 1 ? r.t.length + ' تلاوات · ' : '') + sp.rew + (sp.type ? ' · ' + sp.type : '') + ' · ' + ar(t0.c) + ' سورة';
    var go = document.createElement('span'); go.className = 'go'; go.textContent = 'السور والاستماع ←';
    el.appendChild(nm); el.appendChild(mt); el.appendChild(go);
    el.addEventListener('click', function () { openSheet(r); });
    return el;
  }

  function render() {
    var list = filtered(), grid = $('grid');
    grid.innerHTML = '';
    var slice = list.slice(0, state.shown);
    var frag = document.createDocumentFragment();
    slice.forEach(function (r) { frag.appendChild(card(r)); });
    grid.appendChild(frag);
    $('empty').hidden = list.length > 0;
    var more = $('more');
    more.hidden = list.length <= state.shown;
    more.textContent = 'اعرض المزيد (' + ar(Math.min(PAGE, list.length - state.shown)) + ' من ' + ar(list.length) + ')';
    $('count').innerHTML = 'يظهر <b>' + ar(slice.length) + '</b> من <b>' + ar(list.length) + '</b> ' + pl(list.length);
  }

  /* ---------- لوحة القارئ ---------- */
  function openSheet(r) {
    cur = { rec: r, til: r.t[0], surah: 0 };
    $('shName').textContent = r.n;
    var sel = $('shTil');
    sel.innerHTML = '';
    r.t.forEach(function (t, i) {
      var o = document.createElement('option');
      o.value = String(i); o.textContent = t.n + ' — ' + ar(t.c) + ' سورة';
      sel.appendChild(o);
    });
    sel.onchange = function () {
      cur.til = r.t[+sel.value]; cur.surah = 0;
      drawSurahs();
    };
    $('sheet').hidden = false;
    document.body.style.overflow = 'hidden';
    drawSurahs();
    $('shClose').focus();
    try { history.replaceState(null, '', '#r' + r.i); } catch (e) {}
  }
  function closeSheet() {
    $('sheet').hidden = true;
    document.body.style.overflow = '';
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  }
  function drawSurahs() {
    var r = cur.rec, t = cur.til, grid = $('shGrid');
    var sp = splitName(t);
    $('shMeta').textContent = sp.rew + (sp.type ? ' · ' + sp.type : '') + ' · ' + ar(t.c) + ' سورة كاملة';
    grid.innerHTML = '';
    var frag = document.createDocumentFragment();
    for (var s = 1; s <= 114; s++) {
      if (!hasSurah(t, s)) continue;
      var cell = document.createElement('div');
      cell.className = 'st'; cell.dataset.s = s;
      var pl = document.createElement('button');
      pl.type = 'button'; pl.className = 'pl';
      pl.innerHTML = '<span class="num">' + ar(s) + '</span><span class="tt">' + N[s - 1] + '</span>';
      pl.setAttribute('aria-label', 'استمع إلى سورة ' + N[s - 1]);
      pl.addEventListener('click', function (s2) { return function () { play(cur.rec, cur.til, s2); }; }(s));
      var dbtn = document.createElement('button');
      dbtn.type = 'button'; dbtn.className = 'dl'; dbtn.dataset.state = dl[dlKey(r, t, s)] ? 'done' : 'idle';
      dbtn.textContent = dl[dlKey(r, t, s)] ? '✓' : '⤓';
      dbtn.setAttribute('aria-label', 'حمّل سورة ' + N[s - 1]);
      dbtn.addEventListener('click', function (s2, b) {
        return function (ev) { ev.stopPropagation(); if (!b.dataset.busy) startDownload(cur.rec, cur.til, s2, b); };
      }(s, dbtn));
      var bar = document.createElement('span'); bar.className = 'bar';
      cell.appendChild(pl); cell.appendChild(dbtn); cell.appendChild(bar);
      frag.appendChild(cell);
    }
    grid.appendChild(frag);
    if (cur.surah) markTile(cur.surah);
    var n = Object.keys(dl).filter(function (k) { return k.indexOf(r.i + ':' + t.i + ':') === 0; }).length;
    $('shNote').textContent = n ? ('محمّل من هذه التلاوة: ' + ar(n) + ' سورة') : '';
    syncAllBtn();
  }
  function tile(s) { return $('shGrid').querySelector('.st[data-s="' + s + '"]'); }
  function markTile(s) {
    var all = $('shGrid').querySelectorAll('.st');
    [].forEach.call(all, function (c) { c.classList.toggle('on', +c.dataset.s === s); });
  }

  /* ---------- المشغّل ---------- */
  var audio = $('pAudio');
  function play(r, t, s) {
    cur = { rec: r, til: t, surah: s };
    var u = urlOf(t, s);
    $('pName').textContent = r.n;
    $('pSur').textContent = 'سورة ' + N[s - 1] + (splitName(t).type ? ' · ' + splitName(t).type : '');
    $('player').hidden = false;
    document.body.classList.add('playing');
    var nt0 = $('nowTile'); if (nt0) nt0.textContent = 'جارٍ العرض…';
    markTile(s);
    if ('mediaSession' in navigator) {
      try {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: 'سورة ' + N[s - 1], artist: r.n, album: splitName(t).rew + ' — جنة القرءان'
        });
      } catch (e) {}
    }
    var go = function (src) { audio.src = src; audio.play().catch(function () {}); };
    if (window.caches && caches.match) {
      caches.match(u).then(function (m) {
        if (!m) return go(u);
        return m.blob().then(function (b) {
          if (!b || !b.size) return go(u);
          if (objUrl) { try { URL.revokeObjectURL(objUrl); } catch (e) {} }
          objUrl = URL.createObjectURL(b); go(objUrl);
        });
      }).catch(function () { go(u); });
    } else go(u);
  }
  function step(d) {
    if (!cur) return;
    var l = surahsOf(cur.til) || Array.apply(null, { length: 114 }).map(function (_, i) { return i + 1; });
    var i = l.indexOf(cur.surah);
    var j = i + d;
    if (j < 0 || j >= l.length) return;
    play(cur.rec, cur.til, l[j]);
  }
  ($('pPrev')||{addEventListener:function(){}}).addEventListener('click', function () { step(-1); });
  ($('pNext')||{addEventListener:function(){}}).addEventListener('click', function () { step(1); });
  ($('pDl')||{addEventListener:function(){}}).addEventListener('click', function () {
    if (!cur || !cur.surah) return;
    var t = tile(cur.surah);
    startDownload(cur.rec, cur.til, cur.surah, t ? t.querySelector('.dl') : null);
  });
  if ('mediaSession' in navigator) {
    try {
      navigator.mediaSession.setActionHandler('previoustrack', function () { step(-1); });
      navigator.mediaSession.setActionHandler('nexttrack', function () { step(1); });
    } catch (e) {}
  }

  /* ---------- التحميل ---------- */
  function store(u, blob) {
    return caches.open(CACHE).then(function (c) {
      return c.put(u, new Response(blob, {
        headers: { 'Content-Type': 'audio/mpeg', 'Content-Length': String(blob.size) }
      }));
    });
  }
  function startDownload(r, t, s, btn) {
    if (!window.caches || !caches.open) { $('shNote').textContent = 'التحميل غير متاح في هذا المتصفح.'; return Promise.resolve(false); }
    var u = urlOf(t, s), key = dlKey(r, t, s);
    if (dl[key]) { $('shNote').textContent = 'سورة ' + N[s - 1] + ' محمّلة بالفعل على جهازك.'; return Promise.resolve(true); }
    if (btn) { btn.dataset.busy = '1'; btn.dataset.state = 'busy'; btn.textContent = '…'; }
    var cell = tile(s), bar = cell ? cell.querySelector('.bar') : null;
    var done = function () {
      if (btn) { delete btn.dataset.busy; btn.dataset.state = 'done'; btn.textContent = '✓'; }
      if (bar) bar.style.width = '0';
    };
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {}); } catch (e) {}
    return fetch(u, { mode: 'cors', credentials: 'omit' }).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      var total = +res.headers.get('content-length') || 0;
      if (!res.body || !res.body.getReader) return res.blob().then(function (b) { return b; });
      var reader = res.body.getReader(), chunks = [], got = 0;
      var pump = function () {
        return reader.read().then(function (r2) {
          if (r2.done) return new Blob(chunks, { type: 'audio/mpeg' });
          chunks.push(r2.value); got += r2.value.length;
          if (bar && total) bar.style.width = Math.min(100, Math.round(got * 100 / total)) + '%';
          if (btn) btn.textContent = total ? Math.round(got * 100 / total) + '٪' : '…';
          return pump();
        });
      };
      return pump();
    }).then(function (blob) {
      if (!blob || !blob.size) throw new Error('empty');
      return store(u, blob).then(function () {
        dl[key] = blob.size; saveDl(); done(); updateDl();
        if (!dlRunning) $('shNote').textContent = 'تم تحميل سورة ' + N[s - 1] + ' (' + mb(blob.size) + ').';
        syncAllBtn();
        return true;
      });
    }).catch(function () {
      if (btn) { delete btn.dataset.busy; btn.dataset.state = 'idle'; btn.textContent = '⤓'; }
      if (bar) bar.style.width = '0';
      if (!dlRunning) $('shNote').textContent = 'تعذّر التحميل الآن. تحقّق من الاتصال ثم أعد المحاولة.';
      return false;
    });
  }

  function syncAllBtn() {
    var b = $('shAll');
    if (!cur) return;
    b.disabled = dlRunning;
    b.textContent = dlRunning ? 'جارٍ التحميل…' : 'تحميل كل السور';
  }

  function downloadAll() {
    if (!cur || dlRunning) return;
    var r = cur.rec, t = cur.til;
    var list = surahsOf(t) || Array.apply(null, { length: 114 }).map(function (_, i) { return i + 1; });
    var todo = list.filter(function (s) { return !dl[dlKey(r, t, s)]; });
    if (!todo.length) { $('shNote').textContent = 'كل سور هذه التلاوة محمّلة على جهازك.'; return; }
    var msg = 'سيتم تحميل ' + ar(todo.length) + ' سورة كاملة إلى جهازك، وقد يبلغ الحجم مئات الميجابايت أو أكثر من جيجابايت. هل تريد المتابعة؟';
    if (!window.confirm(msg)) return;
    dlRunning = true; syncAllBtn();
    var i = 0, failed = 0;
    var worker = function () {
      if (i >= todo.length) return Promise.resolve();
      var s = todo[i++], n = i;
      $('shNote').textContent = 'جارٍ التحميل: ' + ar(n) + ' من ' + ar(todo.length) + ' — سورة ' + N[s - 1];
      var cell = tile(s), btn = cell ? cell.querySelector('.dl') : null;
      return startDownload(r, t, s, btn).then(function (ok) {
        if (!ok) failed++;
        return worker();
      });
    };
    var a = worker(), b = worker();
    Promise.all([a, b]).then(function () {
      dlRunning = false; syncAllBtn(); updateDl();
      $('shNote').textContent = failed
        ? ('تم التحميل، وتعذّرت ' + ar(failed) + ' سورة. أعد المحاولة لها.')
        : ('تم تحميل كل سور هذه التلاوة (' + ar(todo.length) + ' سورة).');
    });
  }
  ($('shAll')||{addEventListener:function(){}}).addEventListener('click', downloadAll);

  /* ---------- التنزيلات ---------- */
  function keysForRec() { return Object.keys(dl); }
  function updateDl() {
    var keys = keysForRec(), bytes = 0;
    keys.forEach(function (k) { bytes += dl[k] || 0; });
    $('sDl').textContent = ar(keys.length);
    $('dlsum').innerHTML = keys.length
      ? ('محمّل على هذا الجهاز: <b>' + ar(keys.length) + '</b> سورة · <b>' + mb(bytes) + '</b>')
      : 'لا توجد سور محمّلة بعد.';
    var ul = $('dllist');
    ul.innerHTML = '';
    if (!keys.length) { ul.hidden = true; return; }
    ul.hidden = false;
    var rows = keys.slice(-40).reverse();
    rows.forEach(function (k) {
      var p = k.split(':'), rec = byId[p[0]], til = null;
      if (rec) rec.t.forEach(function (t) { if (String(t.i) === p[1]) til = t; });
      var li = document.createElement('li');
      var nm = document.createElement('span');
      nm.textContent = (rec ? rec.n : 'قارئ') + ' — سورة ' + N[+p[2] - 1] + ' · ' + mb(dl[k]);
      var rm = document.createElement('button');
      rm.type = 'button'; rm.className = 'rm'; rm.textContent = 'حذف';
      rm.addEventListener('click', function () {
        if (!rec || !til) return;
        var u = urlOf(til, +p[2]);
        caches.open(CACHE).then(function (c) { return c.delete(u); }).then(function () {
          delete dl[k]; saveDl(); updateDl(); syncAllBtn();
          var cell = tile(+p[2]);
          if (cell) { var b = cell.querySelector('.dl'); if (b) { b.dataset.state = 'idle'; b.textContent = '⤓'; } }
        });
      });
      li.appendChild(nm); li.appendChild(rm);
      ul.appendChild(li);
    });
  }

  /* ---------- التهيئة ---------- */
  function boot() {
    fetch('reciters.json', { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (d) {
      DATA = d;
      DATA.r.forEach(function (r) { byId[r.i] = r; });
      var til = 0, surahs = 0;
      DATA.r.forEach(function (r) { r.t.forEach(function (t) { til++; surahs += t.c; }); });
      $('nRec').textContent = ar(DATA.r.length);
      $('nTil').textContent = ar(til);
      $('sRec').textContent = ar(DATA.r.length);
      $('sTil').textContent = ar(til);
      lettersBar();
      riwayaOptions();
      render();
      updateDl();
      var m = /^#r(\d+)/.exec(location.hash || '');
      if (m && byId[m[1]]) openSheet(byId[m[1]]);
      window.__qurraStats = { reciters: DATA.r.length, tilawat: til, tracks: surahs };
    }).catch(function (e) {
      var ce = $('count'); if (ce) ce.textContent = 'تعذّر تحميل قائمة القرّاء. أعد تحميل الصفحة.';
    });
  }

  var qt = null;
  ($('q')||{addEventListener:function(){}}).addEventListener('input', function (e) {
    var v = e.target.value;
    clearTimeout(qt);
    qt = setTimeout(function () { state.q = v; state.shown = PAGE; render(); }, 140);
  });
  ($('sort')||{addEventListener:function(){}}).addEventListener('change', function (e) { state.sort = e.target.value; state.shown = PAGE; render(); });
  ($('rew')||{addEventListener:function(){}}).addEventListener('change', function (e) { state.rew = e.target.value; state.shown = PAGE; render(); });
  ($('more')||{addEventListener:function(){}}).addEventListener('click', function () { state.shown += PAGE; render(); });
  ($('shClose')||{addEventListener:function(){}}).addEventListener('click', closeSheet);
  ($('sheet')||{addEventListener:function(){}}).addEventListener('click', function (e) { if (e.target === $('sheet')) closeSheet(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && $('sheet') && !$('sheet').hidden) closeSheet(); });
  if (audio) audio.addEventListener('ended', function () { step(1); });
  if (audio) audio.addEventListener('error', function () { var nt1 = $('nowTile'); if (nt1) nt1.textContent = 'لم تختر قارئًا بعد'; });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
