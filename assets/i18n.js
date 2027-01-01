/* /assets/i18n.js — واجهة توافق للمحرك الواحد (٢ يناير ٢٠٢٧)
   كان فيه قبل كده تلات محركات: /i18n/lang.js و/assets/i18n.js و/i18n.js.
   بقى في محرك واحد: /i18n/jn-i18n.js. الملف ده بيفضل لأن /assets/v2.js بينادي
   window.I18N (LANGS/lang/set/onLang/apply)، فبنسدّ الواجهة دي على المحرك الواحد
   بدل ما نكسر v2.js في ٦٤٥ صفحة. مفيش أي ترجمة هنا. */
(function () {
  'use strict';
  var listeners = [];

  function engine() { return window.JN_I18N; }
  function ensure() { if (window.JN_BOOT) { window.JN_BOOT.load(); } }

  function langs() {
    var m = engine() && engine().manifest();
    if (!m) { return [['ar', 'العربية', 'rtl'], ['en', 'English', 'ltr']]; }
    return m.languages.map(function (l) { return [l.code, l.native, l.dir]; });
  }

  function current() {
    var e = engine();
    if (e) { return e.lang(); }
    var s = null;
    try { s = localStorage.getItem('jannat.lang'); } catch (err) {}
    if (s) { return s; }
    var m = /^\/([a-z]{2})(\/|$)/.exec(location.pathname);
    return m ? m[1] : 'ar';
  }

  window.I18N = {
    LANGS: langs(),
    lang: current,
    dir: function () { var e = engine(); return e ? e.dir() : 'rtl'; },
    set: function (code) { ensure(); if (engine()) { engine().setLang(code); } },
    apply: function () { var e = engine(); if (e) { e.apply(document.body); } },
    onLang: function (fn) { if (typeof fn === 'function') { listeners.push(fn); } },
    panel: function () { ensure(); if (engine()) { engine().panel(); } },
    ready: false
  };

  document.addEventListener('jn:lang', function () {
    window.I18N.LANGS = langs();
    window.I18N.ready = true;
    for (var i = 0; i < listeners.length; i++) { try { listeners[i](current()); } catch (e) {} }
  }, false);
}());
