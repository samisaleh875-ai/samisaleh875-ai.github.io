/* صفحة المصادر والتراخيص — نصوص من data/sources.json كما هي */
(function () {
  "use strict";
  var ROOT = (function () {
    var s = document.currentScript, u = s ? s.src : "";
    return u.replace(/[^\/]*$/, "").replace(/(assets|quran|learn|kids)\/$/, "");
  })();

  fetch(ROOT + "data/sources.json").then(function (r) { return r.json(); }).then(function (d) {
    document.title = d.page.title.ar + " — جَنَّةُ القُرْآن";
    document.getElementById("sr-title").textContent = d.page.title.ar;
    document.getElementById("sr-intro").textContent = d.page.intro.ar;
    document.getElementById("sr-sections").innerHTML = d.sections.map(function (s) {
      var items = s.items.map(function (it) {
        return '<div style="padding:12px 0;border-top:1px solid var(--line)">' +
          '<p style="margin:0 0 6px;line-height:1.8">' + it.what.ar + "</p>" +
          '<p style="margin:0;font-size:.92rem;color:var(--muted)">المصدر: <b style="color:var(--txt)">' + it.source + "</b> · الترخيص: " + it.license.ar + "</p>" +
          (it.note && it.note.ar ? '<p style="margin:6px 0 0;font-size:.9rem;color:var(--muted);line-height:1.8">' + it.note.ar + "</p>" : "") +
          "</div>";
      }).join("");
      return '<article class="card"><h3 style="margin:0 0 4px">' + s.name.ar + "</h3>" + items + "</article>";
    }).join("");
    document.getElementById("sr-notices").innerHTML = '<h3 style="margin:0 0 10px">ملاحظات</h3><ul style="margin:0;padding-inline-start:20px;line-height:2">' +
      d.notices.map(function (n) { return "<li>" + n.ar + "</li>"; }).join("") + "</ul>";
    document.getElementById("sr-footer").textContent = d.footer.copyright + " — " + d.footer.sadaqa.ar;
  }).catch(function () { document.getElementById("sr-sections").innerHTML = "<p>تعذّر تحميل الصفحة.</p>"; });
})();
