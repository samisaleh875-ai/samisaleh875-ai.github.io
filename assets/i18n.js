/* نظام الترجمة — يقرأ ملفات الموقع الرسمية /i18n/ui.<lang>.json */
window.I18N = (function () {
  "use strict";
  var LANGS = [
    ["ar", "العربية", "rtl"], ["en", "English", "ltr"], ["fr", "Français", "ltr"], ["es", "Español", "ltr"],
    ["de", "Deutsch", "ltr"], ["ru", "Русский", "ltr"], ["tr", "Türkçe", "ltr"], ["ur", "اردو", "rtl"],
    ["id", "Bahasa Indonesia", "ltr"], ["fa", "فارسی", "rtl"], ["zh", "中文", "ltr"], ["pt", "Português", "ltr"],
    ["bn", "বাংলা", "ltr"], ["hi", "हिन्दी", "ltr"], ["it", "Italiano", "ltr"], ["ja", "日本語", "ltr"],
    ["ko", "한국어", "ltr"], ["nl", "Nederlands", "ltr"], ["sv", "Svenska", "ltr"], ["sw", "Kiswahili", "ltr"],
    ["ms", "Bahasa Melayu", "ltr"]
  ];
  var cur = "ar", dict = {}, cbs = [];
  try { cur = localStorage.getItem("jn.v2.lang") || "ar"; } catch (e) {}
  /* لغة الصفحة المعلنة في <html lang> هي المرجع — اللغة بقت في المسار (/fr/ · /en/) */
  var docLang = (document.documentElement.getAttribute("lang") || "").toLowerCase().slice(0, 2);
  if (docLang && LANGS.some(function (l) { return l[0] === docLang; })) { cur = docLang; }
  if (!LANGS.some(function (l) { return l[0] === cur; })) { cur = "ar"; }
  function meta(l) { return LANGS.filter(function (x) { return x[0] === l; })[0] || LANGS[0]; }
  function dirOf(l) { return meta(l)[2]; }
  function load(l) {
    return fetch("/i18n/ui." + l + ".json", { cache: "no-cache" })
      .then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; });
  }
  function apply() {
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var v = dict[el.getAttribute("data-i18n")];
      if (v) { el.textContent = v; }
    });
    document.querySelectorAll("[data-i18n-ph]").forEach(function (el) {
      var v = dict[el.getAttribute("data-i18n-ph")];
      if (v) { el.setAttribute("placeholder", v); }
    });
    document.querySelectorAll("[data-i18n-aria]").forEach(function (el) {
      var v = dict[el.getAttribute("data-i18n-aria")];
      if (v) { el.setAttribute("aria-label", v); }
    });
  }
  function set(l) {
    if (!meta(l)) { l = "ar"; }
    cur = l;
    try { localStorage.setItem("jn.v2.lang", l); } catch (e) {}
    document.documentElement.setAttribute("lang", l);
    document.documentElement.setAttribute("dir", dirOf(l));
    return load(l).then(function (d) {
      dict = d || {};
      apply();
      cbs.forEach(function (f) { try { f(l, dict); } catch (e) {} });
      document.dispatchEvent(new CustomEvent("jn:lang", { detail: { lang: l, dict: dict } }));
    });
  }
  function init() {
    document.documentElement.setAttribute("lang", cur);
    document.documentElement.setAttribute("dir", dirOf(cur));
    return load(cur).then(function (d) { dict = d || {}; apply(); return cur; });
  }
  return {
    LANGS: LANGS, lang: function () { return cur; }, dir: dirOf, t: function (k, fb) { return dict[k] || fb || ""; },
    set: set, init: init, apply: apply, onLang: function (f) { cbs.push(f); },
    pick: function (obj) { return (obj && (obj[cur] || obj.ar || obj.en)) || ""; }
  };
})();

document.addEventListener("DOMContentLoaded", function () { try { window.I18N.init(); } catch (e) {} });
