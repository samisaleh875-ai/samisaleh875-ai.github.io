/* اختبارات جَنَّة القُرءَان — تقرا /data/quiz.json (بيانات الموقع نفسه) وتشتغل على الجهاز.
   كل سؤال معاه إجابته وتوضيحه ومصدره، والملفات بتتخزّن في الكاش فهي شغالة أوفلاين. */
(function () {
  "use strict";
  var AR = "٠١٢٣٤٥٦٧٨٩", ROUND = 10, LS = "jn.quiz.best.";
  var root = document.getElementById("qzRoot");
  if (!root) return;

  function ar(n) {
    var s = String(n), o = "", i;
    for (i = 0; i < s.length; i++) { var c = s.charAt(i); o += (c >= "0" && c <= "9") ? AR.charAt(+c) : c; }
    return o;
  }
  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }
  function clear() { while (root.firstChild) root.removeChild(root.firstChild); }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function getJSON(url) {
    return fetch(url, { cache: "no-cache" }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    });
  }
  function shuffle(a) {
    var i, j, t;
    for (i = a.length - 1; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  var man = null, track = null, list = [], qi = 0, score = 0, answered = false;

  /* ── شاشة اختيار المسار ── */
  function screenPick(msg) {
    clear();
    var h = el("h2", "qz-h", "اختار مسارك");
    root.appendChild(h);
    var p = el("p", "qz-note", "كل الأسئلة مولّدة من بيانات الموقع نفسه — الآية من المصحف، والحديث من كتبه، والمعنى من معجم كلمات القرآن. ومع كل إجابة مصدرها.");
    root.appendChild(p);
    if (msg) root.appendChild(el("p", "qz-err", msg));

    var wrap = el("div", "qz-tracks");
    man.tracks.forEach(function (t) {
      var b = el("button", "qz-track");
      b.type = "button";
      b.appendChild(el("span", "qz-track-n", t.name));
      b.appendChild(el("span", "qz-track-c", ar(t.count) + " سؤال"));
      var bst = lsGet(LS + t.id);
      if (bst) b.appendChild(el("span", "qz-track-b", "أحسن نتيجة: " + ar(bst) + " من " + ar(ROUND)));
      b.addEventListener("click", function () { loadTrack(t); });
      wrap.appendChild(b);
    });
    root.appendChild(wrap);
    root.appendChild(el("p", "qz-note qz-note-s", "كل جولة ١٠ أسئلة عشوائية من المسار. تقدر تعيد براحتك."));
  }

  function loadTrack(t) {
    clear();
    root.appendChild(el("p", "qz-note", "بجيب أسئلة «" + t.name + "»…"));
    var files = t.files || [t.file];
    var pick = files[Math.floor(Math.random() * files.length)];
    getJSON(pick).then(function (d) {
      track = t;
      list = shuffle(d.questions.slice()).slice(0, ROUND);
      qi = 0; score = 0;
      screenQ();
    }).catch(function (e) {
      screenPick("مش قادر أجيب الأسئلة: " + e.message + " — جرّب تاني بعد ما النت يرجع.");
    });
  }

  /* ── شاشة السؤال ── */
  function screenQ() {
    clear();
    answered = false;
    var q = list[qi];

    var bar = el("div", "qz-bar");
    bar.appendChild(el("span", "qz-prog", "سؤال " + ar(qi + 1) + " من " + ar(list.length)));
    bar.appendChild(el("span", "qz-score", "صح: " + ar(score)));
    root.appendChild(bar);

    var pbar = el("div", "qz-pbar");
    var pfill = el("div", "qz-pfill");
    pfill.style.width = Math.round((qi / list.length) * 100) + "%";
    pbar.appendChild(pfill);
    root.appendChild(pbar);

    var parts = String(q.q).split("\n");
    root.appendChild(el("p", "qz-ask", parts[0]));
    if (parts.length > 1) root.appendChild(el("blockquote", "qz-quote", parts.slice(1).join(" ")));

    var opts = el("div", "qz-opts");
    opts.setAttribute("role", "group");
    var btns = [];
    q.o.forEach(function (txt, i) {
      var b = el("button", "qz-opt");
      b.type = "button";
      b.appendChild(el("span", "qz-opt-n", ar(i + 1)));
      b.appendChild(el("span", "qz-opt-t", txt));
      b.addEventListener("click", function () { answer(i, btns, q); });
      btns.push(b);
      opts.appendChild(b);
    });
    root.appendChild(opts);

    var fb = el("div", "qz-fb");
    fb.id = "qzFb";
    root.appendChild(fb);

    var next = el("button", "qz-next", "التالي");
    next.type = "button";
    next.id = "qzNext";
    next.style.display = "none";
    next.addEventListener("click", function () {
      qi++;
      if (qi >= list.length) { finish(); } else { screenQ(); }
    });
    root.appendChild(next);
  }

  function answer(i, btns, q) {
    if (answered) return;
    answered = true;
    var ok = i === q.a;
    if (ok) score++;
    btns.forEach(function (b, j) {
      b.disabled = true;
      if (j === q.a) { b.className += " qz-good"; }
      else if (j === i) { b.className += " qz-bad"; }
    });

    var fb = document.getElementById("qzFb");
    fb.className = "qz-fb " + (ok ? "qz-fb-ok" : "qz-fb-no");
    fb.appendChild(el("p", "qz-fb-h", ok ? "إجابة صح ✓" : "الإجابة الصح: " + q.o[q.a]));
    if (q.e) fb.appendChild(el("p", "qz-fb-e", q.e));
    if (q.s) {
      var src = el("p", "qz-fb-s");
      src.appendChild(document.createTextNode("المصدر: " + q.s + " — "));
      var a = el("a", "qz-src", "افتحه");
      a.href = q.l || "#";
      src.appendChild(a);
      fb.appendChild(src);
    }

    var sc = root.querySelector(".qz-score");
    if (sc) sc.textContent = "صح: " + ar(score);
    var nx = document.getElementById("qzNext");
    if (nx) {
      nx.style.display = "";
      nx.textContent = (qi + 1 >= list.length) ? "شوف النتيجة" : "التالي";
      nx.focus();
    }
    var pf = root.querySelector(".qz-pfill");
    if (pf) pf.style.width = Math.round(((qi + 1) / list.length) * 100) + "%";
  }

  /* ── شاشة النتيجة ── */
  function finish() {
    clear();
    var pct = Math.round((score / list.length) * 100);
    var key = LS + track.id, prev = parseInt(lsGet(key) || "0", 10);
    if (score > prev) lsSet(key, score);

    root.appendChild(el("h2", "qz-h", "نتيجتك في «" + track.name + "»"));
    root.appendChild(el("p", "qz-big", ar(score) + " من " + ar(list.length)));
    root.appendChild(el("p", "qz-note", "النسبة " + ar(pct) + "٪ · أحسن نتيجة ليك: " + ar(Math.max(prev, score)) + " من " + ar(ROUND)));

    var msg = pct >= 90 ? "ما شاء الله — إتقان." :
              pct >= 70 ? "كويس جدًا، وبرضه فيه كام حاجة تراجعها." :
              pct >= 50 ? "نصّ الطريق. راجع المصادر اللي تحت كل إجابة وجرّب تاني." :
                          "البداية دايمًا كده. المسار ده محتاج مراجعة، والسؤال معاه مصدره.";
    root.appendChild(el("p", "qz-note", msg));

    var row = el("div", "qz-row");
    var again = el("button", "qz-btn qz-btn-main", "جولة تانية");
    again.type = "button";
    again.addEventListener("click", function () { loadTrack(track); });
    var back = el("button", "qz-btn", "مسار تاني");
    back.type = "button";
    back.addEventListener("click", function () { screenPick(); });
    row.appendChild(again);
    row.appendChild(back);
    root.appendChild(row);
  }

  /* ── البدء ── */
  root.appendChild(el("p", "qz-note", "بجيب قائمة المسارات…"));
  getJSON("/data/quiz.json").then(function (d) {
    man = d;
    screenPick();
    /* نجهّز باقي المسارات في الخلفية بعد ما الصفحة تخلص — أوفلاين بعد أول زيارة */
    setTimeout(function () {
      man.tracks.forEach(function (t) {
        (t.files || [t.file]).forEach(function (f) {
          fetch(f, { cache: "force-cache" }).catch(function () {});
        });
      });
    }, 2500);
  }).catch(function (e) {
    clear();
    root.appendChild(el("p", "qz-err", "مش قادر أجيب الأسئلة: " + e.message + " — جرّب تحدّث الصفحة بعد ما النت يرجع."));
  });
})();
