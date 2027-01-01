/* جَنَّةُ القُرْآن — v2: الهيدر والفوتر والأدوات المشتركة */
(function () {
  "use strict";
  var AR = "٠١٢٣٤٥٦٧٨٩";
  function ar(n) { return String(n).replace(/\d/g, function (d) { return AR.charAt(+d); }); }
  function pad3(n) { return ("00" + n).slice(-3); }
  function q(sel, root) { return (root || document).querySelector(sel); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) { e.className = cls; } if (html != null) { e.innerHTML = html; } return e; }
  var IC = {
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v16H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M8 3v18"/>',
    pray: '<path d="M12 3c2 2.5 3 4 3 5.5a3 3 0 0 1-6 0C9 7 10 5.5 12 3z"/><path d="M4 21h16"/><path d="M7 21v-4a5 5 0 0 1 10 0v4"/>',
    cap: '<path d="M3 9l9-5 9 5-9 5z"/><path d="M7 11.5V17c0 1.7 2.2 3 5 3s5-1.3 5-3v-5.5"/>',
    kite: '<path d="M12 3l7 7-7 7-7-7z"/><path d="M12 17v4"/><circle cx="12" cy="10" r="1.6"/>',
    library: '<path d="M4 21V6a2 2 0 0 1 2-2h3v17"/><path d="M9 21h11V9a2 2 0 0 0-2-2h-3"/><path d="M13 7h2"/><path d="M3 21h18"/>',
    moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/><path d="M17 3l.8 2.2L20 6l-2.2.8L17 9l-.8-2.2L14 6l2.2-.8z"/>',
    star: '<path d="M12 3l2.6 5.6 6 .8-4.4 4.2 1.1 6L12 16.8 6.7 19.6l1.1-6L3.4 9.4l6-.8z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19"/>',
    eye: '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.6"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    play: '<path d="M8 5l11 7-11 7z"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M15 5H6a2 2 0 0 0-2 2v9"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c2.5 2.5 4 5.6 4 9s-1.5 6.5-4 9c-2.5-2.5-4-5.6-4-9s1.5-6.5 4-9z"/>',
    moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M5 21c0-3.9 3.1-7 7-7s7 3.1 7 7"/>',
    'book-open': '<path d="M12 6.5C10.5 5 8 4 4 4v15c4 0 6.5 1 8 2.5"/><path d="M12 6.5C13.5 5 16 4 20 4v15c-4 0-6.5 1-8 2.5"/><path d="M12 6.5v15"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
    'graduation-cap': '<path d="M3 9l9-5 9 5-9 5z"/><path d="M7 11.5V17c0 1.7 2.2 3 5 3s5-1.3 5-3v-5.5"/><path d="M21 9v5"/>',
    baby: '<circle cx="12" cy="8" r="4"/><path d="M10 7.5h.01M14 7.5h.01M10.5 10c.8.7 2.2.7 3 0"/><path d="M5 21c0-3.3 3.1-6 7-6s7 2.7 7 6"/>',
    'moon-star': '<path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z"/><path d="M18 3l.7 1.9 1.9.7-1.9.7L18 8l-.7-1.7-1.9-.7 1.9-.7z"/>',
    route: '<circle cx="6" cy="19" r="2.5"/><circle cx="18" cy="5" r="2.5"/><path d="M8.5 19h5a3.5 3.5 0 0 0 0-7h-4a3.5 3.5 0 0 1 0-7h6"/>',
    sparkles: '<path d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6z"/><path d="M18.5 15l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>',
  };
  function icon(n, s) { s = s || 24; return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (IC[n] || "") + "</svg>"; }
  window.V2 = { ar: ar, icon: icon, el: el, q: q };

  var GATES = [];
  var HOME = (function () {
    try {
      var s = document.currentScript && document.currentScript.src || "";
      var m = s.match(/^(.*)\/assets\/v2\.js/);
      if (m && m[1]) return m[1] + "/";
    } catch (e) {}
    var p = location.pathname.replace(/\/[^\/]*$/, "/");
    return p || "/";
  })();
  function href(u) { return !u ? u : (u.charAt(0) === "/" ? u : HOME + u); }

  /* ---------- التفضيلات ---------- */
  function pref(k, v) { try { if (v === undefined) { return localStorage.getItem(k); } localStorage.setItem(k, v); } catch (e) { return null; } }
  function applyTheme() { var t = pref("jn.v2.theme") || "light"; document.documentElement.setAttribute("data-theme", t); }
  function applyElder() { if (pref("jn.v2.elder") === "1") { document.documentElement.setAttribute("data-elder", ""); } else { document.documentElement.removeAttribute("data-elder"); } }
  /* theme governed by live page (data-theme on <html>) */ applyElder();

  /* ---------- الهيدر ---------- */
  function buildHeader() {
    var page = document.documentElement.getAttribute("data-page") || "";
    var h = el("header", "hd");
    var SHORT = {
      ar: { quran: "اقرأ", ibadah: "اعبد", learn: "تعلّم", kids: "براعم", library: "المكتبة", seasons: "المواسم", new: "المهتدون" },
      en: { quran: "Read", ibadah: "Worship", learn: "Learn", kids: "Kids", library: "Library", seasons: "Seasons", new: "New Muslims" }
    };
    var nav = GATES.map(function (g) {
      return '<a href="' + href(g.h) + '" data-g="' + g.id + '"' + (g.id === page ? ' class="on" aria-current="page"' : "") + ">" + g.t + "</a>";
    }).join("");
    h.innerHTML = '<div class="wrap hd-in">' +
      '<a class="brand" href="' + HOME + '">جَنَّة<span class="dot"></span> <small>JANNAT AL-QURAN</small></a>' +
      '<nav class="nav" aria-label="البوابات السبع">' + nav + "</nav>" +
      '<div class="hd-tools">' +
      '<button class="ic-btn" id="v2-search" type="button" aria-label="بحث" title="بحث" data-i18n-aria="action.search">' + icon("search", 20) + "</button>" +
      '<button class="ic-btn" id="v2-lang" type="button" aria-label="اللغة" title="اللغة" data-i18n-aria="nav.langs" aria-expanded="false">' + icon("globe", 20) + "</button>" +
      '<button class="ic-btn" id="v2-fs" type="button" aria-label="حجم الخط" title="حجم الخط" data-i18n-aria="action.font_larger">أ</button>' +
      '<button class="ic-btn" id="v2-elder" type="button" aria-label="وضع كبار السن" title="وضع كبار السن" aria-pressed="' + (pref("jn.v2.elder") === "1") + '">' + icon("user", 20) + "</button>" +
      '<button class="ic-btn" id="v2-theme" type="button" aria-label="الوضع الليلي" title="الوضع الليلي" aria-pressed="' + ((pref("jn.v2.theme") || "light") === "dark") + '">' + icon("moon", 20) + "</button>" +
      "</div></div>" + '<div id="v2-langpanel" hidden></div>';
    document.body.insertBefore(h, document.body.firstChild);
    q("#v2-theme", h).onclick = function () {
      var t = (document.documentElement.getAttribute("data-theme") === "dark") ? "light" : "dark";
      pref("jn.v2.theme", t); document.documentElement.setAttribute("data-theme", t);
      this.setAttribute("aria-pressed", String(t === "dark"));
      this.innerHTML = t === "dark" ? IC.sun : IC.moon;
    };
    q("#v2-elder", h).onclick = function () {
      var on = pref("jn.v2.elder") === "1";
      pref("jn.v2.elder", on ? "0" : "1"); applyElder(); this.setAttribute("aria-pressed", String(!on));
    };
    q("#v2-search", h).onclick = openSearch;
    /* حجم الخط: ٣ مستويات محفوظة */
    var FSS = ["s", "m", "l"], FSL = { s: "أ", m: "أ+", l: "أ++" };
    var fsBtn = q("#v2-fs", h);
    function applyFs() {
      var v = pref("jn.v2.fs") || "m";
      document.documentElement.setAttribute("data-fs", v);
      fsBtn.textContent = FSL[v];
    }
    applyFs();
    fsBtn.onclick = function () {
      var v = pref("jn.v2.fs") || "m";
      var i = (FSS.indexOf(v) + 1) % FSS.length;
      pref("jn.v2.fs", FSS[i]); applyFs();
    };
    /* اللغة: قائمة ٢١ لغة */
    var panel = q("#v2-langpanel"), langBtn = q("#v2-lang", h);
    panel.setAttribute("style", "position:absolute;z-index:70;background:var(--card);border:1px solid var(--line);border-radius:14px;box-shadow:var(--shadow);padding:8px;max-height:60vh;overflow:auto;min-width:200px");
    panel.innerHTML = I18N.LANGS.map(function (l) {
      return '<button type="button" data-l="' + l[0] + '" style="display:block;width:100%;text-align:start;font:inherit;font-size:.95rem;padding:9px 12px;border:0;border-radius:10px;background:transparent;color:var(--txt);cursor:pointer' +
        (l[0] === I18N.lang() ? ";font-weight:800;background:var(--calm)" : "") + '">' + l[1] + "</button>";
    }).join("");
    langBtn.onclick = function () {
      if (panel.hidden) {
        var r = langBtn.getBoundingClientRect();
        panel.style.top = (window.scrollY + r.bottom + 6) + "px";
        panel.style.left = Math.max(8, r.left - 140) + "px";
        panel.hidden = false; langBtn.setAttribute("aria-expanded", "true");
      } else { panel.hidden = true; langBtn.setAttribute("aria-expanded", "false"); }
    };
    panel.onclick = function (e) {
      var b = e.target.closest("[data-l]"); if (!b) { return; }
      I18N.set(b.dataset.l); panel.hidden = true; langBtn.setAttribute("aria-expanded", "false");
      Array.prototype.forEach.call(panel.children, function (x) {
        x.style.background = x.dataset.l === b.dataset.l ? "var(--calm)" : "transparent";
        x.style.fontWeight = x.dataset.l === b.dataset.l ? "800" : "400";
      });
    };
    document.addEventListener("click", function (e) { if (!panel.hidden && !panel.contains(e.target) && e.target !== langBtn && !langBtn.contains(e.target)) { panel.hidden = true; langBtn.setAttribute("aria-expanded", "false"); } });
    function shortNav() {
      var L = I18N.lang() === "en" ? "en" : "ar";
      h.querySelectorAll(".nav a[data-g]").forEach(function (a) {
        var t = SHORT[L][a.dataset.g]; if (t) { a.textContent = t; }
      });
    }
    shortNav();
    I18N.onLang(shortNav);
    if (window.I18N) { I18N.apply(); }
  }

  /* ---------- الفوتر ---------- */
  function buildFooter() {
    var f = el("footer", "ft");
    f.innerHTML = '<div class="wrap"><div class="cols">' +
      '<div><h3>جَنَّةُ القُرْآن</h3><p style="margin:0;line-height:1.9;font-size:.95rem">بوابتك المتكاملة إلى القرآن وعلومه والعبادة.</p></div>' +
      '<div><h3>المحتوى</h3><ul>' + GATES.map(function (g) { return '<li><a href="' + href(g.h) + '">' + g.t + "</a></li>"; }).join("") + "</ul></div>" +
      '<div><h3>الموقع</h3><ul><li><a href="/about/" data-i18n="footer.about">عن الموقع</a></li><li><a href="' + HOME + 'sources.html" data-i18n="footer.masader">مصادرنا وتراخيصنا</a></li><li><a href="' + HOME + 'articles/" data-i18n="sections.articles">المقالات</a></li><li><a href="/privacy/" data-i18n="footer.privacy">سياسة الخصوصية</a></li><li><a href="/contact/" data-i18n="footer.contact">تواصل</a></li></ul></div>' +
      '<div><h3>الفتوى</h3><ul><li>الموقع لا يُصدر فتوى ولا ينقلها.</li><li>للأسئلة: جهات الفتوى الرسمية في بلدك.</li></ul></div>' +
      "</div>" +
      '<div class="copy"><span>© ٢٠٢٦ سامي صالح — جميع الحقوق محفوظة</span><span class="sadaqa">صدقة جارية عن سامي صالح ووالديه وإخوته وأخواته وأبنائهم</span><span class="sadaqa-note">بلا إعلانات · بلا تبرعات</span>' +
      '<span>نص القرآن: <a href="https://tanzil.net" rel="noopener" target="_blank">Tanzil</a> — CC BY 3.0</span></div></div>';
    document.body.appendChild(f);
  }

  /* ---------- التاريخ ---------- */
  function dates(node) {
    if (!node) { return; }
    var d = new Date(), g = "", h = "";
    try { g = new Intl.DateTimeFormat("ar-EG", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(d); } catch (e) { g = ar(d.getDate()) + "/" + ar(d.getMonth() + 1) + "/" + ar(d.getFullYear()); }
    try { h = new Intl.DateTimeFormat("ar-SA-u-ca-islamic-umalqura", { day: "numeric", month: "long", year: "numeric" }).format(d); } catch (e) { h = ""; }
    node.innerHTML = "<b>" + g + "</b>" + (h ? ' <span aria-hidden="true">·</span> ' + h + " هـ" : "");
  }

  /* ---------- آية اليوم ---------- */
  function ayahOfDay(cb) {
    fetch(HOME + "data/ayat.json").then(function (r) { return r.json(); }).then(function (d) {
      var list = d.ayat, t = new Date(), day = Math.floor((t - new Date(t.getFullYear(), 0, 0)) / 864e5);
      var pick = list[day % list.length];
      cb(pick[0], pick[1]);
    }).catch(function () {});
  }
  function loadAyah(s, a, cb) {
    fetch("/qtext/s" + s + ".txt").then(function (r) { return r.text(); }).then(function (txt) {
      var line = txt.split("\n").filter(Boolean).map(function (l) { return l.split("|"); }).filter(function (p) { return +p[1] === a; })[0];
      cb(line ? line.slice(2).join("|") : "");
    }).catch(function () { cb(""); });
  }
  function loadTafsir(s, a, cb) {
    fetch("/tafsir-data/v2/muyassar/" + pad3(s) + ".json").then(function (r) { return r.json(); }).then(function (d) {
      cb((d.ayat && d.ayat[String(a)]) || "");
    }).catch(function () { cb(""); });
  }
  function names() { return window.HF_NAMES || []; }
  function surahName(s) { var n = names()[s - 1]; return n ? "سورة " + n : "سورة " + ar(s); }

  /* ---------- بحث بسيط ---------- */
  function openSearch() {
    if (q("#v2-sbox")) { q("#v2-sbox input").focus(); return; }
    var box = el("div", "", "");
    box.id = "v2-sbox";
    box.setAttribute("style", "position:fixed;inset:0;z-index:80;background:rgba(7,26,19,.55);display:grid;place-items:start center;padding:60px 16px");
    box.innerHTML = '<div style="background:var(--card);color:var(--txt);border-radius:16px;max-width:620px;width:100%;padding:18px;box-shadow:0 10px 40px rgba(0,0,0,.3)">' +
      '<input id="v2-sq" type="search" placeholder="ابحث في المصحف والأذكار والمواقيت والحفظ" data-i18n-ph="search.placeholder" aria-label="بحث" style="width:100%;font:inherit;padding:14px;border-radius:10px;border:1px solid var(--line);background:var(--bg);color:var(--txt)">' +
      '<ul id="v2-sres" class="subs" style="margin-top:12px;max-height:50vh;overflow:auto"></ul>' +
      '<div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn s" id="v2-sclose" type="button">إغلاق</button></div></div>';
    document.body.appendChild(box);
    var idx = [];
    GATES.forEach(function (g) { idx.push([g.t, g.h, g.s]); (g.subs || []).forEach(function (x) { if (x[1]) { idx.push([x[0], x[1], g.t]); } }); });
    function paint(v) {
      var out = idx.filter(function (x) { return !v || x[0].indexOf(v) > -1 || x[2].indexOf(v) > -1; }).slice(0, 12);
      q("#v2-sres", box).innerHTML = out.map(function (x) { return '<li><a href="' + x[1] + '"><b>' + x[0] + '</b></a><span class="sp pill">' + x[2] + "</span></li>"; }).join("") || '<li data-i18n="sys.noresults">لا توجد نتيجة</li>';
    }
    paint("");
    q("#v2-sq", box).oninput = function () { paint(this.value.trim()); };
    q("#v2-sclose", box).onclick = function () { box.remove(); };
    box.onclick = function (e) { if (e.target === box) { box.remove(); } };
    q("#v2-sq", box).focus();
  }

  /* ---------- الجاهز ---------- */
  function ready(fn) { if (document.readyState !== "loading") { fn(); } else { document.addEventListener("DOMContentLoaded", fn); } }
  ready(function () {
    var page = document.documentElement.getAttribute("data-page") || "";
    fetch(HOME + "assets/data/gates.json").then(function (r) { return r.json(); }).then(function (d) {
      GATES = (d && Array.isArray(d.gates)) ? d.gates : [];
      // chrome from live markup
      var s = q("#strip-date"); if (s) { dates(s); }
      var st = q(".strip"); if (st) { window.addEventListener("scroll", function () { st.classList.toggle("hide", window.scrollY > 120); }, { passive: true }); }
      var g = q("#gates");
      var HREF = { quran: "quran/", ibadah: "ibadah/", learn: "learn/", kids: "kids/",
        library: "library/", ramadan: "seasons/", hajj: "seasons/", newmuslims: "new-muslims/" };
      function renderGates() {
        if (!g) { return; }
        var L = I18N.lang();
        fetch(HOME + "data/home-cards.json").then(function (r) { return r.json(); }).then(function (d) {
          g.innerHTML = d.cards.map(function (c) {
            return '<a class="gate" href="' + href(HREF[c.id] || "") + '">' + '<span class="ic">' + icon(c.icon, 26) + "</span>" +
              "<b>" + (c.name[L] || c.name.ar) + '</b><span class="sd">' + (c.desc[L] || c.desc.ar) + "</span></a>";
          }).join("");
        }).catch(function () {
          g.innerHTML = (GATES || []).map(function (x) {
            return '<a class="gate" href="' + href(x.h) + '">' + '<span class="ic">' + icon(x.ic, 26) + "</span>" +
              "<b>" + x.t + '</b><span class="sd">' + x.d + "</span></a>";
          }).join("");
        });
      }
      renderGates();
      I18N.onLang(function () { if (q("#gates")) { renderGates(); } I18N.apply(); });
      var subs = q("#subs");
      if (subs) {
        var gate = (GATES || []).filter(function (x) { return x.id === page; })[0];
        if (gate) {
          subs.innerHTML = gate.subs.map(function (x) {
            var ready = x[1] && x[2] === "جاهز";
            var body = ready ? '<a href="' + href(x[1]) + '">' + x[0] + "</a>" : "<b>" + x[0] + "</b>";
            var tag = x[2] === "جاهز" ? '<span class="pill">جاهز</span>' : (x[2] === "قديم" ? '<span class="pill soon">صفحة قديمة · ستُنقل</span>' : '<span class="pill soon">قريبًا</span>');
            var btn = x[1] ? '<a class="btn s" href="' + href(x[1]) + '">افتح</a>' : "";
            return "<li>" + body + '<span class="sp">' + tag + "</span>" + btn + "</li>";
          }).join("");
        }
      }
      var t = q("#hero-ayah");
      if (t) {
        ayahOfDay(function (s, a) {
          loadAyah(s, a, function (txt) {
            if (!txt) { return; }
            t.innerHTML = "«" + txt + "»";
            var ref = q("#hero-ref"); if (ref) { ref.textContent = surahName(s) + " · الآية " + ar(a); }
            var tf = q("#hero-tafsir");
            if (tf) { loadTafsir(s, a, function (x) { if (x) { tf.textContent = x.length > 240 ? x.slice(0, 240) + "…" : x; tf.hidden = false; } }); }
            var bt = q("#hero-copy");
            if (bt) { bt.onclick = function () { try { navigator.clipboard.writeText(txt + " — " + surahName(s) + " " + ar(a)); bt.textContent = "تم النسخ"; } catch (e) {} }; }
            var lp = q("#hero-listen");
            if (lp) { lp.href = HOME + "quran/read.html?s=" + s + "&a=" + a; }
          });
        });
      }
      var dc = q("#daily-card");
      if (dc) {
        var hh = new Date().getHours(), greet = hh < 5 ? "ليلة مباركة" : hh < 12 ? "صباح الخير" : hh < 16 ? "نهارك طيب" : hh < 20 ? "مساء الخير" : "مساء مبارك";
        var T = { subhan: ["سُبْحَانَ اللَّهِ", 33], hamd: ["الْحَمْدُ لِلَّهِ", 33], akbar: ["اللَّهُ أَكْبَرُ", 34], tahlil: ["لَا إِلَهَ إِلَّا اللَّهُ", 100] };
        var ts = null; try { ts = JSON.parse(localStorage.getItem("jn.v2.tasbih") || "null"); } catch (e) {}
        var done = 0, total = 0, line = "لم تبدأ السبحة بعد", curKey = (ts && ts.cur) || "subhan";
        if (ts && ts.c) {
          Object.keys(T).forEach(function (k) { total++; if ((ts.c[k] || 0) >= T[k][1]) { done++; } });
          line = T[curKey][0] + " — " + ar(ts.c[curKey] || 0) + " من " + ar(T[curKey][1]);
        }
        var pct = Math.round((done / 4) * 100);
        dc.innerHTML = "<h3 style=\"margin:0 0 4px\">" + greet + "</h3>" +
          '<p style="margin:0 0 12px;color:var(--muted-text);font-size:.95rem">أتممت اليوم ' + ar(done) + " من " + ar(4) + " أذكار</p>" +
          '<div class="bar" style="height:8px;border-radius:6px;background:var(--line);overflow:hidden;margin:0 0 12px"><i style="display:block;height:100%;width:' + pct + '%;background:var(--gold)"></i></div>' +
          '<p style="margin:0 0 14px;font-size:1.05rem"><b>الذكر الحالي</b> ' + line + "</p>" +
          '<div class="row"><a class="btn p" href="' + HOME + 'ibadah/tasbih.html">افتح السبحة</a><a class="btn s" href="' + HOME + 'quran/read.html">افتح المصحف</a></div>';
      }
      var rc = q("#resume-card");
      if (rc) {
        var last = null; try { last = JSON.parse(localStorage.getItem("jn.v2.last") || "null"); } catch (e) {}
        if (last && last.s) {
          rc.hidden = false;
          rc.innerHTML = '<h3 style="margin:0 0 6px">أكمل من حيث توقفت</h3><p style="margin:0 0 14px;color:var(--muted)">كنت تقرأ ' + surahName(last.s) + " — الآية " + ar(last.a || 1) + "</p>" +
            '<a class="btn p" href="' + HOME + "quran/read.html?s=" + last.s + "&a=" + (last.a || 1) + '">أكمل</a>';
        }
      }
      var mc = q("#msg-of-day");
      if (mc) {
        fetch(HOME + "data/messages.json").then(function (r) { return r.json(); }).then(function (d) {
          var list = d.messages || []; if (!list.length) { return; }
          var day = Math.floor((new Date() - new Date(new Date().getFullYear(), 0, 0)) / 864e5);
          var m = list[day % list.length];
          mc.innerHTML = '<p class="tafsir" style="font-family:var(--f-quran);font-size:1.25rem;line-height:2;color:var(--txt)">«' + m.t + '»</p>' +
            '<p class="ayah-ref" style="text-align:right;margin:0">' + m.src + "</p>";
        }).catch(function () {});
      }
    });
  });
})();
