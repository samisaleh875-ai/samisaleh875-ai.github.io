/* الشارات — جَنَّة القُرءان */
(function () {
  "use strict";
  var grid = document.getElementById("bd-grid"), stEl = document.getElementById("bd-stats");
  HF.checkBadges();
  var s = HF.state(), got = 0;
  HF.badges.forEach(function (b) {
    var on = !!s.badges[b.id];
    if (on) { got++; }
    var d = document.createElement("div");
    if (on) { d.className = "got"; }
    d.innerHTML = "<b>" + b.n + "</b>" + b.d;
    grid.appendChild(d);
  });
  stEl.textContent = "الشارات المفتوحة: " + HF.ar(got) + " من " + HF.ar(HF.badges.length) +
    " · جولات: " + HF.ar(s.stats.rounds) + " · صحيحة: " + HF.ar(s.stats.right) +
    " · أحسن جولة: " + HF.ar(s.stats.best) + " من ١٠ · أيام متتابعة: " + HF.ar(HF.streak());
})();
