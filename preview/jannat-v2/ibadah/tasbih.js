/* السبحة — عدّاد محلي يزيد وينقص ويُحفظ */
(function () {
  "use strict";
  var AR = "٠١٢٣٤٥٦٧٨٩", KEY = "jn.v2.tasbih";
  function ar(n) { return String(n).replace(/\d/g, function (d) { return AR.charAt(+d); }); }
  var DHIKR = [
    { id: "subhan", t: "سُبْحَانَ اللَّهِ", target: 33 },
    { id: "hamd", t: "الْحَمْدُ لِلَّهِ", target: 33 },
    { id: "akbar", t: "اللَّهُ أَكْبَرُ", target: 34 },
    { id: "tahlil", t: "لَا إِلَهَ إِلَّا اللَّهُ", target: 100 }
  ];
  var st = { cur: "subhan", c: {} };
  try { var s = JSON.parse(localStorage.getItem(KEY) || "null"); if (s && s.cur) { st = s; } } catch (e) {}
  var elC = document.getElementById("tb-count"), elD = document.getElementById("tb-dhikr"),
      elT = document.getElementById("tb-target"), picks = document.getElementById("tb-picks");
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }
  function cur() { return DHIKR.filter(function (d) { return d.id === st.cur; })[0] || DHIKR[0]; }
  function paint() {
    var d = cur(), n = st.c[d.id] || 0;
    elD.textContent = d.t;
    elC.textContent = ar(n);
    elT.textContent = "الهدف: " + ar(d.target) + " — المتبقي: " + ar(Math.max(0, d.target - n));
    picks.innerHTML = DHIKR.map(function (x) {
      return '<button type="button" data-d="' + x.id + '" class="' + (x.id === d.id ? "on" : "") + '">' + x.t + "</button>";
    }).join("");
    picks.querySelectorAll("[data-d]").forEach(function (b) {
      b.onclick = function () { st.cur = b.dataset.d; save(); paint(); };
    });
  }
  document.getElementById("tb-plus").onclick = function () { var d = cur(); st.c[d.id] = (st.c[d.id] || 0) + 1; save(); paint(); };
  document.getElementById("tb-minus").onclick = function () { var d = cur(); st.c[d.id] = Math.max(0, (st.c[d.id] || 0) - 1); save(); paint(); };
  document.getElementById("tb-reset").onclick = function () { var d = cur(); st.c[d.id] = 0; save(); paint(); };
  paint();
})();
