/* إذاعة القرءان — قرّاء mp3quran.net */
(function () {
  "use strict";
  var AR = "٠١٢٣٤٥٦٧٨٩";
  function ar(n) { return String(n).replace(/\d/g, function (d) { return AR.charAt(+d); }); }
  function pad3(n) { return ("00" + n).slice(-3); }
  var N = window.HF_NAMES || [], list = document.getElementById("ra-list"), inp = document.getElementById("ra-search");
  var selS = document.getElementById("ra-surah"), audio = document.getElementById("ra-audio");
  var now = document.getElementById("ra-now"), sub = document.getElementById("ra-sub"), reciters = [];
  for (var i = 1; i <= 114; i++) { var o = document.createElement("option"); o.value = String(i); o.textContent = "سورة " + (N[i - 1] || ar(i)); selS.appendChild(o); }
  selS.value = "1";
  function paint(f) {
    f = (f || "").trim();
    var out = reciters.filter(function (r) { return !f || r.n.indexOf(f) > -1 || (r.e || "").toLowerCase().indexOf(f.toLowerCase()) > -1; });
    list.innerHTML = out.slice(0, 300).map(function (r) {
      return '<li><b>' + r.n + '</b><span class="sp pill">' + (r.m || "تلاوة") + '</span><button class="btn s" type="button" data-i="' + r.id + '">استمع</button></li>';
    }).join("") || "<li>لا يوجد قارئ بهذا الاسم.</li>";
    list.querySelectorAll("button[data-i]").forEach(function (b) {
      b.onclick = function () {
        var r = reciters.filter(function (x) { return String(x.id) === b.dataset.i; })[0];
        if (!r) { return; }
        var s = +selS.value;
        audio.src = r.s + pad3(s) + ".mp3";
        now.textContent = r.n; sub.textContent = "سورة " + (N[s - 1] || ar(s));
        audio.play().catch(function () {});
      };
    });
  }
  fetch("/radio/reciters.json").then(function (r) { return r.json(); }).then(function (d) {
    var arr = Array.isArray(d) ? d : Object.keys(d).map(function (k) { return d[k]; }).filter(function (v) { return Array.isArray(v) && v.length > 50; })[0];
    reciters = arr || [];
    paint("");
    inp.oninput = function () { paint(this.value); };
    selS.onchange = function () { if (audio.src) { var r = reciters.filter(function (x) { return x.n === now.textContent; })[0]; if (r) { audio.src = r.s + pad3(+this.value) + ".mp3"; audio.play().catch(function () {}); sub.textContent = "سورة " + (N[+this.value - 1] || ar(+this.value)); } } };
  }).catch(function () { list.innerHTML = "<li>تعذّر تحميل قائمة القرّاء.</li>"; });
})();
