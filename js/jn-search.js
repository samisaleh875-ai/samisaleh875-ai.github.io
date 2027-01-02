/* js/jn-search.js — بحث الموقع كله على Pagefind 1.6
   أصول محلية بالكامل، وما بيتحمّلش غير لما الزائر يضغط على مربع البحث،
   فحجم الصفحة الأولى ما بيتغيّرش. */
(function () {
  "use strict";
  var TASHKEEL = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
  function norm(s) {
    return (s || "").replace(TASHKEEL, "")
      .replace(/[\u0622\u0623\u0625\u0671]/g, "\u0627")
      .replace(/\u0649/g, "\u064A")
      .replace(/\u0629/g, "\u0647")
      .replace(/[\u200B-\u200F\u202A-\u202E\uFEFF]/g, "")
      .replace(/\s+/g, " ").trim();
  }
  var AR = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];
  function arNum(n) { return String(n).replace(/[0-9]/g, function (d) { return AR[+d]; }); }

  var pagefind = null, loading = null, timer = null;
  function load() {
    if (!loading) loading = import("/search/pagefind/pagefind.js")
      .then(function (m) { pagefind = m; return m.options({ excerptLength: 22 }); })
      .then(function () { return pagefind.init(); });
    return loading;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) {
    return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]; }); }

  function render(box, results) {
    if (!results.length) { box.innerHTML = '<p class="pf-empty">لا نتائج مطابقة.</p>'; return; }
    box.innerHTML = '<p class="pf-count">' + arNum(results.length) + " نتيجة</p>" +
      results.map(function (r) {
        var d = r.data || {};
        return '<a class="pf-hit" href="' + esc(d.url || "#") + '">' +
          '<b class="pf-title">' + esc(d.meta && d.meta.title ? d.meta.title : (d.url || "")) + "</b>" +
          '<span class="pf-excerpt">' + (r.excerpt || "") + "</span>" +
          '<span class="pf-url">' + esc(d.url || "") + "</span></a>";
      }).join("");
  }

  function run(input, box) {
    var q = norm(input.value);
    if (q.length < 2) { box.innerHTML = ""; return; }
    load().then(function () { return pagefind.search(q); })
      .then(function (res) {
        return Promise.all(res.results.slice(0, 20).map(function (r) { return r.data(); }));
      })
      .then(function (data) { render(box, data); })
      .catch(function (e) {
        box.innerHTML = '<p class="pf-empty">البحث غير متاح الآن.</p>';
        console.warn(e);
      });
  }

  function mount() {
    var root = document.getElementById("jn-search");
    if (!root || root.dataset.ready) return;
    root.dataset.ready = "1";
    root.innerHTML = '<form class="pf-form" role="search" onsubmit="return false">' +
      '<input class="pf-input" type="search" placeholder="ابحث في الموقع كله…" ' +
      'aria-label="ابحث في الموقع" autocomplete="off" dir="rtl"></form>' +
      '<div class="pf-results" aria-live="polite"></div>';
    var input = root.querySelector(".pf-input"), box = root.querySelector(".pf-results");
    input.addEventListener("focus", function () { load(); }, { once: true });
    input.addEventListener("input", function () {
      clearTimeout(timer); timer = setTimeout(function () { run(input, box); }, 220);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount);
  else mount();
})();
