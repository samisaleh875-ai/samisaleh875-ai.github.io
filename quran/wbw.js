/* ==========================================================================
   wbw.js — كلمة بكلمة لقارئ المصحف · جَنَّةُ القُرءَان
   يعمل في /quran/read.html فقط. لا يغيّر نص المصحف: يقسّم الآية إلى كلمات
   كما هي مكتوبة في الصفحة (نفس الحروف ونفس المسافات) ويضع لكل كلمة معناها
   من ملفات /quran/wbw/sN.json عند الطلب (سورة واحدة فقط في كل مرة).
   ========================================================================== */
(function () {
  'use strict';

  var box = document.getElementById('mushaf');
  var btn = document.getElementById('wbw-btn');
  if (!box || !btn) { return; }

  var KEY = 'jn_wbw_on';
  var AR = /[\u0621-\u064A\u0671-\u06D3\u06FA-\u06FF]/;
  var SIDE_MIN = 860;          // من هذا العرض تظهر اللوحة على جنب الكلمة
  var on = false;
  try { on = localStorage.getItem(KEY) === '1'; } catch (e) {}

  var data = null;
  var dataS = 0;
  var loading = null;
  var sheet = null;
  var card = null;
  var activeEl = null;

  function curSurah() {
    var m = location.search.match(/[?&]s=(\d+)/);
    return m ? parseInt(m[1], 10) : 1;
  }

  function surahName() {
    var h = document.querySelector('.rd-h');
    if (h) {
      var t = h.textContent.replace(/^\s*سورة\s*/, '').replace(/\s+$/, '');
      if (t) { return t; }
    }
    var sel = document.getElementById('s-pick');
    if (sel && sel.options.length) {
      var o = sel.options[sel.selectedIndex];
      if (o) { return o.textContent.replace(/^\s*\d+\s*—\s*/, ''); }
    }
    return '';
  }

  function ar(n) {
    var d = '٠١٢٣٤٥٦٧٨٩';
    return String(n).replace(/\d/g, function (c) { return d.charAt(+c); });
  }

  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) { e.className = cls; }
    if (txt != null) { e.textContent = txt; }
    return e;
  }

  /* ---------- لوحة المعنى ---------- */
  function buildSheet() {
    sheet = el('div', 'jnw-sheet');
    sheet.setAttribute('hidden', '');
    card = el('div', 'jnw-card');
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-modal', 'true');
    card.setAttribute('aria-label', 'معنى الكلمة');

    var x = el('button', 'jnw-x', '×');
    x.type = 'button';
    x.setAttribute('aria-label', 'إغلاق');

    card.appendChild(x);
    card.appendChild(el('div', 'jnw-word'));
    card.appendChild(el('div', 'jnw-ref'));
    card.appendChild(el('div', 'jnw-en'));
    card.appendChild(el('div', 'jnw-root'));
    card.appendChild(el('div', 'jnw-ar'));
    card.appendChild(el('div', 'jnw-taf'));
    sheet.appendChild(card);
    document.body.appendChild(sheet);

    x.addEventListener('click', close);
    sheet.addEventListener('click', function (e) {
      if (e.target === sheet) { close(); }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { close(); }
    });
    window.addEventListener('resize', function () {
      if (sheet && !sheet.hasAttribute('hidden') && activeEl) { place(activeEl); }
    });
  }

  function close() {
    if (!sheet) { return; }
    sheet.setAttribute('hidden', '');
    if (activeEl) { activeEl.className = 'jnw'; activeEl = null; }
  }

  function part(root, label, text, cls) {
    var wrap = el('div', cls || 'jnw-part');
    wrap.appendChild(el('div', 'jnw-lab', label));
    wrap.appendChild(el('div', 'jnw-val', text));
    return wrap;
  }

  function openWord(span, ayah, idx) {
    if (!sheet) { buildSheet(); }
    var row = null, phrases = [];
    if (data && data.s === curSurah() && data.v && data.v[ayah]) {
      row = data.v[ayah][idx] || null;
      var g = data.g && data.g[ayah];
      if (g) {
        for (var i = 0; i < g.length; i++) {
          if (idx >= g[i][0] && idx <= g[i][1]) { phrases.push(g[i]); }
        }
      }
    }
    var q = card.querySelector('.jnw-word');
    q.textContent = span.textContent;

    var ref = card.querySelector('.jnw-ref');
    var nm = surahName();
    ref.textContent = (nm ? 'سورة ' + nm + ' · ' : '') + 'الآية ' + ar(ayah) +
      ' · الكلمة ' + ar(idx + 1);

    var en = card.querySelector('.jnw-en');
    en.textContent = '';
    if (row && row[1]) {
      en.appendChild(el('div', 'jnw-lab', 'الترجمة الإنجليزية'));
      var t = el('div', 'jnw-val jnw-en-txt', row[1]);
      t.dir = 'ltr';
      en.appendChild(t);
    }

    var rt = card.querySelector('.jnw-root');
    rt.textContent = '';
    if (row && row[0]) {
      rt.appendChild(el('span', 'jnw-chip', 'الجذر: ' + row[0]));
    }

    var arb = card.querySelector('.jnw-ar');
    arb.textContent = '';
    var arTxt = row && row[2] ? row[2] : '';
    if (arTxt) {
      arb.appendChild(part(null, 'المعنى — غريب القرآن', arTxt, 'jnw-part'));
    }
    for (var k = 0; k < phrases.length; k++) {
      if (phrases[k][3] === arTxt) { continue; }
      arb.appendChild(part(null, 'المعنى — في قوله «' + phrases[k][2] + '»', phrases[k][3], 'jnw-part'));
    }

    var taf = card.querySelector('.jnw-taf');
    taf.textContent = '';
    var tx = data && data.t && data.t[ayah] ? data.t[ayah] : '';
    if (tx) {
      taf.appendChild(part(null, 'تفسير الآية — الميسر', tx, 'jnw-part jnw-taf-in'));
    }

    if (activeEl) { activeEl.className = 'jnw'; }
    activeEl = span;
    span.className = 'jnw jnw-on';
    try { span.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) {}
    sheet.removeAttribute('hidden');
    card.className = 'jnw-card';
    place(span);
  }

  function place(span) {
    var r = span.getBoundingClientRect();
    var vw = window.innerWidth, vh = window.innerHeight;
    card.style.left = '';
    card.style.right = '';
    card.style.top = '';
    card.style.bottom = '';
    card.style.width = '';
    if (vw >= SIDE_MIN) {
      card.className = 'jnw-card jnw-card-side';
      var w = Math.min(400, Math.round(vw * 0.36));
      card.style.width = w + 'px';
      var h = card.offsetHeight;
      var left = r.left + (r.width / 2) - (w / 2);
      if (left < 12) { left = 12; }
      if (left + w > vw - 12) { left = vw - w - 12; }
      /* اللوحة تحت الكلمة لو الكلمة في أعلى الشاشة، وفوقها لو في أسفلها:
         كده سطر الآية اللي فيها الكلمة يفضل ظاهر دايمًا */
      var top;
      if (r.top < vh * 0.45) {
        top = r.bottom + 14;
        if (top + h > vh - 12) { top = Math.max(12, r.top - h - 14); }
      } else {
        top = r.top - h - 14;
        if (top < 12) { top = Math.min(vh - h - 12, r.bottom + 14); }
      }
      if (top < 12) { top = 12; }
      if (top + h > vh - 12) { top = vh - h - 12; }
      card.style.left = Math.round(left) + 'px';
      card.style.top = Math.round(top) + 'px';
    } else {
      card.className = 'jnw-card';
    }
  }

  /* ---------- تقسيم الآية إلى كلمات ---------- */
  function wrapAyah(node) {
    if (node.getAttribute('data-wbw') === '1') { return; }
    var ayah = 0;
    var num = node.querySelector('.num');
    if (num) { ayah = parseInt(num.textContent, 10) || 0; }
    var txt = '';
    var n = node.firstChild;
    while (n) {
      if (n.nodeType === 3) {
        txt += n.nodeValue;
      } else if (n.nodeType === 1 && n !== num) {
        txt += n.textContent;
      }
      n = n.nextSibling;
    }
    if (!txt) { return; }
    var parts = txt.match(/\S+|\s+/g) || [];
    while (node.firstChild) { node.removeChild(node.firstChild); }
    if (num) { node.appendChild(num); }
    var idx = -1;
    var frag = document.createDocumentFragment();
    for (var i = 0; i < parts.length; i++) {
      var w = parts[i];
      if (!/\S/.test(w)) {
        frag.appendChild(document.createTextNode(w));
        continue;
      }
      var isWord = AR.test(w);
      if (isWord) { idx++; }
      var sp = el('span', 'jnw', w);
      if (isWord) {
        sp.setAttribute('data-a', ayah);
        sp.setAttribute('data-i', idx);
        sp.setAttribute('role', 'button');
        sp.setAttribute('tabindex', '0');
      } else {
        sp.className = 'jnw jnw-mark';
      }
      frag.appendChild(sp);
    }
    node.appendChild(frag);
    node.setAttribute('data-wbw', '1');
  }

  function wrapAll() {
    var nodes = box.querySelectorAll('.ayah');
    for (var i = 0; i < nodes.length; i++) { wrapAyah(nodes[i]); }
  }

  function unwrapAll() {
    var nodes = box.querySelectorAll('.ayah[data-wbw="1"]');
    for (var i = 0; i < nodes.length; i++) {
      var node = nodes[i];
      var num = node.querySelector('.num');
      var txt = '';
      var n = node.firstChild;
      while (n) {
        if (n.nodeType === 3) { txt += n.nodeValue; }
        else if (n.nodeType === 1 && n !== num) { txt += n.textContent; }
        n = n.nextSibling;
      }
      while (node.firstChild) { node.removeChild(node.firstChild); }
      if (num) { node.appendChild(num); }
      node.appendChild(document.createTextNode(txt));
      node.removeAttribute('data-wbw');
    }
    close();
  }

  /* ---------- تحميل بيانات السورة ---------- */
  function load(s) {
    if (data && dataS === s) { return Promise.resolve(data); }
    if (loading && dataS === s) { return loading; }
    dataS = s;
    data = null;
    loading = fetch('/quran/wbw/s' + s + '.json', { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { if (dataS === s) { data = j; } return data; })
      .catch(function () { return null; });
    return loading;
  }

  function apply() {
    if (!on) { return; }
    var s = curSurah();
    load(s).then(function () { if (on) { wrapAll(); } });
  }

  /* ---------- التشغيل ---------- */
  function setBtn() {
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.className = on ? 'rd-wbw rd-wbw-on' : 'rd-wbw';
    btn.textContent = on ? 'كلمة بكلمة ✓' : 'كلمة بكلمة';
  }

  btn.addEventListener('click', function () {
    on = !on;
    try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) {}
    setBtn();
    if (on) { apply(); } else { unwrapAll(); }
  });

  box.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.className || String(t.className).indexOf('jnw') !== 0) { return; }
    if (t.className.indexOf('jnw-mark') > -1) { return; }
    var ayah = parseInt(t.getAttribute('data-a'), 10);
    var idx = parseInt(t.getAttribute('data-i'), 10);
    if (isNaN(ayah) || isNaN(idx)) { return; }
    openWord(t, ayah, idx);
  });

  box.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') { return; }
    var t = e.target;
    if (!t || !t.className || String(t.className).indexOf('jnw') !== 0) { return; }
    e.preventDefault();
    var ayah = parseInt(t.getAttribute('data-a'), 10);
    var idx = parseInt(t.getAttribute('data-i'), 10);
    if (!isNaN(ayah) && !isNaN(idx)) { openWord(t, ayah, idx); }
  });

  if (window.MutationObserver) {
    var timer = null;
    var mo = new MutationObserver(function () {
      if (!on) { return; }
      if (timer) { clearTimeout(timer); }
      timer = setTimeout(function () { apply(); }, 30);
    });
    mo.observe(box, { childList: true, subtree: true });
  }

  setBtn();
  if (on) { apply(); }
})();
