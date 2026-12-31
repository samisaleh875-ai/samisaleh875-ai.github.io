/* فهرس السور */
(function () {
  "use strict";
  var AR = "٠١٢٣٤٥٦٧٨٩";
  function ar(n) { return String(n).replace(/\d/g, function (d) { return AR.charAt(+d); }); }
  var list = document.getElementById("surah-list"), inp = document.getElementById("q-search");
  var N = window.HF_NAMES || [], rows = [], last = null;
  try { last = JSON.parse(localStorage.getItem("jn.v2.last") || "null"); } catch (e) {}
  function nm(n) { return "سورة " + (N[n - 1] || ar(n)); }
  function paint(f) {
    f = (f || "").trim();
    var out = rows.filter(function (r) { return !f || nm(r.n).indexOf(f) > -1 || String(r.n) === f || ar(r.n) === f; });
    list.innerHTML = out.map(function (r) {
      var res = (last && last.s === r.n) ? '<a class="pill" href="read.html?s=' + r.n + "&a=" + (last.a || 1) + '">استئناف</a>' : "";
      return '<li><a href="read.html?s=' + r.n + '"><b>' + nm(r.n) + "</b></a>" +
        '<span class="sp pill">' + ar(r.a) + " آية</span>" + res + "</li>";
    }).join("") || "<li>لا توجد سورة بهذا الاسم.</li>";
  }
  fetch("/data/quran-positions.json").then(function (r) { return r.json(); }).then(function (d) {
    rows = d.suras.map(function (x) { return { n: x[0], a: x[1] }; });
    paint("");
    inp.oninput = function () { paint(this.value); };
  }).catch(function () { list.innerHTML = "<li>تعذّر تحميل فهرس السور.</li>"; });
})();
