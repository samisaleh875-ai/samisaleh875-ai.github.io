/* ============================================================
   جَنَّة القرءان — «يوم حي»
   مرحلة اليوم تُحسب على الجهاز من مواقيت الصلاة المحمّلة أصلًا (Aladhan)،
   وتغيّر تدرّج الخلفية والهالة فقط. بلا أي طلب شبكة جديد.
   ============================================================ */
(function () {
  'use strict';

  function toMin(t) {
    var m = /^(\d{1,2}):(\d{2})/.exec(String(t || ''));
    return m ? (+m[1]) * 60 + (+m[2]) : null;
  }

  function apply(timings) {
    if (!timings) return;
    var now = new Date();
    var cur = now.getHours() * 60 + now.getMinutes();
    var f = toMin(timings.Fajr), s = toMin(timings.Sunrise), d = toMin(timings.Dhuhr);
    var a = toMin(timings.Asr), g = toMin(timings.Maghrib), i = toMin(timings.Isha);

    var phase = 'isha';
    if (f != null && s != null && cur >= f && cur < s) phase = 'fajr';
    else if (s != null && d != null && cur >= s && cur < d) phase = 'duha';
    else if (d != null && a != null && cur >= d && cur < a) phase = 'dhuhr';
    else if (a != null && g != null && cur >= a && cur < g) phase = 'asr';
    else if (g != null && i != null && cur >= g && cur < i) phase = 'maghrib';
    else if (i != null && cur >= i) phase = 'isha';
    else if (f != null && cur < f) phase = 'isha';

    document.documentElement.setAttribute('data-phase', phase);
    window.__phase = phase;
  }

  function cached() {
    try {
      var raw = localStorage.getItem('jn:times');
      if (!raw) return null;
      var box = JSON.parse(raw);
      if (!box || box.d !== new Date().toDateString()) return null;
      return box.t;
    } catch (e) { return null; }
  }

  if (window.JN_TIMES) apply(window.JN_TIMES);
  else {
    var t = cached();
    if (t) apply(t);
  }
  document.addEventListener('jn:times', function (e) { apply(e.detail); });
  window.setInterval(function () { if (window.JN_TIMES) apply(window.JN_TIMES); }, 60000);
})();
