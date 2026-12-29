/* Jannat language switch: translates UI text from /i18n/ui.<lang>.json
   Usage: ?lang=en or pick from the language icon (saved in the browser).

   Map source: /i18n/ui.ar.json (key -> Arabic text) and /i18n/ui.<lang>.json
   (same key -> translated text). Only these two files are requested.
   If either file is missing (404) or empty, the page stays Arabic as it is. */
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

  /* Arabic letters only. Strings that are digits or punctuation only (٣٣، ٩٩، ١٠٠)
     are never translated, so Arabic-Indic numbers stay exactly as they are. */
  var AR_LETTER = /[\u0621-\u064A\u0671-\u06D3\u06FA-\u06FF]/;
  var SKIP_TAGS = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEXTAREA: 1 };
  var ATTRS = ['title', 'aria-label', 'placeholder', 'alt'];

  var pairs = null;

  function buildPairs(ar, tgt) {
    var out = [], k, a, t;
    if (!ar || !tgt) return out;
    for (k in ar) {
      if (!Object.prototype.hasOwnProperty.call(ar, k)) continue;
      a = ar[k];
      t = tgt[k];
      if (typeof a !== 'string' || typeof t !== 'string') continue;
      a = a.replace(/^\s+|\s+$/g, '');
      t = t.replace(/^\s+|\s+$/g, '');
      if (!a || !t || a === t) continue;
      if (!AR_LETTER.test(a)) continue;
      out.push([a, t]);
    }
    /* longest source first: "مواقيت الصلاة والتقويم" before "مواقيت الصلاة" */
    out.sort(function (x, y) { return y[0].length - x[0].length; });
    return out;
  }

  function apply(text) {
    var i, p, out = text, left = text;
    for (i = 0; i < pairs.length; i++) {
      p = pairs[i];
      if (out.indexOf(p[0]) > -1) {
        out = out.split(p[0]).join(p[1]);
        left = left.split(p[0]).join(' ');
      }
    }
    /* anything still Arabic and not in ui.ar.json: leave the whole node alone,
       so a sentence is either fully translated or fully untouched, never mixed */
    if (AR_LETTER.test(left)) return text;
    return out;
  }

  function translateAttrs(root) {
    var i, av, nv;
    for (i = 0; i < ATTRS.length; i++) {
      Array.prototype.forEach.call(root.querySelectorAll('[' + ATTRS[i] + ']'), function (el) {
        av = el.getAttribute(ATTRS[i]);
        if (!av || !AR_LETTER.test(av)) return;
        nv = apply(av);
        if (nv !== av) el.setAttribute(ATTRS[i], nv);
      });
    }
  }

  function translate(root) {
    if (!pairs || !pairs.length || !root || !root.nodeType) return;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null, false);
    var n, v, nv, parent;
    while ((n = walker.nextNode())) {
      v = n.nodeValue;
      if (!v || !AR_LETTER.test(v)) continue;
      parent = n.parentNode;
      if (parent && parent.nodeName && SKIP_TAGS[parent.nodeName]) continue;
      nv = apply(v);
      if (nv !== v) n.nodeValue = nv;
    }
    translateAttrs(root);
  }

  /* the clock, the countdown and the counter rewrite text every second */
  var pending = null;
  function schedule() {
    if (pending) return;
    pending = setTimeout(function () { pending = null; translate(document.body); }, 80);
  }

  function getJSON(url) {
    return fetch(url, { cache: 'no-cache' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; });
  }

  Promise.all([getJSON('/i18n/ui.ar.json'), getJSON('/i18n/ui.' + lang + '.json')])
    .then(function (res) {
      pairs = buildPairs(res[0], res[1]);
      if (!pairs.length) return;              /* 404 / empty: page stays Arabic, nothing breaks */
      translate(document.body);
      if (window.MutationObserver) {
        var mo = new MutationObserver(schedule);
        mo.observe(document.body, { childList: true, subtree: true, characterData: true });
      }
    })
    .catch(function () {});
})();
