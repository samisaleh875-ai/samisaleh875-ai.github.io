/* بوابة اقرأ — نصوص من data/qiraa-portal.json كما هي، بلا إعادة صياغة */
(function () {
  "use strict";
  var ROOT = (function () {
    var s = document.currentScript, u = s ? s.src : "";
    return u.replace(/[^\/]*$/, "").replace(/(assets|quran|learn|kids)\/$/, "");
  })();

  var LINK = {
    mushaf: ROOT + "quran/read.html",
    tafsir: ROOT + "quran/read.html?s=1",
    tilawa: ROOT + "quran/radio.html",
    hifz: "/hifz/",
    tasmee: "",
    qiyam: "",
    tadabbur: "",
    fihris: ROOT + "quran/surahs.html"
  };
  var IC = { mushaf: "book", tafsir: "search", tilawa: "play", hifz: "cap", tasmee: "pray", qiyam: "star", tadabbur: "eye", fihris: "library" };
  var lang = localStorage.getItem("jn.v2.lang") || "ar", D = null;
  function q(s) { return document.querySelector(s); }
  function paint() {
    var t = D.portal;
    q("#pt-title").textContent = t.title[lang];
    q("#pt-sub").textContent = t.subtitle[lang];
    q("#pt-intro").textContent = t.intro[lang];
    q("#pt-lang").textContent = lang === "ar" ? "EN" : "ع";
    document.documentElement.setAttribute("lang", lang === "ar" ? "ar" : "en");
    document.documentElement.setAttribute("dir", lang === "ar" ? "rtl" : "ltr");
    q("#pt-cards").innerHTML = D.cards.map(function (c) {
      var href = LINK[c.id], ready = !!href;
      var inner = '<span class="ic">' + V2.icon(IC[c.id] || "book", 26) + "</span>" +
        "<b>" + c.name[lang] + "</b>" +
        (ready ? "" : '<span class="n">' + (lang === "ar" ? "قريبًا" : "Soon") + "</span>") +
        '<span class="sd">' + c.desc[lang] + "</span>" +
        (ready ? '<span class="btn s" style="margin-top:10px;align-self:flex-start">' + c.cta[lang] + "</span>"
               : '<span class="sd" style="margin-top:10px;font-weight:700">' + c.cta[lang] + "</span>");
      return ready ? '<a class="gate" href="' + href + '">' + inner + "</a>"
                   : '<div class="gate" style="opacity:.72;cursor:default">' + inner + "</div>";
    }).join("");
    var last = null; try { last = JSON.parse(localStorage.getItem("jn.v2.last") || "null"); } catch (e) {}
    var rc = q("#pt-resume");
    if (last && last.s) {
      rc.hidden = false;
      var nm = (window.HF_NAMES || [])[last.s - 1] || last.s;
      rc.innerHTML = "<b>" + D.ui.resume[lang] + "</b><p class=\"ayah-ref\" style=\"text-align:right;margin:6px 0 12px\">" +
        (lang === "ar" ? "سورة " + nm + " — الآية " + String(last.a || 1).replace(/\d/g, function (d) { return "٠١٢٣٤٥٦٧٨٩".charAt(+d); }) : "Surah " + nm + " · ayah " + (last.a || 1)) +
        '</p><a class="btn p" href="' + ROOT + 'quran/read.html?s=' + last.s + "&a=" + (last.a || 1) + '">' + D.ui.resume[lang] + "</a>";
    } else {
      rc.hidden = false;
      rc.innerHTML = '<p class="ayah-ref" style="text-align:right;margin:0">' + D.ui.empty_state[lang] + "</p>";
    }
  }
  fetch(ROOT + "data/qiraa-portal.json").then(function (r) { return r.json(); }).then(function (d) {
    D = d; paint();
    q("#pt-lang").onclick = function () { lang = lang === "ar" ? "en" : "ar"; localStorage.setItem("jn.v2.lang", lang); paint(); };
  }).catch(function () { q("#pt-cards").innerHTML = "<p>تعذّر تحميل نصوص البوابة.</p>"; });
})();
