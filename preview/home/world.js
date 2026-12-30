(function () {
  'use strict';

  /* ============ ١) الليل: نجوم وغبار ذهبي خفيف وراء كل شيء ============ */
  (function sky() {
    var c = document.getElementById('sky');
    if (!c || !c.getContext) return;
    var ctx = c.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = 0, h = 0, parts = [];
    var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function resize() {
      w = window.innerWidth; h = window.innerHeight;
      c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
      c.style.width = w + 'px'; c.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.round(Math.min(90, Math.max(40, w / 12)));
      parts = [];
      for (var i = 0; i < n; i++) {
        parts.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: 0.5 + Math.random() * 1.4,
          vy: 0.05 + Math.random() * 0.22,
          vx: (Math.random() - 0.5) * 0.06,
          a: 0.10 + Math.random() * 0.45,
          ph: Math.random() * 6.28
        });
      }
    }

    function draw(t) {
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        var tw = still ? p.a : p.a * (0.62 + 0.38 * Math.sin(t / 1400 + p.ph));
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, 6.2832);
        ctx.fillStyle = 'rgba(255,230,168,' + tw.toFixed(3) + ')';
        ctx.fill();
      }
    }

    function step(t) {
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        p.y -= p.vy; p.x += p.vx;
        if (p.y < -4) { p.y = h + 4; p.x = Math.random() * w; }
        if (p.x < -4) p.x = w + 4;
        if (p.x > w + 4) p.x = -4;
      }
      draw(t);
      requestAnimationFrame(step);
    }

    resize();
    window.addEventListener('resize', function () { resize(); draw(0); });
    if (still) { draw(0); } else { requestAnimationFrame(step); }
  })();

  /* ============ ٢) المصحف: صفحة حقيقية تنقلب ============ */
  var TOTAL = 604, LOCAL_MAX = 8, page = 1, busy = false;
  var imgR = document.getElementById('imgR'),
      imgL = document.getElementById('imgL'),
      turner = document.getElementById('turner'),
      imgF = document.getElementById('imgF'),
      imgB = document.getElementById('imgB'),
      book = document.getElementById('book'),
      pgEl = document.getElementById('pg'),
      srEl = document.getElementById('sr'),
      nextBtn = document.getElementById('next'),
      prevBtn = document.getElementById('prev');

  if (!imgR || !nextBtn) return;

  function pad(n) { n = String(n); while (n.length < 3) { n = '0' + n; } return n; }
  function src(p) {
    return p <= LOCAL_MAX
      ? 'assets/mushaf/' + pad(p) + '.webp'
      : 'https://samisaleh875-ai.github.io/mushaf/hafs/' + pad(p) + '.webp';
  }
  function ar(v) {
    return String(v).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; });
  }
  function spread() { return window.innerWidth > 760; }
  function surahOf(p) {
    var map = window.PAGE2SURAH, list = window.SURAHS;
    if (!map || !list) return '';
    var s = map[String(p)];
    return s ? (list[s - 1] || '') : '';
  }

  function sync() {
    var sp = spread();
    var last = sp ? Math.min(page + 1, TOTAL) : page;
    pgEl.innerHTML = (last !== page ? ar(page) + ' – ' + ar(last) : ar(page)) +
                     ' <i>من ' + ar(TOTAL) + '</i>';
    var names = [], p;
    for (p = page; p <= last; p++) {
      var n = surahOf(p);
      if (n && names.indexOf(n) < 0) names.push(n);
    }
    srEl.textContent = names.join(' · ');
    prevBtn.disabled = page <= 1;
    nextBtn.disabled = (sp ? page + 2 : page + 1) > TOTAL;
  }

  function load(url) {
    var im = new Image();
    im.src = url;
    return im;
  }

  function fadeSwap(el, url) {
    el.style.opacity = '0';
    var im = load(url);
    var done = function () {
      el.src = url;
      setTimeout(function () { el.style.opacity = '1'; }, 40);
    };
    if (im.complete && im.naturalWidth) { setTimeout(done, 200); }
    else { im.onload = function () { setTimeout(done, 60); }; im.onerror = function () { el.style.opacity = '1'; }; }
  }

  function forward() {
    if (busy) return;
    var sp = spread();
    var step = sp ? 2 : 1;
    var np = page + step;
    if (np > TOTAL) return;
    busy = true;

    if (!sp) {
      imgF.src = src(page);
      imgB.src = src(np);
      flipSingle(np, function () { page = np; sync(); busy = false; load(src(page + 1)); });
      return;
    }

    var curL = page + 1, newR = np, newL = Math.min(np + 1, TOTAL);
    imgF.src = src(curL);
    imgB.src = src(newR);
    imgL.src = src(newL);

    turner.className = 'turner side-left on';
    turner.style.transition = 'none';
    turner.style.transform = 'rotateY(0deg)';
    void turner.offsetWidth;
    turner.style.transition = 'transform .60s cubic-bezier(.42,.05,.2,1)';
    turner.style.transform = 'rotateY(-180deg)';

    setTimeout(function () {
      imgR.src = src(newR);
      imgL.src = src(newL);
      page = np;
      turner.className = 'turner';
      turner.style.transition = 'none';
      turner.style.transform = 'rotateY(0deg)';
      sync();
      busy = false;
      load(src(page + 2));
    }, 620);
  }

  function back() {
    if (busy) return;
    var sp = spread();
    var step = sp ? 2 : 1;
    var np = page - step;
    if (np < 1) return;
    busy = true;

    if (!sp) {
      imgF.src = src(page);
      imgB.src = src(np);
      flipSingle(np, function () { page = np; sync(); busy = false; });
      return;
    }

    var curR = page, newL = np + 1, newR = np;
    imgF.src = src(curR);
    imgB.src = src(newL);
    imgR.src = src(newR);

    turner.className = 'turner side-right on';
    turner.style.transition = 'none';
    turner.style.transform = 'rotateY(0deg)';
    void turner.offsetWidth;
    turner.style.transition = 'transform .60s cubic-bezier(.42,.05,.2,1)';
    turner.style.transform = 'rotateY(180deg)';

    setTimeout(function () {
      imgR.src = src(newR);
      imgL.src = src(newL);
      page = np;
      turner.className = 'turner';
      turner.style.transition = 'none';
      turner.style.transform = 'rotateY(0deg)';
      sync();
      busy = false;
    }, 620);
  }

  /* صفحة واحدة على الهاتف: تنقلب نصفين حول حرفها الأيسر */
  function flipSingle(np, done) {
    turner.className = 'turner side-right on';
    turner.style.transition = 'none';
    turner.style.transform = 'rotateY(0deg)';
    void turner.offsetWidth;
    turner.style.transition = 'transform .26s cubic-bezier(.45,.05,.55,.95)';
    turner.style.transform = 'rotateY(-90deg)';
    setTimeout(function () {
      imgR.src = src(np);
      imgF.src = src(np);
      turner.style.transition = 'none';
      turner.style.transform = 'rotateY(90deg)';
      void turner.offsetWidth;
      turner.style.transition = 'transform .30s cubic-bezier(.2,.6,.3,1)';
      turner.style.transform = 'rotateY(0deg)';
      setTimeout(function () {
        turner.className = 'turner';
        turner.style.transition = 'none';
        turner.style.transform = 'rotateY(0deg)';
        if (done) done();
      }, 320);
    }, 270);
  }

  nextBtn.addEventListener('click', forward);
  prevBtn.addEventListener('click', back);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') { forward(); }
    else if (e.key === 'ArrowRight') { back(); }
  });

  var rt;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(function () {
      if (!spread()) { imgL.src = src(Math.min(page + 1, TOTAL)); }
      sync();
    }, 150);
  });

  sync();
})();
