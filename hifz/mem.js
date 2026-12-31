/* خريطة المحفوظ — جَنَّة القُرءان */
(function () {
  "use strict";
  var grid = document.getElementById("mem-grid"),
      cntEl = document.getElementById("mem-count"),
      prog = document.getElementById("mem-prog");
  function paint() {
    var s = HF.state(), m = 0, r = 0;
    Array.prototype.forEach.call(grid.children, function (b) {
      var n = +b.dataset.n, l = s.mem[n] || 0;
      b.className = l === 2 ? "l2" : (l === 1 ? "l1" : "");
      if (l === 2) { m++; } else if (l === 1) { r++; }
    });
    cntEl.textContent = "محفوظ: " + HF.ar(m) + " سورة · مراجعة: " + HF.ar(r) + " · الباقي: " + HF.ar(114 - m - r);
    prog.style.width = Math.round((m / 114) * 100) + "%";
  }
  for (var i = 1; i <= 114; i++) {
    var b = document.createElement("button");
    b.type = "button"; b.dataset.n = String(i);
    b.innerHTML = '<span class="num">' + HF.ar(i) + '</span><span class="nm">' + HF.nameOf(i).replace("سورة ", "") + "</span>";
    b.onclick = function () {
      var n = +this.dataset.n, s = HF.state(), cur = s.mem[n] || 0;
      HF.setMem(n, cur === 0 ? 1 : (cur === 1 ? 2 : 0));
      HF.checkBadges(); paint();
    };
    grid.appendChild(b);
  }
  paint();
})();
