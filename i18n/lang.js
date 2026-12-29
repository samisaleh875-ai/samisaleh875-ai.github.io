/* Jannat language switch: translates UI text from /i18n/ui.<lang>.json
   Usage: ?lang=en or pick from the language icon (saved in the browser). */
(function () {
  'use strict';
  var RTL = { ar: 1, ur: 1, fa: 1, he: 1 };
  var SUPPORTED = ['ar','en','fr','es','de','ru','tr','ur','id','fa','zh','pt','bn','hi','ms','it','ja','ko','nl','sv','sw'];
  function qs(name) {
    var m = new RegExp('[?&]' + name + '=([^&]*)').exec(location.search);
    return m ? decodeURIComponent(m[1]) : null;
  }
  var lang = qs('lang') || localStorage.getItem('jannat.lang') || 'ar';
  if (SUPPORTED.indexOf(lang) < 0) lang = 'ar';
  if (qs('lang')) { try { localStorage.setItem('jannat.lang', lang); } catch (e) {} }
  window.__jnLang = lang;
  if (lang === 'ar') { document.documentElement.setAttribute('data-jn-lang', 'ar'); return; }

  document.documentElement.lang = lang;
  document.documentElement.dir = RTL[lang] ? 'rtl' : 'ltr';
  document.documentElement.setAttribute('data-jn-lang', lang);

  var map = null;
  function translate(root) {
    if (!map) return;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var n;
    while ((n = walker.nextNode())) {
      var t = n.nodeValue.trim();
      if (!t || t.length > 120) continue;
      if (map[t]) { n.nodeValue = n.nodeValue.replace(t, map[t]); }
    }
    ['title', 'aria-label', 'placeholder', 'alt'].forEach(function (attr) {
      Array.prototype.forEach.call(root.querySelectorAll('[' + attr + ']'), function (el) {
        var v = el.getAttribute(attr);
        if (v && map[v.trim()]) el.setAttribute(attr, map[v.trim()]);
      });
    });
  }
  fetch('/i18n/ui.' + lang + '.json', { cache: 'no-cache' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (j) {
      if (!j) return;
      map = j;
      translate(document.body);
      var mo = new MutationObserver(function () { translate(document.body); });
      mo.observe(document.body, { childList: true, subtree: true });
    })
    .catch(function () {});
})();
