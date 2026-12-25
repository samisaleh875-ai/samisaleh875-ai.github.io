/* ندى — طبقة المعلّم الأونلاين (اختيارية).
   لو window.NADA_AI_ENDPOINT متظبّط ومفيش نت أو النداء فشل، الواجهة بترجع للمحرّك الأوفلاين.
   المفتاح ممنوع يكون هنا: النداء بيروح لـWorker بيربط على المزوّد بمفتاحه السري. */
window.NadaAI = (function () {
  "use strict";
  function ep() {
    var v = (typeof window.NADA_AI_ENDPOINT === "string") ? window.NADA_AI_ENDPOINT : "";
    return v.replace(/\s+/g, "");
  }
  function key() {
    var k = (typeof window.NADA_AI_KEY === "string") ? window.NADA_AI_KEY : "";
    return k.replace(/\s+/g, "");
  }
  function enabled() { return !!ep() && (typeof navigator === "undefined" || navigator.onLine !== false); }
  var CK = "nada.ai.v1:";
  function qkey(q, l) {
    var t = String(q || "").replace(/\s+/g, " ").trim().toLowerCase();
    return CK + ((l && l.id) || "") + ":" + t;
  }
  function cacheGet(q, l) {
    try {
      var raw = localStorage.getItem(qkey(q, l));
      if (!raw) return null;
      var o = JSON.parse(raw);
      if (!o || typeof o.answer !== "string" || !o.answer) return null;
      if (o.ts && (Date.now() - o.ts) > 30 * 864e5) { localStorage.removeItem(qkey(q, l)); return null; }
      return { answer: o.answer, reason: o.reason || "", source: o.source || "", next: o.next || "", found: o.found !== false, cached: true };
    } catch (e) { return null; }
  }
  function cachePut(q, l, r) {
    try {
      if (!r || typeof r.answer !== "string" || !r.answer) return;
      localStorage.setItem(qkey(q, l), JSON.stringify({ answer: r.answer, reason: r.reason || "", source: r.source || "", next: r.next || "", found: r.found !== false, ts: Date.now() }));
    } catch (e) {}
  }
  function plainLesson(l) {
    var out = [], b = (l && l.body) || [], i;
    for (i = 0; i < b.length; i++) {
      var k = b[i][0], s = String(b[i][1] || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
      if (s) out.push((k === "h" ? "## " : "") + s);
    }
    var t = out.join("\n");
    return t.length > 9000 ? t.slice(0, 9000) : t;
  }
  function ask(q, l, ms) {
    var hit = cacheGet(q, l);
    if (hit) return Promise.resolve(hit);
    return once(q, l, ms, true).catch(function (e) {
      if (e && (e.code === "busy" || e.code === "auth")) throw e;
      // لو الهيدر هو اللي عمل مشكلة (preflight) نجرّب مرة واحدة من غيره، وبعدها الأوفلاين
      return once(q, l, ms, false);
    }).then(function (r) {
      cachePut(q, l, r);
      return r;
    });
  }
  function once(q, l, ms, withKey) {
    return new Promise(function (res, rej) {
      if (!enabled()) return rej(new Error("offline"));
      var ctl = (typeof AbortController !== "undefined") ? new AbortController() : null;
      var to = setTimeout(function () { try { if (ctl) ctl.abort(); } catch (e) {} rej(new Error("timeout")); }, ms || 9000);
      fetch(ep(), {
        method: "POST",
        headers: (function () { var h = { "Content-Type": "application/json" }; if (withKey && key()) h["X-Nada-Key"] = key(); return h; })(),
        body: JSON.stringify({ q: q, title: (l && l.title) || "", src: (l && l.src) || "", text: plainLesson(l) }),
        signal: ctl ? ctl.signal : undefined
      }).then(function (r) {
        if (r.status === 429 || r.status === 502) {
          var e1 = new Error("busy"); e1.code = "busy"; throw e1;
        }
        if (r.status === 401 || r.status === 403) {
          var e2 = new Error("auth"); e2.code = "auth"; throw e2;
        }
        if (!r.ok) throw new Error("http" + r.status);
        return r.json();
      }).then(function (j) {
        clearTimeout(to);
        if (!j || typeof j.answer !== "string" || !j.answer.trim()) throw new Error("bad");
        res({ answer: j.answer, reason: j.reason || "", source: j.source || "", next: j.next || "", found: j.found !== false });
      }).catch(function (e) { clearTimeout(to); rej(e); });
    });
  }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]; }); }
  function bi(s) { return String(s == null ? "" : s).replace(/([A-Za-z][A-Za-z0-9\u2070-\u209F.\-\/+]*)/g, '<bdi dir="ltr">$1</bdi>'); }
  function render(r, l) {
    var h = ['<div class="tutor ans"><div class="tutor-h">إِجَابَة نَدَى</div>'];
    if (r.found === false) {
      h.push('<div class="tutor-row warn">لَمْ أَجِدْ إِجَابَةً وَاضِحَةً فِي هَذَا الدَّرْسِ. جَرِّبْ سُؤَالًا آخَرَ، أَوْ كَلِمَةً مِنْ كَلِمَاتِ الدَّرْسِ، أَوِ اسْأَلْ مُدَرِّسَكَ.</div>');
    } else {
      h.push('<p class="tutor-ans">' + bi(esc(r.answer)) + "</p>");
      if (r.reason) h.push('<div class="tutor-row why-ok"><b>وَالسَّبَب:</b> ' + bi(esc(r.reason)) + "</div>");
      if (r.next) h.push('<div class="tutor-row step"><b>الْخُطْوَة التَّالِيَة:</b> ' + bi(esc(r.next)) + "</div>");
    }
    var src = r.source || (l && l.src) || "";
    h.push('<div class="tutor-src">' + (src ? "الْمَصْدَر: " + esc(src) : "الدَّرْس: " + esc((l && l.title) || "")) + " · الدَّرْس: " + esc((l && l.title) || "") + "</div>");
    h.push("</div>");
    return h.join("");
  }
  return { enabled: enabled, ask: ask, render: render, plainLesson: plainLesson, endpoint: ep };
})();
