(function () {
  'use strict';
  function digits(n) {
    var AR = '٠١٢٣٤٥٦٧٨٩';
    return String(n).replace(/[0-9]/g, function (d) { return AR.charAt(+d); });
  }
  function start() {
    var list = window.AYAH_DAY || [];
    if (!list.length) return;
    var i = Math.floor(Date.now() / 864e5) % list.length;
    var v = list[i];
    var t = document.getElementById('haTxt');
    var r = document.getElementById('haRef');
    if (t) t.textContent = '﴿ ' + v.t.replace(/^﻿/, '').trim() + ' ﴾';
    if (r) r.textContent = 'سورة ' + v.s + ' · الآية ' + digits(v.n);
    var link = document.querySelector('#heroAyah .ha-link');
    if (link) link.href = 'quran/?s=' + v.sn + '#' + v.n;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
