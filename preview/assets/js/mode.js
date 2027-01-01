/* ============================================================
   جَنَّة القرءان — زر الوضع النهاري/الليلي
   مستقل عن زر الألوان (زر الألوان = أيقونة الموقع).
   ============================================================ */
(function () {
  'use strict';

  var btn = document.getElementById('jnMode');
  var root = document.documentElement;

  function label(mode) {
    return mode === 'night' ? 'الوضع النهاري' : 'الوضع الليلي';
  }

  function set(mode, save) {
    if (mode !== 'night' && mode !== 'day') mode = 'day';
    root.setAttribute('data-mode', mode);
    if (save) { try { localStorage.setItem('jn:mode', mode); } catch (e) {} }
    if (btn) {
      btn.setAttribute('aria-label', label(mode));
      btn.setAttribute('title', label(mode));
      btn.setAttribute('aria-pressed', mode === 'night' ? 'true' : 'false');
    }
    try { document.dispatchEvent(new CustomEvent('jn:mode', { detail: mode })); } catch (e2) {}
  }

  if (btn) {
    btn.addEventListener('click', function () {
      set(root.getAttribute('data-mode') === 'night' ? 'day' : 'night', true);
    });
  }
  set(root.getAttribute('data-mode') || 'day', false);
})();
