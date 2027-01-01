/* ============================================================
   عالم جَنَّة — خلفية مكانية حية (Canvas 2D)
   أفق نوراني + شبكة منظورية بنقطة تلاشي تتبع الماوس + جزيئات متوصلة + بارالاكس
   Chrome 109 / Windows 7 safe: لا WebGL، لا color-mix، لا مكتبات.
   الأداء: DPR ≤ 1.35 · إيقاف عند إخفاء التبويب · احترام prefers-reduced-motion
            موبايل: ٢٤ جزيء و١٠ صفوف شبكة.
   ============================================================ */
(function () {
  'use strict';

  var canvas = document.getElementById('jn-world');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  if (!ctx) return;

  var reduce = false;
  try {
    reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  } catch (e) {}

  var w = 0, h = 0, dpr = 1;
  var mx = 0.5, my = 0.4, tx = 0.5, ty = 0.4;
  var t0 = Date.now();
  var raf = 0;
  var running = false;
  var particles = [];
  var N = 52, ROWS = 16, COLS = 18;
  var LINK = 118;
  var small = false;
  var lightMode = false;

  function palette() {
    lightMode = document.documentElement.getAttribute('data-theme') === 'light';
    return lightMode ? {
      bg: '#f3eee2',
      haloA: 'rgba(196,164,92,0.42)',
      haloB: 'rgba(196,164,92,0.13)',
      blue: 'rgba(176,196,216,0.50)',
      blueB: 'rgba(176,196,216,0.20)',
      beam1: 'rgba(196,164,92,0.10)',
      beam2: 'rgba(140,168,196,0.07)',
      fadeBase: '243,238,226',
      rowGold: '125,95,31',
      rowPale: '110,110,100',
      colGold: '125,95,31',
      horizon: 'rgba(196,164,92,0.40)',
      dot: 'rgba(125,95,31,0.70)',
      dotWarm: 'rgba(150,110,40,0.85)',
      dotGlow: 'rgba(125,95,31,0.10)',
      dotGlowWarm: 'rgba(150,110,40,0.12)',
      link: '125,95,31'
    } : {
      bg: '#040711',
      haloA: 'rgba(245,196,81,0.40)',
      haloB: 'rgba(233,196,111,0.17)',
      blue: 'rgba(18,36,77,0.55)',
      blueB: 'rgba(18,36,77,0.22)',
      beam1: 'rgba(233,196,111,0.08)',
      beam2: 'rgba(160,180,220,0.045)',
      fadeBase: '4,7,17',
      rowGold: '233,196,111',
      rowPale: '198,202,198',
      colGold: '233,196,111',
      horizon: 'rgba(245,196,81,0.36)',
      dot: 'rgba(233,196,111,0.82)',
      dotWarm: 'rgba(248,229,176,0.95)',
      dotGlow: 'rgba(233,196,111,0.12)',
      dotGlowWarm: 'rgba(248,229,176,0.16)',
      link: '233,196,111'
    };
  }

  function rand(a, b) { return a + Math.random() * (b - a); }

  function resize() {
    w = window.innerWidth || document.documentElement.clientWidth || 360;
    h = window.innerHeight || document.documentElement.clientHeight || 640;
    dpr = Math.min(window.devicePixelRatio || 1, 1.35);
    canvas.width = Math.max(1, Math.floor(w * dpr));
    canvas.height = Math.max(1, Math.floor(h * dpr));
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    small = w < 600;
    N = small ? 24 : 76;
    ROWS = small ? 10 : 16;
    COLS = 18;
  }

  function spawn() {
    particles = [];
    for (var i = 0; i < N; i++) {
      particles.push({
        x: rand(0, w),
        y: rand(0, h),
        vx: rand(-0.42, 0.42),
        vy: rand(-0.3, 0.3),
        r: rand(1.0, 2.6),
        warm: i % 4 === 0,
        p: rand(0, Math.PI * 2)
      });
    }
  }

  /* توهجات شعاعية: ذهبي + كحلي */
  function aurora(time, P) {
    var g1 = ctx.createRadialGradient(w * 0.78, h * 0.02, 20, w * 0.78, h * 0.02, Math.max(w, h) * 0.66);
    g1.addColorStop(0, P.haloA);
    g1.addColorStop(0.38, P.haloB);
    g1.addColorStop(1, 'rgba(' + P.fadeBase + ',0)');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, w, h);

    var g2 = ctx.createRadialGradient(w * 0.12, h * 0.12, 10, w * 0.12, h * 0.12, Math.max(w, h) * 0.6);
    g2.addColorStop(0, P.blue);
    g2.addColorStop(0.44, P.blueB);
    g2.addColorStop(1, 'rgba(' + P.fadeBase + ',0)');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, w, h);

    var bx = w * (0.54 + Math.sin(time * 0.00026) * 0.12);
    var beam = ctx.createLinearGradient(bx - 130, 0, bx + 180, h);
    beam.addColorStop(0, 'rgba(' + P.rowGold + ',0)');
    beam.addColorStop(0.34, P.beam1);
    beam.addColorStop(0.66, P.beam2);
    beam.addColorStop(1, 'rgba(' + P.fadeBase + ',0)');
    ctx.fillStyle = beam;
    ctx.fillRect(0, 0, w, h);
  }

  function project(x, z, horizon, vanishX) {
    var depth = 1 / (z + 0.18);
    var px = vanishX + (x - vanishX) * depth * 1.5;
    var py = horizon + (h - horizon) * Math.min(1, depth * 0.9);
    return { x: px, y: py, a: Math.max(0.05, Math.min(0.62, depth * 0.46)) };
  }

  /* شبكة منظورية: الأفق ٤٦٪ · الصفوف تزحف ناحية المشاهد · نقطة التلاشي تتبع الماوس */
  function grid(time, P) {
    var horizon = h * 0.46;
    var vanishX = w * (0.5 + (mx - 0.5) * 0.16);
    var drift = reduce ? 0.35 : (time * 0.00038) % 1;
    var i, z, p1, p2;

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, horizon - 54, w, h - horizon + 56);
    ctx.clip();

    for (i = 0; i <= ROWS; i++) {
      z = ((i + drift) / ROWS);
      z = z * z * 2.3 + 0.08;
      p1 = project(-w * 0.34, z, horizon, vanishX);
      p2 = project(w * 1.34, z, horizon, vanishX);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.strokeStyle = i % 3 === 0
        ? 'rgba(' + P.rowGold + ',' + Math.min(0.9, p1.a * 1.75).toFixed(3) + ')'
        : 'rgba(' + P.rowPale + ',' + (p1.a * 0.72).toFixed(3) + ')';
      ctx.lineWidth = i < 3 ? 1.7 : 1.15;
      ctx.stroke();
    }

    for (i = 0; i <= COLS; i++) {
      var x = (i / COLS) * w;
      p2 = project(x, 2.6, horizon, vanishX);
      ctx.beginPath();
      ctx.moveTo(vanishX + (x - vanishX) * 0.07, horizon);
      ctx.lineTo(p2.x, Math.max(p2.y, h + 8));
      ctx.strokeStyle = 'rgba(' + P.colGold + ',' + (0.115 + (i % 4 === 0 ? 0.14 : 0)).toFixed(3) + ')';
      ctx.lineWidth = i % 4 === 0 ? 1.6 : 1;
      ctx.stroke();
    }

    var glow = ctx.createLinearGradient(0, horizon - 10, 0, horizon + 96);
    glow.addColorStop(0, 'rgba(' + P.rowGold + ',0)');
    glow.addColorStop(0.32, P.horizon);
    glow.addColorStop(1, 'rgba(' + P.fadeBase + ',0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, horizon - 10, w, 106);

    var fade = ctx.createLinearGradient(0, horizon - 54, 0, horizon + 62);
    fade.addColorStop(0, 'rgba(' + P.fadeBase + ',1)');
    fade.addColorStop(0.42, 'rgba(' + P.fadeBase + ',0.55)');
    fade.addColorStop(1, 'rgba(' + P.fadeBase + ',0)');
    ctx.fillStyle = fade;
    ctx.fillRect(0, horizon - 54, w, 118);
    ctx.restore();
  }

  function dust(time, animate, P) {
    var i, j, p, q, dx, dy, dist;
    var pullX = (mx - 0.5) * 18;
    var pullY = (my - 0.5) * 12;

    for (i = 0; i < particles.length; i++) {
      p = particles[i];
      if (animate) {
        p.x += p.vx + Math.sin(time * 0.0009 + p.p) * 0.13;
        p.y += p.vy + Math.cos(time * 0.0008 + p.p) * 0.09;
        p.x += (mx * w - p.x) * 0.0009;
        p.y += (my * h - p.y) * 0.0007;
        if (p.x < -14) p.x = w + 14;
        if (p.x > w + 14) p.x = -14;
        if (p.y < -14) p.y = h + 14;
        if (p.y > h + 14) p.y = -14;
      }
    }

    ctx.lineWidth = 1;
    for (i = 0; i < particles.length; i++) {
      p = particles[i];
      for (j = i + 1; j < particles.length; j++) {
        q = particles[j];
        dx = p.x - q.x;
        dy = p.y - q.y;
        dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < LINK) {
          ctx.strokeStyle = 'rgba(' + P.link + ',' + ((1 - dist / LINK) * 0.48).toFixed(3) + ')';
          ctx.beginPath();
          ctx.moveTo(p.x + pullX * 0.16, p.y + pullY * 0.16);
          ctx.lineTo(q.x + pullX * 0.16, q.y + pullY * 0.16);
          ctx.stroke();
        }
      }
    }

    for (i = 0; i < particles.length; i++) {
      p = particles[i];
      ctx.beginPath();
      ctx.fillStyle = p.warm ? P.dotWarm : P.dot;
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.fillStyle = p.warm ? P.dotGlowWarm : P.dotGlow;
      ctx.arc(p.x, p.y, p.r * 4.0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function frame() {
    if (!running) return;
    var time = Date.now() - t0;
    var P = palette();
    mx += (tx - mx) * 0.055;
    my += (ty - my) * 0.055;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = P.bg;
    ctx.fillRect(0, 0, w, h);
    aurora(time, P);
    grid(time, P);
    dust(time, !reduce, P);
    if (!reduce) raf = window.requestAnimationFrame(frame);
  }

  function start() {
    if (running) return;
    running = true;
    if (reduce) frame();
    else raf = window.requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
    if (raf) window.cancelAnimationFrame(raf);
    raf = 0;
  }

  function onMove(e) {
    var x = e.clientX, y = e.clientY;
    if (typeof x !== 'number') return;
    tx = Math.max(0, Math.min(1, x / Math.max(1, w)));
    ty = Math.max(0, Math.min(1, y / Math.max(1, h)));
  }

  resize();
  spawn();
  start();

  window.addEventListener('resize', function () { resize(); spawn(); if (reduce) frame(); });
  window.addEventListener('orientationchange', function () { resize(); spawn(); if (reduce) frame(); });
  window.addEventListener('mousemove', onMove, { passive: true });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stop();
    else start();
  });

  try {
    var themeWatch = new MutationObserver(function () { if (reduce) frame(); });
    themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  } catch (e3) {}

  try {
    if (window.matchMedia) {
      var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      var onMq = function () { reduce = !!mq.matches; stop(); start(); };
      if (mq.addEventListener) mq.addEventListener('change', onMq);
      else if (mq.addListener) mq.addListener(onMq);
    }
  } catch (e2) {}
})();
