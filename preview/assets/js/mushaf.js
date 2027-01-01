/* ============================================================
   جَنَّة القرآن — عارض المصحف المطبوع
   صفحة واحدة تُجلب عند فتحها (assets/data/mushaf/page-NNN.json).
   لا نص مكتوب هنا: السطور كما هي من الملف، وأرقام الآيات تُلفّ في دائرة.
   ============================================================ */
(function () {
  'use strict';

  var ROOT = window.JN_ROOT || '';
  var pageEl = document.getElementById('mshPage');
  var metaEl = document.getElementById('mshMeta');
  var numEl = document.getElementById('mshNum');
  var juzEl = document.getElementById('mshJuz');
  var input = document.getElementById('mshInput');
  var prevBtn = document.getElementById('mshPrev');
  var nextBtn = document.getElementById('mshNext');
  if (!pageEl) return;

  var TOTAL = 604;
  var AR = '٠١٢٣٤٥٦٧٨٩';
  function toAr(v) { return String(v).replace(/[0-9]/g, function (d) { return AR[+d]; }); }
  function toLatin(v) { return String(v).replace(/[٠-٩]/g, function (d) { return String(AR.indexOf(d)); }).replace(/[^0-9]/g, ''); }
  var cache = {};
  var current = 1;

  /* نسمح فقط بوسوم التلوين التي يولّدها المولّد */
  function clean(html) {
    return String(html)
      .replace(/<(?!\/?span\b)[^>]*>/g, '')
      .replace(/<span(?![^>]*class="tj)[^>]*>/g, '<span>');
  }

  function ar(n) {
    try { return new Intl.NumberFormat('ar-EG', { useGrouping: false }).format(n); }
    catch (e) { return String(n); }
  }

  function pageFromHash() {
    var m = /^#(\d{1,3})$/.exec(location.hash || '');
    var n = m ? parseInt(m[1], 10) : 1;
    if (!(n >= 1 && n <= TOTAL)) n = 1;
    return n;
  }

  function fileOf(n) {
    return ROOT + 'assets/data/mushaf/page-' + String(n).padStart(3, '0') + '.json';
  }

  function fetchPage(n) {
    if (cache[n]) return Promise.resolve(cache[n]);
    return fetch(fileOf(n), { credentials: 'same-origin' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (d) { cache[n] = d; return d; });
  }

  function isFlow() {
    /* الموبايل: نص متدفّق مريح. الديسكتوب: الصفحة المطبوعة سطر بسطر */
    return true;   /* الديسكتوب كمان تدفّق ملفوف: ١٥ سطر، خط من الارتفاع، بلا nowrap */
  }

  /* {{12}} ← دائرة رقم الآية؛ وأنواع السطور: نص · اسم سورة · بسملة */
  function renderLine(line, isLast) {
    var kind = line.kind || 'text';
    var p = document.createElement('p');
    p.className = 'msh-line msh-line--' + kind + (isLast ? ' msh-line--last' : '');

    if (kind === 'surah') {
      var box = document.createElement('span');
      box.className = 'msh-surah';
      var t = document.createElement('span');
      t.className = 'msh-surah-t';
      t.textContent = line.text || '';
      box.appendChild(t);
      p.appendChild(box);
      return p;
    }
    if (kind === 'bismillah') {
      p.textContent = line.text || '';
      return p;
    }

    var parts = String(line.text).split(/(\{\{\d+\}\})/);
    parts.forEach(function (part) {
      var m = /^\{\{(\d+)\}\}$/.exec(part);
      if (m) {
        var s = document.createElement('span');
        s.className = 'ayah-num';
        s.textContent = ar(m[1]);
        p.appendChild(s);
      } else if (part) {
        p.insertAdjacentHTML('beforeend', clean(part));
      }
    });
    return p;
  }


  /* ============================================================
     كارت بمقاس واحد لكل الـ٦٠٤ صفحة
     الطول من عرض الإطار (نسبة ١٫٤٢ × العرض × التكبير)،
     والمحتوى يتوزّع جواه: ارتفاع السطر الأول، وبعد حده مقاس الخط.
     ============================================================ */
  /* ============================================================
     كارت واحد لكل الـ٦٠٤ صفحة، ومقاس الحرف ثابت ومقروء.
     الطول بيتحدد من أكثف صفحة (page-565: ١٦١٥ حرفًا) مقيسة فعليًا،
     والباقي يتوزّع رأسيًا جواها. الحرف ما يتغيّرش أبدًا.
     ============================================================ */
  var FIXED_FS = 38, FIXED_LH = 1.45, DENSEST = 565;
  var MOBILE_FS = 22, MOBILE_LH = 2.0;
  var cardH = 0, cardW = 0;

  function measureDensest(cb) {
    fetchPage(DENSEST).then(function (d) {
      var probe = document.createElement('div');
      probe.className = 'msh-page';
      probe.setAttribute('aria-hidden', 'true');
      probe.style.cssText = 'position:absolute;left:-99999px;top:0;visibility:hidden;height:auto!important;max-height:none!important;min-height:0!important;display:block;justify-content:flex-start!important;';
      probe.style.setProperty('--msh-fs-cur', FIXED_FS + 'px');
      probe.style.setProperty('--msh-lh', String(FIXED_LH));
      probe.style.fontSize = FIXED_FS + 'px';
      (d.lines || []).forEach(function (line) { probe.appendChild(renderLine(line, false)); });
      document.body.appendChild(probe);
      var w = probe.clientWidth || (pageEl.clientWidth || 340);
      var h = Math.round(probe.scrollHeight);
      document.body.removeChild(probe);
      if (h > 200) { cardH = h + 8; cardW = w; }
      if (cb) cb();
    }).catch(function () { if (cb) cb(); });
  }

  function fitCard() {
    if (!pageEl) return;
    var frameEl2 = pageEl.closest('.msh-frame') || pageEl.parentElement;
    var cs2 = getComputedStyle(frameEl2);
    var pad = parseFloat(cs2.paddingLeft || 0) + parseFloat(cs2.paddingRight || 0);
    var availW = Math.min(980, window.innerWidth - 24) - pad;
    var full = document.documentElement.getAttribute('data-msh-full') === '1';
    var ftop = Math.max(0, Math.round(frameEl2.getBoundingClientRect().top + window.pageYOffset));
    var padV = parseFloat(cs2.paddingTop || 0) + parseFloat(cs2.paddingBottom || 0);
    var availH = Math.max(320, window.innerHeight - (full ? 60 : ftop + 24) - padV);
    var mobile = window.innerWidth < 700;
    var LINES = 15, MIN_FS = 18, MAX_FS = 56;
    var scale = parseFloat(getComputedStyle(frameEl2).getPropertyValue('--msh-scale')) || 1;
    var H = Math.min(availH, Math.round(availW / 0.7));
    var W2 = Math.round(H * 0.7);
    var f, minH;
    if (mobile) {
      /* الموبايل: خط ثابت مقروء (٢٢px)، والصفحة تاخد ارتفاع الشاشة المتاح —
         ولو النص أطول يتمرّر، الخط ما يصغرش عشان تدخل */
      f = Math.max(19, MOBILE_FS) * scale;
      minH = Math.max(320, window.innerHeight - ftop - padV - 16) + 'px';
      if (frameEl2) frameEl2.style.maxWidth = '';
    } else {
      /* كارت بنسبة ٠٫٧ × ارتفاع الشاشة، وخط من الارتفاع على ١٥ سطر بحد أدنى ١٨px */
      f = Math.max(MIN_FS, Math.min(MAX_FS, Math.round(H / (LINES * 2) * 100) / 100));
      minH = H + 'px';
      if (frameEl2) frameEl2.style.maxWidth = (W2 + pad) + 'px';
    }
    pageEl.style.setProperty('--msh-fs-cur', f.toFixed(2) + 'px');
    pageEl.style.setProperty('--msh-lh', '2');
    pageEl.style.setProperty('--msh-h', minH);
    pageEl.setAttribute('data-card-h', String(minH));
    pageEl.setAttribute('data-card-content', String(contentHeight()));
    for (var q = 0; q < pageEl.children.length; q++) pageEl.children[q].style.lineHeight = '2';
    if (!mobile && pageEl.children.length) {
      /* ضبط تلقائي: نكبّر الخط لأقصى حد يخلي النص مالي الارتفاع (١٥ سطر تقريبًا) بلا فراغ ميت */
      var cur = f, it, total;
      for (it = 0; it < 10; it++) {
        total = 0;
        for (var ci = 0; ci < pageEl.children.length; ci++) total += pageEl.children[ci].getBoundingClientRect().height;
        if (!total) break;
        /* تخميد: نقترب من الملء بدل ما نقفز (تغيير الخط بيغيّر عدد الأسطر) */
        var target = cur * (H / total);
        var nxt = Math.min(MAX_FS, Math.max(MIN_FS, cur + 0.7 * (target - cur)));
        if (Math.abs(nxt - cur) < 0.3) break;
        cur = nxt;
        pageEl.style.setProperty('--msh-fs-cur', cur.toFixed(2) + 'px');
        for (var q2 = 0; q2 < pageEl.children.length; q2++) pageEl.children[q2].style.lineHeight = '2';
      }
      /* ضمان أخير: النص ما يعدّيش ارتفاع الصفحة (وإلا الكارت يكبر ويخرج من الشاشة) */
      for (var c2 = 0; c2 < 3; c2++) {
        total = 0;
        for (var cj = 0; cj < pageEl.children.length; cj++) total += pageEl.children[cj].getBoundingClientRect().height;
        if (!total || total <= H) break;
        cur = Math.max(MIN_FS, cur * (H / total) * 0.995);
        pageEl.style.setProperty('--msh-fs-cur', cur.toFixed(2) + 'px');
        for (var q4 = 0; q4 < pageEl.children.length; q4++) pageEl.children[q4].style.lineHeight = '2';
      }
      cur = Math.min(MAX_FS, cur * scale);
      pageEl.style.setProperty('--msh-fs-cur', cur.toFixed(2) + 'px');
      for (var q3 = 0; q3 < pageEl.children.length; q3++) pageEl.children[q3].style.lineHeight = '2';
      /* تصحيح أخير: لو الإطار لسه خارج الشاشة، قصّر الارتفاع وأعد الحساب */
      for (var g = 0; g < 3; g++) {
        var over = frameEl2.getBoundingClientRect().bottom - window.innerHeight;
        if (over <= 0) break;
        H = Math.max(320, H - Math.ceil(over) - 4);
        pageEl.style.setProperty('--msh-h', H + 'px');
        for (var gi = 0; gi < 4; gi++) {
          total = 0;
          for (var gj = 0; gj < pageEl.children.length; gj++) total += pageEl.children[gj].getBoundingClientRect().height;
          if (!total || total <= H) break;
          cur = Math.max(MIN_FS, cur * (H / total) * 0.995);
          pageEl.style.setProperty('--msh-fs-cur', cur.toFixed(2) + 'px');
          for (var gk = 0; gk < pageEl.children.length; gk++) pageEl.children[gk].style.lineHeight = '2';
        }
      }
    }
  }

  function contentHeight() {
    var kids = pageEl.children;
    if (!kids.length) return 0;
    var last = kids[kids.length - 1];
    var c2 = getComputedStyle(last);
    return Math.round(last.getBoundingClientRect().bottom - pageEl.getBoundingClientRect().top
      + (parseFloat(c2.marginBottom) || 0));
  }

  /* ننتظر تحميل خط المصحف نفسه قبل أي قياس — الخط البديل أعرض فيطلع مقاس أصغر */
  function readyAndLayout() {
    var ran = false;
    var run = function () { if (ran) return; ran = true; fitCard(); layoutPage(); };
    try {
      if (document.fonts && document.fonts.load) {
        Promise.all([
          document.fonts.load('100px "Uthmanic Hafs"'),
          document.fonts.load('100px "Plex Arabic"'),
          document.fonts.load('100px "Reem Kufi"')
        ]).then(function () {
          return document.fonts.ready;
        }).then(run, run);
      } else { run(); }
    } catch (e) { run(); }
  }
  window.addEventListener('load', function () { layoutPage(); });

  /* تخطيط الصفحة: مقاس الخط الآلي لوضع «صفحة كاملة» + توسيط السطور القصيرة */
  function layoutPage() {
    if (isFlow()) return;   /* وضع التدفّق لا يحتاج قياسًا ولا تصغيرًا */
    var all = pageEl.querySelectorAll('.msh-line');
    var lines = [];
    for (var i = 0; i < all.length; i++) {
      if (all[i].classList.contains('msh-line--surah') || all[i].classList.contains('msh-line--bismillah')) continue;
      lines.push(all[i]);
    }
    if (!lines.length) return;
    var cs = getComputedStyle(pageEl);
    var avail = pageEl.clientWidth - parseFloat(cs.paddingLeft || 0) - parseFloat(cs.paddingRight || 0);
    if (!avail || avail < 60) return;
    var fit = document.documentElement.getAttribute('data-msh') === 'fit';
    var measure = function (l) { var r = document.createRange(); r.selectNodeContents(l); return r.getBoundingClientRect().width; };
    pageEl.classList.add('msh-measuring');
    var probe = 100;
    var prevCur = pageEl.style.getPropertyValue('--msh-fs-cur');
    pageEl.style.setProperty('--msh-fs', probe + 'px');
    pageEl.style.setProperty('--msh-fs-fit', probe + 'px');
    /* القياس عند ١٠٠px: لازم عبر المتغيّر لأن قاعدة !important بتتغلّب على inline font-size */
    pageEl.style.setProperty('--msh-fs-cur', probe + 'px');
    pageEl.style.fontSize = probe + 'px';
    var maxW = 0;
    for (var k = 0; k < lines.length; k++) maxW = Math.max(maxW, measure(lines[k]));
    if (!maxW) return;
    var fs = probe * (avail - 2) / maxW;
    var MIN_FS = 5;
    pageEl.style.setProperty('--msh-fs', Math.max(MIN_FS, fs).toFixed(2) + 'px');
    var fsFit = fs;
    if (fit) {
      var frame = pageEl.closest('.msh-frame') || pageEl.parentElement;
      if (frame) {
        var availH = frame.clientHeight - 24;
        var need = lines.length * 2.15 * fs;
        if (availH > 80 && need > availH) fsFit = fs * availH / need;
      }
    }
    pageEl.style.setProperty('--msh-fs-fit', Math.max(MIN_FS, fsFit).toFixed(2) + 'px');
    /* مصحف حقيقي: تباعد ثابت = ٢× حجم الخط، والحجم من الارتفاع المتاح ÷ (عدد الأسطر × ٢)،
       مع عدم تجاوز عرض الصفحة */
    var nLines = pageEl.children.length || lines.length;
    var csV = getComputedStyle(pageEl);
    var padV = parseFloat(csV.paddingTop || 0) + parseFloat(csV.paddingBottom || 0);
    var boxH = pageEl.clientHeight - padV;
    var fsH = boxH > 120 ? boxH / (nLines * 2) : fs;
    var fsFinal = Math.max(MIN_FS, Math.min(fs, fsH));
    pageEl.style.setProperty('--msh-fs-cur', fsFinal.toFixed(2) + 'px');
    pageEl.style.setProperty('--msh-lh', '2');
    for (var m = 0; m < pageEl.children.length; m++) pageEl.children[m].style.lineHeight = '2';
    /* السطور القصيرة (أقل من ٤٠٪ من العرض) تتوسّط زي المصحف المطبوع */
    for (var j = 0; j < lines.length; j++) {
      var w = measure(lines[j]);
      lines[j].classList.toggle('msh-line--short', w > 0 && w < avail * 0.4);
    }
    pageEl.style.fontSize = '';
    pageEl.classList.remove('msh-measuring');
  }

  function show(n, push) {
    current = n;
    pageEl.setAttribute('aria-busy', 'true');
    fetchPage(n).then(function (d) {
      pageEl.innerHTML = '';
      pageEl.classList.toggle('msh-page--first', !!d.first);
      var lines = d.lines || [];
      if (isFlow()) {
        /* موبايل: النص يتدفّق كلمة ورا كلمة، وأرقام الآيات دوائر جوّه النص */
        var flowP = null;
        var flush = function () { if (flowP) { pageEl.appendChild(flowP); flowP = null; } };
        lines.forEach(function (line, i) {
          var kind = line.kind || 'text';
          if (kind === 'text') {
            if (!flowP) { flowP = document.createElement('p'); flowP.className = 'msh-line msh-flow'; }
            else { flowP.appendChild(document.createTextNode(' ')); }
            var tmp = renderLine(line, false);
            while (tmp.firstChild) flowP.appendChild(tmp.firstChild);
          } else {
            flush();
            pageEl.appendChild(renderLine(line, i === lines.length - 1));
          }
        });
        flush();
      } else {
        lines.forEach(function (line, i) {
          pageEl.appendChild(renderLine(line, i === lines.length - 1));
        });
      }
      pageEl.setAttribute('aria-busy', 'false');
      fitCard();   /* الضبط التلقائي للخط بعد رسم النص (قبل كده مفيش أطفال نقيسهم) */
      fitCard();
      if (numEl) numEl.textContent = ar(n);
      if (juzEl) juzEl.textContent = 'الجزء ' + ar(d.juz || 1);
      if (input) input.value = toAr(n);
      if (metaEl) {
        /* سطر صغير: نشيل التشكيل حتى لا تلتبس «سُورَة» بـ«شورة» في المقاس الصغير */
        var strip = function (t) { return String(t).replace(/[\u064B-\u0652\u0670\u0640]/g, ''); };
        var names = (d.surahs || []).map(function (s) { return strip(s.name); });
        metaEl.textContent = names.length ? 'تبدأ هنا: ' + names.join(' · ') : '';
      }
      readyAndLayout();
      if (prevBtn) prevBtn.disabled = n <= 1;
      if (nextBtn) nextBtn.disabled = n >= TOTAL;
      if (push) {
        try { history.replaceState(null, '', '#' + n); } catch (e) { location.hash = String(n); }
      }
      window.scrollTo(0, 0);
      /* تجهيز الصفحة التالية بهدوء */
      if (n < TOTAL) setTimeout(function () { fetchPage(n + 1).catch(function () {}); }, 900);
    }).catch(function () {
      pageEl.innerHTML = '';
      var p = document.createElement('p');
      p.className = 'msh-loading';
      p.textContent = 'تعذّر فتح الصفحة. تحقّق من الاتصال ثم أعد المحاولة.';
      pageEl.appendChild(p);
    });
  }

  function go(delta) {
    var n = current + delta;
    if (n < 1 || n > TOTAL) return;
    show(n, true);
  }

  if (prevBtn) prevBtn.addEventListener('click', function () { go(-1); });
  if (nextBtn) nextBtn.addEventListener('click', function () { go(1); });
  if (input) {
    input.addEventListener('change', function () {
      var n = parseInt(toLatin(input.value), 10);
      if (n >= 1 && n <= TOTAL) show(n, true);
      else input.value = toAr(current);
    });
  }
  document.addEventListener('keydown', function (e) {
    if (e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
    if (e.key === 'ArrowLeft') go(1);
    if (e.key === 'ArrowRight') go(-1);
  });
  window.addEventListener('hashchange', function () { show(pageFromHash(), false); });

  /* ---------------- أوضاع القراءة والتكبير ---------------- */
  var SCALES = [0.8, 0.9, 1, 1.1, 1.25, 1.4, 1.6];
  var frame = document.querySelector('.msh-frame');
  var zoomIn = document.getElementById('mshZoomIn');
  var zoomOut = document.getElementById('mshZoomOut');
  var modeBtn = document.getElementById('mshMode');

  function ls(k, v) {
    try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; }
  }
  function applyScale(i, save) {
    i = Math.max(0, Math.min(SCALES.length - 1, i));
    if (frame) frame.style.setProperty('--msh-scale', SCALES[i]);
    /* تكبير فوق ١: نسمح للسطر يتكسّر حتى لا تُقصّ آخر كلمة */
    if (SCALES[i] > 1) document.documentElement.setAttribute('data-msh-zoom', 'in');
    else document.documentElement.removeAttribute('data-msh-zoom');
    setTimeout(function () { fitCard(); if (typeof layoutPage === 'function') layoutPage(); }, 0);
    if (save) ls('jn:msh-scale', String(SCALES[i]));
    if (zoomOut) zoomOut.disabled = i <= 0;
    if (zoomIn) zoomIn.disabled = i >= SCALES.length - 1;
    return i;
  }
  function applyMode(mode, save) {
    document.documentElement.setAttribute('data-msh', mode);
    if (mode === 'fit') document.documentElement.setAttribute('data-msh-full', '1');
    else document.documentElement.removeAttribute('data-msh-full');
    setTimeout(function () { show(current, false); }, 0);   /* إعادة رسم بالبنية المناسبة للوضع */
    if (save) ls('jn:msh-mode', mode);
    if (modeBtn) {
      modeBtn.textContent = mode === 'fit' ? 'خط كبير' : 'صفحة كاملة';
      modeBtn.setAttribute('aria-label', mode === 'fit' ? 'التبديل إلى الخط الكبير' : 'التبديل إلى الصفحة الكاملة');
    }
    return mode;
  }

  var rsz;
  var rsz2;
  window.addEventListener('resize', function () {
    clearTimeout(rsz2);
    rsz2 = setTimeout(function () { cardH = 0; measureDensest(function () { fitCard(); layoutPage(); }); }, 200);
  });
  var scaleIdx = SCALES.indexOf(parseFloat(ls('jn:msh-scale') || '1'));
  if (scaleIdx < 0) scaleIdx = 2;
  applyScale(scaleIdx, false);
  var isMobile = window.matchMedia('(max-width:560px)').matches;
  var mode = ls('jn:msh-mode') || 'scroll';   /* الافتراضي: الوضع العادي بالأدوات ظاهرة */
  applyMode(mode, false);

  if (zoomIn) zoomIn.addEventListener('click', function () { scaleIdx = applyScale(scaleIdx + 1, true); });
  if (zoomOut) zoomOut.addEventListener('click', function () { scaleIdx = applyScale(scaleIdx - 1, true); });
  var exitFull = document.getElementById('mshExitFull');
  if (exitFull) exitFull.addEventListener('click', function () { applyMode('scroll', true); });
  if (modeBtn) modeBtn.addEventListener('click', function () {
    applyMode(document.documentElement.getAttribute('data-msh') === 'fit' ? 'scroll' : 'fit', true);
  });

  /* بصمة البناء: تتقرأ من build.json عشان ما تقيسش بناء قديم */
  fetch(ROOT + 'build.json', { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : null; })
    .then(function (b) {
      if (!b || !b.build) return;
      var m = document.querySelector('meta[name="build"]');
      if (m) m.setAttribute('content', b.build);
    }).catch(function () {});

  measureDensest(function () { fitCard(); show(pageFromHash(), false); });
})();
