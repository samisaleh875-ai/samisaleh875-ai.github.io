/* جَنَّة — أزرار الواجهة: الوضع الليلي/النهاري + لوحة الألوان + لوحة الخطوط */
(function () {
  'use strict';
  var D = document.documentElement;
  function theme() { return D.getAttribute('data-theme') === 'light' ? 'light' : 'dark'; }
  function setIcon() {
    var sv = document.getElementById('t-ico');
    if (sv) {
      var want = theme() === 'light' ? '#ni-moon' : '#ni-sun';
      var u = sv.querySelector('use');
      if (!u) { sv.innerHTML = '<use href="' + want + '"/>'; }
      else if (u.getAttribute('href') !== want) { u.setAttribute('href', want); }
    }
    var m = document.getElementById('meta-tc');
    if (m) m.setAttribute('content', theme() === 'light' ? '#eef1f7' : '#050d1c');
  }
  function setTheme(t) {
    D.setAttribute('data-theme', t === 'light' ? 'light' : 'dark');
    try { localStorage.setItem('jn.theme', t === 'light' ? 'light' : 'dark'); } catch (e) {}
    setIcon();
  }
  /* طبّق المحفوظ أول ما الصفحة تحمّل */
  try {
    var saved = localStorage.getItem('jn.theme');
    if (saved === 'light' || saved === 'dark') D.setAttribute('data-theme', saved);
  } catch (e) {}
  setIcon();

  var sheet = null, panel = null;
  function closeSheet() { if (sheet) sheet.classList.remove('open'); }
  function closePanel() { if (panel) { panel.hidden = true; var b = document.getElementById('jn-fontbtn'); if (b) b.setAttribute('aria-expanded', 'false'); } }

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;

    var tb = t.closest('#t-btn');
    if (tb) { e.preventDefault(); e.stopPropagation(); setTheme(theme() === 'light' ? 'dark' : 'light'); return; }

    var cb = t.closest('#c-open,#c-open-m');
    if (cb) {
      e.preventDefault(); e.stopPropagation();
      sheet = sheet || document.getElementById('c-sheet');
      panel = panel || document.getElementById('jn-fontpanel');
      closePanel();
      if (sheet) sheet.classList.toggle('open');
      return;
    }

    var fb = t.closest('#jn-fontbtn');
    if (fb) {
      e.preventDefault(); e.stopPropagation();
      panel = panel || document.getElementById('jn-fontpanel');
      sheet = sheet || document.getElementById('c-sheet');
      closeSheet();
      if (panel) {
        panel.hidden = !panel.hidden;
        fb.setAttribute('aria-expanded', panel.hidden ? 'false' : 'true');
      }
      return;
    }

    /* ضغطة برّه اللوحة تقفلها */
    if (panel && !panel.hidden && !t.closest('#jn-fontpanel')) closePanel();
    if (sheet && sheet.classList.contains('open') && !t.closest('#c-sheet')) closeSheet();
  }, true);

  setTimeout(setIcon, 400);
  setTimeout(setIcon, 1500);
  try {
    var btn = document.getElementById('t-btn');
    if (btn && window.MutationObserver) {
      new MutationObserver(function () { setIcon(); }).observe(btn, { childList: true, subtree: true, attributes: true, attributeFilter: ['href'] });
    }
  } catch (e) {}

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closePanel(); closeSheet(); }
  });
})();
