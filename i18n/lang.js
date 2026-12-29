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

  /* لغة لاتينية: الأرقام تتحول لاتيني. العربي والأردية والفارسية تفضل عربي-هندي. */
  var LATIN = !(lang === 'ar' || lang === 'ur' || lang === 'fa');
  var NUM_ONLY = /^[\u0660-\u0669\s:.,\u066B\u066C%+\-\u2013\u2014]*(\s*(AM|PM|am|pm|\u0635|\u0645))?$/;
  var REMAIN = /^[\u0600-\u06FF][\u0600-\u06FF\s]*[\u0660-\u0669]+$/;
  var COUNTDOWN = /^(\s*)\u0628\u0627\u0642\u064A \u0639\u0644\u0649\s+(.+?)\s+([\u0660-\u0669]{1,2}:[\u0660-\u0669]{2}(?::[\u0660-\u0669]{2})?)\s*$/;
 var CLOCK = /^(\s*)([\u0660-\u06690-9]{1,2}:[\u0660-\u06690-9]{2}(?::[\u0660-\u06690-9]{2})?)\s*([\u0635\u0645])(\s*)$/;
  var map = {};

  function toLatin(s) {
    return s.replace(/[\u0660-\u0669]/g, function (d) {
      return String(d.charCodeAt(0) - 0x0660);
    }).replace(/\u066B/g, '.').replace(/\u066C/g, ',');
  }

  function polish(root) {
    if (!root || !root.nodeType) return;
    try {
      var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null, false), n, v, t, m, nm;
      while ((n = w.nextNode())) {
        v = n.nodeValue;
        if (!v) continue;
        t = v.trim();
        if (!t) continue;
        m = COUNTDOWN.exec(t);
        if (m && map['\u0628\u0627\u0642\u064A \u0639\u0644\u0649']) {
          nm = map[m[2]] || m[2];
          n.nodeValue = m[1] + map['\u0628\u0627\u0642\u064A \u0639\u0644\u0649'] + ' ' + nm + ' ' + toLatin(m[3]);
          continue;
        }
        if (LATIN && REMAIN.test(t)) { n.nodeValue = toLatin(v); continue; }
            var ck = CLOCK.exec(t);
    if (ck && LATIN) {
     n.nodeValue = ck[1] + toLatin(ck[2]) + ' ' + (ck[3] === '\u0635' ? 'AM' : 'PM') + ck[4];
     continue;
    }
if (LATIN && /[\u0660-\u0669]/.test(t)) {
          if (NUM_ONLY.test(t) || !AR_LETTER.test(t)) n.nodeValue = toLatin(v);
        }
      }
    } catch (e) {}
  }

  var pairs = null;
  var shortMap = {};   /* مفاتيح ١-٢ حرف: تتطبق بس لو العقدة كلها هي المفتاح */

  function buildPairs(ar, tgt) {
    var out = [], k, a, t;
    shortMap = {};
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
      if (a.length < 3) { shortMap[a] = t; continue; }
      out.push([a, t]);
    }
    /* حقوق النشر: نستخدم ترجمة full.194 (الاسم عربي جوه الترجمة) بدل المفتاح القديم */
    try {
      if (ar['full.181'] && tgt['full.194']) {
        var r = String(tgt['full.194']).replace(/^\u00A9\s*[\u0660-\u06690-9]+\s*/, '');
        if (r) out.push([String(ar['full.181']).replace(/^\s+|\s+$/g, ''), r]);
      }
    } catch (e) {}
    /* longest source first: "مواقيت الصلاة والتقويم" before "مواقيت الصلاة" */
    var seen = {}, uniq = [], j;
    for (j = out.length - 1; j >= 0; j--) {
      if (seen[out[j][0]]) continue;
      seen[out[j][0]] = 1;
      uniq.push(out[j]);
    }
    out = uniq;
    out.sort(function (x, y) { return y[0].length - x[0].length; });
    for (var i = 0; i < out.length; i++) map[out[i][0]] = out[i][1];
    return out;
  }

  function apply(text) {
    var i, p, out = text, left = text;
    if (shortMap[text]) return shortMap[text];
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
    pending = setTimeout(function () { pending = null; translate(document.body); polish(document.body); }, 80);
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
      polish(document.body);
      if (window.MutationObserver) {
        var mo = new MutationObserver(schedule);
        mo.observe(document.body, { childList: true, subtree: true, characterData: true });
      }
    })
    .catch(function () {});
})();
