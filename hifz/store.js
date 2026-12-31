/* حالة الحفظ — جَنَّة القُرءان · تخزين محلي على الجهاز فقط */
window.HF = (function () {
  "use strict";
  var K = "jn_hifz_v1", AR = "٠١٢٣٤٥٦٧٨٩", BOX = [1, 3, 7, 14, 30, 60];
  function ar(n) { return String(n).replace(/\d/g, function (d) { return AR.charAt(+d); }); }
  function load() { try { return JSON.parse(localStorage.getItem(K) || "{}") || {}; } catch (e) { return {}; } }
  function save(s) { try { localStorage.setItem(K, JSON.stringify(s)); } catch (e) {} }
  function st() {
    var s = load();
    s.mem = s.mem || {}; s.err = s.err || {}; s.rev = s.rev || {}; s.badges = s.badges || {};
    s.stats = s.stats || {};
    s.stats.rounds = s.stats.rounds || 0; s.stats.right = s.stats.right || 0;
    s.stats.wrong = s.stats.wrong || 0; s.stats.best = s.stats.best || 0;
    s.stats.days = s.stats.days || [];
    return s;
  }
  function dkey(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function today() { return dkey(new Date()); }
  function nameOf(n) { var x = (window.HF_NAMES || [])[n - 1] || ""; return x ? "سورة " + x : "سورة " + ar(n); }
  function setMem(n, lvl) { var s = st(); if (lvl) { s.mem[n] = lvl; } else { delete s.mem[n]; } save(s); }
  function memCount(lvl) { var s = st(), c = 0; for (var k in s.mem) { if (s.mem[k] === lvl) { c++; } } return c; }
  function markDay() { var s = st(), t = today(); if (s.stats.days.indexOf(t) < 0) { s.stats.days.push(t); if (s.stats.days.length > 400) { s.stats.days = s.stats.days.slice(-400); } save(s); } }
  function streak() {
    var d = st().stats.days, n = 0, cur = new Date();
    for (var i = 0; i < 400; i++) {
      if (d.indexOf(dkey(cur)) >= 0) { n++; } else if (i > 0) { break; }
      cur = new Date(cur.getTime() - 864e5);
    }
    return n;
  }
  function logErr(key, m) {
    var s = st(), e = s.err[key] || { n: 0 };
    e.n++; e.s = m.s; e.a = m.a; e.t = m.t; e.ts = Date.now(); s.err[key] = e;
    var r = s.rev[key] || { box: 0 };
    r.s = m.s; r.a = m.a; r.box = 0; r.due = Date.now() + 864e5; s.rev[key] = r;
    save(s);
  }
  function due() {
    var s = st(), now = Date.now(), out = [];
    for (var k in s.rev) { if ((s.rev[k].due || 0) <= now) { out.push({ key: k, s: s.rev[k].s, a: s.rev[k].a, n: (s.err[k] || {}).n || 0, box: s.rev[k].box || 0 }); } }
    out.sort(function (x, y) { return y.n - x.n; });
    return out;
  }
  function grade(key, g) {
    var s = st(), r = s.rev[key] || { box: 0 }, b = r.box || 0;
    if (g === "easy") { b = Math.min(BOX.length - 1, b + 1); } else if (g === "hard") { b = Math.max(0, b - 1); }
    r.box = b; r.due = Date.now() + BOX[b] * 864e5; s.rev[key] = r; save(s);
    return BOX[b];
  }
  function addRound(right, wrong) {
    var s = st();
    s.stats.rounds++; s.stats.right += right; s.stats.wrong += wrong;
    if (right > s.stats.best) { s.stats.best = right; }
    save(s); markDay();
  }
  var BADGES = [
    { id: "first", n: "أول جولة", d: "خلّصت أول اختبار", f: function (s) { return s.stats.rounds >= 1; } },
    { id: "r10", n: "عشر جولات", d: "١٠ جولات اختبار", f: function (s) { return s.stats.rounds >= 10; } },
    { id: "c50", n: "خمسون صحيحة", d: "٥٠ إجابة صحيحة", f: function (s) { return s.stats.right >= 50; } },
    { id: "c200", n: "مئتا صحيحة", d: "٢٠٠ إجابة صحيحة", f: function (s) { return s.stats.right >= 200; } },
    { id: "full", n: "جولة كاملة", d: "١٠ من ١٠ في جولة", f: function (s) { return s.stats.best >= 10; } },
    { id: "m5", n: "خمس سور", d: "٥ سور محفوظة", f: function (s) { return cnt(s, 2) >= 5; } },
    { id: "m30", n: "ثلاثون سورة", d: "٣٠ سورة محفوظة", f: function (s) { return cnt(s, 2) >= 30; } },
    { id: "st7", n: "أسبوع مواصل", d: "٧ أيام متتابعة", f: function () { return streak() >= 7; } }
  ];
  function cnt(s, l) { var c = 0; for (var k in s.mem) { if (s.mem[k] === l) { c++; } } return c; }
  function checkBadges() {
    var s = st(), got = [];
    BADGES.forEach(function (b) { if (b.f(s)) { got.push(b.id); if (!s.badges[b.id]) { s.badges[b.id] = Date.now(); } } });
    save(s); return got;
  }
  return { ar: ar, state: st, save: save, nameOf: nameOf, setMem: setMem, memCount: memCount,
    logErr: logErr, due: due, grade: grade, addRound: addRound, badges: BADGES, checkBadges: checkBadges,
    streak: streak, today: today };
})();
