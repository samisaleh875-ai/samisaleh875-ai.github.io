/* /i18n/jn-i18n.js — محرك لغات واحد لموقع جَنَّة (٢ يناير ٢٠٢٧)
   ------------------------------------------------------------------
   ده المحرك الوحيد بعد شيل /i18n/lang.js و/assets/i18n.js و/i18n.js.
   المبدأ:
     • ملف واحد لكل لغة: /i18n/ui.<code>.json، قائم بذاته (النص العربي + الترجمة)،
       فالمحرك بيطلب ملف اللغة النشطة وحدها. مفيش تحميل لكل اللغات لأي زائر.
     • المانيفست /i18n/lang-manifest.json هو مصدر الحقيقة: اللغات، اتجاهها، تغطيتها.
     • الاختيار بيتحفظ في localStorage['jannat.lang'] وبيفضل مع الزائر في كل صفحة.
     • الاتجاه (dir) بيتقرا من المانيفست: ur وfa وhe وps وug وku بترجع RTL من غير كود جديد.
     • القاعدة الذهبية: الجملة تترجم كلها أو تسيبها كلها. لو فضل حرف عربي بعد الاستبدال،
       النص الأصلي بيرجع زي ما هو — مفيش جملة مخلوطة عربي وإنجليزي.
     • مفيش ES6: مفيش let/const/=>/`، عشان كروم ١٠٩ على ويندوز ٧. */
