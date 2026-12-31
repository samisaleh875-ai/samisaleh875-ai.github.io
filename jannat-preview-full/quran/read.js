/* قارئ المصحف — نص من /qtext/ وتفسير من /tafsir-data/v2/ */
(function () {
  "use strict";
  var AR = "٠١٢٣٤٥٦٧٨٩";
  function ar(n) { return String(n).replace(/\d/g, function (d) { return AR.charAt(+d); }); }
  function pad3(n) { return ("00" + n).slice(-3); }
  var qs = new URLSearchParams(location.search);
  var S = Math.min(114, Math.max(1, +qs.get("s") || 1)), A = Math.max(1, +qs.get("a") || 1);
  var N = window.HF_NAMES || [];
  var body = document.getElementById("rd-body"), sel = document.getElementById("rd-sel");
  var sheet = document.getElementById("rd-sheet"), cur = null, level = +(localStorage.getItem("jn.v2.fs") || 1);
  var SIZE = [28, 32, 36, 44];
  function nameOf(n) { return "سورة " + (N[n - 1] || ar(n)); }

  for (var i = 1; i <= 114; i++) { var o = document.createElement("option"); o.value = String(i); o.textContent = nameOf(i); sel.appendChild(o); }
  sel.value = String(S);
  sel.onchange = function () { location.href = "read.html?s=" + this.value; };
  document.getElementById("rd-title").textContent = nameOf(S);
  document.title = nameOf(S) + " — جَنَّةُ القُرْآن";

  function applySize() { document.querySelectorAll(".ay").forEach(function (e) { e.style.fontSize = SIZE[level] + "px"; }); }
  document.getElementById("rd-plus").onclick = function () { level = Math.min(SIZE.length - 1, level + 1); localStorage.setItem("jn.v2.fs", level); applySize(); };
  document.getElementById("rd-minus").onclick = function () { level = Math.max(0, level - 1); localStorage.setItem("jn.v2.fs", level); applySize(); };

  function saveLast(a) { try { localStorage.setItem("jn.v2.last", JSON.stringify({ s: S, a: a, t: Date.now() })); } catch (e) {} }

  fetch("/qtext/s" + S + ".txt").then(function (r) { return r.text(); }).then(function (txt) {
    var rows = txt.split("\n").filter(Boolean).map(function (l) { var p = l.split("|"); return { a: +p[1], t: p.slice(2).join("|") }; });
    body.innerHTML = rows.map(function (x) {
      return '<p class="ay" data-a="' + x.a + '" tabindex="0">' + x.t + '<span class="num">﴿' + ar(x.a) + "﴾</span></p>";
    }).join("");
    applySize();
    var cr = document.createElement("p");
    cr.style.cssText = "text-align:center;color:#6B7A72;font-size:.85rem;margin:28px 0 0";
    cr.innerHTML = 'نص القرءان: <a href="https://tanzil.net" rel="noopener" target="_blank" style="color:#0B3D2E">Tanzil</a> — CC BY 3.0';
    body.appendChild(cr);
    rows.forEach(function (x) { saveLast(x.a); });
    var target = document.querySelector('.ay[data-a="' + A + '"]');
    if (target) { target.scrollIntoView({ block: "center" }); }
    body.querySelectorAll(".ay").forEach(function (el) {
      el.onclick = function () { openSheet(+el.dataset.a, el.textContent.replace(/﴿[^﴾]*﴾/, "").trim()); };
      el.onkeydown = function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); el.click(); } };
    });
  }).catch(function () { body.innerHTML = '<p class="txt">تعذّر تحميل نص السورة.</p>'; });

  function openSheet(a, text) {
    cur = { a: a, t: text, ed: "muyassar" };
    document.getElementById("rd-sh-title").textContent = nameOf(S) + " · الآية " + ar(a);
    document.getElementById("rd-sh-text").textContent = "«" + text + "»";
    document.getElementById("rd-sh-tafsir").textContent = "…";
    document.getElementById("rd-sh-src").textContent = "";
    document.getElementById("rd-audio").href = "https://cdn.mp3quran.net/ar.alafasy/" + pad3(S) + ".mp3";
    document.getElementById("rd-open").href = "/surah/" + S + ".html";
    sheet.classList.add("on");
    saveLast(a);
    loadTafsir();
  }
  function loadTafsir() {
    var ed = cur.ed, label = ed === "saadi" ? "تفسير السعدي" : "التفسير الميسر";
    document.getElementById("rd-sh-src").textContent = "المصدر: " + label + " — موسوعة القرءان الكريم (QuranEnc).";
    fetch("/tafsir-data/v2/" + ed + "/" + pad3(S) + ".json").then(function (r) { return r.json(); }).then(function (d) {
      var t = (d.ayat && d.ayat[String(cur.a)]) || "لا يوجد نص تفسير لهذه الآية في هذه الطبعة.";
      document.getElementById("rd-sh-tafsir").textContent = t;
    }).catch(function () { document.getElementById("rd-sh-tafsir").textContent = "تعذّر تحميل التفسير."; });
  }
  document.querySelectorAll(".tabs button").forEach(function (b) {
    b.onclick = function () {
      document.querySelectorAll(".tabs button").forEach(function (x) { x.classList.remove("on"); });
      b.classList.add("on"); cur.ed = b.dataset.t; loadTafsir();
    };
  });
  document.getElementById("rd-close").onclick = function () { sheet.classList.remove("on"); };
  document.getElementById("rd-copy").onclick = function () {
    try { navigator.clipboard.writeText(cur.t + " — " + nameOf(S) + " " + ar(cur.a)); this.textContent = "تم النسخ"; } catch (e) {}
  };
})();
