/* جَنَّة — إضافات ٣١ ديسمبر ٢٠٢٦:
   ١) عدّاد لكل ذكر في صفحات الأذكار مع الانتقال التلقائي، وحفظ على الجهاز، وربط بالمسبحة.
   ٢) متابعة موضع القراءة في المصحف بالصفحة: «أكمل من حيث وصلت» و«صفحة ٣٤ من ٦٠٤».
   ٣) سلسلة الأيام في الرئيسية.
   ٤) نسخة احتياطية واحدة (JSON) واسترجاعها.
   كل الحفظ محلي على جهاز الزائر، ولا يُرسل إلى أي خادم. */
(function () {
  'use strict';

  var AR = '٠١٢٣٤٥٦٧٨٩';
  var K_COUNTS = 'jn.dhikr.counts';   /* { "dh-061": { n, target, ts, label, url } } */
  var K_DAYS = 'jn.days';             /* { last: 'YYYY-MM-DD', n, best, ts } */
  var K_PAGE = 'jn.lastPage';         /* { n, ts } */

  function ar(n) { return String(n).replace(/[0-9]/g, function (d) { return AR[+d]; }); }
  function fromAr(s) {
    var m = String(s).match(/[٠-٩0-9]+/);
    if (!m) return 0;
    var v = m[0].replace(/[٠-٩]/g, function (c) { return String(AR.indexOf(c)); });
    return parseInt(v, 10) || 0;
  }
  function rd(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function wr(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function raw(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function today(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function yesterday() { var d = new Date(); d.setDate(d.getDate() - 1); return today(d); }

  /* ---------- تنبيه صغير ---------- */
  var tEl = null, tT = 0;
  function cleanLabel(t) {
    t = String(t || '').replace(/\s+/g, ' ').trim();
    t = t.replace(/[()\[\]{}«»"']/g, ' ').replace(/\s+/g, ' ').trim();
    if (t.length > 46) {
      t = t.slice(0, 46);
      var sp = t.lastIndexOf(' ');
      if (sp > 24) t = t.slice(0, sp);
      t = t.replace(/[\s،,.:؛;]+$/, '') + '…';
    }
    return t;
  }
  function times(n) { return (n >= 3 && n <= 10) ? 'مرات' : 'مرة'; }

  function toast(msg) {
    if (window.JNState && window.JNState.toast) { window.JNState.toast(msg); return; }
    if (!tEl) {
      tEl = document.createElement('div');
      tEl.className = 'jn-x-toast';
      tEl.setAttribute('role', 'status');
      tEl.setAttribute('aria-live', 'polite');
      document.body.appendChild(tEl);
    }
    tEl.textContent = msg;
    tEl.classList.add('on');
    clearTimeout(tT);
    tT = setTimeout(function () { tEl.classList.remove('on'); }, 1900);
  }

  /* ---------- الأنماط ---------- */
  function css() {
    if (document.getElementById('jn-x-css')) return;
    var st = document.createElement('style');
    st.id = 'jn-x-css';
    st.textContent = [
      '.jn-x-toast{position:fixed;inset-inline:12px;bottom:18px;z-index:9999;margin:0 auto;max-width:520px;',
      'padding:12px 16px;border-radius:14px;background:#0b1524;color:#fdf3dc;border:1px solid #8a6a2a;',
      'font:600 17px/1.6 system-ui,"Segoe UI",Tahoma,sans-serif;text-align:center;opacity:0;',
      'transform:translateY(10px);transition:opacity .2s,transform .2s;pointer-events:none}',
      '.jn-x-toast.on{opacity:1;transform:none}',

      /* عدّاد الذكر */
      '.jn-count{margin:14px 0 2px;padding:12px 14px;border:1px solid #d8e5ec;border-radius:16px;',
      'background:#fbfdfe;font-family:system-ui,"Segoe UI",Tahoma,sans-serif}',
      '.jn-count-top{display:flex;align-items:center;gap:12px;flex-wrap:wrap}',
      '.jn-count-tap{flex:1 1 190px;min-height:56px;display:flex;align-items:center;justify-content:center;gap:10px;',
      'border:1px solid #0e7490;border-radius:14px;background:#0e7490;color:#fff;cursor:pointer;',
      'font:800 20px/1 system-ui,"Segoe UI",Tahoma,sans-serif;-webkit-tap-highlight-color:transparent}',
      '.jn-count-tap:active{transform:scale(.985)}',
      '.jn-count-tap .jn-count-n{font-size:26px}',
      '.jn-count-tap .jn-count-t{font-size:17px;opacity:.85}',
      '.jn-count.done .jn-count-tap{background:#0f766e;border-color:#0f766e}',
      '.jn-count-info{flex:1 1 120px;font-size:16px;color:#3d5a66;line-height:1.7;min-width:110px}',
      '.jn-count-info b{color:#0b1524;font-size:17px}',
      '.jn-count-acts{display:flex;gap:8px;flex-wrap:wrap}',
      '.jn-count-acts a,.jn-count-acts button{min-height:44px;display:inline-flex;align-items:center;justify-content:center;',
      'padding:0 14px;border-radius:12px;border:1px solid #cfe0e6;background:#fff;color:#0b5f7a;',
      'font:700 15px/1 system-ui,"Segoe UI",Tahoma,sans-serif;text-decoration:none;cursor:pointer}',
      '.jn-count-bar{height:8px;border-radius:999px;background:#e6eef2;overflow:hidden;margin-top:10px}',
      '.jn-count-bar .jn-count-fill{display:block;height:100%;width:0;background:#0e7490;transition:width .18s}',
      '.jn-count.done .jn-count-bar .jn-count-fill{background:#0f766e}',
      '.jn-count.pulse{animation:jnXPulse 1.5s ease}',
      '@keyframes jnXPulse{0%,100%{box-shadow:none}30%{box-shadow:0 0 0 3px rgba(14,116,144,.35)}}',
      '[data-theme="dark"] .jn-count,.ad-zk .jn-count{background:rgba(255,255,255,.045);border-color:rgba(255,255,255,.16)}',
      '[data-theme="dark"] .jn-count-info,.ad-zk .jn-count-info{color:#a9c0cd}',
      '[data-theme="dark"] .jn-count-info b,.ad-zk .jn-count-info b{color:#fdf3dc}',
      '[data-theme="dark"] .jn-count-acts a,[data-theme="dark"] .jn-count-acts button,.ad-zk .jn-count-acts a,.ad-zk .jn-count-acts button{background:rgba(255,255,255,.06);border-color:rgba(255,255,255,.2);color:#8fd3e8}',
      '[data-theme="dark"] .jn-count-bar,.ad-zk .jn-count-bar{background:rgba(255,255,255,.12)}',

      /* سلسلة الأيام */
      '.jn-streak{margin:12px 0 0;padding:14px 16px;border-radius:18px;border:1px solid var(--line2,rgba(233,196,111,.35));',
      'background:var(--card,rgba(233,196,111,.06));display:flex;align-items:center;gap:14px;flex-wrap:wrap;',
      'font-family:"Jannat Text","Segoe UI",Tahoma,sans-serif;color:var(--ink,#fdf3dc)}',
      '.jn-st-n{font:800 34px/1 "JD",serif;color:var(--gold,#e9c46f);min-width:2ch;text-align:center}',
      '.jn-st-l{font-size:18px;font-weight:700}',
      '.jn-st-b{margin-inline-start:auto;font-size:15px;color:var(--muted,#9fb6c4)}',
      '.jn-st-a{font-size:15px;font-weight:700;color:var(--gold,#e9c46f);text-decoration:none;border-bottom:1px solid currentColor}',

      /* شريط المصحف */
      '.jn-mushaf-bar{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:10px 0 4px;padding:12px 14px;',
      'border:1px solid #cfe0e6;border-radius:14px;background:#fff;font-family:system-ui,"Segoe UI",Tahoma,sans-serif}',
      '.jn-mb-n{font-size:18px;font-weight:700;color:#0b1524}',
      '.jn-mb-n b{color:#8a6a2a;font-size:20px}',
      '.jn-mb-go{margin-inline-start:auto;min-height:48px;padding:0 18px;border:0;border-radius:12px;background:#0e7490;',
      'color:#fff;font:800 17px/1 system-ui,"Segoe UI",Tahoma,sans-serif;cursor:pointer}',
      '.jn-mb-go[hidden]{display:none}',

      /* متابعة الذكر في المسبحة */
      '.jn-mas{margin:0 0 16px;padding:16px;border:1px solid #d8e5ec;border-radius:18px;background:#fbfdfe;',
      'font-family:system-ui,"Segoe UI",Tahoma,sans-serif;text-align:center}',
      '.jn-mas-t{font-size:20px;line-height:1.9;color:#0b1524;margin:0 0 12px;font-weight:700}',
      '.jn-mas-c{font:800 46px/1 system-ui,"Segoe UI",Tahoma,sans-serif;color:#0e7490;margin:6px 0}',
      '.jn-mas-tg{font-size:16px;color:#3d5a66}',
      '.jn-mas-b{width:100%;min-height:60px;margin:12px 0 0;border:0;border-radius:16px;background:#0e7490;color:#fff;',
      'font:800 20px/1 system-ui,"Segoe UI",Tahoma,sans-serif;cursor:pointer}',
      '.jn-mas-a{display:inline-block;margin:12px 10px 0;font-size:15px;font-weight:700;color:#0b5f7a}',
      '[data-theme="dark"] .jn-mas{background:#0f2032;border-color:#24465a}',
      '[data-theme="dark"] .jn-mas-t{color:#fdf3dc}',
      '[data-theme="dark"] .jn-mas-tg{color:#a9c0cd}',
      '[data-theme="dark"] .jn-mas-a{color:#8fd3e8}',
      '[data-theme="dark"] .jn-recent{background:#0f2032;border-color:#24465a}',
      '[data-theme="dark"] .jn-recent h2{color:#fdf3dc}',
      '[data-theme="dark"] .jn-recent a{color:#8fd3e8}',
      '[data-theme="dark"] .jn-recent li{color:#cfe0ea}',
      '.jn-recent{margin:16px 0;padding:14px 16px;border:1px solid #d8e5ec;border-radius:16px;background:#fff;',
      'font-family:system-ui,"Segoe UI",Tahoma,sans-serif}',
      '.jn-recent h2{margin:0 0 8px;font-size:18px;color:#0b1524}',
      '.jn-recent ul{margin:0;padding:0;list-style:none}',
      '.jn-recent li{margin:6px 0;font-size:16px}',
      '.jn-recent a{color:#0b5f7a;text-decoration:none;font-weight:700}',

      /* صفحة النسخة الاحتياطية */
      '.jn-bk{font-family:system-ui,"Segoe UI",Tahoma,sans-serif;color:#1a1a1a}',
      '.jn-bk-card{margin:0 0 16px;padding:18px;border:1px solid #d8e5ec;border-radius:18px;background:#fff}',
      '.jn-bk-card h2{margin:0 0 8px;font-size:21px;color:#0b1524}',
      '.jn-bk-card p{margin:0 0 12px;font-size:17px;line-height:1.9;color:#3d5a66}',
      '.jn-bk-list{margin:0 0 14px;padding-inline-start:22px;font-size:17px;line-height:2}',
      '.jn-bk-list b{color:#0e7490;font-size:19px}',
      '.jn-bk-list li{background:none!important;border:0!important;border-radius:0!important;box-shadow:none!important;padding:2px 0!important;margin:0!important}',
      '.jn-bk-btn{min-height:56px;width:100%;border:0;border-radius:14px;background:#0e7490;color:#fff;',
      'font:800 19px/1 system-ui,"Segoe UI",Tahoma,sans-serif;cursor:pointer}',
      '.jn-bk-btn.alt{background:#8a6a2a}',
      '.jn-bk-file{display:block;width:100%;margin:0 0 12px;padding:14px;border:1px dashed #9db8c4;border-radius:14px;',
      'background:#f7fbfd;font-size:16px}',
      '.jn-bk-note{margin:10px 0 0;font-size:15px;color:#5b7683;line-height:1.8}',
      '.jn-bk-ok{color:#0f766e;font-weight:800}',
      '.jn-bk-warn{color:#b45309;font-weight:800}'
    ].join('');
    (document.head || document.documentElement).appendChild(st);
  }

  /* =====================================================================
     ١) عدّاد كل ذكر
     ===================================================================== */
  function counts() { var c = rd(K_COUNTS, {}); return (c && typeof c === 'object') ? c : {}; }
  function saveCount(id, rec) { var c = counts(); c[id] = rec; wr(K_COUNTS, c); }

  function initAdhkar() {
    var cards = $$('article.ad-zk');
    if (!cards.length) return;
    css();

    var items = [];
    cards.forEach(function (art, idx) {
      var id = art.id || ('dh-x' + idx);
      if (!art.id) art.id = id;
      var repEl = $('.ad-chip.rep', art);
      var target = repEl ? fromAr(repEl.textContent) : 0;
      var textEl = $('.ad-zt', art);
      var label = cleanLabel(textEl ? textEl.textContent : art.getAttribute('data-s') || '');
      var rec = counts()[id] || { n: 0, target: target, ts: 0 };
      rec.target = target;

      var box = document.createElement('div');
      box.className = 'jn-count';
      box.setAttribute('data-dh', id);

      var top = document.createElement('div');
      top.className = 'jn-count-top';

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'jn-count-tap';
      btn.innerHTML = '<span class="jn-count-n">٠</span><span class="jn-count-t">' + (target ? '/ ' + ar(target) : 'عدّ') + '</span>';
      btn.setAttribute('aria-label', 'عدّ هذا الذكر');

      var info = document.createElement('div');
      info.className = 'jn-count-info';
      info.innerHTML = target
        ? 'التكرار: <b>' + ar(target) + '</b> ' + times(target)
        : 'بلا عدد محدد';

      var acts = document.createElement('div');
      acts.className = 'jn-count-acts';
      var mas = document.createElement('a');
      mas.href = '/tasbih/?dhikr=' + encodeURIComponent(id);
      mas.textContent = 'المسبحة';
      var rst = document.createElement('button');
      rst.type = 'button';
      rst.textContent = 'تصفير';
      acts.appendChild(mas);
      acts.appendChild(rst);

      top.appendChild(btn);
      top.appendChild(info);
      top.appendChild(acts);

      var bar = document.createElement('div');
      bar.className = 'jn-count-bar';
      bar.innerHTML = '<div class="jn-count-fill"></div>';

      box.appendChild(top);
      box.appendChild(bar);
      art.appendChild(box);

      var item = { id: id, art: art, box: box, btn: btn, bar: bar.querySelector('.jn-count-fill'), nEl: $('.jn-count-n', btn), target: target, label: label, done: false };
      items.push(item);

      function paint() {
        var n = rec.n || 0;
        item.nEl.textContent = ar(n);
        var pct = target ? Math.min(100, Math.round(n * 100 / target)) : 0;
        item.bar.style.width = pct + '%';
        item.done = !!(target && n >= target);
        box.classList.toggle('done', item.done);
        btn.setAttribute('aria-label', 'عدّ هذا الذكر — العدد ' + n + (target ? ' من ' + target : ''));
      }
      paint();

      function add() {
        if (target && (rec.n || 0) >= target) {
          toast('تمّ العدد. اضغط «تصفير» لتبدأ من جديد.');
          return;
        }
        rec.n = (rec.n || 0) + 1;
        rec.ts = Date.now();
        rec.target = target;
        rec.label = label;
        rec.url = location.pathname;
        saveCount(id, rec);
        paint();
        if (navigator.vibrate) { try { navigator.vibrate(rec.n % 33 === 0 ? [40, 40, 90] : 14); } catch (e) {} }
        if (target && rec.n >= target) {
          toast('أتممت «' + label + '» ' + ar(target) + ' ' + times(target) + '. ننتقل إلى الذكر التالي.');
          advance(item);
        }
      }

      btn.addEventListener('click', add);
      rst.addEventListener('click', function () {
        rec.n = 0; rec.ts = Date.now(); saveCount(id, rec); paint();
        toast('صُفّر العدّاد.');
      });
    });

    function advance(item) {
      var i = items.indexOf(item), next = items[i + 1];
      if (!next) { toast('أتممت أذكار هذا الباب. تقبّل الله.'); return; }
      setTimeout(function () {
        try { next.art.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) { next.art.scrollIntoView(); }
        next.box.classList.add('pulse');
        setTimeout(function () { next.box.classList.remove('pulse'); }, 1700);
        try { next.btn.focus({ preventScroll: true }); } catch (e) { next.btn.focus(); }
      }, 420);
    }
  }

  /* =====================================================================
     ٢) المصحف بالصفحة: الموضع و«أكمل من حيث وصلت»
     ===================================================================== */
  function initMushafPage() {
    var ttl = document.getElementById('ttl');
    var out = document.getElementById('out');
    var pn = document.getElementById('pn');
    if (!ttl || !out || !pn) return;
    css();

    var bar = document.createElement('div');
    bar.className = 'jn-mushaf-bar';
    bar.innerHTML = '<span class="jn-mb-n"></span><button type="button" class="jn-mb-go" hidden>أكمل من حيث وصلت</button>';
    var nEl = $('.jn-mb-n', bar), goBtn = $('.jn-mb-go', bar);
    var meta = document.getElementById('meta');
    var host = meta && meta.parentNode ? meta.parentNode : ttl.parentNode;
    if (meta && meta.nextSibling) host.insertBefore(bar, meta.nextSibling);
    else host.appendChild(bar);

    var TOTAL = 604;
    /* آخر صفحة قبل هذه الزيارة، وآخر صفحة ظهرت في هذه الجلسة */
    var savedBefore = rd(K_PAGE, null);
    var prevN = (savedBefore && savedBefore.n) ? savedBefore.n : 0;
    var lastN = parseInt(new URL(location.href).searchParams.get('n') || '0', 10) || 0;
    var wrote = false;
    function current() { return parseInt(pn.value, 10) || 0; }
    function paint() {
      var n = current();
      if (!n) { bar.hidden = true; return; }
      bar.hidden = false;
      nEl.innerHTML = 'صفحة <b>' + ar(n) + '</b> من <b>' + ar(TOTAL) + '</b>';
      var show = !!(prevN && prevN !== n);
      goBtn.hidden = !show;
      if (show) goBtn.textContent = 'أكمل من حيث وصلت (صفحة ' + ar(prevN) + ')';
    }
    function record() {
      var n = current();
      if (!n || n < 1 || n > TOTAL) return;
      if (!out.children.length) return;   /* لم تُحمّل بيانات الصفحة بعد */
      if (!wrote) {
        wrote = true;
        lastN = n;
        wr(K_PAGE, { n: n, ts: Date.now() });
        paint();
        return;
      }
      if (lastN !== n) {
        if (lastN) prevN = lastN;
        lastN = n;
        wr(K_PAGE, { n: n, ts: Date.now() });
      }
      paint();
    }
    goBtn.addEventListener('click', function () {
      if (!prevN) return;
      var u = new URL(location.href);
      u.searchParams.set('n', String(prevN));
      location.href = u.toString();
    });

    var mo = new MutationObserver(function () { record(); });
    mo.observe(ttl, { childList: true, characterData: true, subtree: true });
    record();
    setTimeout(record, 900);
    setTimeout(paint, 1400);
  }

  function initQuranIndex() {
    var L = rd(K_PAGE, null);
    if (!L || !L.n) return;
    var host = $('.page-body') || document.querySelector('main');
    if (!host) return;
    css();
    var a = document.createElement('a');
    a.className = 'jn-resume jn-resume-page';
    a.href = '/quran/page.html?n=' + L.n;
    a.innerHTML = '<b>أكمل من حيث وصلت</b><span>المصحف بالصفحة — صفحة ' + ar(L.n) + ' من ' + ar(604) + '</span><i>متابعة ›</i>';
    host.insertBefore(a, host.firstChild);
  }

  /* =====================================================================
     ٣) سلسلة الأيام
     ===================================================================== */
  function touchDay() {
    var s = rd(K_DAYS, null);
    if (!s || typeof s !== 'object') s = { last: '', n: 0, best: 0, ts: 0 };
    var t = today();
    if (s.last === t) return s;
    var n = (s.last === yesterday()) ? (s.n || 0) + 1 : 1;
    s.n = n;
    s.last = t;
    s.ts = Date.now();
    s.best = Math.max(s.best || 0, n);
    wr(K_DAYS, s);
    return s;
  }

  function initStreak() {
    var host = $('.hero-stats');
    if (!host) return;
    var s = touchDay();
    css();
    var box = document.createElement('div');
    box.className = 'jn-streak';
    box.setAttribute('role', 'status');
    var L = rd(K_PAGE, null);
    box.innerHTML =
      '<span class="jn-st-n">' + ar(s.n) + '</span>' +
      '<span class="jn-st-l">' + (s.n === 1 ? 'يوم متتابع' : 'أيام متتابعة') + '</span>' +
      '<span class="jn-st-b">أفضل سلسلة: ' + ar(s.best || s.n) + '</span>' +
      (L && L.n ? '<a class="jn-st-a" href="/quran/page.html?n=' + L.n + '">أكمل من حيث وصلت</a>' : '');
    var sbar = $('.sbar', host);
    if (sbar && sbar.nextSibling) host.insertBefore(box, sbar.nextSibling);
    else host.appendChild(box);
  }

  /* =====================================================================
     ٤) النسخة الاحتياطية
     ===================================================================== */
  var SECTIONS = [
    { key: 'favorites', label: 'المفضلة', k: 'jn.favs' },
    { key: 'lastRead', label: 'آخر موضع قراءة', k: 'jn.last' },
    { key: 'lastPage', label: 'آخر صفحة في المصحف', k: 'jn.lastPage' },
    { key: 'wird', label: 'الورد اليومي', k: 'jq.wirds.v1' },
    { key: 'hifzPlan', label: 'خطة الحفظ', k: 'jq_hifz_plan_v1' },
    { key: 'tadabbur', label: 'دفتر التدبر', k: 'jq_tadabbur_log_v1' },
    { key: 'dhikrCounts', label: 'عدّادات الأذكار', k: 'jn.dhikr.counts' },
    { key: 'days', label: 'سلسلة الأيام', k: 'jn.days' }
  ];
  var PREFIXES = ['jn.', 'jq_', 'jq.', 'jannat.'];

  function tasbihCounts() {
    var o = {}, i;
    for (i = 0; i < 6; i++) {
      var v = raw('jq_tasbih_' + i, null);
      if (v != null) o[i] = v;
    }
    return o;
  }
  function allKeys() {
    var out = [], i, k;
    try {
      for (i = 0; i < localStorage.length; i++) {
        k = localStorage.key(i);
        if (!k) continue;
        for (var j = 0; j < PREFIXES.length; j++) {
          if (k.indexOf(PREFIXES[j]) === 0) { out.push(k); break; }
        }
      }
    } catch (e) {}
    return out;
  }
  function buildBackup() {
    var sections = {}, rawMap = {};
    SECTIONS.forEach(function (s) { sections[s.key] = rd(s.k, null); });
    sections.tasbih = tasbihCounts();
    sections.settings = { theme: raw('jn.theme', ''), font: raw('jn.font', ''), fs: raw('jn.fs', '') };
    allKeys().forEach(function (k) { rawMap[k] = raw(k, null); });
    return {
      app: 'janna',
      kind: 'backup',
      v: 1,
      at: new Date().toISOString(),
      note: 'نسخة احتياطية من بيانات جَنَّة المحفوظة على هذا الجهاز.',
      sections: sections,
      raw: rawMap
    };
  }
  function backupSummary(d) {
    var s = (d && d.sections) || {};
    var favs = Array.isArray(s.favorites) ? s.favorites.length : 0;
    var tad = Array.isArray(s.tadabbur) ? s.tadabbur.length : 0;
    var tas = 0, i;
    if (s.tasbih) { for (i in s.tasbih) { if (+s.tasbih[i] > 0) tas++; } }
    var cnt = 0;
    if (s.dhikrCounts) { for (i in s.dhikrCounts) { if (s.dhikrCounts[i] && +s.dhikrCounts[i].n > 0) cnt++; } }
    return [
      { l: 'آية أو قسمًا في المفضلة', n: favs },
      { l: 'خاطرة في دفتر التدبر', n: tad },
      { l: 'ذكرًا في المسبحة', n: tas },
      { l: 'ذكرًا بعدّاد الأذكار', n: cnt },
      { l: 'خطة حفظ', n: s.hifzPlan ? 1 : 0 },
      { l: 'وردًا يوميًا', n: s.wird ? 1 : 0 }
    ];
  }
  function initBackup() {
    var root = document.getElementById('jn-bk');
    if (!root) return;
    css();

    var list = document.getElementById('jn-bk-list');
    var btnExp = document.getElementById('jn-bk-export');
    var fileIn = document.getElementById('jn-bk-file');
    var btnImp = document.getElementById('jn-bk-import');
    var msg = document.getElementById('jn-bk-msg');
    var pending = null;

    function paintList() {
      var rows = backupSummary(buildBackup());
      list.innerHTML = rows.map(function (r) {
        return '<li>' + r.l + ': <b>' + ar(r.n) + '</b></li>';
      }).join('');
    }
    paintList();

    btnExp.addEventListener('click', function () {
      var d = buildBackup();
      var txt = JSON.stringify(d, null, 2);
      var blob = new Blob([txt], { type: 'application/json;charset=utf-8' });
      var name = 'janna-backup-' + today() + '.json';
      try {
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url; a.download = name;
        document.body.appendChild(a); a.click();
        setTimeout(function () {
          /* الصفحة الحاضنة قد تكون حذفت الرابط قبل انتهاء المهلة، فنفحص وجود الأب أولًا */
          try { if (a && a.parentNode) a.parentNode.removeChild(a); } catch (e) {}
          try { URL.revokeObjectURL(url); } catch (e) {}
        }, 1200);
        msg.className = 'jn-bk-note jn-bk-ok';
        msg.textContent = 'نُزّل الملف: ' + name + ' — احفظه في مكان آمن.';
      } catch (e) {
        msg.className = 'jn-bk-note jn-bk-warn';
        msg.textContent = 'تعذّر إنشاء الملف على هذا المتصفح.';
      }
    });

    fileIn.addEventListener('change', function () {
      pending = null;
      var f = fileIn.files && fileIn.files[0];
      if (!f) { btnImp.disabled = true; return; }
      var fr = new FileReader();
      fr.onload = function () {
        try {
          var d = JSON.parse(String(fr.result));
          if (!d || d.app !== 'janna') throw new Error('bad');
          pending = d;
          btnImp.disabled = false;
          var rows = backupSummary(d).filter(function (r) { return r.n > 0; });
          msg.className = 'jn-bk-note';
          msg.textContent = 'الملف مقروء: ' + (rows.length ? rows.map(function (r) { return r.l + ' ' + ar(r.n); }).join(' · ') : 'لا بيانات ظاهرة') + '. اضغط «استرجاع» للتأكيد.';
        } catch (e) {
          pending = null; btnImp.disabled = true;
          msg.className = 'jn-bk-note jn-bk-warn';
          msg.textContent = 'الملف ليس نسخة احتياطية صالحة من جَنَّة.';
        }
      };
      fr.readAsText(f);
    });

    btnImp.addEventListener('click', function () {
      if (!pending) return;
      var ok = window.confirm('سيُستبدل ما على هذا الجهاز ببيانات الملف. هل تريد المتابعة؟');
      if (!ok) return;
      var rawMap = pending.raw || {};
      var n = 0, k;
      for (k in rawMap) {
        if (rawMap[k] == null) continue;
        try { localStorage.setItem(k, rawMap[k]); n++; } catch (e) {}
      }
      var s = pending.sections || {};
      if (!rawMap['jn.favs'] && s.favorites) wr('jn.favs', s.favorites);
      if (!rawMap['jn.last'] && s.lastRead) wr('jn.last', s.lastRead);
      if (!rawMap['jn.lastPage'] && s.lastPage) wr('jn.lastPage', s.lastPage);
      if (s.tasbih) { for (k in s.tasbih) { try { localStorage.setItem('jq_tasbih_' + k, s.tasbih[k]); } catch (e) {} } }
      msg.className = 'jn-bk-note jn-bk-ok';
      msg.textContent = 'تمّ الاسترجاع (' + ar(n) + ' مفتاحًا). ستُحدَّث الصفحة الآن.';
      setTimeout(function () { location.reload(); }, 1100);
    });
  }

  /* =====================================================================
     ربط المسبحة بعدّاد الأذكار
     ===================================================================== */
  function initTasbih() {
    var panel = $('.panel');
    if (!panel) return;
    var q = new URLSearchParams(location.search);
    var id = q.get('dhikr');
    var c = counts();

    /* بطاقة «أكمل ذكرك» عند فتح المسبحة من الأذكار */
    if (id && c[id]) {
      var rec = c[id];
      css();
      var box = document.createElement('div');
      box.className = 'jn-mas';
      var target = rec.target || 0;
      box.innerHTML =
        '<p class="jn-mas-t">' + (rec.label || 'ذكر') + '</p>' +
        '<div class="jn-mas-c">' + ar(rec.n || 0) + '</div>' +
        '<div class="jn-mas-tg">' + (target ? 'من ' + ar(target) + ' ' + times(target) : 'بلا عدد محدد') + '</div>' +
        '<button type="button" class="jn-mas-b">اضغط للعدّ</button>' +
        '<a class="jn-mas-a" href="/adhkar/">رجوع إلى الأذكار</a>' +
        '<a class="jn-mas-a" href="/tasbih/">المسبحة العامة</a>';
      panel.parentNode.insertBefore(box, panel);
      panel.hidden = true;
      panel.style.display = 'none';
      var intro = document.querySelector('.page-body .intro');
      if (intro) intro.style.display = 'none';
      $$('.page-body .note').forEach(function (n) { n.style.display = 'none'; });
      var cEl = $('.jn-mas-c', box), tgEl = $('.jn-mas-tg', box);
      function paint2() {
        cEl.textContent = ar(rec.n || 0);
        tgEl.textContent = target ? 'من ' + ar(target) + ' ' + times(target) : 'بلا عدد محدد';
      }
      $('.jn-mas-b', box).addEventListener('click', function () {
        if (target && (rec.n || 0) >= target) { toast('تمّ العدد. ارجع إلى الأذكار للذكر التالي.'); return; }
        rec.n = (rec.n || 0) + 1; rec.ts = Date.now();
        saveCount(id, rec); paint2();
        if (navigator.vibrate) { try { navigator.vibrate(14); } catch (e) {} }
        if (target && rec.n >= target) toast('أتممت هذا الذكر ' + ar(target) + ' ' + times(target) + '.');
      });
      return;
    }

    /* قائمة مختصرة بآخر الأذكار المعدودة، لتظهر الصلة على المسبحة العامة */
    var list = [];
    for (var k in c) { if (c[k] && c[k].n > 0) list.push({ id: k, rec: c[k] }); }
    if (!list.length) return;
    list.sort(function (a, b) { return (b.rec.ts || 0) - (a.rec.ts || 0); });
    list = list.slice(0, 3);
    css();
    var rec2 = document.createElement('div');
    rec2.className = 'jn-recent';
    rec2.innerHTML = '<h2>أذكار كنت تعدّها</h2><ul>' + list.map(function (x) {
      return '<li><a href="/tasbih/?dhikr=' + encodeURIComponent(x.id) + '">' + (x.rec.label || x.id) + '</a> — ' + ar(x.rec.n || 0) + (x.rec.target ? ' من ' + ar(x.rec.target) : '') + '</li>';
    }).join('') + '</ul>';
    var host = $('.page-body') || document.body;
    host.insertBefore(rec2, host.firstChild);
  }

  /* =====================================================================
     التشغيل
     ===================================================================== */
  function boot() {
    var path = location.pathname.replace(/\/index\.html$/, '/');
    touchDay();
    if ($('article.ad-zk')) initAdhkar();
    if (document.getElementById('ttl') && document.getElementById('pn')) initMushafPage();
    if (/\/quran\/$/.test(path)) initQuranIndex();
    if ($('.hero-stats')) initStreak();
    if (document.getElementById('jn-bk')) initBackup();
    if (/\/tasbih\/$/.test(path)) initTasbih();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.JNExtras = { buildBackup: buildBackup, counts: counts, days: function () { return rd(K_DAYS, null); } };
})();
