/* design/theme.js — مبدّل مظهر الموقع (٤ ثيمات). مفيش مكتبات، بيشتغل على كروم قديم. */
(function () {
  'use strict';
  var KEY = 'jn_ds_theme';
  var OK = { royal: 1, emerald: 1, sand: 1, midnight: 1 };
  var root = document.documentElement;
  var FULL = { royal: 'الأزرق الملكي', emerald: 'الأخضر الوقور', sand: 'الرملي الدافئ', midnight: 'الليلي الداكن' };
  var SHORT = { royal: 'الملكي', emerald: 'الوقور', sand: 'الرملي', midnight: 'الليلي' };

  function apply(name) {
    if (!OK[name]) name = 'royal';
    root.setAttribute('data-theme', name);
    try { localStorage.setItem(KEY, name); } catch (e) {}
    var sel = document.getElementById('themeSel');
    if (sel && sel.value !== name) sel.value = name;
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      var bg = getComputedStyle(root).getPropertyValue('--navy').trim();
      if (bg) meta.setAttribute('content', bg);
    }
  }

  /* على الشاشات الصغيرة أسماء الثيمات بتتقصّر عشان الاختيار ميتقطعش */
  function labels() {
    var sel = document.getElementById('themeSel');
    if (!sel) return;
    var small = window.matchMedia('(max-width:650px)').matches;
    var opts = sel.options, i, k;
    for (i = 0; i < opts.length; i++) {
      k = opts[i].value;
      opts[i].text = (small ? SHORT[k] : FULL[k]) || FULL[k];
    }
    sel.setAttribute('title', small ? 'مظهر الموقع' : (FULL[sel.value] || 'مظهر الموقع'));
  }

  var saved = 'royal';
  try { saved = localStorage.getItem(KEY) || 'royal'; } catch (e) {}
  apply(saved);

  function bind() {
    var sel = document.getElementById('themeSel');
    if (!sel) return;
    sel.value = root.getAttribute('data-theme') || 'royal';
    sel.addEventListener('change', function () { apply(sel.value); });
    labels();
    window.addEventListener('resize', labels);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bind);
  } else {
    bind();
  }
})();
