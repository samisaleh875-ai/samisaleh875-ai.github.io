/* تعليم الحفظ — جَنَّة القُرءَان (بند ٦/٨)
   ثلاثة أحوال لكل سورة: لم أبدأ · حفظت · أراجع. التخزين عبر window.HF
   (نفس مخزن jn_hifz_v1 اللي بيقرا منه الاختبار والخريطة والمراجعة ولوحة الزائر).
   مفيش إيموجي، مفيش مسارات أصول، شغّال أوفلاين. */
(function () {
  "use strict";
  var AR = "٠١٢٣٤٥٦٧٨٩";
  function ar(n) { return String(n).replace(/[0-9]/g, function (c) { return AR.charAt(+c); }); }
  var LEVELS = [{ v: 0, n: "لم أبدأ" }, { v: 1, n: "حفظت" }, { v: 2, n: "أراجع" }];

  function state() {
    try { var s = JSON.parse(localStorage.getItem("jn_hifz_v1") || "{}"); return (s && s.mem) || {}; } catch (e) { return {}; }
  }
  function setMem(n, lvl) {
    if (window.HF && window.HF.setMem) { window.HF.setMem(n, lvl); return; }
    try {
      var s = JSON.parse(localStorage.getItem("jn_hifz_v1") || "{}") || {};
      s.mem = s.mem || {};
      if (lvl) { s.mem[n] = lvl; } else { delete s.mem[n]; }
      localStorage.setItem("jn_hifz_v1", JSON.stringify(s));
    } catch (e) {}
  }
  function names() { return (window.HF_NAMES || []).slice(); }

  function build(host) {
    var mem = state();
    host.innerHTML = "";
    host.className = "jn-hm";

    var head = document.createElement("div"); head.className = "jn-hm-head";
    var cnt = document.createElement("p"); cnt.className = "jn-hm-cnt"; cnt.setAttribute("role", "status"); cnt.setAttribute("aria-live", "polite");
    head.appendChild(cnt);
    var filter = document.createElement("select"); filter.className = "jn-hm-sel"; filter.setAttribute("aria-label", "اختار السورة");
    var all = document.createElement("option"); all.value = ""; all.textContent = "كل السور"; filter.appendChild(all);
    names().forEach(function (nm, i) {
      var o = document.createElement("option"); o.value = String(i + 1); o.textContent = ar(i + 1) + " · " + nm; filter.appendChild(o);
    });
    head.appendChild(filter);
    host.appendChild(head);

    var grid = document.createElement("div"); grid.className = "jn-hm-grid"; host.appendChild(grid);

    function draw() {
      var m = state(), saved = 0, rev = 0;
      for (var k in m) { if (m[k] === 1) saved++; else if (m[k] === 2) rev++; }
      cnt.textContent = "حفظت " + ar(saved) + " سورة · أراجع " + ar(rev);
    }

    function row(n, nm) {
      var m = state(), cur = m[n] || 0;
      var wrap = document.createElement("div"); wrap.className = "jn-hm-row";
      wrap.appendChild((function () { var s = document.createElement("span"); s.className = "jn-hm-n"; s.textContent = ar(n) + " · " + nm; return s; })());
      var btns = document.createElement("div"); btns.className = "jn-hm-btns";
      btns.setAttribute("data-surah", String(n));
      LEVELS.forEach(function (lv) {
        var b = document.createElement("button"); b.type = "button";
        /* المستوى ٠ («لم أبدأ») هو الحالة الافتراضية — مش علامة مختارة */
        b.className = "jn-hm-b" + (lv.v && cur === lv.v ? " on" : "");
        b.textContent = lv.n;
        b.setAttribute("data-surah", String(n));
        b.setAttribute("data-level", String(lv.v));
        b.setAttribute("aria-pressed", (lv.v && cur === lv.v) ? "true" : "false");
        b.addEventListener("click", function () {
          var now = (state()[n] || 0) === lv.v ? 0 : lv.v;
          setMem(n, now);
          draw();
          Array.prototype.forEach.call(btns.children, function (x, i) {
            var on = LEVELS[i].v !== 0 && LEVELS[i].v === now;
            x.className = "jn-hm-b" + (on ? " on" : "");
            x.setAttribute("aria-pressed", on ? "true" : "false");
          });
        });
        btns.appendChild(b);
      });
      wrap.appendChild(btns);
      return wrap;
    }

    function fill(only) {
      grid.innerHTML = "";
      var nm = names();
      for (var n = 1; n <= 114; n++) {
        if (only && String(n) !== only) continue;
        grid.appendChild(row(n, nm[n - 1] || ""));
      }
    }
    filter.addEventListener("change", function () { fill(this.value); });
    fill("");
    draw();
  }

  function boot() {
    var hosts = document.querySelectorAll("[data-jn-hifz-mark]");
    for (var i = 0; i < hosts.length; i++) build(hosts[i]);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
