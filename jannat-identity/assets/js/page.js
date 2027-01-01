/* ============================================================
   جَنَّة القرءان — تفاعل صفحة السورة
   السمة وحجم الخط + تثبيت الآية المطلوبة من البحث + التنقل بالأسهم.
   النص مكتوب في الصفحة وقت البناء، فلا جلب بيانات هنا.
   ============================================================ */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  function LS(k, v) {
    try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; }
  }
  function nf(n) {
    try { return new Intl.NumberFormat('ar-EG', { useGrouping: false }).format(n); }
    catch (e) { return String(n); }
  }

  /* ---------------- السمة ---------------- */
  var THEMES = ['night', 'light', 'dim', 'contrast'];
  var LABEL = { night: 'الوضع الليلي', light: 'الوضع الفاتح', dim: 'وضع مريح منخفض الإضاءة', contrast: 'تباين عالٍ' };

  function setTheme(t) {
    if (THEMES.indexOf(t) < 0) t = 'night';
    document.documentElement.setAttribute('data-theme', t);
    LS('jn:theme', t);
    var b = $('#jnTheme');
    if (b) {
      b.setAttribute('aria-label', 'تغيير المظهر — الحالي: ' + LABEL[t]);
      b.setAttribute('title', LABEL[t]);
    }
  }
  setTheme(LS('jn:theme') || document.documentElement.getAttribute('data-theme') || 'night');
  var tb = $('#jnTheme');
  if (tb) tb.addEventListener('click', function () {
    var cur = document.documentElement.getAttribute('data-theme') || 'night';
    setTheme(THEMES[(THEMES.indexOf(cur) + 1) % THEMES.length]);
  });

  /* ---------------- حجم الخط ---------------- */
  var steps = [100, 112, 125];
  var cur = parseInt(LS('jn:scale') || '100', 10);
  if (steps.indexOf(cur) < 0) cur = 100;

  function applyScale() {
    document.documentElement.style.fontSize = cur + '%';
    LS('jn:scale', String(cur));
    var b = $('#jnScale');
    if (b) {
      b.setAttribute('aria-label', 'حجم الخط — الحالي ' + nf(cur) + '٪');
      b.setAttribute('title', 'حجم الخط: ' + nf(cur) + '٪');
    }
  }
  applyScale();
  var sb = $('#jnScale');
  if (sb) sb.addEventListener('click', function () {
    cur = steps[(steps.indexOf(cur) + 1) % steps.length];
    applyScale();
  });

  /* ---------------- الآية المطلوبة من نتيجة بحث ---------------- */
  function focusHash() {
    var h = window.location.hash;
    if (!h || h.indexOf('#a') !== 0) return;
    var node = document.getElementById(h.slice(1));
    if (!node) return;
    node.classList.add('is-hit');
    try { node.scrollIntoView({ block: 'center' }); } catch (e) { node.scrollIntoView(); }
  }
  window.addEventListener('hashchange', focusHash);
  focusHash();

  /* ---------------- التنقل بين السور بالأسهم ---------------- */
  document.addEventListener('keydown', function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    var tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    var prev = $('a[rel="prev"]'), next = $('a[rel="next"]');
    if (e.key === 'ArrowRight' && prev) { window.location.href = prev.href; }
    if (e.key === 'ArrowLeft' && next) { window.location.href = next.href; }
  });
})();
