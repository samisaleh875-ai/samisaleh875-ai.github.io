/* جَنَّة القرآن — تلوين الكلمة اللي بتتقرا دلوقتي، متزامن مع التلاوة.
   المصدر: توقيتات كلمات mp3quran (api.mp3quran.net) — نفس مصدر الصوت المرخّص. */
(function () {
  "use strict";

  var box = document.getElementById("atext");
  var au = document.getElementById("aud");
  if (!box || !au) return;

  var API = "https://api.mp3quran.net/v4/recitations/mishary-ahmed_ibn_ali_al_ajamy/r1/surahs/";
  var mem = {};
  var words = null;
  var offset = 0;
  var spans = [];
  var cur = -1;
  var raf = null;
  var bound = false;

  var st = document.createElement("style");
  st.textContent =
    "#atext .wc{transition:background-color .12s linear;border-radius:6px;padding:0 1px}" +
    "#atext .wc.on{background:rgba(201,162,39,.30);color:#fff}";
  document.head.appendChild(st);

  function key() {
    var q = new URLSearchParams(location.search);
    return { s: +(q.get("s") || 1), a: +(q.get("a") || 1) };
  }

  function collect() {
    var found = [].slice.call(box.querySelectorAll(".wc"));
    if (found.length) spans = found;
    return found.length;
  }

  function wrap() {
    if (collect()) return;
    var t = box.textContent || "";
    if (!t.trim()) return;
    var parts = t.split(/(\s+)/);
    box.textContent = "";
    spans = [];
    parts.forEach(function (p) {
      if (!p) return;
      if (/^\s+$/.test(p)) { box.appendChild(document.createTextNode(p)); return; }
      var sp = document.createElement("span");
      sp.className = "wc";
      sp.textContent = p;
      box.appendChild(sp);
      spans.push(sp);
    });
  }

  function clear() {
    if (cur >= 0 && spans[cur]) spans[cur].classList.remove("on");
    cur = -1;
  }

  function apply() {
    if (!words || !spans.length) return;
    var ms = au.currentTime * 1000 + offset;
    var idx = -1;
    for (var i = 0; i < words.length; i++) {
      if (ms >= words[i][1] && ms < words[i][2]) { idx = i; break; }
      if (ms >= words[i][2]) idx = i;
    }
    if (idx === cur) return;
    clear();
    if (idx >= 0 && spans[idx]) { spans[idx].classList.add("on"); cur = idx; }
  }

  function tick() {
    apply();
    if (!au.paused && !au.ended) {
      raf = requestAnimationFrame(tick);
    } else {
      raf = null;
    }
  }

  function bind() {
    if (bound) return;
    bound = true;
    au.addEventListener("timeupdate", apply);
    au.addEventListener("seeked", function () { clear(); apply(); });
    au.addEventListener("play", function () {
      collect();
      if (!words) load();
      if (!raf) raf = requestAnimationFrame(tick);
    });
    au.addEventListener("pause", function () { if (raf) { cancelAnimationFrame(raf); raf = null; } });
    au.addEventListener("ended", function () { clear(); if (raf) { cancelAnimationFrame(raf); raf = null; } });
    au.addEventListener("emptied", function () { clear(); words = null; });
  }

  function load() {
    collect();
    var k = key();
    var ck = k.s + ":" + k.a;
    words = null; offset = 0; cur = -1;

    if (mem[ck]) { words = mem[ck].w; offset = mem[ck].o; apply(); return; }

    fetch(API + k.s + "/word-timings?ayah=" + k.a)
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        if (!j || !j.data || !j.data.words || !j.data.words.length) return;
        var ws = j.data.words.map(function (w) { return [w[1], w[2], w[3]]; })
          .sort(function (x, y) { return x[0] - y[0]; });
        var o = ws[0][1] - 40;
        if (o < 0) o = 0;
        mem[ck] = { w: ws, o: o };
        words = ws; offset = o;
        apply();
      })
      .catch(function () {});
  }

  window.__wc = function () {
    return { words: words ? words.length : 0, offset: offset, spans: spans.length, cur: cur, t: au.currentTime };
  };

  var mo = new MutationObserver(function () {
    if (!collect()) { clear(); wrap(); if (!words) load(); else apply(); }
  });
  mo.observe(box, { childList: true, characterData: true, subtree: true });

  bind();
  wrap();
  load();

  setInterval(function () {
    if (!collect() && (box.textContent || "").trim()) { wrap(); if (!words) load(); else apply(); }
  }, 400);
})();