(function () {
  'use strict';
  if (window.JN_I18N) { return; }

  var MANIFEST = '/i18n/lang-manifest.json';
  var PATHS = '/i18n/paths.json';
  var STORE = 'jannat.lang';

  var SKIP = 'script,style,noscript,textarea,code,pre,[data-no-i18n],.ayah,.tt,.qtext,.mushaf,.hadith-text,.tafsir-text,.quran-text';
  var ATTRS = ['title', 'aria-label', 'placeholder', 'alt'];
  var AR_LETTER = /[\u0621-\u064A\u0671-\u06D3\u06FA-\u06FF]/;
  var NUM_ONLY = /^[\u0660-\u0669\s:.,\u066B\u066C%+\-\u2013\u2014]*$/;

  var state = { lang: 'ar', dir: 'rtl', manifest: null, paths: null, map: null, pairs: null, mo: null };

  function get(url, cb) {
    var x = new XMLHttpRequest();
    x.open('GET', url, true);
    x.onreadystatechange = function () {
      if (x.readyState !== 4) { return; }
      if (x.status >= 200 && x.status < 300) {
        try { cb(null, JSON.parse(x.responseText)); } catch (e) { cb(e, null); }
      } else { cb(new Error('HTTP ' + x.status), null); }
    };
    x.onerror = function () { cb(new Error('net'), null); };
    x.send(null);
  }

  function readStore() { try { return localStorage.getItem(STORE); } catch (e) { return null; } }
  function writeStore(v) { try { localStorage.setItem(STORE, v); } catch (e) {} }

  function qsLang() {
    var m = /[?&]lang=([a-zA-Z-]{2,5})/.exec(location.search);
    return m ? m[1].toLowerCase().slice(0, 2) : '';
  }
  function pathLang() {
    var m = /^\/([a-z]{2})(\/|$)/.exec(location.pathname);
    return m ? m[1] : '';
  }
  function langInfo(code) {
    var L = (state.manifest && state.manifest.languages) || [];
    for (var i = 0; i < L.length; i++) { if (L[i].code === code) { return L[i]; } }
    return null;
  }
  function isRTL(code) {
    var R = (state.manifest && state.manifest.rtl) || ['ar', 'fa', 'ur', 'he'];
    for (var i = 0; i < R.length; i++) { if (R[i] === code) { return true; } }
    return false;
  }
  function resolve() {
    var q = qsLang();
    if (q && langInfo(q)) { writeStore(q); return q; }
    /* صفحة ثابتة بلغة معروفة (/fr/ · /en/): لغتها هي لغتها، مش لغة محفوظة قديمة */
    var p = pathLang();
    if (p && langInfo(p) && (!state.paths || hasStatic(p))) { return p; }
    var s = readStore();
    if (s && langInfo(s)) { return s; }
    if (p && langInfo(p)) { return p; }
    return 'ar';
  }

  function clusterFor(path) {
    if (!state.paths || !state.paths.map || !state.paths.clusters) { return null; }
    var i = state.paths.map[path];
    if (i === undefined || i === null) { return null; }
    return state.paths.clusters[i] || null;
  }

  function hasStatic(code) {
    var cl = clusterFor(norm(location.pathname));
    return !!(cl && cl[code]);
  }

  /* ---------- الترجمة ---------- */
  function toLatin(s) {
    return s.replace(/[\u0660-\u0669]/g, function (d) {
      return String(d.charCodeAt(0) - 0x0660);
    }).replace(/\u066B/g, '.').replace(/\u066C/g, ',');
  }

  function buildPairs(doc) {
    var map = {}, pairs = [], k, pair, a, t;
    if (!doc || !doc.strings) { return { map: map, pairs: pairs }; }
    for (k in doc.strings) {
      if (!Object.prototype.hasOwnProperty.call(doc.strings, k)) { continue; }
      pair = doc.strings[k];
      if (!pair || pair.length !== 2) { continue; }
      a = String(pair[0]).replace(/^\s+|\s+$/g, '');
      t = String(pair[1]).replace(/^\s+|\s+$/g, '');
      if (!a || !t || a === t) { continue; }
      if (!AR_LETTER.test(a)) { continue; }
      map[a] = t;
      pairs.push([a, t]);
    }
    /* الأطول الأول: «مواقيت الصلاة والتقويم» قبل «مواقيت الصلاة» */
    pairs.sort(function (x, y) { return y[0].length - x[0].length; });
    return { map: map, pairs: pairs };
  }

  function applyText(text) {
    var i, p, out = text, left = text;
    if (state.map[text]) { return state.map[text]; }
    if (!AR_LETTER.test(text)) { return text; }
    for (i = 0; i < state.pairs.length; i++) {
      p = state.pairs[i];
      if (out.indexOf(p[0]) > -1) {
        out = out.split(p[0]).join(p[1]);
        left = left.split(p[0]).join(' ');
      }
    }
    /* لو فضل عربي مش معروف: سيب الجملة كلها عربي، أحسن من نص مخلوط */
    if (AR_LETTER.test(left)) { return text; }
    return out;
  }

  function translate(root) {
    if (!state.pairs || !state.pairs.length || !root || !root.nodeType) { return; }
    var latin = state.dir === 'ltr';
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null, false);
    var n, v, t, nv, p;
    while ((n = w.nextNode())) {
      v = n.nodeValue;
      if (!v) { continue; }
      p = n.parentNode;
      if (!p || p.nodeType !== 1) { continue; }
      if (p.closest && p.closest(SKIP)) { continue; }
      t = v.replace(/^\s+|\s+$/g, '');
      if (!t) { continue; }
      nv = applyText(t);
      if (nv !== t) {
        n.nodeValue = v.replace(t, nv);
        continue;
      }
      if (latin && /[\u0660-\u0669]/.test(t) && (NUM_ONLY.test(t) || !AR_LETTER.test(t))) {
        n.nodeValue = toLatin(v);
      }
    }
    translateAttrs(root);
  }

  function translateAttrs(root) {
    var i, j, at, list, cur, nv;
    if (!root.querySelectorAll) { return; }
    for (i = 0; i < ATTRS.length; i++) {
      at = ATTRS[i];
      list = root.querySelectorAll('[' + at + ']');
      for (j = 0; j < list.length; j++) {
        cur = list[j].getAttribute(at);
        if (!cur || !AR_LETTER.test(cur)) { continue; }
        nv = applyText(cur.replace(/^\s+|\s+$/g, ''));
        if (nv && nv !== cur) { list[j].setAttribute(at, nv); }
      }
    }
  }

  /* الصفحات بتبني محتواها بالجافاسكربت بعد التحميل (الساعة، العداد، البطاقات) */
  var pending = null;
  function schedule() {
    if (pending) { return; }
    pending = setTimeout(function () {
      pending = null;
      translate(document.body || document.documentElement);
    }, 90);
  }
  function observe() {
    if (!window.MutationObserver || state.mo) { return; }
    try {
      state.mo = new MutationObserver(schedule);
      state.mo.observe(document.body, { childList: true, subtree: true, characterData: true });
    } catch (e) {}
  }

  /* ---------- لوحة اللغات ---------- */
  var CSS = ''
    + '.jn-lg-scrim{position:fixed;left:0;top:0;right:0;bottom:0;background:rgba(3,8,18,.62);z-index:2147482900;display:none}'
    + '.jn-lg-scrim.on{display:block}'
    + '.jn-lg{position:fixed;z-index:2147482901;left:50%;top:50%;transform:translate(-50%,-50%);'
    + 'width:92vw;max-width:560px;max-height:82vh;overflow:auto;-webkit-overflow-scrolling:touch;'
    + 'background:#0b1c2c;color:#f2e6c8;border:1px solid rgba(201,162,78,.55);border-radius:18px;'
    + 'box-shadow:0 18px 50px rgba(0,0,0,.55);padding:14px 14px 16px;'
    + 'font-family:"Jannat Text","Segoe UI",Tahoma,Arial,sans-serif;display:none}'
    + '.jn-lg.on{display:block}'
    + '.jn-lg-hd{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 0 4px}'
    + '.jn-lg-hd h2{margin:0;font-size:19px;color:#e9c46f;font-weight:700}'
    + '.jn-lg-x{width:38px;height:38px;border-radius:999px;border:1px solid rgba(201,162,78,.5);'
    + 'background:transparent;color:#e9c46f;font-size:20px;line-height:1;cursor:pointer}'
    + '.jn-lg-sub{margin:0 0 12px;font-size:13px;color:#a9b8c6}'
    + '.jn-lg-list{display:grid;grid-template-columns:1fr;gap:7px}'
    + '@media(min-width:520px){.jn-lg-list{grid-template-columns:1fr 1fr}}'
    + '.jn-lg-b{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:46px;'
    + 'padding:8px 12px;border-radius:12px;border:1px solid rgba(201,162,78,.28);background:rgba(233,196,111,.05);'
    + 'color:#f2e6c8;font:inherit;font-size:15px;cursor:pointer;text-align:start;width:100%}'
    + '.jn-lg-b:hover,.jn-lg-b:focus{border-color:rgba(201,162,78,.85);background:rgba(233,196,111,.12);outline:0}'
    + '.jn-lg-b[aria-current="true"]{border-color:#e9c46f;background:rgba(233,196,111,.18)}'
    + '.jn-lg-n{font-weight:700;font-family:"Segoe UI","Nirmala UI","Nyala","Khmer UI","Leelawadee UI","Noto Sans Bengali","Noto Sans Devanagari","Noto Sans Tamil","Noto Sans Telugu","Noto Sans Kannada","Noto Sans Malayalam","Noto Sans Sinhala","Noto Sans Khmer","Noto Sans Georgian","Noto Sans Ethiopic","Noto Sans Thai","Malgun Gothic","Apple SD Gothic Neo","Microsoft Yi Baiti","Ebrima",Tahoma,sans-serif}'
    + '.jn-lg-a{font-size:12px;color:#a9b8c6;margin-inline-start:6px}'
    + '.jn-lg-ok{color:#e9c46f;font-size:14px;width:14px;text-align:center}'
    + '.jn-lg-in{display:block;text-align:start}';

  function style() {
    if (document.getElementById('jn-lg-css')) { return; }
    var s = document.createElement('style');
    s.id = 'jn-lg-css';
    s.appendChild(document.createTextNode(CSS));
    (document.head || document.documentElement).appendChild(s);
  }

  var panelEl = null, scrimEl = null, labTitle = null, labSub = null, labClose = null;

  function label(key, fallback) {
    if (state.map && state.map[fallback]) { return state.map[fallback]; }
    return fallback;
  }

  function refreshLabels() {
    if (!labTitle) { return; }
    labTitle.nodeValue = label('lang.title', 'اللغة');
    labSub.nodeValue = label('lang.sub', 'اختر لغة الموقع. اختيارك يفضل معاك في كل الصفحات.');
    labClose.setAttribute('aria-label', label('lang.close', 'إغلاق'));
  }

  function buildPanel() {
    /* jn-lang-panel-survive: بعض الصفحات بتعيد بناء body فبتشيل اللوحة */
    if (panelEl && (document.body || document.documentElement).contains(panelEl)) { return; }
    if (panelEl) { panelEl = null; scrimEl = null; labTitle = null; labSub = null; labClose = null; }
    style();
    scrimEl = document.createElement('div');
    scrimEl.className = 'jn-lg-scrim';

    panelEl = document.createElement('div');
    panelEl.className = 'jn-lg';
    panelEl.id = 'jnLangPanel';
    panelEl.setAttribute('role', 'dialog');
    panelEl.setAttribute('aria-modal', 'true');
    panelEl.setAttribute('aria-labelledby', 'jn-lg-title');

    var hd = document.createElement('div');
    hd.className = 'jn-lg-hd';
    var h = document.createElement('h2');
    h.id = 'jn-lg-title';
    labTitle = document.createTextNode(label('lang.title', 'اللغة'));
    h.appendChild(labTitle);
    labClose = document.createElement('button');
    labClose.type = 'button';
    labClose.className = 'jn-lg-x';
    labClose.setAttribute('aria-label', label('lang.close', 'إغلاق'));
    labClose.appendChild(document.createTextNode('\u00D7'));
    labClose.onclick = function () { closePanel(); };
    hd.appendChild(h);
    hd.appendChild(labClose);

    var sub = document.createElement('p');
    sub.className = 'jn-lg-sub';
    labSub = document.createTextNode(label('lang.sub', 'اختر لغة الموقع. اختيارك يفضل معاك في كل الصفحات.'));
    sub.appendChild(labSub);

    var list = document.createElement('div');
    list.className = 'jn-lg-list';
    var L = (state.manifest && state.manifest.languages) || [];
    for (var i = 0; i < L.length; i++) {
      var it = L[i];
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'jn-lg-b';
      b.setAttribute('data-lang', it.code);
      b.setAttribute('lang', it.code);
      b.setAttribute('dir', it.dir || 'ltr');
      if (it.code === state.lang) { b.setAttribute('aria-current', 'true'); }
      var wrap = document.createElement('span');
      wrap.className = 'jn-lg-in';
      var n1 = document.createElement('span');
      n1.className = 'jn-lg-n';
      n1.setAttribute('dir', it.dir || 'ltr');
      n1.appendChild(document.createTextNode(it.native));
      var n2 = document.createElement('span');
      n2.className = 'jn-lg-a';
      n2.setAttribute('dir', 'rtl');
      n2.appendChild(document.createTextNode(it.ar));
      wrap.appendChild(n1);
      wrap.appendChild(n2);
      var ok = document.createElement('span');
      ok.className = 'jn-lg-ok';
      ok.appendChild(document.createTextNode(it.code === state.lang ? '\u2713' : ''));
      b.appendChild(wrap);
      b.appendChild(ok);
      b.onclick = (function (code) {
        return function () { setLang(code); };
      }(it.code));
      list.appendChild(b);
    }

    panelEl.appendChild(hd);
    panelEl.appendChild(sub);
    panelEl.appendChild(list);
    (document.body || document.documentElement).appendChild(scrimEl);
    (document.body || document.documentElement).appendChild(panelEl);
    scrimEl.onclick = function () { closePanel(); };
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' || e.keyCode === 27) { closePanel(); }
    }, false);
  }

  function openPanel() {
    if (!panelEl) { return; }
    var _host = document.body || document.documentElement;
    if (!_host.contains(panelEl)) {
      if (scrimEl) { try { _host.appendChild(scrimEl); } catch (e) { } }
      try { _host.appendChild(panelEl); } catch (e) { }
    }
    refreshLabels();
    scrimEl.className = 'jn-lg-scrim on';
    panelEl.className = 'jn-lg on';
    var cur = panelEl.querySelector('.jn-lg-b[aria-current="true"]');
    if (cur && cur.focus) { try { cur.focus(); } catch (e) {} }
  }

  function closePanel() {
    if (!panelEl) { return; }
    scrimEl.className = 'jn-lg-scrim';
    panelEl.className = 'jn-lg';
  }

  function loadPaths(cb) {
    if (state.paths) { if (cb) { cb(); } return; }
    get(PATHS, function (e, p) {
      if (!e && p) { state.paths = p; }
      if (cb) { cb(); }
    });
  }

  function panel() {
    window.__jnWantPanel = 0;
    loadPaths();
    function go() { buildPanel(); openPanel(); }
    if (state.manifest) { go(); return; }
    get(MANIFEST, function (err, m) {
      if (err || !m) { return; }
      state.manifest = m;
      go();
    });
  }

  function norm(p) {
    var q = p.replace(/index\.html$/, '');
    if (q.charAt(0) !== '/') { q = '/' + q; }
    return q;
  }

  function setLang(code) {
    writeStore(code);
    loadPaths(function () {
      var p = norm(location.pathname);
      var target = null;
      var cl = clusterFor(p);
      if (cl && cl[code]) { target = cl[code]; }
      if (target && target !== location.pathname) { location.href = target; return; }
      location.reload();
    });
  }

  function norm(p) {
    var q = p.replace(/index\.html$/, '');
    if (q.charAt(0) !== '/') { q = '/' + q; }
    return q;
  }

  /* jn-lang-samepage: التبديل على نفس الصفحة عبر clusterFor (قيم map أرقام clusters) */
  function setLang(code) {
    writeStore(code);
    if (!state.paths) { location.reload(); return; }
    var p = norm(location.pathname);
    var target = null;
    var cl = clusterFor(p);
    if (cl && cl[code]) { target = cl[code]; }
    if (target && target !== location.pathname) { location.href = target; return; }
    location.reload();
  }

  /* ---------- التشغيل ---------- */
  /* لغة الواجهة ≠ لغة الصفحة: الصفحة العربية تفضل lang="ar" وdir="rtl" في الـHTML،
     والمحرك بيعلّم لغة الواجهة في data-jn-lang بس. كده إعلان الصفحة لمحركات البحث
     بيفضل صحيح، والزائر بيشوف واجهة بلغته. */
  function setDocLang(lang) {
    var info = langInfo(lang);
    state.lang = lang;
    state.dir = (info && info.dir) || (isRTL(lang) ? 'rtl' : 'ltr');
    document.documentElement.setAttribute('data-jn-lang', lang);
  }

  function applyLang(lang) {
    setDocLang(lang);
    var info = langInfo(lang);
    if (!info || !info.file) {
      if (window.__jnWantPanel) { panel(); }
      return;
    }
    get('/i18n/' + info.file, function (err, doc) {
      if (err || !doc) { return; }
      var built = buildPairs(doc);
      state.map = built.map;
      state.pairs = built.pairs;
      translate(document.body || document.documentElement);
      observe();
      setTimeout(coverageNotice, 1200);
      refreshLabels();
      if (window.__jnWantPanel) { panel(); }
      try {
        var ev = document.createEvent('Event');
        ev.initEvent('jn:lang', true, true);
        document.dispatchEvent(ev);
      } catch (e) {}
    });
  }

  /* نسبة النص اللي فضل عربي بعد الترجمة: لو أكتر من ٤٠٪، الصفحة مش مترجمة
     بالكامل ⇒ لافتة صغيرة بلغة الزائر (بند «الترجمة غير مكتملة»). */
  function coverageNotice() {
    if (state.lang === 'ar' || !state.map) { return; }
    var root = document.body;
    if (!root) { return; }
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null, false);
    var n, p, t, ar = 0, all = 0;
    while ((n = w.nextNode())) {
      p = n.parentNode;
      if (!p || p.nodeType !== 1) { continue; }
      if (p.closest && p.closest(SKIP)) { continue; }
      if (p.closest && p.closest('#jn-partial')) { continue; }
      t = n.nodeValue.replace(/^\s+|\s+$/g, '');
      if (t.length < 2) { continue; }
      all++;
      if (AR_LETTER.test(t)) { ar++; }
    }
    if (!all || ar / all < 0.4) { return; }
    if (document.getElementById('jn-partial')) { return; }
    var d = document.createElement('div');
    d.id = 'jn-partial';
    d.setAttribute('role', 'note');
    d.setAttribute('style', 'max-width:900px;margin:10px auto;padding:9px 14px;border:1px solid rgba(201,162,78,.55);'
      + 'border-radius:12px;background:rgba(233,196,111,.12);color:#e9c46f;font:14px/1.7 Tahoma,Arial,sans-serif;text-align:center');
    d.appendChild(document.createTextNode(state.map['هذه الصفحة مترجمة جزئيًا. النصوص العربية أصلية كما هي.']
      || 'This page is only partly translated. Arabic text is shown as originally written.'));
    var host = document.querySelector('header, .hdr, .jn-bar, main, body');
    if (host && host.parentNode) { host.parentNode.insertBefore(d, host.nextSibling); }
    else { root.insertBefore(d, root.firstChild); }
  }

  function start() {
    if (state.manifest) { return; }
    get(MANIFEST, function (err, m) {
      if (err || !m) { return; }
      state.manifest = m;
      applyLang(resolve());
      if (window.__jnWantPanel) { panel(); }
    });
  }

  window.JN_I18N = {
    start: start,
    panel: panel,
    close: closePanel,
    setLang: setLang,
    lang: function () { return state.lang; },
    dir: function () { return state.dir; },
    manifest: function () { return state.manifest; },
    apply: function (root) { translate(root || document.body); }
  };
}());
