/* ندى — المدرّس بالسبورة الذكية والعصاية.
   بيقرأ lesson.body ويحوّله خطوات على السبورة، والمدرّس بيشاور بالعصاية على الكلمة اللي بتتنطق،
   والصوت بيتزامن مع الكلمة. الصوت المسجّل: audio/<id>/index.json (ملف لكل جملة)،
   ولو مش موجود: <audio id>.mp3، ولو مش موجود: مفيش صوت (شرح بصري فقط، من غير أي ادّعاء).
   كود مستقل: مش بيعتمد على أي مكتبة، وشغّال على كروم ١٠٩ (ويندوز ٧) وعلى أندرويد قديم. */
(function (g) {
  "use strict";
  var D = g.document;
  var ARD = "٠١٢٣٤٥٦٧٨٩";
  var HX = 0.075, HY = 0.386;          /* مكان اليد في صورة المدرّس (نسبة من الصورة) */
  var FS_KEY = "nada.teacher.fs";
  var FSMIN = 18, FSMAX = 54;

  function arNum(n) { return String(n).replace(/[0-9]/g, function (c) { return ARD.charAt(+c); }); }
  function mk(tag, cls, html) { var e = D.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function L(ar, en) { try { return (window.nadaLang && window.nadaLang() === "en") ? en : ar; } catch (e) { return ar; } }
  function plain(html) { var d = mk("div", null, html); return (d.textContent || "").replace(/\s+/g, " ").trim(); }
  function hasTag(s) { return /<[a-z/][^>]*>/i.test(String(s || "")); }

  /* ---------- تقسيم الدرس إلى خطوات ---------- */
  function splitLong(s) {
    if (s.length <= 170) return [s];
    var parts = [], buf = "", seg = s.split("، ");
    for (var i = 0; i < seg.length; i++) {
      var piece = seg[i] + (i < seg.length - 1 ? "، " : "");
      if (buf && (buf.length + piece.length) > 150) { parts.push(buf.trim()); buf = piece; }
      else buf += piece;
    }
    if (buf.trim()) parts.push(buf.trim());
    return parts;
  }
  function sentences(t) {
    var s = String(t == null ? "" : t).replace(/\s+/g, " ").trim();
    if (!s) return [];
    var out = [], buf = "", i, c;
    for (i = 0; i < s.length; i++) {
      c = s.charAt(i);
      buf += c;
      var end = (c === "." || c === "؟" || c === "!" || c === "…");
      if (end && (i + 1 >= s.length || s.charAt(i + 1) === " ")) {
        if (buf.trim()) out.push(buf.trim());
        buf = "";
      }
    }
    if (buf.trim()) out.push(buf.trim());
    var res = [];
    for (i = 0; i < out.length; i++) {
      var pp = splitLong(out[i]);
      for (var j = 0; j < pp.length; j++) res.push(pp[j]);
    }
    return res;
  }
  function stepsOf(lesson) {
    var body = (lesson && lesson.body) || [], out = [], i, j;
    for (i = 0; i < body.length; i++) {
      var k = body[i][0], raw = String(body[i][1] == null ? "" : body[i][1]);
      if (!raw.trim()) continue;
      if (k === "h") { out.push({ k: "h", html: hasTag(raw) ? plain(raw) : raw }); continue; }
      if (k === "goals") { out.push({ k: "h", html: L("الأَهْدَاف", "Goals") }); }
      var ss = sentences(raw);
      for (j = 0; j < ss.length; j++) out.push({ k: (k === "ex" ? "ex" : "p"), html: ss[j] });
    }
    return out;
  }

  /* ---------- الحالة ---------- */
  var st = {
    open: false, lesson: null, steps: [], i: -1, playing: false, fs: 0,
    audio: null, audioMode: "none", files: null, filesTotal: 0,
    timer: null, raf: null, wordTimer: null, ask: null, opts: {}
  };
  try { st.fs = parseInt(g.localStorage.getItem(FS_KEY), 10) || 0; } catch (e) { st.fs = 0; }

  var E = {};   /* عناصر الواجهة */

  /* ---------- بناء الشاشة مرة واحدة ---------- */
  function build() {
    if (E.stage) return;
    var stage = mk("div", "nt-stage"); stage.setAttribute("hidden", ""); stage.dir = L("rtl", "ltr");
    var room = mk("div", "nt-room");
    var board = mk("div", "nt-board");
    var glow = mk("div", "nt-glow"); board.appendChild(glow);
    var lines = mk("div", "nt-lines"); lines.setAttribute("dir", "rtl");
    var stepno = mk("div", "nt-stepno", '<b>١</b><span>←</span>');
    board.appendChild(lines); board.appendChild(stepno);
    var img = mk("video", "nt-teacher");
    img.muted = true; img.loop = true; img.autoplay = false;
    img.setAttribute("playsinline", ""); img.setAttribute("webkit-playsinline", "");
    img.setAttribute("preload", "auto"); img.setAttribute("muted", "");
    img.poster = "img/teacher-3d.webp";
    img.src = "img/teacher-motion.webm?v=6";
    img.addEventListener("error", function () { img.src = "img/teacher-motion.mp4?v=4"; });
    img.addEventListener("loadeddata", function () { if (st.open) aim(); });
    st.av = null;
    var svg = D.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "nt-ptr");
    var cas = D.createElementNS("http://www.w3.org/2000/svg", "polyline"); cas.setAttribute("class", "casing");
    var ln = D.createElementNS("http://www.w3.org/2000/svg", "polyline"); ln.setAttribute("class", "core");
    var dot = D.createElementNS("http://www.w3.org/2000/svg", "circle");
    dot.setAttribute("class", "nt-dot"); dot.setAttribute("r", "5"); dot.setAttribute("opacity", "0");
    svg.appendChild(cas); svg.appendChild(ln); svg.appendChild(dot);
    room.appendChild(board); room.appendChild(img); room.appendChild(svg);

    var bar = mk("div", "nt-bar"); bar.setAttribute("dir", L("rtl", "ltr"));
    var bPlay = mk("button", "nt-btn play", L("▶ اِبْدَأِ الشَّرْح", "▶ Start"));
    var bNext = mk("button", "nt-btn", L("التَّالِي ›", "Next ›"));
    var bPrev = mk("button", "nt-btn", L("‹ السَّابِق", "‹ Back"));
    var bBig = mk("button", "nt-btn", L("أ+", "A+"));
    var bSml = mk("button", "nt-btn", L("أ−", "A−"));
    var bEr = mk("button", "nt-btn", L("امْسَح", "Erase"));
    var bX = mk("button", "nt-btn close", "✕");
    bPlay.id="ntPlay"; bNext.id="ntNext"; bPrev.id="ntPrev"; bBig.id="ntBig"; bSml.id="ntSml"; bEr.id="ntErase"; bX.id="ntClose";
    [bPlay, bNext, bPrev, bBig, bSml, bEr, bX].forEach(function (b) { bar.appendChild(b); });

    stage.appendChild(room); stage.appendChild(bar);
    D.body.appendChild(stage);

    E.stage = stage; E.room = room; E.board = board; E.lines = lines; E.stepno = stepno;
    E.img = img; E.svg = svg; E.ln = ln; E.cas = cas; E.dot = dot; E.bar = bar;
    if (window.ResizeObserver) {
      try {
        st.ro = new ResizeObserver(function () { if (st.open && !st.ask) aim(); });
        st.ro.observe(E.lines);
      } catch (e) { }
    }
    var bRes = mk("button", "nt-resume", L("▶ كَمِّلِ الشَّرْح", "▶ Resume"));
    bRes.id = "ntResume"; bRes.setAttribute("hidden", "");
    bRes.addEventListener("click", function () {
      bRes.setAttribute("hidden", "");
      if (!st.playing) { st.playing = true; setPlayBtn(); }
      stepAndPlay();
    });
    stage.appendChild(bRes);
    E.bRes = bRes;
    E.bPlay = bPlay; E.bNext = bNext; E.bPrev = bPrev; E.bBig = bBig; E.bSml = bSml; E.bEr = bEr; E.bX = bX;

    bPlay.addEventListener("click", toggle);
    /* [25 Dec 2026] في وضع الملف الواحد: التنقّل بيحرّك الصوت وي كمّل شغل لو كان شغّال */
    bNext.addEventListener("click", function () {
      if (st.playing && st.audioMode === "single") { go(st.i + 1); stepAndPlay(); return; }
      stop(); go(st.i + 1);
    });
    bPrev.addEventListener("click", function () {
      if (st.playing && st.audioMode === "single") { go(st.i - 1); stepAndPlay(); return; }
      stop(); go(st.i - 1);
    });
    bBig.addEventListener("click", function () { zoom(+4); });
    bSml.addEventListener("click", function () { zoom(-4); });
    bEr.addEventListener("click", function () { stop(); erase(); });
    bX.addEventListener("click", function () { close(); });
    D.addEventListener("keydown", function (ev) {
      if (!st.open) return;
      if (ev.key === "Escape") close();
      else if (ev.key === "ArrowLeft") { stop(); go(st.i + 1); }
      else if (ev.key === "ArrowRight") { stop(); go(st.i - 1); }
      else if (ev.key === " ") { ev.preventDefault(); toggle(); }
    });
    var rt = null;
    g.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(aim, 60); });
  }

  /* ---------- حجم الخط ---------- */
  function applyFs() {
    if (!st.fs) { E.lines.style.fontSize = ""; return; }
    var base = g.innerWidth >= 900 ? 30 : (g.innerWidth <= 420 ? 21 : 24);
    var v = Math.max(FSMIN, Math.min(FSMAX, base + st.fs));
    E.lines.style.fontSize = v + "px";
  }
  function zoom(d) {
    st.fs = Math.max(-6, Math.min(24, st.fs + d));
    try { g.localStorage.setItem(FS_KEY, String(st.fs)); } catch (e) { }
    applyFs(); aim();
  }

  /* ---------- الصوت ---------- */
  function abase() {
    var m = g.NADA_AUDIO_BASE || {};
    var b = (st.subj && m[st.subj]) ? String(m[st.subj]) : "";
    if (!b) return "";
    return b.replace(/\/+$/, "") + "/";
  }
  /* [25 Dec 2026] نجرب الأول على نفس الاستضافة (ملف الدرس الواحد)، وبعدها هوست الصوت القديم */
  function baseList() {
    var b = abase();
    return b ? ["", b] : [""];
  }

  function probeAudio(id, cb) {
    /* [25 Dec 2026] الترتيب: ملف الدرس الواحد على نفس الاستضافة → مقاطع محلية → هوست الصوت القديم.
       مهلة ١٢ ثانية للمحاولة، و«الصوت غير متاح» بس لما كل المسارات ترجّع ٤٠٤ فعلًا. */
    var done = false, last = "net", i = 0;
    function fin(r) { if (done) return; done = true; cb(r); }
    var bases = baseList();
    var plans = [];
    for (var bi = 0; bi < bases.length; bi++) {
      plans.push({ base: bases[bi], kind: "single" });   /* ملف واحد أسرع وأولى */
      plans.push({ base: bases[bi], kind: "files" });
    }
    function step() {
      if (i >= plans.length) { fin({ mode: "none", reason: last }); return; }
      var p = plans[i++];
      var url = p.kind === "single" ? (p.base + "audio/" + id + ".mp3") : (p.base + "audio/" + id + "/index.json");
      var ctl = null, to = null;
      try { if (typeof AbortController !== "undefined") ctl = new AbortController(); } catch (e) { ctl = null; }
      to = setTimeout(function () { try { if (ctl) ctl.abort(); } catch (e) { } }, 12000);
      var opts = { cache: "no-cache" };
      if (ctl) opts.signal = ctl.signal;
      if (p.kind === "single") opts.method = "HEAD";
      fetch(url, opts).then(function (r) {
        clearTimeout(to);
        if (r.status === 404) { last = "404"; step(); return; }
        if (!r.ok) { last = "net"; step(); return; }
        var ct = (r.headers && r.headers.get ? (r.headers.get("content-type") || "") : "");
        if (p.kind === "single") {
          if (/audio|mpeg|octet-stream/i.test(ct)) fin({ mode: "single", base: p.base }); else { last = "404"; step(); }
          return;
        }
        if (ct && ct.indexOf("json") < 0) { last = "404"; step(); return; }
        return r.json().then(function (j) {
          if (j && j.files && j.files.length) fin({ mode: "files", files: j.files, base: p.base });
          else { last = "404"; step(); }
        });
      }).catch(function () { clearTimeout(to); last = "net"; step(); });
    }
    step();
  }
  /* ===== درس بصوت واحد متصل: الخطوات بتتقدّم بنسبة طول كل خطوة من النص ===== */
  function wholeMarks() {
    var n = st.steps.length, lens = [], tot = 0, i;
    for (i = 0; i < n; i++) { var len = plain(st.steps[i].html || "").length || 1; lens.push(len); tot += len; }
    var acc = 0, out = [];
    for (i = 0; i < n; i++) { var a0 = acc / tot; acc += lens[i]; out.push([a0, acc / tot]); }
    return out;
  }
  function playWhole(onWord, onEnd) {
    var a = audioEl();
    /* [25 Dec 2026] بنشغّل من نفس المكان اللي الفحص لاقى الملف فيه (مش من هوست الصوت ثابت) */
    var base = (st.audioBase == null) ? abase() : st.audioBase;
    var url = base + "audio/" + st.lesson.id + ".mp3";
    if (a.getAttribute("data-whole") !== st.lesson.id + "@" + base) {
      a.setAttribute("data-whole", st.lesson.id + "@" + base);
      a.src = url;
      st._wholeFailed = false;
    }
    st.wholeMarks = st.wholeMarks || wholeMarks();
    var marks = st.wholeMarks;
    if (a._onTime) { try { a.removeEventListener("timeupdate", a._onTime); } catch (e) { } }
    a._onTime = function () {
      var d = a.duration || 0; if (!d || !isFinite(d)) return;
      var p = a.currentTime / d, idx = 0, i;
      for (i = 0; i < marks.length; i++) { if (p >= marks[i][0]) idx = i; }
      if (idx !== st.i) { st._noSeek = true; go(idx, true); st._noSeek = false; }
      var m = marks[st.i] || [0, 1];
      var loc = (p - m[0]) / Math.max(1e-6, (m[1] - m[0]));
      var ws = E.lines.querySelectorAll(".nt-line.on .ntw");
      if (ws.length) markWord(Math.max(0, Math.min(ws.length - 1, Math.floor(loc * ws.length))));
    };
    a.addEventListener("timeupdate", a._onTime);
    /* الملف مش راضي يشتغل: نجرّب مكان تاني، وبعدها نكمّل بصريًّا بدل ما نسبها ساكتة */
    a.onerror = function () {
      if (st._wholeFailed) return; st._wholeFailed = true;
      var alt = abase();
      if (alt && st.audioBase !== alt) {
        st.audioBase = alt; a.removeAttribute("data-whole");
        playWhole(onWord, onEnd); return;
      }
      try { a.removeEventListener("timeupdate", a._onTime); } catch (e) { }
      st.audioMode = "none"; st.audioReason = "net";
      st.playing = true; setPlayBtn();
      narrate(st.steps[st.i], onWord, onEnd);
    };
    a.onended = function () { try { a.removeEventListener("timeupdate", a._onTime); } catch (e) { } setMotion(false); if (onEnd) onEnd(); };
    var pr = a.play();
    if (pr && pr.catch) pr.catch(function () { noteLoading(); });
  }
  function audioEl() {
    if (st.audio) return st.audio;
    var a = mk("audio"); a.preload = "auto"; a.setAttribute("playsinline", "");
    D.body.appendChild(a); st.audio = a; return a;
  }
  function fileUrl(step) {
    var id = st.lesson.id, u, b = (st.audioBase == null ? abase() : st.audioBase);
    if (st.audioMode === "files") {
      var f = st.files[Math.min(step, st.files.length - 1)];
      u = b + "audio/" + id + "/" + (f && f.f ? f.f : f);
    } else {
      u = b + "audio/" + id + ".mp3";
    }
    return u;
  }

  /* ---------- الرسم ---------- */
  function words(el) {
    var walker = D.createTreeWalker(el, NodeFilter.SHOW_TEXT, null, false), nodes = [], n;
    while ((n = walker.nextNode())) nodes.push(n);
    for (var i = 0; i < nodes.length; i++) {
      var node = nodes[i], s = node.nodeValue;
      if (!s || !s.trim()) continue;
      var frag = D.createDocumentFragment(), re = /(\s+)/, parts = s.split(re);
      for (var j = 0; j < parts.length; j++) {
        var p = parts[j];
        if (!p) continue;
        if (/^\s+$/.test(p)) { frag.appendChild(D.createTextNode(p)); continue; }
        var sp = mk("span", "ntw"); sp.textContent = p; frag.appendChild(sp);
      }
      node.parentNode.replaceChild(frag, node);
    }
    return el.querySelectorAll(".ntw");
  }
  function lineEl(step) {
    var div = mk("div", "nt-line" + (step.k === "h" ? " h" : "") + (step.k === "ex" ? " nt-ex" : ""));
    div.innerHTML = step.k === "h" ? '<span class="nt-hchip">' + step.html + "</span>" : step.html;
    return div;
  }
  /* ---------- ضبط النص جوّا السبورة: صغّر الخط ثم اشيل أقدم الجمل ---------- */
  function fitBoard() {
    if (!E.lines) return;
    /* [25 Dec 2026] الارتفاع المتاح = صندوق المحتوى من غير الحشو (الحشو تحت محجوز للمدرس) */
    var _cs = g.getComputedStyle(E.lines);
    var h = E.lines.clientHeight - (parseFloat(_cs.paddingTop) || 0) - (parseFloat(_cs.paddingBottom) || 0);
    if (!h || h < 40) h = E.lines.clientHeight;
    if (!h) return;
    var cur = E.lines.querySelector(".nt-line.on");
    var fs = parseFloat(g.getComputedStyle(E.lines).fontSize) || 22;
    var base = fs, guard = 0;
    /* [25 Dec 2026] بعد ما بقى التخطيط متوسّط رأسيًا، offsetTop بقى بيبدأ من فوق بالسالب،
       فبنقيس ارتفاع المحتوى كله (آخر سطر − أول سطر) مش آخر سطر لوحده */
    function contentH() {
      var k = E.lines.children;
      if (!k.length) return 0;
      var first = k[0], last = k[k.length - 1];
      return (last.offsetTop + last.offsetHeight) - first.offsetTop;
    }
    function over() {
      if (cur && cur.offsetHeight > h - 4) return true;
      return contentH() > h - 2;
    }
    /* الأفضلية للخط الكبير: نشيل أقدم الجمل الأول، ونصغّر بس لو الجملة الحالية نفسها مش داخلة */
    while (over() && E.lines.children.length > 2) {
      E.lines.removeChild(E.lines.firstChild);
    }
    while (over() && fs > base * 0.8 && guard++ < 24) {
      fs = Math.round((fs - 1) * 10) / 10;
      E.lines.style.fontSize = fs + "px";
    }
    while (over() && E.lines.children.length > 1) {
      E.lines.removeChild(E.lines.firstChild);
    }
    while (over() && fs > base * 0.55 && guard++ < 24) {
      fs = Math.round((fs - 1) * 10) / 10;
      E.lines.style.fontSize = fs + "px";
    }
    E.lines.scrollTop = 0;
  }

  function render(animate) {
    E.lines.innerHTML = "";
    for (var i = 0; i <= st.i && i < st.steps.length; i++) {
      var div = lineEl(st.steps[i]);
      
      E.lines.appendChild(div);
      if (i === st.i) words(div);
    }
    E.lines.className = "nt-lines fs";
    var cur = E.lines.lastChild;
    if (cur) cur.className += " on";
    E.stepno.innerHTML = "<b>" + arNum(Math.max(1, st.i + 1)) + "</b><i>من</i><b>" + arNum(st.steps.length) + "</b>";
    applyFs();
    fitBoard();

  }
  function clearWords() {
    var c = E.lines.querySelectorAll(".ntw.cur");
    for (var i = 0; i < c.length; i++) c[i].className = "ntw";
    if (E.dot) E.dot.setAttribute("opacity", "0");
  }
  function markWord(k) {
    var ws = E.lines.querySelectorAll(".nt-line.on .ntw");
    if (!ws.length) return;
    if (k >= ws.length) k = ws.length - 1;
    for (var i = 0; i < ws.length; i++) ws[i].className = (i === k ? "ntw cur" : "ntw");
    aim(ws[k]);
    /* ميل بسيط ناحية الكلمة اللي بتتقال */
    try {
      if (E.img && st.playing && ws[k]) {
        var wr = ws[k].getBoundingClientRect(), br = E.board.getBoundingClientRect();
        var dir = (wr.left + wr.width / 2) < (br.left + br.width / 2) ? -1 : 1;
        E.img.style.transform = "rotate(" + (dir * 1.6).toFixed(1) + "deg)";
        setTimeout(function () { if (E.img) E.img.style.transform = ""; }, 900);
      }
    } catch (e) { }
  }

  /* ---------- العصاية ---------- */
  function aim(wordEl) {
    if (!st.open || st.ask) return;
    if (E.av) {
      var t2 = wordEl || E.lines.querySelector(".nt-line.on .ntw.cur") || E.lines.querySelector(".nt-line.on .ntw");
      if (t2) {
        var SR2 = E.img.getBoundingClientRect(), TR2 = t2.getBoundingClientRect();
        if (SR2.width) {
          var ax = (TR2.left - SR2.left) / SR2.width * 300 + (TR2.width / SR2.width) * 150;
          var ay = (TR2.top - SR2.top) / SR2.height * 700 + (TR2.height / SR2.height) * 420;
          try { E.av.aim(Math.max(8, Math.min(292, ax)), Math.max(12, Math.min(690, ay))); } catch (e) { }
        }
      }
    }
    if (!E.svg) return;
    var target = wordEl || E.lines.querySelector(".nt-line.on .ntw.cur") || E.lines.querySelector(".nt-line.on .ntw") || E.lines.querySelector(".nt-line.on");
    var R = E.room.getBoundingClientRect();
    if (!R.width || !E.img) return;
    var vw = E.room.clientWidth || R.width, vh = E.room.clientHeight || R.height;
    E.svg.setAttribute("viewBox", "0 0 " + vw + " " + vh);
    var kx = vw / R.width, ky = vh / R.height;
    var IR = E.img.getBoundingClientRect();
    if (!IR.width) return;
    /* مكان الإيد في صورة المدرّس (نسبة من الصورة) */
    /* مكان اليد المرفوعة اللي ماسكة العصاية جوه صورة المدرّس (نسبة من الصورة) */
    var hx = (IR.left - R.left) * kx + IR.width * kx * 0.215;
    var hy = (IR.top - R.top) * ky + IR.height * ky * 0.335;
    if (!target) {
      [E.cas, E.ln].forEach(function (L) { L.setAttribute("points", ""); });
      if (E.dot) E.dot.setAttribute("opacity", "0");
      return;
    }
    var T = target.getBoundingClientRect();
    var tx = (T.left - R.left) * kx + T.width * 0.5 * kx;
    var ty = (T.top - R.top) * ky + T.height * 0.5 * ky;
    /* خط مستقيم من إيد المدرّس على الكلمة اللي بتتقرا */
    var pts = hx.toFixed(1) + "," + hy.toFixed(1) + " " + tx.toFixed(1) + "," + ty.toFixed(1);
    [E.cas, E.ln].forEach(function (L) { L.setAttribute("points", pts); });
    if (E.dot) {
      E.dot.setAttribute("cx", tx.toFixed(1)); E.dot.setAttribute("cy", ty.toFixed(1));
      E.dot.setAttribute("opacity", "1");
    }
  }

  var _aimOnScroll = function () { if (st.open && !st.ask) { clearTimeout(st._sT); st._sT = setTimeout(function () { aim(); }, 60); } };
  g.addEventListener("scroll", _aimOnScroll, true);
  g.addEventListener("resize", _aimOnScroll);

  /* ---------- الكلام ---------- */
  function maleArabicVoice() {
    var vs = [];
    try { vs = g.speechSynthesis.getVoices() || []; } catch (e) { return null; }
    var ar = [], i;
    for (i = 0; i < vs.length; i++) if (/^ar/i.test(vs[i].lang || "")) ar.push(vs[i]);
    if (!ar.length) return null;   /* مفيش أي صوت عربي على الجهاز */
    var male = /maged|naayf|hamed|majed|karim|omar|male|رجل|ذكوري|ذكر/i;
    /* ١) صوت عربي رجالي بالاسم  ٢) أي صوت عربي مصري  ٣) أي صوت عربي موجود */
    for (i = 0; i < ar.length; i++) if (male.test(ar[i].name || "")) return ar[i];
    for (i = 0; i < ar.length; i++) if (/^ar[-_]?eg/i.test(ar[i].lang || "")) return ar[i];
    return ar[0];
  }

  function estimateWords(ws) { return Math.max(1400, ws.length * 340); }

  function setMotion(on) {
    var v = E.img;
    if (!v || v.tagName !== "VIDEO") return;
    try {
      if (on) { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); }
      else { v.pause(); }
    } catch (e) {}
  }

  function narrate(step, onWord, onEnd) {
    stopTimers();
    setMotion(true);
    var ws = E.lines.querySelectorAll(".nt-line.on .ntw");
    var n = ws.length || 1;
    var total = estimateWords(Array.prototype.slice.call(ws));

    function run(ms) {
      var t0 = Date.now();
      st.wordTimer = setInterval(function () {
        var k = Math.floor((Date.now() - t0) / (ms / n));
        onWord(Math.min(n - 1, k));
        if (Date.now() - t0 > ms) { clearInterval(st.wordTimer); st.wordTimer = null; }
      }, 90);
      st.timer = setTimeout(function () { if (st.wordTimer) { clearInterval(st.wordTimer); st.wordTimer = null; } setMotion(false); onWord(n - 1); onEnd(); }, ms + 120);
    }

    /* لسه بنفحص الصوت؟ نستنى الفحص بدل ما نروح للصوت البديل */
    if (st.audioMode === "pending" && !st._waited) {
      st._waited = true;
      st._wantPlay = true;
      noteLoading();
      return;
    }
    st._waited = false;
    var _voice = null;
    if (!(st.audioMode === "files" || st.audioMode === "single")) _voice = maleArabicVoice();
    if (st.audioMode === "single") { playWhole(onWord, onEnd); return; }
    if (st.audioMode === "files") {
      var a = audioEl();
      a.src = fileUrl(st.i);
      var _done = false;
      var endOnce = function () {
        if (_done) return; _done = true;
        if (st.wordTimer) { clearInterval(st.wordTimer); st.wordTimer = null; }
        clearTimeout(st.timer);
        setMotion(false);
        onWord(n - 1); onEnd();
      };
      a.onloadedmetadata = function () {
        var ms = (a.duration && isFinite(a.duration)) ? a.duration * 1000 : total;
        var t0 = Date.now();
        st.wordTimer = setInterval(function () {
          var k = Math.floor((Date.now() - t0) / (ms / n));
          onWord(Math.min(n - 1, k));
        }, 90);
        st.timer = setTimeout(endOnce, ms + 900);
      };
      a.onended = endOnce;
      var failTo = function () {
        if (_done) return; _done = true;
        setMotion(false);
        /* التسجيل فشل: نجرب صوت الجهاز، وإلا نكمّل بصريًّا */
        if (g.speechSynthesis && g.SpeechSynthesisUtterance && maleArabicVoice()) {
          narrate(step, onWord, onEnd);
        } else { run(total); }
      };
      a.onerror = failTo;
      var pr = a.play();
      if (pr && pr.catch) pr.catch(failTo);
      setTimeout(function () { if (!_done && a.readyState === 0) { noteLoading(); } }, 4500);
      setTimeout(function () { if (!_done && a.readyState === 0) failTo(); }, 14000);
      return;
    }
    var v = _voice;
    if (v && g.speechSynthesis && g.SpeechSynthesisUtterance) {
      var u = new g.SpeechSynthesisUtterance(plain(step.html));
      u.voice = v; u.lang = v.lang || "ar-EG"; u.rate = 0.92;
      var wi = 0;
      u.onboundary = function (ev) {
        if (ev && ev.charIndex != null) {
          var before = plain(step.html).slice(0, ev.charIndex);
          var k = before.split(/\s+/).filter(Boolean).length - 1;
          if (k >= 0) onWord(Math.min(n - 1, k));
        } else { onWord(Math.min(n - 1, wi++)); }
      };
      u.onend = function () { setMotion(false); onWord(n - 1); onEnd(); };
      u.onerror = function () { run(total); };
      try { g.speechSynthesis.speak(u); st.timer = setTimeout(function () { }, total); } catch (e) { run(total); }
      return;
    }
    noteNoVoice();
    run(total);   /* مفيش صوت على الجهاز: الشرح بصري والكلمة بتتنطق بالعين */
  }

  var _ldShown = false;
  function noteLoading() {
    if (_ldShown) return; _ldShown = true;
    try {
      var n = mk("div", "nt-note");
      n.textContent = L("جَارِي تَحْمِيلُ الصَّوْتِ…", "Loading the audio…");
      if (E.stage) E.stage.appendChild(n);
      setTimeout(function () { if (n && n.parentNode) n.parentNode.removeChild(n); _ldShown = false; }, 4000);
    } catch (e) { }
  }

  var _nvShown = false;
  function noteNoVoice() {
    if (_nvShown) return;
    if (st.audioReason && st.audioReason !== "404") { noteLoading(); return; }
    _nvShown = true;
    try {
      var n = mk("div", "nt-note");
      n.textContent = L("الصوت غير متاح على هذا الجهاز — الشرح يعمل بصريًّا، والإطار يوضّح الجملة المقروءة.", "Audio is not available on this device — the explanation runs visually.");
      if (E.stage) { E.stage.appendChild(n); }
      setTimeout(function () { if (n && n.parentNode) n.parentNode.removeChild(n); }, 9000);
    } catch (e) { }
  }

  function stopTimers() {
    if (st.timer) { clearTimeout(st.timer); st.timer = null; }
    if (st.wordTimer) { clearInterval(st.wordTimer); st.wordTimer = null; }
    try { if (g.speechSynthesis) g.speechSynthesis.cancel(); } catch (e) { }
    if (st.audio) { try { st.audio.pause(); } catch (e) { } }
  }
  function stop() {
    st.playing = false; stopTimers(); setPlayBtn();
  }
  function watchAudio() {
    clearInterval(st.watch);
    st.watch = setInterval(function () {
      if (!st.open || !st.playing || st.ask) { if (E.bRes) E.bRes.setAttribute("hidden", ""); return; }
      var sp = false;
      try { sp = !!(g.speechSynthesis && g.speechSynthesis.speaking); } catch (e) { }
      var ap = st.audio && !st.audio.paused;
      if (!sp && !ap) {
        st.stall = (st.stall || 0) + 1;
        if (st.stall >= 3 && E.bRes) E.bRes.removeAttribute("hidden");
      } else { st.stall = 0; if (E.bRes) E.bRes.setAttribute("hidden", ""); }
    }, 1000);
  }

  function setPlayBtn() {
    if (!E.bPlay) return;
    E.bPlay.textContent = st.playing ? L("⏸ إِيقَاف", "⏸ Pause") : (st.i >= st.steps.length - 1 ? L("↻ أَعِدِ الشَّرْح", "↻ Restart") : L("▶ اِبْدَأِ الشَّرْح", "▶ Start"));
  }

  /* ---------- التنقّل ---------- */
  function go(i, silent) {
    if (!st.steps.length) return;
    st.i = Math.max(0, Math.min(st.steps.length - 1, i));
    render(true); setPlayBtn();
    /* في وضع الملف الواحد: التنقّل بيحرّك الصوت لنفس النسبة */
    if (!st._noSeek && st.audioMode === "single" && st.audio && st.audio.duration && st.wholeMarks && st.playing) {
      var m = st.wholeMarks[st.i];
      /* [25 Dec 2026] ننزل جوّه الخطوة شويّة (٤٠٠ مللي) عشان ما ترجعش للخطوة اللي قبلها */
      if (m) {       try { st.audio.currentTime = Math.min(st.audio.duration - 0.2, m[0] * st.audio.duration + 0.4); } catch (e) { } }
    }
  }
  function next() {
    if (st.i + 1 >= st.steps.length) { finish(); return; }
    go(st.i + 1, true);
    stepAndPlay();
  }
  function stepAndPlay() {
    if (!st.playing) return;
    narrate(st.steps[st.i], markWord, function () {
      if (!st.playing) return;
      st.timer = setTimeout(function () { if (st.playing) next(); }, 380);
    });
  }
  function toggle() {
    if (st.playing) { stop(); return; }
    if (st.i >= st.steps.length - 1) { erase(); }
    st.playing = true; setPlayBtn(); watchAudio();
    if (st.i < 0) go(0, true);
    stepAndPlay();
  }
  function erase() {
    stop(); st.i = -1; E.lines.innerHTML = ""; E.stepno.innerHTML = "<b>١</b>";
    clearWords(); setPlayBtn();
  }
  function finish() {
    stop();
    var qs = (st.lesson && (st.lesson.qs || st.lesson.questions)) || [];
    if (!qs.length) { setPlayBtn(); return; }
    askOne(qs);
  }

  /* ---------- سؤال المدرّس ---------- */
  function shuffled(n) {
    var a = [], i, j, t;
    for (i = 0; i < n; i++) a.push(i);
    for (i = n - 1; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function askOne(qs) {
    if (E.svg) { E.svg.style.opacity = "0"; }
    var q = qs[Math.floor(Math.random() * qs.length)];
    if (!q || !q.o) return;
    var order = shuffled(q.o.length);
    var box = mk("div", "nt-ask");
    var inner = mk("div", "nt-askbox");
    inner.appendChild(mk("p", "nt-askq", q.t));
    var why = mk("p", "nt-why", ""); why.style.display = "none";
    var foot = mk("div", "nt-askfoot");
    var bAgain = mk("button", "nt-btn", L("أَعِدِ الشَّرْح", "Explain again"));
    var bNextQ = mk("button", "nt-btn", L("سُؤَالٌ آخَر", "Another question"));
    var bDone = mk("button", "nt-btn play", L("تَمَام", "Done"));
    foot.appendChild(bAgain); foot.appendChild(bNextQ); foot.appendChild(bDone);

    var answered = false;
    order.forEach(function (oi) {
      var opt = mk("button", "nt-opt", q.o[oi][0]);
      opt.addEventListener("click", function () {
        if (answered) return; answered = true;
        var ok = (oi === q.a);
        opt.className = "nt-opt " + (ok ? "ok" : "no");
        if (!ok) {
          for (var k = 0; k < inner.querySelectorAll(".nt-opt").length; k++) {
            var b = inner.querySelectorAll(".nt-opt")[k];
            if (b.__oi === q.a) b.className = "nt-opt ok";
          }
        }
        var whyTxt = (q.o[ok ? q.a : q.a][1] || "");
        why.innerHTML = (ok ? "<b>" + L("صَحِيح.", "Correct.") + "</b> " : "<b>" + L("الصَّحِيحُ: ", "Correct answer: ") + "</b>" + q.o[q.a][0] + ". ") + whyTxt;
        why.style.display = "block";
        if (st.playing === false) { }
      });
      opt.__oi = oi;
      inner.appendChild(opt);
    });
    inner.appendChild(why); inner.appendChild(foot);
    box.appendChild(inner);
    if (E.dot) { E.dot.setAttribute("opacity", "0"); }
    [E.cas, E.ln].forEach(function (L) { L.setAttribute("points", ""); });
    E.board.appendChild(box);
    st.ask = box;
    bAgain.addEventListener("click", function () { dropAsk(); erase(); st.playing = true; setPlayBtn(); if (st.i < 0) go(0, true); stepAndPlay(); });
    bNextQ.addEventListener("click", function () { dropAsk(); askOne(qs); });
    bDone.addEventListener("click", function () { dropAsk(); });
  }
  function dropAsk() { if (st.ask && st.ask.parentNode) st.ask.parentNode.removeChild(st.ask); st.ask = null; if (E.svg) E.svg.style.opacity = ""; }

  /* ---------- فتح/غلق ---------- */
  function open(lesson, opts) {
    if (!lesson) return;
    build();
    st.opts = opts || {};
    st.lesson = lesson;
    /* مشهد خلفية متحرك ثابت لكل درس (٥ مشاهد) */
    try {
      var hid = 1, sid = String(lesson.id || "");
      for (var q = 0; q < sid.length; q++) hid = (hid + sid.charCodeAt(q) * (q + 3)) % 100000;
      E.room.className = "nt-room sc" + (hid % 5 + 1);
    } catch (e) { }

    st.steps = stepsOf(lesson);
    st.i = -1; st.playing = false; st.audioMode = "none"; st.files = null;
    dropAsk();
    E.lines.innerHTML = ""; E.stepno.innerHTML = "<b>١</b>";
    E.stage.removeAttribute("hidden");
    st.open = true;
    requestAnimationFrame(function () { E.stage.className = "nt-stage on"; });
    applyFs();
    setPlayBtn();
    st.audioMode = "pending"; st.files = null; st.audioBase = null; st.audioReason = ""; st.wholeMarks = null;
    probeAudio(lesson.id, function (r) {
      if (r.mode === "files" || r.mode === "single") { st.audioMode = r.mode; st.files = r.files || null; st.audioBase = (r.base || ""); st.audioReason = ""; }
      else { st.audioMode = "none"; st.audioReason = r.reason || "net"; }
      if (st._wantPlay) { st._wantPlay = false; try { stepAndPlay(); } catch (e) { } }
    });
    D.documentElement.style.overflow = "hidden";
    /* [25 Dec 2026] لو أول خطوة عنوان بس، السبورة بتفتح فاضية — نبدأ من الخطوة اللي بعدها */
    var _start = (st.steps.length > 1 && st.steps[0] && st.steps[0].k === "h") ? 1 : 0;
    go(_start, true);
  }
  function close() {
    stop(); dropAsk();
    if (!E.stage) return;
    E.stage.className = "nt-stage";
    setTimeout(function () { if (E.stage) E.stage.setAttribute("hidden", ""); }, 180);
    st.open = false;
    D.documentElement.style.overflow = "";
  }

  /* ---------- بطاقة الدرس ---------- */
  function cardHTML(lesson, subjectName) {
    /* [25 Dec 2026] نبدأ فحص الصوت أول ما صفحة الدرس تفتح، مش لما الطالب يدوس «اشرح» */
    try {
      if (lesson && lesson.id && !st._warmed) {
        st._warmed = lesson.id;
        setTimeout(function () { try { probeAudio(lesson.id, function () { }); } catch (e) { } }, 250);
      }
    } catch (e) { }
    var steps = stepsOf(lesson);
    var head = "", first = "";
    for (var i = 0; i < steps.length; i++) {
      if (steps[i].k === "h" && !head) { head = steps[i].html; continue; }
      if (steps[i].k !== "h") { first = steps[i].html; break; }
    }
    return '<div class="nt-card"><div class="nt-card-in">' +
      '<div class="nt-card-board">' +
      (head ? '<span class="nt-ch">' + head + "</span>" : "") +
      '<p class="nt-cp">' + (first || "") + "</p>" +
      "</div>" +
      '<div class="nt-card-fig"><img src="img/teacher-3d.webp" alt="المدرّس" loading="lazy"></div>' +
      "</div>" +
      '<div class="nt-card-cta"><button type="button" data-nt-open="1" onclick="NadaTeacher.openCurrent()">' + L("▶ اِشْرَحْ لِي بِالسَّبُّورَة", "▶ Explain on the board") + '</button></div>' +
      "</div>";
  }
  function bindCard(root) {
    if (!root) return;
    var b = root.querySelector("[data-nt-open]");
    if (b && !b.__nt) {
      b.__nt = 1;
      b.addEventListener("click", function () { open(st.lessonFor || st.opts.lesson || null); });
    }
  }

  g.NadaTeacher = {
    open: open, close: close, cardHTML: cardHTML, stepsOf: stepsOf,
    openCurrent: function () { open(st.lessonFor || null); },
    setLesson: function (l, subjId) {
      st.subj = subjId || null;
      st.lessonFor = l;
      /* خطاف فحص: ?nt=1 بيفتح السبورة على طول — للتجربة الآلية بس، مالوش أي أثر بدون الباراميتر */
      if (/[?&]nt=1/.test(location.search)) { setTimeout(function () { if (!st.open) open(l); }, 500); }
      if (/[?&]ntask=1/.test(location.search)) {
        setTimeout(function () {
          open(l);
          setTimeout(function () {
            finish();
            var mm = location.search.match(/[?&]ntans=(\d+)/);
            if (mm) setTimeout(function () {
              var op = D.querySelectorAll(".nt-opt");
              if (op[+mm[1]]) op[+mm[1]].click();
            }, 250);
          }, 400);
        }, 500);
      }
      if (/[?&]ntplay=1/.test(location.search)) { setTimeout(function () { open(l); setTimeout(toggle, 700); }, 500); }
    },
    isOpen: function () { return !!st.open; }
  };
})(window);
