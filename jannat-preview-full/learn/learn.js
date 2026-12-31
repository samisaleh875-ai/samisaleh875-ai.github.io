(function () {
  "use strict";
  var ROOT=(function(){var s=document.currentScript,u=s?s.src:"";return u.replace(/[^\/]*$/,"").replace(/learn\/$/,"");})();
  var host = document.getElementById("ln-paths");
  var AR = "٠١٢٣٤٥٦٧٨٩";
  function ar(n) { return String(n).replace(/\d/g, function (d) { return AR.charAt(+d); }); }
  fetch(ROOT + "data/learn.json").then(function (r) { return r.json(); }).then(function (d) {
    document.getElementById("ln-title").textContent = d.portal ? d.portal.title.ar : "تعلّم";
    document.getElementById("ln-sub").textContent = d.portal ? d.portal.subtitle.ar : "";
    host.innerHTML = d.paths.map(function (p) {
      var stages = (p.stages || []).map(function (st, si) {
        var les = st.lessons.map(function (l) {
          return '<div class="card" style="margin:10px 0;padding:14px">' +
            '<h4 style="margin:0 0 6px">' + (l.num || ar(l.n)) + ". " + l.title.ar + "</h4>" +
            '<p style="margin:0 0 8px;color:var(--muted-text)"><b>الهدف</b> ' + l.goal.ar + "</p>" +
            '<ul style="margin:0 0 8px;padding-inline-start:20px">' + l.points.map(function (x) { return "<li>" + x.ar + "</li>"; }).join("") + "</ul>" +
            (l.ayah ? '<p class="verse" style="font-family:var(--font-read);font-size:1.25rem;line-height:2;color:var(--green);margin:0 0 4px">﴿' + l.ayah.replace(/^﴿|﴾$/g, "") + '﴾</p><p style="margin:0 0 8px;color:var(--muted-text);font-size:.9rem">' + (l.ayah_ref || "") + "</p>" : "") +
            '<p style="margin:0;color:var(--muted-text)"><b>التمرين</b> ' + l.exercise.ar + "</p></div>";
        }).join("");
        return '<details style="margin:10px 0"><summary style="cursor:pointer;font-weight:800">' + ar(si + 1) + ". " + st.name.ar + " — " + ar(st.lessons.length) + " دروس</summary>" + les + "</details>";
      }).join("");
      return '<article class="card"><h3 style="margin:0 0 6px">' + p.name.ar + "</h3>" +
        '<p style="color:var(--muted-text);margin:0 0 10px">' + p.desc.ar + "</p>" +
        '<p style="margin:0 0 12px"><span class="pill">' + ar(p.lessons) + " درسًا</span> <span class=\"pill\">" + ar(p.stages.length) + " مراحل</span></p>" +
        stages + '<p style="margin:14px 0 0;padding:12px;background:var(--calm);border-radius:12px"><b>حدود المحتوى</b> ' + p.limits + "</p></article>";
    }).join("");
  }).catch(function () { host.innerHTML = "<p>تعذّر تحميل المسارات.</p>"; });
})();
