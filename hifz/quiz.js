/* اختبار الحفظ — جَنَّة القُرءان · خمسة أنواع من نص المصحف نفسه */
(function () {
  "use strict";
  var ar = HF.ar,
      sel = document.getElementById("qz-surah"),
      startBtn = document.getElementById("qz-start"),
      body = document.getElementById("qz-body"),
      scoreEl = document.getElementById("qz-score"),
      prog = document.getElementById("qz-prog"),
      msgEl = document.getElementById("qz-msg");
  var ayahs = [], qs = [], qi = 0, score = 0, wrong = 0, busy = false, surahNo = 1;

  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  function clean(t) { return String(t).replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, "").trim(); }
  function words(t) { return clean(t).split(/\s+/).filter(Boolean); }
  function head(t, n) { return words(t).slice(0, n).join(" "); }
  function tail(t, n) { var w = words(t); return w.slice(Math.max(0, w.length - n)).join(" "); }

  function fillSurahs() {
    for (var i = 1; i <= 114; i++) { var o = document.createElement("option"); o.value = String(i); o.textContent = HF.nameOf(i); sel.appendChild(o); }
  }
  function loadSurah(n) {
    return fetch("/qtext/s" + n + ".txt").then(function (r) { if (!r.ok) { throw new Error("nf"); } return r.text(); }).then(function (t) {
      return t.split("\n").filter(Boolean).map(function (l) {
        var p = l.split("|"); return { s: +p[0], a: +p[1], t: p.slice(2).join("|") };
      });
    });
  }

  /* ---- الأنواع الخمسة ---- */
  function qComplete(it, pool) {
    var w = words(it.t); if (w.length < 5) { return null; }
    var cut = Math.max(2, Math.floor(w.length * 0.6));
    var right = w.slice(cut).join(" ");
    var dec = shuffle(pool.filter(function (x) { return x.a !== it.a && words(x.t).length > cut; })).slice(0, 2).map(function (x) { return tail(x.t, w.length - cut); });
    if (dec.length < 2) { return null; }
    var opts = shuffle([right].concat(dec));
    return { type: "complete", q: "أكمل: «" + w.slice(0, cut).join(" ") + " …»", opts: opts, right: right, s: it.s, a: it.a, key: it.s + ":" + it.a + ":c" };
  }
  function qNext(it, pool) {
    var i = pool.findIndex(function (x) { return x.a === it.a; });
    if (i < 0 || i + 1 >= pool.length) { return null; }
    var right = head(pool[i + 1].t, 4);
    var dec = shuffle(pool.filter(function (x) { return Math.abs(x.a - it.a) > 1; })).slice(0, 2).map(function (x) { return head(x.t, 4); });
    if (dec.length < 2) { return null; }
    var opts = shuffle([right].concat(dec));
    return { type: "next", q: "إيه الآية اللي بعدها؟ «" + head(it.t, 6) + " …»", opts: opts, right: right, s: it.s, a: it.a, key: it.s + ":" + it.a + ":n" };
  }
  function qSurah(it) {
    var right = HF.nameOf(it.s);
    var pool = []; while (pool.length < 2) { var n = 1 + Math.floor(Math.random() * 114); if (n !== it.s) { var nm = HF.nameOf(n); if (pool.indexOf(nm) < 0 && nm !== right) { pool.push(nm); } } }
    var opts = shuffle([right].concat(pool));
    return { type: "surah", q: "الآية دي في أي سورة؟ «" + head(it.t, 6) + " …»", opts: opts, right: right, s: it.s, a: it.a, key: it.s + ":" + it.a + ":s" };
  }
  function qWord(it, pool) {
    var w = words(it.t); if (w.length < 6) { return null; }
    var k = 2 + Math.floor(Math.random() * (w.length - 4));
    var right = w[k];
    var dec = shuffle(pool).slice(0, 3).map(function (x) { var ws = words(x.t); return ws[Math.floor(Math.random() * ws.length)]; })
      .filter(function (x) { return x && x !== right && x.length > 2; }).slice(0, 2);
    if (dec.length < 2) { return null; }
    var masked = w.slice(0, k).join(" ") + " … " + w.slice(k + 1).join(" ");
    var opts = shuffle([right].concat(dec));
    return { type: "word", q: "الكلمة الناقصة: «" + masked + "»", opts: opts, right: right, s: it.s, a: it.a, key: it.s + ":" + it.a + ":w" };
  }
  function qOrder(pool) {
    var i = Math.floor(Math.random() * Math.max(1, pool.length - 3));
    var three = pool.slice(i, i + 3); if (three.length < 3) { return null; }
    var items = three.map(function (x) { return { a: x.a, t: head(x.t, 5) }; });
    return { type: "order", q: "رتّب الآيات على ترتيبها في السورة:", items: shuffle(items.slice()), right: items.map(function (x) { return x.a; }).join(","), s: three[0].s, a: three[0].a, key: three[0].s + ":" + three[0].a + ":o" };
  }

  function build(list) {
    var pool = list.filter(function (x) { return words(x.t).length >= 5; });
    var makers = [qComplete, qNext, qSurah, qWord], out = [], seen = {};
    shuffle(pool.slice()).forEach(function (it) {
      if (out.length >= 9) { return; }
      var mk = makers[Math.floor(Math.random() * makers.length)], q = mk(it, pool);
      if (q && !seen[q.key]) { seen[q.key] = 1; out.push(q); }
    });
    var o = qOrder(pool); if (o) { out.push(o); }
    return shuffle(out).slice(0, 10);
  }

  function render() {
    var q = qs[qi];
    if (!q) { return finish(); }
    busy = false;
    prog.style.width = Math.round((qi / qs.length) * 100) + "%";
    scoreEl.textContent = "السؤال " + ar(qi + 1) + " من " + ar(qs.length) + " · النتيجة " + ar(score);
    msgEl.textContent = ""; msgEl.className = "msg";
    var h = '<p class="q">' + q.q + "</p>";
    if (q.type === "order") {
      h += '<p class="sub" style="color:#4a6076">دوس على الآيات بالترتيب.</p><div id="qz-order"></div><p class="msg" id="qz-pick"></p>';
      body.innerHTML = h; body.hidden = false;
      var box = document.getElementById("qz-order"), picked = [];
      q.items.forEach(function (it) {
        var b = document.createElement("button"); b.type = "button"; b.className = "opt"; b.textContent = it.t + " …";
        b.onclick = function () {
          if (busy || b.disabled) { return; }
          b.disabled = true; b.style.opacity = ".5"; picked.push(it.a);
          document.getElementById("qz-pick").textContent = "اخترت: " + ar(picked.length) + " من " + ar(q.items.length);
          if (picked.length === q.items.length) { judge(picked.join(",") === q.right, q); }
        };
        box.appendChild(b);
      });
    } else {
      q.opts.forEach(function (o, i) { h += '<button class="opt" type="button" data-i="' + i + '">' + o + "</button>"; });
      body.innerHTML = h; body.hidden = false;
      Array.prototype.forEach.call(body.querySelectorAll(".opt"), function (b) {
        b.onclick = function () {
          if (busy) { return; } busy = true;
          var ok = q.opts[+b.dataset.i] === q.right;
          Array.prototype.forEach.call(body.querySelectorAll(".opt"), function (x) {
            if (x.textContent === q.right) { x.className = "opt ok"; }
          });
          if (!ok) { b.className = "opt no"; }
          judge(ok, q);
        };
      });
    }
  }

  function judge(ok, q) {
    busy = true;
    if (ok) { score++; msgEl.textContent = "صح ✔"; msgEl.className = "msg y"; }
    else { wrong++; msgEl.textContent = "غلط — الصح: " + (q.type === "order" ? "الترتيب الأصلي" : q.right); msgEl.className = "msg n"; HF.logErr(q.key, { s: q.s, a: q.a, t: q.type }); }
    prog.style.width = Math.round(((qi + 1) / qs.length) * 100) + "%";
    scoreEl.textContent = "السؤال " + ar(Math.min(qi + 1, qs.length)) + " من " + ar(qs.length) + " · النتيجة " + ar(score);
    setTimeout(function () { qi++; render(); }, ok ? 750 : 1700);
  }

  function finish() {
    HF.addRound(score, wrong); HF.checkBadges();
    prog.style.width = "100%";
    scoreEl.textContent = "خلصت الجولة";
    body.innerHTML = '<p class="q">نتيجتك: <span class="big">' + ar(score) + " من " + ar(qs.length) + "</span></p>" +
      '<p class="sub" style="color:#4a6076">الأخطاء اتسجّلت في جهاز المراجعة' + (wrong ? " (" + ar(wrong) + ")" : "") + ".</p>" +
      '<button class="go" type="button" id="qz-again">جولة جديدة</button>';
    body.hidden = false;
    document.getElementById("qz-again").onclick = start;
    startBtn.hidden = false;
  }

  function start() {
    surahNo = +sel.value || 1;
    startBtn.hidden = true; body.innerHTML = '<p class="sub" style="color:#4a6076">بنجهّز الأسئلة…</p>'; body.hidden = false;
    msgEl.textContent = "";
    loadSurah(surahNo).then(function (list) {
      ayahs = list;
      if (!list.length) { body.innerHTML = '<p class="sub" style="color:#4a6076">مفيش نص للسورة دي.</p>'; startBtn.hidden = false; return; }
      qs = build(list); qi = 0; score = 0; wrong = 0;
      if (!qs.length) { body.innerHTML = '<p class="sub" style="color:#4a6076">السورة قصيرة على الأسئلة دي — جرّب سورة أطول.</p>'; startBtn.hidden = false; return; }
      render();
    }).catch(function () { body.innerHTML = '<p class="sub" style="color:#4a6076">تعذّر تحميل نص السورة.</p>'; startBtn.hidden = false; });
  }

  fillSurahs(); startBtn.onclick = start;
})();
