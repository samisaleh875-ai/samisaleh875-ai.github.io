/* ============================================================
   جَنَّة القرءان — سماء السور
   ١١٤ نجمة، كل نجمة سورة. Canvas 2D فقط — صفر مكتبات.
   حجم النجمة من عدد آيات السورة، والموضع ثابت (توزيع ذهبي).
   الحركة نبض بطيء جدًا، وتتوقف تمامًا مع prefers-reduced-motion.
   ============================================================ */
(function () {
  'use strict';

  var canvas = document.getElementById('skyCanvas');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  var label = document.getElementById('skyLabel');
  var meta = document.getElementById('skyMeta');
  var dataEl = document.getElementById('skyData');
  if (!dataEl) return;

  var surahs = [];
  try { surahs = JSON.parse(dataEl.textContent); } catch (e) { return; }
  if (!surahs.length) return;

  var ROOT = window.JN_ROOT || '';
  var reduce = false;
  try { reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) {}

  var GOLD = '#e9c46f';
  var stars = [];
  var hovered = null;
  var w = 0, h = 0, dpr = 1;

  function nf(n) {
    try { return new Intl.NumberFormat('ar-EG', { useGrouping: false }).format(n); } catch (e) { return String(n); }
  }

  /* توزيع ذهبي: زاوية ١٣٧٫٥° — يملأ القرص بلا تجمّع */
  function layout() {
    var maxAyah = 286;
    var count = surahs.length;
    var cx = w / 2, cy = h / 2;
    var maxR = Math.min(w, h) * 0.44;
    stars = surahs.map(function (s, i) {
      var t = (i + 0.5) / count;
      var r = maxR * Math.sqrt(t);
      var a = i * 2.399963229728653;
      var size = 2.2 + 7.2 * Math.pow(s.ayahs / maxAyah, 0.45);
      return {
        n: s.n, name: s.name, ayahs: s.ayahs, type: s.type,
        x: cx + Math.cos(a) * r,
        y: cy + Math.sin(a) * r,
        r: size,
        phase: (i % 32) / 32 * Math.PI * 2
      };
    });
    /* هدف اللمس لا يقل عن ١٦ نصف قطر (٣٢px قطرًا) */
    stars.forEach(function (s) { s.hit = Math.max(16, s.r + 8); });
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    var rect = canvas.getBoundingClientRect();
    w = Math.max(280, rect.width);
    h = Math.max(320, rect.height);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    layout();
    draw(0);
  }

  function draw(t) {
    ctx.clearRect(0, 0, w, h);

    /* هالة مركزية خفيفة */
    var g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.min(w, h) * 0.5);
    g.addColorStop(0, 'rgba(233,196,111,.10)');
    g.addColorStop(1, 'rgba(233,196,111,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      var pulse = reduce ? 0.72 : 0.58 + 0.28 * (0.5 + 0.5 * Math.sin(t / 8000 * Math.PI * 2 + s.phase));
      var isHover = hovered && hovered.n === s.n;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r + (isHover ? 2.5 : 0), 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(233,196,111,' + (isHover ? 1 : pulse) + ')';
      ctx.fill();

      if (isHover) {
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r + 9, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(233,196,111,.55)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
  }

  function frame(t) {
    draw(t);
    if (!reduce) window.requestAnimationFrame(frame);
  }

  function at(x, y) {
    var best = null, bestD = Infinity;
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      var d = Math.hypot(s.x - x, s.y - y);
      if (d <= s.hit && d < bestD) { bestD = d; best = s; }
    }
    return best;
  }

  function showLabel(s) {
    if (!label || !meta) return;
    if (!s) { label.textContent = ''; meta.textContent = ''; return; }
    label.textContent = s.name;
    meta.textContent = nf(s.ayahs) + ' آية · ' + (s.type === 'Meccan' ? 'مكية' : 'مدنية');
  }

  function localPoint(ev) {
    var rect = canvas.getBoundingClientRect();
    return { x: ev.clientX - rect.left, y: ev.clientY - rect.top };
  }

  canvas.addEventListener('mousemove', function (ev) {
    var p = localPoint(ev);
    var s = at(p.x, p.y);
    if ((s && s.n) !== (hovered && hovered.n)) {
      hovered = s;
      showLabel(s);
      canvas.style.cursor = s ? 'pointer' : 'default';
      if (reduce) draw(0);
    }
  });

  canvas.addEventListener('mouseleave', function () {
    hovered = null; showLabel(null); if (reduce) draw(0);
  });

  canvas.addEventListener('click', function (ev) {
    var p = localPoint(ev);
    var s = at(p.x, p.y);
    if (s) window.location.href = ROOT + 'surah/' + s.n + '.html';
  });

  canvas.addEventListener('touchstart', function (ev) {
    if (!ev.touches || !ev.touches.length) return;
    var p = localPoint(ev.touches[0]);
    var s = at(p.x, p.y);
    showLabel(s);
    if (s) {
      hovered = s;
      if (reduce) draw(0);
      ev.preventDefault();
      window.location.href = ROOT + 'surah/' + s.n + '.html';
    }
  }, { passive: false });

  window.addEventListener('resize', resize);
  resize();
  window.requestAnimationFrame(frame);
})();
