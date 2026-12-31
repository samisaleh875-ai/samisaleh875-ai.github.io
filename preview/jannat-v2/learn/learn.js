/* بوابة تعلّم — نصوص من data/learn.json كما هي */
(function () {
  "use strict";
  var ROOT = (function () {
    var s = document.currentScript, u = s ? s.src : "";
    return u.replace(/[^\/]*$/, "").replace(/(assets|quran|learn|kids)\/$/, "");
  })();

  var AR = "٠١٢٣٤٥٦٧٨٩";
  function ar(n) { return String(n).replace(/\d/g, function (d) { return AR.charAt(+d); }); }
  var host = document.getElementById("ln-paths");
  fetch(ROOT + "data/learn.json").then(function (r) { return r.json(); }).then(function (d) {
    document.getElementById("ln-title").textContent = d.portal.title.ar;
    document.getElementById("ln-sub").textContent = d.portal.subtitle.ar;
    host.innerHTML = d.paths.map(function (p) {
      var lv = p.levels.map(function (l, i) {
        return '<li style="padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:var(--card)">' +
          '<b style="font-size:.98rem">' + ar(i + 1) + ". " + l.name.ar + "</b>" +
          '<div style="color:var(--muted);font-size:.9rem;line-height:1.7">' + l.goal.ar + "</div></li>";
      }).join("");
      var ls = p.lessons.map(function (l) {
        return '<li style="padding:8px 0;border-bottom:1px solid var(--line);font-size:.95rem">' +
          '<span style="color:var(--gold);font-weight:700">' + ar(l.n) + ".</span> " + l.title.ar + "</li>";
      }).join("");
      return '<article class="card">' +
        "<h3 style=\"margin:0 0 6px\">" + p.name.ar + "</h3>" +
        '<p style="color:var(--muted);margin:0 0 10px;line-height:1.8">' + p.desc.ar + "</p>" +
        '<p style="margin:0 0 14px"><span class="pill">' + ar(p.days) + " يومًا</span> " +
        '<span class="pill">' + ar(p.lessons.length) + " دروس</span> " +
        '<span class="pill">' + ar(p.levels.length) + " مراحل</span></p>" +
        '<ul style="list-style:none;padding:0;margin:0 0 14px;display:grid;gap:8px">' + lv + "</ul>" +
        '<ul style="list-style:none;padding:0;margin:0">' + ls + "</ul></article>";
    }).join("");
  }).catch(function () { host.innerHTML = "<p>تعذّر تحميل المسارات.</p>"; });
})();
