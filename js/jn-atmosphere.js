/* Jannat live atmosphere — restrained navy/gold motion layer.
   Canvas only: no external libraries, no content/data changes. */
(function () {
  "use strict";
  if (window.__jnAtmosphere) return;
  window.__jnAtmosphere = true;

  function start() {
    if (!document.body || document.getElementById("jn-live-atmosphere")) return;
    var canvas = document.createElement("canvas");
    canvas.id = "jn-live-atmosphere";
    canvas.setAttribute("aria-hidden", "true");
    canvas.setAttribute("role", "presentation");
    canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;z-index:0;pointer-events:none;opacity:.19;mix-blend-mode:screen;";
    document.body.insertBefore(canvas, document.body.firstChild);

    var css = document.createElement("style");
    css.id = "jn-live-atmosphere-css";
    css.textContent =
      "#jn-live-atmosphere{display:block!important;contain:strict!important}" +
      "html[data-jn-theme='light'] #jn-live-atmosphere,html:not([data-jn-theme='dark']):not([data-jn-dark='1']) #jn-live-atmosphere{opacity:.075!important;mix-blend-mode:multiply!important}" +
      "@media(max-width:700px){#jn-live-atmosphere{opacity:.11!important}}" +
      "@media(prefers-reduced-motion:reduce){#jn-live-atmosphere{opacity:.045!important}}";
    document.head.appendChild(css);

    var ctx = canvas.getContext("2d", { alpha: true, desynchronized: true });
    if (!ctx) { canvas.remove(); return; }
    var w = 0, h = 0, dpr = 1, raf = 0, last = 0, tick = 0;
    var pointer = { x: -1000, y: -1000, active: false };
    var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var small = window.matchMedia && window.matchMedia("(max-width: 700px)").matches;
    var count = small ? 24 : 52, particles = [];

    function resize() {
      w = Math.max(1, window.innerWidth);
      h = Math.max(1, window.innerHeight);
      dpr = Math.min(window.devicePixelRatio || 1, small ? 1.15 : 1.5);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      particles = [];
      for (var i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * w, y: Math.random() * h,
          z: .25 + Math.random() * .75,
          r: .45 + Math.random() * 1.15,
          phase: Math.random() * Math.PI * 2,
          speed: .08 + Math.random() * .22
        });
      }
    }

    function line(x1, y1, x2, y2, alpha, width) {
      ctx.strokeStyle = "rgba(218,183,111," + alpha + ")";
      ctx.lineWidth = width || .7;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    }

    function draw(now) {
      if (document.hidden) { raf = 0; return; }
      if (now - last < (reduced ? 1000 : 32)) { raf = requestAnimationFrame(draw); return; }
      var dt = Math.min(40, now - (last || now)); last = now; tick += dt * .00022;
      ctx.clearRect(0, 0, w, h);

      /* Architectural perspective grid, kept deliberately faint. */
      var horizon = h * .53, vanX = w * .5 + (pointer.active ? (pointer.x - w * .5) * .025 : 0);
      var bottom = h * 1.16;
      for (var i = -9; i <= 9; i++) {
        var bx = vanX + i * w * .105;
        line(vanX, horizon, bx, bottom, .12, .65);
      }
      for (var j = 1; j <= 9; j++) {
        var t = j / 9, yy = horizon + (bottom - horizon) * t * t;
        line(0, yy, w, yy, .08 + t * .035, .55);
      }

      /* Soft orbital arcs framing the page, with no rainbow hues. */
      ctx.save();
      ctx.translate(w * .5, h * .32);
      ctx.strokeStyle = "rgba(218,183,111,.13)";
      ctx.lineWidth = .8;
      for (var a = 0; a < 3; a++) {
        ctx.beginPath();
        ctx.ellipse(0, 0, w * (.24 + a * .075), h * (.12 + a * .035), 0, Math.PI * 1.04, Math.PI * 1.96);
        ctx.stroke();
      }
      ctx.restore();

      for (var p = 0; p < particles.length; p++) {
        var q = particles[p];
        if (!reduced) {
          q.y -= q.speed * dt * .018 * q.z;
          q.x += Math.sin(tick * 2 + q.phase) * .12 * q.z;
          if (q.y < -8) { q.y = h + 8; q.x = Math.random() * w; }
        }
        var dx = pointer.x - q.x, dy = pointer.y - q.y, dist = Math.sqrt(dx * dx + dy * dy);
        var near = pointer.active && dist < 145;
        var alpha = .18 + (Math.sin(tick * 4 + q.phase) + 1) * .13;
        ctx.fillStyle = "rgba(239,211,151," + (near ? alpha + .22 : alpha) + ")";
        ctx.beginPath(); ctx.arc(q.x, q.y, q.r * (near ? 1.35 : 1), 0, Math.PI * 2); ctx.fill();
        if (near) line(q.x, q.y, pointer.x, pointer.y, .11 * (1 - dist / 145), .55);
      }
      raf = requestAnimationFrame(draw);
    }

    function wake() { if (!raf && !document.hidden) { last = 0; raf = requestAnimationFrame(draw); } }
    function sleep() { if (raf) cancelAnimationFrame(raf); raf = 0; }
    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("pointermove", function (e) {
      if (e.pointerType === "touch") return;
      pointer.x = e.clientX; pointer.y = e.clientY; pointer.active = true;
    }, { passive: true });
    window.addEventListener("pointerleave", function () { pointer.active = false; }, { passive: true });
    document.addEventListener("visibilitychange", function () { if (document.hidden) sleep(); else wake(); });
    resize();
    if (!reduced) wake();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();