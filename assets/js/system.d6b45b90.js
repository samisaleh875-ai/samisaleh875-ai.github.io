/* جَنَّةُ القُرءانِ — system.js · سلوك الواجهة (بلا مكتبات) */
(function () {
  'use strict';
  var d = document.documentElement;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  /* ---------- المظهر ---------- */
  var meta = $('#meta-tc'), tico = $('#t-ico');
  function applyTheme(t) {
    d.setAttribute('data-theme', t);
    if (meta) meta.setAttribute('content', t === 'light' ? '#eef1f7' : '#050d1c');
    if (tico) tico.innerHTML = '<use href="#i-' + (t === 'light' ? 'sun' : 'moon') + '"/>';
    try { localStorage.setItem('jn.theme', t); } catch (e) {}
  }
  applyTheme(d.getAttribute('data-theme') || 'dark');
  var tb = $('#t-btn');
  if (tb) tb.addEventListener('click', function () {
    applyTheme(d.getAttribute('data-theme') === 'light' ? 'dark' : 'light');
  });

  /* ---------- حجم الخط ---------- */
  var FS_MAX = 3;
  function applyFs(n) {
    n = Math.max(0, Math.min(FS_MAX, n | 0));
    if (n) d.setAttribute('data-fs', String(n)); else d.removeAttribute('data-fs');
    try { localStorage.setItem('jn.fs', String(n)); } catch (e) {}
    return n;
  }
  var fs = 0;
  try { fs = parseInt(localStorage.getItem('jn.fs') || '0', 10) || 0; } catch (e) {}
  fs = applyFs(fs);
  document.addEventListener('click', function (e) {
    var t = e.target;
    while (t && t !== document) {
      if (t.getAttribute && t.getAttribute('data-fs-step')) {
        fs = applyFs(fs + parseInt(t.getAttribute('data-fs-step'), 10));
        return;
      }
      t = t.parentNode;
    }
  });

  /* ---------- الهيدر عند التمرير ---------- */
  var hdr = $('#hdr'), tick = false;
  function onScroll() {
    if (tick) return; tick = true;
    requestAnimationFrame(function () {
      if (hdr) hdr.classList.toggle('stuck', window.pageYOffset > 8);
      tick = false;
    });
  }
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* ---------- الألواح ---------- */
  var lastFocus = null;
  function open(id) {
    var s = document.getElementById(id); if (!s) return;
    lastFocus = document.activeElement;
    s.classList.add('open'); document.body.classList.add('locked');
    var f = s.querySelector('a,button'); if (f) f.focus();
  }
  function close(s) {
    if (!s) return;
    s.classList.remove('open'); document.body.classList.remove('locked');
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) {} }
  }
  $$('.sheet').forEach(function (s) {
    s.addEventListener('click', function (e) {
      var t = e.target;
      while (t && t !== s) { if (t.hasAttribute && t.hasAttribute('data-close')) { close(s); return; } t = t.parentNode; }
    });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') $$('.sheet.open').forEach(close);
  });
  var lo = $('#l-open'); if (lo) lo.addEventListener('click', function () { open('l-sheet'); });
  var mo = $('#m-open'); if (mo) mo.addEventListener('click', function () { open('m-sheet'); });

  /* ---------- البحث ---------- */
  var q = $('#q'), so = $('#s-open');
  if (so) so.addEventListener('click', function () {
    if (!q) return;
    q.scrollIntoView({ block: 'center', behavior: 'smooth' });
    setTimeout(function () { q.focus(); }, 260);
  });

  var cards = $$('.card'), groups = $$('.group'), nores = $('#nores');
  function filter(v) {
    v = (v || '').trim();
    var low = v.toLowerCase(), shown = 0;
    groups.forEach(function (g) {
      var vis = 0;
      $$('.card', g).forEach(function (c) {
        var hay = (c.getAttribute('data-q') || '') + ' ' + (c.getAttribute('aria-label') || '') + ' ' + (c.getAttribute('href') || '');
        var hit = !v || hay.toLowerCase().indexOf(low) > -1;
        c.hidden = !hit;
        if (hit) { vis++; c.classList.add('in'); }
      });
      g.hidden = vis === 0;
      shown += vis;
    });
    if (nores) nores.hidden = !(v && shown === 0);
  }
  if (q) q.addEventListener('input', function () { filter(q.value); });
  var sf = $('#sform');
  if (sf) sf.addEventListener('submit', function (e) {
    e.preventDefault();
    var v = q ? q.value.trim() : '';
    if (v) { location.href = '/quran/search.html?q=' + encodeURIComponent(v); return; }
    filter('');
    var m = $('#sections'); if (m) m.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  /* ---------- ظهور الكروت ---------- */
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });
    cards.forEach(function (c, i) {
      c.style.transitionDelay = (i % 6) * 26 + 'ms';
      io.observe(c);
    });
  } else {
    cards.forEach(function (c) { c.classList.add('in'); });
  }
  /* شبكة أمان: مهما حصل، كل الكروت تظهر بعد ثانية */
  setTimeout(function () { cards.forEach(function (c) { c.classList.add('in'); }); }, 900);

  /* ---------- اللغة الحالية ---------- */
  try {
    var cur = localStorage.getItem('jannat.lang') || 'ar';
    $$('.langs a').forEach(function (a) {
      if (a.getAttribute('href') === '?lang=' + cur) a.setAttribute('aria-current', 'true');
    });
  } catch (e) {}

  /* ---------- لوحة الخطوط ---------- */
  (function () {
    var panel = document.getElementById('jn-fontpanel');
    var btn = document.getElementById('jn-fontbtn');
    if (!panel || !btn) return;
    function close() { panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); }
    function open() { panel.hidden = false; btn.setAttribute('aria-expanded', 'true'); }
    btn.addEventListener('click', function (e) { e.preventDefault(); panel.hidden ? open() : close(); });
    document.addEventListener('click', function (e) {
      if (panel.hidden) return;
      if (panel.contains(e.target) || btn.contains(e.target)) return;
      close();
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });

    function applyFont(f) {
      if (!f || f === 'jt') d.removeAttribute('data-font');
      else d.setAttribute('data-font', f);
      var bs = panel.querySelectorAll('[data-font-set]');
      for (var i = 0; i < bs.length; i++) {
        bs[i].setAttribute('aria-pressed', bs[i].getAttribute('data-font-set') === (f || 'jt') ? 'true' : 'false');
      }
      try { localStorage.setItem('jn.font', f || 'jt'); } catch (err) {}
    }
    var saved = 'jt';
    try { saved = localStorage.getItem('jn.font') || 'jt'; } catch (err) {}
    applyFont(saved);
    panel.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('[data-font-set]') : null;
      if (!t) return;
      applyFont(t.getAttribute('data-font-set'));
    });
  })();
})();
