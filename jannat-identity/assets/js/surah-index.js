/* ============================================================
   جَنَّة القرءان — تصفية فهرس السور بالاسم
   لا جلب بيانات: البطاقات مكتوبة في الصفحة، والتصفية على النص المطبّع.
   ============================================================ */
(function () {
  'use strict';

  var input = document.getElementById('sicFilter');
  var grid = document.getElementById('sicGrid');
  var empty = document.getElementById('sicEmpty');
  var count = document.getElementById('sicCount');
  if (!input || !grid) return;

  var NORM = window.JN_NORM || function (s) { return String(s || ''); };
  var cards = [].slice.call(grid.querySelectorAll('.sic'));
  var total = cards.length;

  function nf(n) {
    try { return new Intl.NumberFormat('ar-EG', { useGrouping: false }).format(n); }
    catch (e) { return String(n); }
  }

  function apply() {
    var q = NORM(input.value || '').replace(/\s+/g, ' ').trim();
    var shown = 0;
    cards.forEach(function (c) {
      var name = NORM(c.getAttribute('data-name') || '');
      var ok = !q || name.indexOf(q) >= 0;
      c.hidden = !ok;
      if (ok) shown += 1;
    });
    if (empty) empty.hidden = shown !== 0;
    if (count) count.textContent = q ? (nf(shown) + ' من ' + nf(total)) : '';
  }

  input.addEventListener('input', apply);
  apply();
})();
