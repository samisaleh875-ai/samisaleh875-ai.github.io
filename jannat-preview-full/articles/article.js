/* صفحة المقال */
(function () {
  "use strict";
  var ROOT = (function () { var s = document.currentScript, u = s ? s.src : ""; return u.replace(/[^\/]*$/, "").replace(/articles\/$/, ""); })();
  var qs = new URLSearchParams(location.search);
  var lang = qs.get("lang") === "en" ? "en" : "ar", no = parseInt(qs.get("no"), 10) || 1;
  var host = document.getElementById("art-body");
  function esc(t) { return t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function inline(t) { return esc(t).replace(/\\\[/g, "[").replace(/\\\]/g, "]").replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>"); }
  function render(md) {
    var out = [], buf = [], inUl = false;
    function flushP() { if (buf.length) { out.push('<p class="' + (/^﴿/.test(buf[0]) ? "verse" : "") + '">' + inline(buf.join(" ")) + "</p>"); buf = []; } }
    function flushUl() { if (inUl) { out.push("</ul>"); inUl = false; } }
    md.split(/\r?\n/).forEach(function (line) {
      var t = line.trim();
      if (!t) { flushP(); flushUl(); return; }
      var h = t.match(/^#{2,4}\s+(.*)$/);
      if (h) { flushP(); flushUl(); out.push("<h3>" + inline(h[1]) + "</h3>"); return; }
      var li = t.match(/^[-*]\s+(.*)$/);
      if (li) { flushP(); if (!inUl) { out.push("<ul>"); inUl = true; } out.push("<li>" + inline(li[1]) + "</li>"); return; }
      flushUl(); buf.push(t);
    });
    flushP(); flushUl();
    return out.join("");
  }
  fetch(ROOT + "data/articles/" + lang + "-" + no + ".json").then(function (r) { if (!r.ok) { throw 0; } return r.json(); }).then(function (a) {
    document.title = a.title + " — جَنَّةُ القُرْآن";
    var m = document.querySelector('meta[name="description"]'); if (m) { m.setAttribute("content", a.meta); }
    document.documentElement.setAttribute("dir", lang === "en" ? "ltr" : "rtl");
    document.documentElement.setAttribute("lang", lang);
    host.innerHTML = '<p><a href="./" style="font-weight:700">→ ' + (lang === "en" ? "All articles" : "كل المقالات") + "</a></p>" +
      "<h1>" + a.title + "</h1><p class=\"meta\">" + a.meta + "</p>" + render(a.content);
  }).catch(function () { host.innerHTML = "<h1>المقال غير موجود</h1><p><a href=\"./\">كل المقالات</a></p>"; });
})();
