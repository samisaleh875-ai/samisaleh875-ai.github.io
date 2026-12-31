/* فهرس المقالات */
(function () {
  "use strict";
  var ROOT = (function () { var s = document.currentScript, u = s ? s.src : ""; return u.replace(/[^\/]*$/, "").replace(/articles\/$/, ""); })();
  var list = document.getElementById("ar-list"), inp = document.getElementById("ar-search"), sel = document.getElementById("ar-lang");
  var cnt = document.getElementById("ar-count"), all = [];
  var AR = "٠١٢٣٤٥٦٧٨٩";
  function ar(n) { return String(n).replace(/\d/g, function (d) { return AR.charAt(+d); }); }
  function paint() {
    var f = (inp.value || "").trim(), lg = sel.value;
    var out = all.filter(function (a) { return (!lg || a.lang === lg) && (!f || a.title.indexOf(f) > -1 || a.meta.indexOf(f) > -1); });
    list.innerHTML = out.map(function (a) {
      return '<a class="card" style="display:block" href="article.html?lang=' + a.lang + "&no=" + a.no + '">' +
        '<span class="pill">' + (a.lang === "ar" ? "عربي" : "English") + "</span>" +
        '<h3 style="margin:8px 0 6px;font-size:1.15rem">' + a.title + "</h3>" +
        '<p style="margin:0;color:var(--muted);font-size:.95rem;line-height:1.8">' + a.meta + "</p></a>";
    }).join("") || '<p data-i18n="sys.noresults">لا توجد نتيجة</p>';
    cnt.textContent = "المقالات: " + ar(all.length) + " — الظاهر: " + ar(out.length);
  }
  fetch(ROOT + "data/articles/index.json").then(function (r) { return r.json(); }).then(function (d) {
    all = d.articles; paint();
    inp.oninput = paint; sel.onchange = paint;
  }).catch(function () { list.innerHTML = "<p>تعذّر تحميل المقالات.</p>"; });
})();
