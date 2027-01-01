/* عدّاد الذكر — جَنَّة القُرءَان (بند ٣)
   عدّاد لكل ذكر بيحفظ على الجهاز، بيقفل الهدف اليومي، وبيرجع صفر تاني يوم.
   مفيش إيموجي، مفيش مسارات أصول مطلقة، وشغّال أوفلاين. */
(function () {
  "use strict";
  var KEY = "jn.dhikr.v1";
  var AR = "٠١٢٣٤٥٦٧٨٩";
  function ar(n) { return String(n).replace(/[0-9]/g, function (c) { return AR.charAt(+c); }); }
  function today() { var d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
  function all() { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { return {}; } }
  function save(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }
  function get(id) { var a = all(), x = a[id]; if (!x || x.d !== today()) return { d: today(), n: 0 }; return x; }
  function set(id, n) { var a = all(); a[id] = { d: today(), n: n }; save(a); }

  function build(host) {
    var id = host.getAttribute("data-id") || "dhikr";
    var target = parseInt(host.getAttribute("data-target"), 10) || 0;
    host.innerHTML = "";
    host.className = "jn-dk";

    var box = document.createElement("div"); box.className = "jn-dk-box";
    var btn = document.createElement("button"); btn.type = "button"; btn.className = "jn-dk-btn";
    btn.setAttribute("aria-label", "عدّ الذكر");
    var cnt = document.createElement("span"); cnt.className = "jn-dk-n"; btn.appendChild(cnt);
    var lbl = document.createElement("span"); lbl.className = "jn-dk-l"; lbl.textContent = "سبّح";

    var meta = document.createElement("p"); meta.className = "jn-dk-m"; meta.setAttribute("role", "status"); meta.setAttribute("aria-live", "polite");
    var bar = document.createElement("div"); bar.className = "jn-dk-bar";
    var fill = document.createElement("div"); fill.className = "jn-dk-fill"; bar.appendChild(fill);
    var reset = document.createElement("button"); reset.type = "button"; reset.className = "jn-dk-reset"; reset.textContent = "تصفير العدّاد";

    box.appendChild(btn); box.appendChild(lbl); host.appendChild(box);
    host.appendChild(bar); host.appendChild(meta); host.appendChild(reset);

    function draw() {
      var s = get(id), n = s.n;
      cnt.textContent = ar(n);
      var done = target > 0 && n >= target;
      host.className = "jn-dk" + (done ? " jn-dk-done" : "");
      if (target > 0) {
        /* الجملة بتتقفل عند الهدف — مينفعش تقول «خلصت ٤ من ٣» */
        meta.textContent = done ? ("خلصت " + ar(target) + " من " + ar(target) + " — تقبّل الله") : (ar(n) + " من " + ar(target));
        fill.style.width = (done ? 100 : Math.min(100, Math.round((n / target) * 100))) + "%";
      } else {
        meta.textContent = "العدد: " + ar(n);
        fill.style.width = "0%";
      }
    }
    btn.addEventListener("click", function () { var s = get(id); set(id, s.n + 1); draw(); });
    reset.addEventListener("click", function () { set(id, 0); draw(); });
    draw();
  }

  function boot() {
    var hosts = document.querySelectorAll("[data-jn-dhikr]");
    for (var i = 0; i < hosts.length; i++) build(hosts[i]);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
