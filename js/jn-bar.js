/* شريط جَنَّة الموحّد: شعار + رجوع + وضع ليلي — نفس المفتاح (jq_portal_theme) في كل الصفحات */
(function () {
  "use strict";
  if (window.__jnBar) return; window.__jnBar = 1;
  /* مفتاح جديد: أي إعداد قديم محفوظ على "ليلي" ما يغلبش الفاتح. الفاتح افتراضي. */
  var KEY = "jn_appearance";
  function getTheme() { try { return localStorage.getItem(KEY) === "dark" ? "dark" : "light"; } catch (e) { return "light"; } }
  /* الوضع الليلي الحقيقي في الموقع = بالِتة theme.js: كلاس jn-theme-night + data-jqt="night".
     الزرار القديم كان بيحطّ data-jn-theme وخلاص، ومكانش بيعمل حاجة على أي صفحة دافية (data-jn-warm). */
  var LIGHTKEY = "jn_last_light";
  function jnCurPalette() {
    try { return document.documentElement.getAttribute("data-jqt") || ""; } catch (e) { return ""; }
  }
  function jnIsNight() {
    var h = document.documentElement;
    return jnCurPalette() === "night" || h.classList.contains("jn-theme-night");
  }
  function paintThemeBtn() {
    var b = document.getElementById("jnThemeBtn");
    if (!b) return;
    var night = jnIsNight();
    b.setAttribute("aria-label", night ? "الوضع النهاري" : "الوضع الليلي");
    b.setAttribute("title", night ? "الوضع النهاري" : "الوضع الليلي");
    b.innerHTML = night ? sun : moon;
  }
  /* ٢٨ ديسمبر ٢٠٢٦: الرجوع للفاتح كان مستحيل. السبب: عند الدخول لليلي بنحفظ «آخر بالِتة فاتحة»
     من jnCurPalette()، واللي بترجّع "" على أي صفحة مفيهاش data-jqt، فبتتحوّل لـ"bronze" —
     والبرونزي غامقة. فالمستخدم كان بيدخل ليلي وبعدين يروح لبرونزي ويفضل غامق.
     الحل: "light" بقت حالة معروفة بنرجّعها بإزالة كل آثار البالِتة الغامقة. */
  function jnToLight() {
    var h = document.documentElement;
    try { localStorage.removeItem("jq_theme"); } catch (e) {}
    h.removeAttribute("data-jqt");
    h.removeAttribute("data-jn-dark");
    h.setAttribute("data-jn-theme", "light");
    var cls = (" " + h.className + " ").replace(/ jn-theme-[a-z]+ /g, " ").replace(/\s+/g, " ").replace(/^ | $/g, "");
    h.className = (cls ? cls + " " : "") + "light";
    var st = h.style, i, prop;
    for (i = st.length - 1; i >= 0; i--) { prop = st[i]; if (prop.indexOf("--jn-") === 0) st.removeProperty(prop); }
    try {
      if (document.body) {
        document.body.style.removeProperty("background-color");
        document.body.style.removeProperty("color");
        document.body.classList.remove("dark");
      }
    } catch (e) {}
    try { localStorage.setItem(KEY, "light"); } catch (e) {}
  }
  function jnToNight() {
    var cur = jnCurPalette();
    try { localStorage.setItem(LIGHTKEY, cur || "light"); } catch (e) {}
    if (typeof window.jqSetTheme === "function") { window.jqSetTheme("night"); }
    else { setTheme("dark"); }
    try { localStorage.setItem(KEY, "dark"); } catch (e) {}
  }
  function toggleNight() {
    if (jnIsNight()) { jnToLight(); } else { jnToNight(); }
    paintThemeBtn();
  }
  function setTheme(t) { try { localStorage.setItem(KEY, t); } catch (e) {} apply(t); }
  function apply(t) {
    var h = document.documentElement;
    if (h.hasAttribute("data-jn-warm")) {   /* الرئيسية: بالِتة دافية متعمدة — الثيم ميتفعّلش */
      h.removeAttribute("data-jn-dark"); h.removeAttribute("data-jn-theme"); return;
    }
    h.setAttribute("data-jn-theme", t);
    if (t === "dark") h.setAttribute("data-jn-dark", "1"); else h.removeAttribute("data-jn-dark");
    if (t === "light") h.classList.add("light"); else h.classList.remove("light");
    var b = document.getElementById("jnThemeBtn");
    if (b) { b.setAttribute("aria-label", t === "light" ? "الوضع الليلي" : "الوضع النهاري"); b.innerHTML = t === "light" ? moon : sun; }
  }
  var moon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
  var sun = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2v2.6M12 19.4V22M2 12h2.6M19.4 12H22M4.9 4.9l1.9 1.9M17.2 17.2l1.9 1.9M19.1 4.9l-1.9 1.9M6.8 17.2l-1.9 1.9"/></svg>';
  var css = ''
    + '.jn-bar{position:fixed;top:0;right:0;left:0;z-index:2147483001;height:56px;display:flex;align-items:center;gap:10px;'
    + 'padding:0 12px;box-sizing:border-box;background:linear-gradient(180deg,#061225,#0a1c33);'
    + 'border-bottom:1.5px solid rgba(226,193,118,.55);box-shadow:0 6px 18px rgba(0,0,0,.45);'
    + "font-family:'CairoJQ','Cairo',system-ui,'Segoe UI',Tahoma,sans-serif;direction:rtl}"
    + '.jn-bar a,.jn-bar button{flex:0 0 auto;display:inline-flex;align-items:center;gap:7px;min-height:40px;padding:0 12px;border-radius:12px;'
    + 'border:1.5px solid rgba(226,193,118,.45);background:rgba(255,255,255,.06);color:#f7e3b0;text-decoration:none;'
    + 'font:inherit;font-size:16px;font-weight:800;cursor:pointer;line-height:1;touch-action:manipulation}'
    + '.jn-bar a:active,.jn-bar button:active{transform:translateY(1px)}'
    + '.jn-bar .jn-brand{flex:1 1 auto;min-width:0;overflow:hidden;justify-content:flex-start;border:0;background:none;color:#fff;font-size:19px;padding:0 4px;white-space:nowrap}'
    + '.jn-bar .jn-brand span{overflow:hidden;text-overflow:ellipsis}'
    + '.jn-bar .jn-brand svg{width:26px;height:26px;color:#e2c176}'
    + '.jn-bar .jn-ico{width:19px;height:19px;display:block}'
    + '.jn-bar #jnThemeBtn{padding:0;width:44px;justify-content:center}'
    + '@media(max-width:420px){.jn-bar #jnThemeBtn{width:40px}}'
    + '.jn-bar #jnFontBtn{padding:0;width:44px;justify-content:center;font-family:inherit;font-size:16px;font-weight:800;line-height:1}'
    + '@media(max-width:420px){.jn-bar #jnFontBtn{width:40px}}'
    + '.hact .jn-fglyph{font-size:19px;font-weight:800;line-height:1;display:block;transform:translateY(-1px)}'
    + '@media(max-width:899px){#jnHeadFontBtn{display:none!important}}'
    + '.jn-bar .jn-back span{font-size:15px}'
    + 'body{padding-top:56px!important}'
    + 'body>header,body>div>header,header.sticky{top:56px!important}'
    + 'body>header[data-jn-off],body>div>header[data-jn-off]{display:none!important}'
    + '@media(max-width:520px){.jn-bar .jn-brand span{display:none}.jn-bar{padding:0 8px;gap:7px}.jn-bar .jn-home,.jn-bar .jn-back{padding:0 9px;font-size:15px}}'
    + '.jn-drawer{position:fixed;top:0;right:0;left:0;bottom:0;z-index:10000;display:none;background:#0a1626!important;direction:rtl}'
    + '.jn-drawer.on{display:block}'
    + '.jn-drawer .jn-dr-head{display:flex;align-items:center;justify-content:space-between;padding:9px 12px;background:linear-gradient(180deg,#061225,#0a1c33)!important;border-bottom:1.5px solid rgba(226,193,118,.55)}'
    + '.jn-drawer .jn-dr-t{color:#f7e3b0!important;font-weight:800;font-size:19px}'
    + '.jn-drawer .jn-dr-x{display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:12px;border:1.5px solid rgba(226,193,118,.45);background:rgba(255,255,255,.06)!important;color:#f7e3b0!important;cursor:pointer}'
    + '.jn-drawer .jn-dr-body{box-sizing:border-box;max-height:calc(100vh - 64px);max-height:calc(100dvh - 64px);overflow-y:auto;-webkit-overflow-scrolling:touch;padding:12px 12px 34px}'
    + '.jn-drawer .jn-dr-search{position:sticky;top:0;z-index:2;display:block;width:100%;min-height:48px;margin:0 0 12px;padding:10px 14px;border:1px solid rgba(226,193,118,.48);border-radius:12px;background:#101f32!important;color:#f7e3b0!important;font:inherit;font-size:16px;outline-offset:3px}'
    + '.jn-drawer .jn-dr-search::placeholder{color:#b9c6d5}'
    + '.jn-drawer .jn-dr-g a[hidden],.jn-drawer .jn-dr-g[hidden]{display:none!important}'
    + '.jn-drawer .jn-dr-empty{display:none;padding:14px;text-align:center;color:#c8d6e4;border:1px dashed rgba(226,193,118,.35);border-radius:12px}'
    + '.jn-drawer .jn-dr-empty.on{display:block}'
    + 'html.jn-dr-open,html.jn-dr-open body{overflow:hidden!important;overscroll-behavior:contain}'
    + 'html.jn-dr-open sami-a11y{display:none!important}'
    + '.jn-drawer .jn-dr-home,.jn-drawer .jn-dr-fwd{display:flex;align-items:center;gap:9px;width:100%;box-sizing:border-box;min-height:48px;padding:0 13px;margin:0 0 10px;border-radius:12px;border:1.5px solid rgba(226,193,118,.5);background:rgba(255,255,255,.07)!important;color:#f7e3b0!important;font:inherit;font-size:18px;font-weight:800;text-decoration:none;cursor:pointer}'
    + '.jn-drawer .jn-dr-g{margin:15px 0 0}'
    + '.jn-drawer .jn-dr-gt{color:#c9a24e!important;font-size:15px;font-weight:800;margin:0 2px 7px}'
    + '.jn-drawer .jn-dr-g a{display:block;padding:11px 12px;margin:6px 0;border-radius:10px;background:rgba(255,255,255,.05)!important;border:1px solid rgba(226,193,118,.22);color:#e8f0f8!important;text-decoration:none;font-size:17px;font-weight:600}'
    + '.jn-drawer .jn-dr-lang{margin:18px 0 0;display:flex;justify-content:center}'
    + '.jn-drawer svg{width:20px;height:20px;flex:0 0 auto;display:block}'
    + '.jn-drawer .jn-dr-x svg{width:22px;height:22px}'
    + '.jn-drawer .jn-dr-home svg,.jn-drawer .jn-dr-fwd svg{width:22px;height:22px}'
    + '@media(max-width:420px){body>header,body>div>header,header.sticky{top:52px!important}}'
    + '@media(max-width:420px){.jn-bar{height:52px;padding:0 8px}body{padding-top:52px!important}.jn-bar .jn-brand{font-size:17px}.jn-bar a,.jn-bar button{min-height:38px;padding:0 9px;font-size:15px}}'
    + 'html[data-jn-theme="light"] .jn-bar{background:linear-gradient(180deg,#fffdf7,#f7edd6);border-bottom-color:#c9a24e}'
    + 'html[data-jn-theme="light"] .jn-bar .jn-brand{color:#102744}'
    + 'html[data-jn-theme="light"] .jn-bar .jn-brand svg{color:#8a6a2a}'
    + 'html[data-jn-theme="light"] .jn-bar a,html[data-jn-theme="light"] .jn-bar button{background:#fffdf7;color:#8a6420;border-color:#c9a24e}'
    + 'html[data-jn-theme="light"] .jn-bar a,html[data-jn-theme="light"] .jn-bar a span,html[data-jn-theme="light"] .jn-bar a b,html[data-jn-theme="light"] .jn-bar button,html[data-jn-theme="light"] .jn-bar button span{color:#7a5a1c!important}'
    + 'html[data-jn-theme="light"] .jn-bar a:hover,html[data-jn-theme="light"] .jn-bar a:hover span{color:#5f4514!important}'
    + '.jn-bar a#jnLangSwitch{color:#e9c46f!important}'
    + '@media(max-width:520px){.jn-scene-toggle span{display:none}}';
var darkCss=''
 + 'html[data-jn-theme="dark"]{--bg:#0b1524;--card:#111f33;--ink:#e8f0f8;--muted:#9fb3c8;--line:#22344a;--chip:#16263c;--brand:#7fd3e3;--sky:#0b1524;--sky2:#0e1c30;--gold:#ffd777}'
 + 'html[data-jn-theme="dark"] body{background:#0b1524!important;color:#e8f0f8!important}'
 + 'html[data-jn-theme="dark"] .card,html[data-jn-theme="dark"] section.card,html[data-jn-theme="dark"] main .card,html[data-jn-theme="dark"] .t,html[data-jn-theme="dark"] details,html[data-jn-theme="dark"] .zk,html[data-jn-theme="dark"] .box,html[data-jn-theme="dark"] .panel{background:#111f33!important;border-color:#22344a!important;color:#e8f0f8!important}'
 + 'html[data-jn-theme="dark"] h1,html[data-jn-theme="dark"] h2,html[data-jn-theme="dark"] h3,html[data-jn-theme="dark"] .a,html[data-jn-theme="dark"] .ay,html[data-jn-theme="dark"] p,html[data-jn-theme="dark"] li,html[data-jn-theme="dark"] summary{color:#e8f0f8!important}'
 + 'html[data-jn-theme="dark"] a{color:#8fd0e8!important}'
 + 'html[data-jn-theme="dark"] .meta,html[data-jn-theme="dark"] .src,html[data-jn-theme="dark"] small{color:#9fb3c8!important}'
 + 'html[data-jn-theme="dark"] input,html[data-jn-theme="dark"] select,html[data-jn-theme="dark"] textarea{background:#16263c!important;color:#e8f0f8!important;border-color:#2a4058!important}'
 + 'html[data-jn-theme="dark"] nav a{color:#8fd0e8!important}'
 + 'html[data-jn-theme="dark"] .toc a,html[data-jn-theme="dark"] .links a{background:#16202C!important;border-color:#26333F!important;color:#E4C778!important}'
 + 'html[data-jn-theme="dark"] .toc a small{color:#9FB0C0!important}'
 + 'html[data-jn-theme="dark"] .drawer,html[data-jn-theme="dark"] .tabs,html[data-jn-theme="dark"] .navband,html[data-jn-theme="dark"] .cats,html[data-jn-theme="dark"] .logo-panel,html[data-jn-theme="dark"] .search,html[data-jn-theme="dark"] .sheet{background:#111f33!important;border-color:#22344a!important;color:#e8f0f8!important}'
 + 'html[data-jn-theme="dark"] .tabs a{color:#9fb3c8!important}'
 + 'html[data-jn-theme="dark"] .tabs a.on{color:#ffd777!important}'
 + 'html[data-jn-theme="dark"] .ft,html[data-jn-theme="dark"] #drawer,html[data-jn-theme="dark"] .snf_in,html[data-jn-theme="dark"] .lib a,html[data-jn-theme="dark"] .kids a,html[data-jn-theme="dark"] q{background:#111f33!important;color:#e8f0f8!important;border-color:#22344a!important}'
 + 'html[data-jn-theme="dark"] .ft p,html[data-jn-theme="dark"] .ft .q,html[data-jn-theme="dark"] .ft .a,html[data-jn-theme="dark"] #drawer a{color:#e8f0f8!important}'
 + 'html[data-jn-theme="dark"] .nav a.on,html[data-jn-theme="dark"] nav a.on,html[data-jn-theme="dark"] .on{color:#ffd777!important;background:#1b2c46!important}'
 + 'html[data-jn-theme="dark"] .jnav-home{color:#1B1408!important;background:#C9A227!important;border-color:#C9A227!important}'
 + 'html[data-jn-theme="dark"] button,html[data-jn-theme="dark"] .b{background:#16263c!important;color:#e8f0f8!important;border-color:#2a4058!important}'
 + 'html[data-jn-theme="dark"] nav a{background:#16263c!important;border-color:#2a4058!important}'
 + 'html[data-jn-theme="dark"] a, html[data-jn-theme="dark"] a.a, html[data-jn-theme="dark"] a.back, html[data-jn-theme="dark"] a.golink, html[data-jn-theme="dark"] a.jn-brand, html[data-jn-theme="dark"] a.nm, html[data-jn-theme="dark"] a.s, html[data-jn-theme="dark"] a.site, html[data-jn-theme="dark"] a.tl, html[data-jn-theme="dark"] b, html[data-jn-theme="dark"] button, html[data-jn-theme="dark"] button.chip, html[data-jn-theme="dark"] button.ghost, html[data-jn-theme="dark"] button.on, html[data-jn-theme="dark"] button.rb, html[data-jn-theme="dark"] div, html[data-jn-theme="dark"] div.aya, html[data-jn-theme="dark"] div.ayah, html[data-jn-theme="dark"] div.bar, html[data-jn-theme="dark"] div.bk, html[data-jn-theme="dark"] div.day, html[data-jn-theme="dark"] div.disc, html[data-jn-theme="dark"] div.empty, html[data-jn-theme="dark"] div.ex, html[data-jn-theme="dark"] div.lang, html[data-jn-theme="dark"] div.lhead, html[data-jn-theme="dark"] div.li, html[data-jn-theme="dark"] div.logo-panel, html[data-jn-theme="dark"] div.navband, html[data-jn-theme="dark"] div.note, html[data-jn-theme="dark"] div.opts, html[data-jn-theme="dark"] div.pick, html[data-jn-theme="dark"] div.q, html[data-jn-theme="dark"] div.qhead, html[data-jn-theme="dark"] div.ref, html[data-jn-theme="dark"] div.sc, html[data-jn-theme="dark"] div.src, html[data-jn-theme="dark"] div.tad, html[data-jn-theme="dark"] div.taf, html[data-jn-theme="dark"] div.tj-ayah, html[data-jn-theme="dark"] div.tj-note, html[data-jn-theme="dark"] div.toc, html[data-jn-theme="dark"] footer, html[data-jn-theme="dark"] label, html[data-jn-theme="dark"] label.o, html[data-jn-theme="dark"] li.du, html[data-jn-theme="dark"] li.nm, html[data-jn-theme="dark"] main.kw, html[data-jn-theme="dark"] p, html[data-jn-theme="dark"] p.ex, html[data-jn-theme="dark"] p.meta, html[data-jn-theme="dark"] small, html[data-jn-theme="dark"] span, html[data-jn-theme="dark"] span.m, html[data-jn-theme="dark"] span.mt, html[data-jn-theme="dark"] span.names, html[data-jn-theme="dark"] span.tr, html[data-jn-theme="dark"] table, html[data-jn-theme="dark"] tbody {background:#16202C!important;border-color:#22344A!important;color:#E8F0F8!important}';
  css += '@media(max-width:520px){.jn-bar{gap:5px!important;padding:0 8px!important}.jn-bar .jn-brand{display:inline-flex!important;flex:0 0 auto!important;padding:0 2px!important}.jn-bar .jn-brand span{display:none!important}.jn-bar .jn-back span{display:none!important}}@media(max-width:400px){.jn-bar{gap:3px!important;padding:0 5px!important}.jn-bar .jn-home span{display:none!important}.jn-lang-sw .jn-la{padding:4px 6px!important;font-size:11px!important}}';
  var st2 = document.createElement("style"); st2.id="jn-theme-css"; st2.textContent=darkCss; document.head.appendChild(st2);
  var st = document.createElement("style"); st.id = "jn-bar-css"; st.textContent = css; document.head.appendChild(st);
  var book = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 6.5C10.5 5 8.4 4.4 5.5 4.5v13c2.9-.1 5 .5 6.5 2 1.5-1.5 3.6-2.1 6.5-2v-13c-2.9-.1-5 .5-6.5 2z"/><path d="M12 6.5v13"/></svg>';
  var home = '<svg class="jn-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.5V21h13V9.5"/></svg>';
  var arrowL = '<svg class="jn-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';
  var arrow = '<svg class="jn-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
  var menu = '<svg class="jn-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
  var close = '<svg class="jn-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  /* مجموعات الدرج: الرئيسية فوق، وبعدها ٣ مجموعات، وزرار اللغة في الآخر */
  var GROUPS = [
    { t: "القرآن وعلومه", items: [["/quran/", "القرآن الكريم"], ["/tafsir/", "التفسير"], ["/ulum/", "علوم القرآن"], ["/search/", "البحث الشامل"]] },
    { t: "الحديث والسيرة والعلماء", items: [["/hadith/", "الحديث النبوي"], ["/seera/", "السيرة النبوية"], ["/ulama/", "موسوعة العلماء"], ["/shuyukh/", "موسوعة الشيوخ"], ["/fatawa/", "الفتاوى والإرشادات"], ["/tadabbur/", "مقالات وخواطر"]] },
    { t: "العبادة والذكر", items: [["/prayer-times/", "مواقيت الصلاة والقبلة"], ["/adhkar/", "الأذكار"], ["/ruqya/", "الرقية الشرعية"], ["/tasbeeh/", "السبحة الإلكترونية"], ["/hifz/", "الحفظ والمراجعة"], ["/muraja3a/", "التسميع الصوتي"]] },
    { t: "المكتبة والوسائط", items: [["/maktaba/", "المكتبة الإسلامية"], ["/radio/", "إذاعة القرآن"], ["/kids/", "ركن الأطفال"], ["/sections/", "كل أقسام الموسوعة"], ["/app/", "تطبيق جنة القرآن"]] }
  ];
  function drawerHTML() {
    var h = '<div class="jn-dr-head"><span class="jn-dr-t">جنة القرآن</span>'
      + '<button class="jn-dr-x" id="jnDrawerClose" type="button" aria-label="قفل القائمة">' + close + '</button></div>'
      + '<div class="jn-dr-body">'
      + '<a class="jn-dr-home" href="/" aria-label="الرئيسية">' + home + '<span>الرئيسية</span></a>'
      + '<input class="jn-dr-search" id="jnDrawerSearch" type="search" aria-label="ابحث في أقسام جنة القرآن" placeholder="ابحث عن قسم أو خدمة…" autocomplete="off" enterkeyhint="search" />'
      + '<button class="jn-dr-fwd" id="jnDrawerFwd" type="button" aria-label="تقدم">' + arrowL + '<span>تقدم</span></button>';
    for (var gi = 0; gi < GROUPS.length; gi++) {
      h += '<div class="jn-dr-g"><div class="jn-dr-gt">' + GROUPS[gi].t + '</div>';
      for (var ii = 0; ii < GROUPS[gi].items.length; ii++) {
        h += '<a href="' + GROUPS[gi].items[ii][0] + '">' + GROUPS[gi].items[ii][1] + '</a>';
      }
      h += '</div>';
    }
    h += '<div class="jn-dr-empty" id="jnDrawerEmpty" role="status">لا توجد أقسام مطابقة لبحثك.</div>'
      + '<div class="jn-dr-lang" id="jnDrawerLang"></div></div>';
    return h;
  }
  function build() {
    if (document.getElementById("jnBar")) return;
    var bar = document.createElement("div");
    bar.className = "jn-bar"; bar.id = "jnBar"; bar.setAttribute("role", "navigation"); bar.setAttribute("aria-label", "شريط جنة القرآن");
    /* اللوجو تعريف مش لينك — الرئيسية ليها زرارها */
    bar.innerHTML = '<span class="jn-brand" aria-hidden="true">' + book + '<span>جنة القرآن</span></span>'
      + '<a class="jn-home" id="jnHomeBtn" href="/" aria-label="الرئيسية" title="الرئيسية">' + home + '<span>الرئيسية</span></a>'
      + '<button class="jn-back" id="jnBackBtn" type="button" aria-label="رجوع" title="رجوع">' + arrow + '<span>رجوع</span></button>'
      + '<button id="jnThemeBtn" type="button"></button>'
      + '<button id="jnFontBtn" type="button" data-jn-font-btn="1" aria-label="الخطوط" title="الخطوط" aria-haspopup="dialog"><span class="jn-fglyph" aria-hidden="true">خط</span></button>'
      + '<button class="jn-menu" id="jnMenuBtn" type="button" aria-label="القائمة" aria-expanded="false" aria-controls="jnDrawer">' + menu + '</button>';
    document.body.insertBefore(bar, document.body.firstChild);
    var dr = document.createElement("div");
    dr.className = "jn-drawer"; dr.id = "jnDrawer"; dr.setAttribute("role", "dialog"); dr.setAttribute("aria-modal", "true");
    dr.setAttribute("aria-label", "قائمة جنة القرآن"); dr.setAttribute("aria-hidden", "true"); dr.setAttribute("inert", "");
    dr.innerHTML = drawerHTML();
    document.body.appendChild(dr);
    var searchBox = document.getElementById("jnDrawerSearch");
    var emptyBox = document.getElementById("jnDrawerEmpty");
    function filterDrawer() {
      var q = (searchBox.value || "").trim().toLocaleLowerCase("ar");
      var visible = 0;
      var groups = dr.querySelectorAll(".jn-dr-g");
      for (var gi = 0; gi < groups.length; gi++) {
        var links = groups[gi].querySelectorAll("a");
        var groupVisible = 0;
        for (var li = 0; li < links.length; li++) {
          var match = !q || links[li].textContent.toLocaleLowerCase("ar").indexOf(q) !== -1;
          links[li].hidden = !match;
          if (match) groupVisible++;
        }
        groups[gi].hidden = groupVisible === 0;
        visible += groupVisible;
      }
      emptyBox.classList.toggle("on", !!q && visible === 0);
    }
    function openDr() {
      dr.classList.add("on"); dr.setAttribute("aria-hidden", "false"); try { dr.removeAttribute("inert"); } catch (e) {}
      document.documentElement.classList.add("jn-dr-open");
      searchBox.value = ""; filterDrawer();
      var fabs = document.querySelectorAll("sami-a11y");
      for (var fi = 0; fi < fabs.length; fi++) { fabs[fi].setAttribute("data-jn-fab", fabs[fi].style.display || ""); fabs[fi].style.setProperty("display", "none", "important"); }
      document.getElementById("jnMenuBtn").setAttribute("aria-expanded", "true");
      window.requestAnimationFrame(function () { try { searchBox.focus({ preventScroll: true }); } catch (e) {} });
    }
    function closeDr() {
      dr.classList.remove("on"); dr.setAttribute("aria-hidden", "true"); try { dr.setAttribute("inert", ""); } catch (e) {}
      document.documentElement.classList.remove("jn-dr-open");
      var fabs2 = document.querySelectorAll("sami-a11y[data-jn-fab]");
      for (var fj = 0; fj < fabs2.length; fj++) { fabs2[fj].style.removeProperty("display"); fabs2[fj].removeAttribute("data-jn-fab"); }
      document.getElementById("jnMenuBtn").setAttribute("aria-expanded", "false");
      try { document.getElementById("jnMenuBtn").focus({ preventScroll: true }); } catch (e) {}
    }
    /* شريط واحد: الهيدر القديم بيتشال — بس لو مبقى فيه روابط تنقّل (التنقّل بقى في الدرج) */
    try {
      var oldHd = document.querySelectorAll("body>header, body>div>header");
      for (var oi = 0; oi < oldHd.length; oi++) {
        var hd = oldHd[oi];
        if (!hd) continue;
        /* زرار اللغة بينتقل للدرج (مش للشريط) */
        var langs = hd.querySelectorAll("#lb, .sami-headbar-lang");
        var slot = document.getElementById("jnDrawerLang");
        for (var li = 0; li < langs.length; li++) {
          if (slot.querySelector("#lb, .sami-headbar-lang")) break;
          try { slot.appendChild(langs[li]); } catch (e) {}
        }
        hd.setAttribute("data-jn-off", "1");
        hd.style.setProperty("display", "none", "important");
      }
      var jnav = document.querySelector(".jnav-bar");
      if (jnav) jnav.style.display = "none";
    } catch (e) {}
    document.getElementById("jnMenuBtn").addEventListener("click", function () { if (dr.classList.contains("on")) closeDr(); else openDr(); });
    document.getElementById("jnDrawerClose").addEventListener("click", closeDr);
    document.getElementById("jnDrawerFwd").addEventListener("click", function () { if (window.history && window.history.length > 1) window.history.forward(); else location.href = "/"; });
    searchBox.addEventListener("input", filterDrawer);
    dr.addEventListener("click", function (e) { if (e.target === dr) closeDr(); });
    dr.addEventListener("keydown", function (e) {
      if (e.key !== "Tab") return;
      var focusable = dr.querySelectorAll('a[href]:not([hidden]),button:not([disabled]),input:not([disabled])');
      if (!focusable.length) return;
      var first = focusable[0], last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && dr.classList.contains("on")) closeDr(); });
    document.getElementById("jnBackBtn").addEventListener("click", function () {
      if (window.history && window.history.length > 1) window.history.back(); else location.href = "/";
    });
    document.getElementById("jnThemeBtn").addEventListener("click", toggleNight);
    /* الاختيار المحفوظ بيتقرأ أول تحميل: "dark" بس هي اللي بتتطبّق، والفاتح هو الافتراضي */
    if (getTheme() === "dark") { jnToNight(); } else { apply("light"); }
    paintThemeBtn();
    [300, 1200].forEach(function (ms) { setTimeout(paintThemeBtn, ms); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build); else build();
  apply(getTheme());
})();

/* توحيد بالِت جَنَّة: إعادة تعريف متغيّرات الصفحات القديمة (كحلي/أزرق/أخضر) على الكحلي/الذهبي/الفاتح */
(function () {
  function put() {
    if (document.getElementById("jn-pal-vars")) return;
    var s = document.createElement("style");
    s.id = "jn-pal-vars";
    s.textContent = 'html[data-jn-theme="dark"],html[data-jn-dark="1"]{'
      + '--navy:#16202C!important;--navy-d:#111F33!important;--blue:#C9A24E!important;'
      + '--t-accent:#C9A24E!important;--t-accent2:#E4C778!important;--t-h1:#E8F0F8!important;--t-h2:#E8F0F8!important;'
      + '--brand:#C9A24E!important;--jq-green:#C9A24E!important;--jq-green-d:#8A6A2A!important;'
      + '--t-ink:#E8F0F8!important;--t-bg1:#0B1524!important;--t-bg2:#111F33!important;--t-card:#16202C!important;'
      + '--t-line:#26333F!important;--t-muted:#9FB0C4!important}'
      + 'html[data-jn-theme="dark"] .bar,html[data-jn-dark="1"] .bar,html[data-jn-theme="dark"] .phead,html[data-jn-dark="1"] .phead,html[data-jn-theme="dark"] .drawer-h,html[data-jn-dark="1"] .drawer-h{background:#16202C!important;color:#E8F0F8!important}';
    (document.head || document.documentElement).appendChild(s);
  }
  put();
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", put); else put();
})();

/* ===== تحديث تلقائي =====
   أي نسخة جديدة من sw.js تاخد مكان القديمة → الصفحة المفتوحة تعيد تحميل نفسها مرة واحدة،
   فالزائر يستلم التحديث من غير ما يعمل حاجة. الحماية: إعادة تحميل واحدة لكل تحميل صفحة،
   ومفيش إعادة تحميل عند أول زيارة (لما ما كانش فيه controller أصلاً). */
(function () {
  if (!navigator.serviceWorker) return; /* الستَب في النشر بيخلي القيمة undefined و'in' تفضل true */
  /* تسجيل موحّد: أي صفحة بتحمّل jn-bar.js بتسجّل العامل بنفسها،
     فمش لازم الزائر يبدأ من الرئيسية عشان يشتغل عنده أوفلاين. */
  try {
    /* ٢٨ ديسمبر: register() بيعمل فحص تحديث بنفسه، ونداء r.update() بعده فورًا
       كان بيرفض بـInvalidStateError (التسجيل لسه بيتثبّت) وبيطلع خطأ غير معالج
       في الكونسول على كل صفحة داخلية. اتشال النداء الزيادة. */
    navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" })
      .catch(function () {});
  } catch (e) {}
  var sawController = !!navigator.serviceWorker.controller;
  var done = false;
  function reloadOnce() {
    if (done || window.__swReloaded) return;
    if (!sawController) { sawController = true; return; } /* أول claim بعد أول زيارة: مفيش إعادة تحميل */
    done = true; window.__swReloaded = true;
    try { location.reload(); } catch (e) {}
  }
  try {
    navigator.serviceWorker.addEventListener("controllerchange", reloadOnce);
    navigator.serviceWorker.addEventListener("message", function (e) {
      if (e && e.data && (e.data.type === "sw-activated" || e.data.type === "sw-updated")) reloadOnce();
    });
    navigator.serviceWorker.ready.then(function (reg) {
      function watch(sw) {
        if (!sw) return;
        sw.addEventListener("statechange", function () {
          if (sw.state === "installed" && navigator.serviceWorker.controller) {
            try { sw.postMessage({ type: "skip-waiting" }); } catch (e) {}
          }
        });
      }
      if (reg.waiting && navigator.serviceWorker.controller) {
        try { reg.waiting.postMessage({ type: "skip-waiting" }); } catch (e) {}
      }
      watch(reg.installing);
      reg.addEventListener("updatefound", function () { watch(reg.installing); });
      /* نفس السبب: update() ترجّع Promise، لازم نمسك رفضه ونطلبش تحديث
         غير لما يكون فيه عامل نشط. لو فشل غير كده بنسجّل تحذير بدل ما نبلعه. */
      var updating = false;
      function check() {
        if (updating || !reg.active) return;
        updating = true;
        var pr = null;
        try { pr = reg.update(); } catch (e) { updating = false; return; }
        if (!pr || typeof pr.then !== 'function') { updating = false; return; }
        pr.then(function () { updating = false; }, function (err) {
          updating = false;
          try { console.warn('sw update failed: ' + (err && err.name ? err.name : err)); } catch (x) {}
        });
      }
      setTimeout(check, 1500);
      /* الصفحة المفتوحة تسأل عن نسخة جديدة كل دقيقة، وبعد ما ترجع من الخلفية */
      try { setInterval(check, 60000); } catch (e) {}
      document.addEventListener("visibilitychange", function () { if (!document.hidden) check(); });
    }).catch(function () {});
  } catch (e) {}
})();

/* المشهد الحي الموحد — مدمج داخل ملف الشريط المسموح */
/* Jannat live atmosphere — restrained navy/gold motion layer.
   Canvas only: no external libraries, no content/data changes. */
(function () {
  "use strict";
  if (window.__jnAtmosphere) return;
  window.__jnAtmosphere = true;

  function start() {
    if (!document.body || document.getElementById("jn-live-atmosphere")) return;
    var canvas = document.createElement("canvas");
    canvas.id = "jn-live-atmosphere";
    canvas.setAttribute("aria-hidden", "true");
    canvas.setAttribute("role", "presentation");
    canvas.style.cssText = "position:absolute;top:0;left:0;display:block;width:100%;height:100vh;margin:0;z-index:0;pointer-events:none;opacity:.19;mix-blend-mode:screen;";
    document.body.insertBefore(canvas, document.body.firstChild);

    var css = document.createElement("style");
    css.id = "jn-live-atmosphere-css";
    css.textContent =
      "#jn-live-atmosphere{display:block!important;contain:strict!important}" +
      "html[data-jn-theme='light'] #jn-live-atmosphere,html:not([data-jn-theme='dark']):not([data-jn-dark='1']) #jn-live-atmosphere{opacity:.075!important;mix-blend-mode:multiply!important}" +
      "@media(max-width:700px){#jn-live-atmosphere{opacity:.11!important}}" +
      "@media(prefers-reduced-motion:reduce){#jn-live-atmosphere{opacity:.045!important}}";
    document.head.appendChild(css);

    /* User-controlled scene switch; placed in the existing control rail. */
    var rail = document.querySelector(".tools") || document.querySelector(".jn-bar");
    var sceneButton = document.createElement("button");
    sceneButton.type = "button";
    sceneButton.className = "jn-scene-toggle";
    sceneButton.id = "jnSceneToggle";
    sceneButton.setAttribute("aria-pressed", "true");
    sceneButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 17.5 8.5 12l3.5 3.5L20.5 7" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="18.5" cy="7" r="2" fill="none" stroke="currentColor" stroke-width="1.5"/></svg><span>المشهد الحي</span>';
    if (rail) {
      if (rail.classList.contains("tools")) {
        var themeSelect = rail.querySelector(".theme-select");
        if (themeSelect && themeSelect.nextSibling) rail.insertBefore(sceneButton, themeSelect.nextSibling);
        else rail.appendChild(sceneButton);
      } else rail.appendChild(sceneButton);
    }
    var paused = false;
    try { paused = localStorage.getItem("jn_scene_motion") === "off"; } catch (e) {}
    /* v4.6 — المشهد يبدأ واقف افتراضيًا على الأجهزة الضعيفة؛ الزرار يفضل زي ما هو */
    var weak = false;
    try {
      var dm = navigator.deviceMemory, hc = navigator.hardwareConcurrency;
      weak = (typeof dm === "number" && dm > 0 && dm <= 4) || (typeof hc === "number" && hc > 0 && hc <= 4);
    } catch (e) {}
    if (!paused && (weak || document.hidden)) paused = true;
    function paintToggle() {
      sceneButton.setAttribute("aria-pressed", paused ? "false" : "true");
      sceneButton.setAttribute("aria-label", paused ? "تشغيل المشهد الحي" : "إيقاف المشهد الحي");
      sceneButton.title = paused ? "تشغيل المشهد الحي" : "إيقاف المشهد الحي";
      canvas.style.visibility = paused ? "hidden" : "visible";
      if (paused) sleep(); else if (!reduced) wake();
    }
    sceneButton.addEventListener("click", function () {
      paused = !paused;
      try { localStorage.setItem("jn_scene_motion", paused ? "off" : "on"); } catch (e) {}
      paintToggle();
    });


    var controlStyle = document.createElement("style");
    controlStyle.id = "jn-scene-controls-css";
    controlStyle.textContent =
      ".jn-scene-toggle{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:38px;padding:0 11px;border:1px solid rgba(226,193,118,.5);border-radius:11px;background:rgba(7,24,43,.86);color:#f1d69b;font:inherit;font-size:14px;font-weight:800;cursor:pointer;touch-action:manipulation;transition:background .2s,border-color .2s,transform .2s}" +
      ".jn-scene-toggle svg{width:18px;height:18px;flex:0 0 auto}" +
      ".jn-scene-toggle[aria-pressed='false']{background:rgba(7,24,43,.5);color:#b8c5d2;border-style:dashed}" +
      ".jn-scene-toggle:focus-visible{outline:3px solid #e2c176;outline-offset:3px}" +
      ".jn-scene-toggle:active{transform:translateY(1px)}" +
      "@media(max-width:620px){.jn-scene-toggle{width:38px;min-width:38px;padding:0}.jn-scene-toggle span{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap}}" +
      "@media(max-width:420px){#jnBar{gap:0!important;padding:0 2px!important}#jnBar>*{min-width:32px!important;height:34px!important;min-height:34px!important;padding-left:3px!important;padding-right:3px!important}#jnBar .jn-scene-toggle{width:32px!important;min-width:32px!important;padding:0!important;gap:0!important}#jnBar #jnLangSwitch{padding:0 6px!important;font-size:12px!important}}" +
      "html[data-jn-theme='light'] .jn-scene-toggle{background:#fffaf0;color:#80601e;border-color:#c9a24e}" +
      ".jn-reveal{opacity:0;transform:translateY(16px);transition:opacity .65s ease,transform .65s cubic-bezier(.2,.7,.2,1)}" +
      ".jn-reveal.jn-visible{opacity:1;transform:none}" +
      ".jn-reveal:focus-within{opacity:1;transform:none}" +
      ".jn-reveal.jn-visible.card,.jn-reveal.jn-visible.panel,.jn-reveal.jn-visible.zk{transition:opacity .65s ease,transform .65s cubic-bezier(.2,.7,.2,1),box-shadow .25s ease,border-color .25s ease}" +
      ".card.jn-visible:hover,.panel.jn-visible:hover{box-shadow:0 18px 42px rgba(2,10,24,.2)!important;border-color:rgba(201,162,78,.62)!important}" +
      "@media(prefers-reduced-motion:reduce){.jn-reveal{opacity:1;transform:none;transition:none}.jn-scene-toggle{transition:none}}";
    document.head.appendChild(controlStyle);

    /* Progressive reveal: content remains visible if the observer is unavailable. */
    if ("IntersectionObserver" in window && !(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)) {
      var revealTargets = document.querySelectorAll(".jn-card,.jnd-hero,.jnd-card,.jn-clock,.stats .it,.panel,.zk,.card:not(.tile),.sgrid > a,.grid > a,.links > a,.toc > a,.qib,.u");
      /* شبكة أمان: المحتوى مايفضلش مخفي لو الأنيميشن أو الـobserver وقع أو اتأخر. */
      var jnShowAll = function () {
        var hidden = document.querySelectorAll(".jn-reveal:not(.jn-visible)");
        Array.prototype.forEach.call(hidden, function (node) {
          node.classList.add("jn-visible");
        });
      };
      var observer = null;
      try {
        observer = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            entry.target.classList.add("jn-visible");
            observer.unobserve(entry.target);
          });
        }, { threshold: .08, rootMargin: "0px 0px -28px 0px" });
      } catch (e) {
        observer = null;
      }
      if (observer) {
        Array.prototype.forEach.call(revealTargets, function (node, index) {
          node.classList.add("jn-reveal");
          node.style.transitionDelay = (Math.min(index % 6, 5) * 45) + "ms";
          observer.observe(node);
        });
        window.setTimeout(jnShowAll, 1500);
        window.addEventListener("load", function () { window.setTimeout(jnShowAll, 700); });
        window.addEventListener("pageshow", function () { window.setTimeout(jnShowAll, 300); });
        document.addEventListener("visibilitychange", function () {
          if (!document.hidden) window.setTimeout(jnShowAll, 1200);
        });
      }
    }

    var ctx = canvas.getContext("2d", { alpha: true, desynchronized: true });
    if (!ctx) { canvas.remove(); return; }
    var w = 0, h = 0, dpr = 1, raf = 0, last = 0, tick = 0;
    var pointer = { x: -1000, y: -1000, active: false };
    var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var small = window.matchMedia && window.matchMedia("(max-width: 700px)").matches;
    var count = small ? 24 : 52, particles = [];

    function resize() {
      w = Math.max(1, window.innerWidth);
      h = Math.max(1, window.innerHeight);
      dpr = Math.min(window.devicePixelRatio || 1, small ? 1.15 : 1.5);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      particles = [];
      for (var i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * w, y: Math.random() * h,
          z: .25 + Math.random() * .75,
          r: .45 + Math.random() * 1.15,
          phase: Math.random() * Math.PI * 2,
          speed: .08 + Math.random() * .22
        });
      }
    }

    function line(x1, y1, x2, y2, alpha, width) {
      ctx.strokeStyle = "rgba(218,183,111," + alpha + ")";
      ctx.lineWidth = width || .7;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    }

    function draw(now) {
      if (document.hidden) { raf = 0; return; }
      if (now - last < (reduced ? 1000 : 32)) { raf = requestAnimationFrame(draw); return; }
      var dt = Math.min(40, now - (last || now)); last = now; tick += dt * .00022;
      ctx.clearRect(0, 0, w, h);

      /* Architectural perspective grid, kept deliberately faint. */
      var horizon = h * .53, vanX = w * .5 + (pointer.active ? (pointer.x - w * .5) * .025 : 0);
      var bottom = h * 1.16;
      for (var i = -9; i <= 9; i++) {
        var bx = vanX + i * w * .105;
        line(vanX, horizon, bx, bottom, .12, .65);
      }
      for (var j = 1; j <= 9; j++) {
        var t = j / 9, yy = horizon + (bottom - horizon) * t * t;
        line(0, yy, w, yy, .08 + t * .035, .55);
      }

      /* Soft orbital arcs framing the page, with no rainbow hues. */
      ctx.save();
      ctx.translate(w * .5, h * .32);
      ctx.strokeStyle = "rgba(218,183,111,.13)";
      ctx.lineWidth = .8;
      for (var a = 0; a < 3; a++) {
        ctx.beginPath();
        ctx.ellipse(0, 0, w * (.24 + a * .075), h * (.12 + a * .035), 0, Math.PI * 1.04, Math.PI * 1.96);
        ctx.stroke();
      }
      ctx.restore();

      for (var p = 0; p < particles.length; p++) {
        var q = particles[p];
        if (!reduced) {
          q.y -= q.speed * dt * .018 * q.z;
          q.x += Math.sin(tick * 2 + q.phase) * .12 * q.z;
          if (q.y < -8) { q.y = h + 8; q.x = Math.random() * w; }
        }
        var dx = pointer.x - q.x, dy = pointer.y - q.y, dist = Math.sqrt(dx * dx + dy * dy);
        var near = pointer.active && dist < 145;
        var alpha = .18 + (Math.sin(tick * 4 + q.phase) + 1) * .13;
        ctx.fillStyle = "rgba(239,211,151," + (near ? alpha + .22 : alpha) + ")";
        ctx.beginPath(); ctx.arc(q.x, q.y, q.r * (near ? 1.35 : 1), 0, Math.PI * 2); ctx.fill();
        if (near) line(q.x, q.y, pointer.x, pointer.y, .11 * (1 - dist / 145), .55);
      }
      raf = requestAnimationFrame(draw);
    }

    function wake() { if (!raf && !document.hidden) { last = 0; raf = requestAnimationFrame(draw); } }
    function sleep() { if (raf) cancelAnimationFrame(raf); raf = 0; }
    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("pointermove", function (e) {
      if (e.pointerType === "touch") return;
      pointer.x = e.clientX; pointer.y = e.clientY; pointer.active = true;
    }, { passive: true });
    window.addEventListener("pointerleave", function () { pointer.active = false; }, { passive: true });
    document.addEventListener("visibilitychange", function () { if (document.hidden) sleep(); else if (!paused) wake(); });
    resize();
    if (!reduced) wake();
    else { draw(window.performance && performance.now ? performance.now() : 0); if (raf) cancelAnimationFrame(raf); raf = 0; }
    paintToggle();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();

/* ===== جَنَّة — مبدّل اللغة في الشريط الموحّد =====
   يضيف مبدّلًا واحدًا (العربية | English) بجانب زر القائمة: اللغة الحالية معلَّمة،
   والأخرى لينك يفتح مقابل الصفحة نفسها في اللغة الأخرى، وإلا الصفحة الرئيسية لتلك اللغة.
   لا يغيّر أي عنصر موجود في الشريط. */
(function () {
  'use strict';
  if (window.__jnLangBtn) return; window.__jnLangBtn = 1;

  var AR2EN = {"/":"/en/","/404.html":"/en/404.html","/about/":"/en/about/","/ad3iya/":"/en/ad3iya/","/adawat/":"/en/tools/","/adhkar/":"/en/adhkar/","/adhkar/hajj-umrah.html":"/en/adhkar/hajj-umrah.html","/adhkar/hamm-karb.html":"/en/adhkar/hamm-karb.html","/adhkar/manzil-taam.html":"/en/adhkar/manzil-taam.html","/adhkar/marid-mayyit.html":"/en/adhkar/marid-mayyit.html","/adhkar/masjid.html":"/en/adhkar/masjid.html","/adhkar/mutanawwia.html":"/en/adhkar/mutanawwia.html","/adhkar/safar.html":"/en/adhkar/safar.html","/adhkar/salah.html":"/en/adhkar/salah.html","/adhkar/yawm-layla.html":"/en/adhkar/yawm-layla.html","/alam/":"/en/alam/","/app/":"/en/app/","/apps/":"/en/apps/","/articles/":"/en/articles/","/articles/adab-al-mutaallim/":"/en/articles/adab-al-mutaallim/","/articles/huquq-al-walidayn/":"/en/articles/huquq-al-walidayn/","/articles/quran-al-ilm/":"/en/articles/quran-al-ilm/","/articles/sabr/":"/en/articles/sabr/","/articles/talab-al-ilm/":"/en/articles/talab-al-ilm/","/asbab/":"/en/asbab/","/asma/":"/en/asma/","/atlas/":"/en/atlas/","/ayah-week/":"/en/ayah-week/","/ayah-week/2026-12-18.html":"/en/ayah-week/2026-12-18.html","/ayah/":"/en/ayah/","/balad/":"/en/balad/","/books/":"/en/books/","/cards/copyright.html":"/en/cards/copyright.html","/charity/":"/en/charity/","/contact/":"/en/contact/","/copyright/":"/en/copyright/","/duaa/":"/en/duaa/","/durus/":"/en/durus/","/fatawa/":"/en/fatawa/","/fatwa/":"/en/fatwa/","/favorites/":"/en/favorites/","/fiqh/":"/en/fiqh/","/hadith/":"/en/hadith/","/hadith/bukhari/":"/en/hadith/bukhari/","/hadith/bukhari/1.html":"/en/hadith/bukhari/1.html","/hadith/bukhari/10.html":"/en/hadith/bukhari/10.html","/hadith/bukhari/11.html":"/en/hadith/bukhari/11.html","/hadith/bukhari/12.html":"/en/hadith/bukhari/12.html","/hadith/bukhari/13.html":"/en/hadith/bukhari/13.html","/hadith/bukhari/14.html":"/en/hadith/bukhari/14.html","/hadith/bukhari/15.html":"/en/hadith/bukhari/15.html","/hadith/bukhari/16.html":"/en/hadith/bukhari/16.html","/hadith/bukhari/17.html":"/en/hadith/bukhari/17.html","/hadith/bukhari/18.html":"/en/hadith/bukhari/18.html","/hadith/bukhari/19.html":"/en/hadith/bukhari/19.html","/hadith/bukhari/2.html":"/en/hadith/bukhari/2.html","/hadith/bukhari/20.html":"/en/hadith/bukhari/20.html","/hadith/bukhari/21.html":"/en/hadith/bukhari/21.html","/hadith/bukhari/22.html":"/en/hadith/bukhari/22.html","/hadith/bukhari/23.html":"/en/hadith/bukhari/23.html","/hadith/bukhari/24.html":"/en/hadith/bukhari/24.html","/hadith/bukhari/25.html":"/en/hadith/bukhari/25.html","/hadith/bukhari/26.html":"/en/hadith/bukhari/26.html","/hadith/bukhari/27.html":"/en/hadith/bukhari/27.html","/hadith/bukhari/28.html":"/en/hadith/bukhari/28.html","/hadith/bukhari/29.html":"/en/hadith/bukhari/29.html","/hadith/bukhari/3.html":"/en/hadith/bukhari/3.html","/hadith/bukhari/30.html":"/en/hadith/bukhari/30.html","/hadith/bukhari/31.html":"/en/hadith/bukhari/31.html","/hadith/bukhari/32.html":"/en/hadith/bukhari/32.html","/hadith/bukhari/33.html":"/en/hadith/bukhari/33.html","/hadith/bukhari/34.html":"/en/hadith/bukhari/34.html","/hadith/bukhari/35.html":"/en/hadith/bukhari/35.html","/hadith/bukhari/36.html":"/en/hadith/bukhari/36.html","/hadith/bukhari/37.html":"/en/hadith/bukhari/37.html","/hadith/bukhari/38.html":"/en/hadith/bukhari/38.html","/hadith/bukhari/39.html":"/en/hadith/bukhari/39.html","/hadith/bukhari/4.html":"/en/hadith/bukhari/4.html","/hadith/bukhari/40.html":"/en/hadith/bukhari/40.html","/hadith/bukhari/41.html":"/en/hadith/bukhari/41.html","/hadith/bukhari/42.html":"/en/hadith/bukhari/42.html","/hadith/bukhari/43.html":"/en/hadith/bukhari/43.html","/hadith/bukhari/44.html":"/en/hadith/bukhari/44.html","/hadith/bukhari/45.html":"/en/hadith/bukhari/45.html","/hadith/bukhari/46.html":"/en/hadith/bukhari/46.html","/hadith/bukhari/47.html":"/en/hadith/bukhari/47.html","/hadith/bukhari/48.html":"/en/hadith/bukhari/48.html","/hadith/bukhari/49.html":"/en/hadith/bukhari/49.html","/hadith/bukhari/5.html":"/en/hadith/bukhari/5.html","/hadith/bukhari/50.html":"/en/hadith/bukhari/50.html","/hadith/bukhari/51.html":"/en/hadith/bukhari/51.html","/hadith/bukhari/52.html":"/en/hadith/bukhari/52.html","/hadith/bukhari/53.html":"/en/hadith/bukhari/53.html","/hadith/bukhari/54.html":"/en/hadith/bukhari/54.html","/hadith/bukhari/55.html":"/en/hadith/bukhari/55.html","/hadith/bukhari/56.html":"/en/hadith/bukhari/56.html","/hadith/bukhari/57.html":"/en/hadith/bukhari/57.html","/hadith/bukhari/58.html":"/en/hadith/bukhari/58.html","/hadith/bukhari/59.html":"/en/hadith/bukhari/59.html","/hadith/bukhari/6.html":"/en/hadith/bukhari/6.html","/hadith/bukhari/60.html":"/en/hadith/bukhari/60.html","/hadith/bukhari/61.html":"/en/hadith/bukhari/61.html","/hadith/bukhari/62.html":"/en/hadith/bukhari/62.html","/hadith/bukhari/63.html":"/en/hadith/bukhari/63.html","/hadith/bukhari/64.html":"/en/hadith/bukhari/64.html","/hadith/bukhari/65.html":"/en/hadith/bukhari/65.html","/hadith/bukhari/66.html":"/en/hadith/bukhari/66.html","/hadith/bukhari/67.html":"/en/hadith/bukhari/67.html","/hadith/bukhari/68.html":"/en/hadith/bukhari/68.html","/hadith/bukhari/69.html":"/en/hadith/bukhari/69.html","/hadith/bukhari/7.html":"/en/hadith/bukhari/7.html","/hadith/bukhari/70.html":"/en/hadith/bukhari/70.html","/hadith/bukhari/71.html":"/en/hadith/bukhari/71.html","/hadith/bukhari/72.html":"/en/hadith/bukhari/72.html","/hadith/bukhari/73.html":"/en/hadith/bukhari/73.html","/hadith/bukhari/74.html":"/en/hadith/bukhari/74.html","/hadith/bukhari/75.html":"/en/hadith/bukhari/75.html","/hadith/bukhari/76.html":"/en/hadith/bukhari/76.html","/hadith/bukhari/77.html":"/en/hadith/bukhari/77.html","/hadith/bukhari/78.html":"/en/hadith/bukhari/78.html","/hadith/bukhari/79.html":"/en/hadith/bukhari/79.html","/hadith/bukhari/8.html":"/en/hadith/bukhari/8.html","/hadith/bukhari/80.html":"/en/hadith/bukhari/80.html","/hadith/bukhari/81.html":"/en/hadith/bukhari/81.html","/hadith/bukhari/82.html":"/en/hadith/bukhari/82.html","/hadith/bukhari/83.html":"/en/hadith/bukhari/83.html","/hadith/bukhari/84.html":"/en/hadith/bukhari/84.html","/hadith/bukhari/85.html":"/en/hadith/bukhari/85.html","/hadith/bukhari/86.html":"/en/hadith/bukhari/86.html","/hadith/bukhari/87.html":"/en/hadith/bukhari/87.html","/hadith/bukhari/88.html":"/en/hadith/bukhari/88.html","/hadith/bukhari/89.html":"/en/hadith/bukhari/89.html","/hadith/bukhari/9.html":"/en/hadith/bukhari/9.html","/hadith/bukhari/90.html":"/en/hadith/bukhari/90.html","/hadith/bukhari/91.html":"/en/hadith/bukhari/91.html","/hadith/bukhari/92.html":"/en/hadith/bukhari/92.html","/hadith/bukhari/93.html":"/en/hadith/bukhari/93.html","/hadith/bukhari/94.html":"/en/hadith/bukhari/94.html","/hadith/bukhari/95.html":"/en/hadith/bukhari/95.html","/hadith/bukhari/96.html":"/en/hadith/bukhari/96.html","/hadith/bukhari/97.html":"/en/hadith/bukhari/97.html","/hadith/manhaj.html":"/en/hadith/manhaj.html","/heritage/":"/en/heritage/","/hifz/":"/en/hifz/","/irth/":"/en/irth/","/khaled-mohamed-khaled/":"/en/khaled-mohamed-khaled/","/khaled/":"/en/khaled/","/khatma/":"/en/khatma/","/kids/":"/en/kids/","/kids/al3ab/":"/en/kids/al3ab/","/kids/qisas/":"/en/kids/qisas/","/kids/qisas/adam/":"/en/kids/qisas/adam/","/kids/qisas/ibrahim/":"/en/kids/qisas/ibrahim/","/kids/qisas/nuh/":"/en/kids/qisas/nuh/","/learn/":"/en/learn/","/lugha/":"/en/lugha/","/m3jam/":"/en/m3jam/","/ma3alim/":"/en/ma3alim/","/maktaba/":"/en/maktaba/","/maktaba/catalog/":"/en/maktaba/catalog/","/maktaba/sources/":"/en/maktaba/sources/","/manasik/":"/en/manasik/","/map/":"/en/map/","/maqalat/":"/en/maqalat/","/masader/":"/en/masader/","/mawsu/":"/en/mawsu/","/mawsu/alam.html":"/en/mawsu/alam.html","/mawsu/hadith.html":"/en/mawsu/hadith.html","/mawsu/places.html":"/en/mawsu/places.html","/mawsu/quran.html":"/en/mawsu/quran.html","/moallem/":"/en/moallem/","/muhtadi/":"/en/muhtadi/","/muraja3a/":"/en/muraja3a/","/nawawi/":"/en/nawawi/","/prayer-now/":"/en/prayer-now/","/prayer-times/":"/en/prayer-times/","/prayer/":"/en/prayer/","/privacy/":"/en/privacy/","/problems/":"/en/problems/","/qaall/":"/en/qaall/","/qasas/":"/en/qasas/","/qibla/":"/en/qibla/","/qiraat/":"/en/qiraat/","/quran/":"/en/quran/","/qurra/":"/en/qurra/","/radio/":"/en/radio/","/ramadan/":"/en/ramadan/","/rawabti/":"/en/rawabti/","/rights/":"/en/rights/","/rijal/":"/en/rijal/","/ruqya/":"/en/ruqya/","/salahayat/":"/en/salahayat/","/sections/":"/en/sections/","/seera/":"/en/seera/","/shuyukh/":"/en/shuyukh/","/sira/":"/en/sira/","/sites/":"/en/sites/","/status/":"/en/status/","/surah/":"/en/surah/","/surah/1.html":"/en/surah/1.html","/surah/10.html":"/en/surah/10.html","/surah/100.html":"/en/surah/100.html","/surah/101.html":"/en/surah/101.html","/surah/102.html":"/en/surah/102.html","/surah/103.html":"/en/surah/103.html","/surah/104.html":"/en/surah/104.html","/surah/105.html":"/en/surah/105.html","/surah/106.html":"/en/surah/106.html","/surah/107.html":"/en/surah/107.html","/surah/108.html":"/en/surah/108.html","/surah/109.html":"/en/surah/109.html","/surah/11.html":"/en/surah/11.html","/surah/110.html":"/en/surah/110.html","/surah/111.html":"/en/surah/111.html","/surah/112.html":"/en/surah/112.html","/surah/113.html":"/en/surah/113.html","/surah/114.html":"/en/surah/114.html","/surah/12.html":"/en/surah/12.html","/surah/13.html":"/en/surah/13.html","/surah/14.html":"/en/surah/14.html","/surah/15.html":"/en/surah/15.html","/surah/16.html":"/en/surah/16.html","/surah/17.html":"/en/surah/17.html","/surah/18.html":"/en/surah/18.html","/surah/19.html":"/en/surah/19.html","/surah/2.html":"/en/surah/2.html","/surah/20.html":"/en/surah/20.html","/surah/21.html":"/en/surah/21.html","/surah/22.html":"/en/surah/22.html","/surah/23.html":"/en/surah/23.html","/surah/24.html":"/en/surah/24.html","/surah/25.html":"/en/surah/25.html","/surah/26.html":"/en/surah/26.html","/surah/27.html":"/en/surah/27.html","/surah/28.html":"/en/surah/28.html","/surah/29.html":"/en/surah/29.html","/surah/3.html":"/en/surah/3.html","/surah/30.html":"/en/surah/30.html","/surah/31.html":"/en/surah/31.html","/surah/32.html":"/en/surah/32.html","/surah/33.html":"/en/surah/33.html","/surah/34.html":"/en/surah/34.html","/surah/35.html":"/en/surah/35.html","/surah/36.html":"/en/surah/36.html","/surah/37.html":"/en/surah/37.html","/surah/38.html":"/en/surah/38.html","/surah/39.html":"/en/surah/39.html","/surah/4.html":"/en/surah/4.html","/surah/40.html":"/en/surah/40.html","/surah/41.html":"/en/surah/41.html","/surah/42.html":"/en/surah/42.html","/surah/43.html":"/en/surah/43.html","/surah/44.html":"/en/surah/44.html","/surah/45.html":"/en/surah/45.html","/surah/46.html":"/en/surah/46.html","/surah/47.html":"/en/surah/47.html","/surah/48.html":"/en/surah/48.html","/surah/49.html":"/en/surah/49.html","/surah/5.html":"/en/surah/5.html","/surah/50.html":"/en/surah/50.html","/surah/51.html":"/en/surah/51.html","/surah/52.html":"/en/surah/52.html","/surah/53.html":"/en/surah/53.html","/surah/54.html":"/en/surah/54.html","/surah/55.html":"/en/surah/55.html","/surah/56.html":"/en/surah/56.html","/surah/57.html":"/en/surah/57.html","/surah/58.html":"/en/surah/58.html","/surah/59.html":"/en/surah/59.html","/surah/6.html":"/en/surah/6.html","/surah/60.html":"/en/surah/60.html","/surah/61.html":"/en/surah/61.html","/surah/62.html":"/en/surah/62.html","/surah/63.html":"/en/surah/63.html","/surah/64.html":"/en/surah/64.html","/surah/65.html":"/en/surah/65.html","/surah/66.html":"/en/surah/66.html","/surah/67.html":"/en/surah/67.html","/surah/68.html":"/en/surah/68.html","/surah/69.html":"/en/surah/69.html","/surah/7.html":"/en/surah/7.html","/surah/70.html":"/en/surah/70.html","/surah/71.html":"/en/surah/71.html","/surah/72.html":"/en/surah/72.html","/surah/73.html":"/en/surah/73.html","/surah/74.html":"/en/surah/74.html","/surah/75.html":"/en/surah/75.html","/surah/76.html":"/en/surah/76.html","/surah/77.html":"/en/surah/77.html","/surah/78.html":"/en/surah/78.html","/surah/79.html":"/en/surah/79.html","/surah/8.html":"/en/surah/8.html","/surah/80.html":"/en/surah/80.html","/surah/81.html":"/en/surah/81.html","/surah/82.html":"/en/surah/82.html","/surah/83.html":"/en/surah/83.html","/surah/84.html":"/en/surah/84.html","/surah/85.html":"/en/surah/85.html","/surah/86.html":"/en/surah/86.html","/surah/87.html":"/en/surah/87.html","/surah/88.html":"/en/surah/88.html","/surah/89.html":"/en/surah/89.html","/surah/9.html":"/en/surah/9.html","/surah/90.html":"/en/surah/90.html","/surah/91.html":"/en/surah/91.html","/surah/92.html":"/en/surah/92.html","/surah/93.html":"/en/surah/93.html","/surah/94.html":"/en/surah/94.html","/surah/95.html":"/en/surah/95.html","/surah/96.html":"/en/surah/96.html","/surah/97.html":"/en/surah/97.html","/surah/98.html":"/en/surah/98.html","/surah/99.html":"/en/surah/99.html","/tadabbur/":"/en/tadabbur/","/tafsir/":"/en/tafsir/","/tafsir/1.html":"/en/tafsir/1.html","/tafsir/10.html":"/en/tafsir/10.html","/tafsir/100.html":"/en/tafsir/100.html","/tafsir/101.html":"/en/tafsir/101.html","/tafsir/102.html":"/en/tafsir/102.html","/tafsir/103.html":"/en/tafsir/103.html","/tafsir/104.html":"/en/tafsir/104.html","/tafsir/105.html":"/en/tafsir/105.html","/tafsir/106.html":"/en/tafsir/106.html","/tafsir/107.html":"/en/tafsir/107.html","/tafsir/108.html":"/en/tafsir/108.html","/tafsir/109.html":"/en/tafsir/109.html","/tafsir/11.html":"/en/tafsir/11.html","/tafsir/110.html":"/en/tafsir/110.html","/tafsir/111.html":"/en/tafsir/111.html","/tafsir/112.html":"/en/tafsir/112.html","/tafsir/113.html":"/en/tafsir/113.html","/tafsir/114.html":"/en/tafsir/114.html","/tafsir/12.html":"/en/tafsir/12.html","/tafsir/13.html":"/en/tafsir/13.html","/tafsir/14.html":"/en/tafsir/14.html","/tafsir/15.html":"/en/tafsir/15.html","/tafsir/16.html":"/en/tafsir/16.html","/tafsir/17.html":"/en/tafsir/17.html","/tafsir/18.html":"/en/tafsir/18.html","/tafsir/19.html":"/en/tafsir/19.html","/tafsir/2.html":"/en/tafsir/2.html","/tafsir/20.html":"/en/tafsir/20.html","/tafsir/21.html":"/en/tafsir/21.html","/tafsir/22.html":"/en/tafsir/22.html","/tafsir/23.html":"/en/tafsir/23.html","/tafsir/24.html":"/en/tafsir/24.html","/tafsir/25.html":"/en/tafsir/25.html","/tafsir/26.html":"/en/tafsir/26.html","/tafsir/27.html":"/en/tafsir/27.html","/tafsir/28.html":"/en/tafsir/28.html","/tafsir/29.html":"/en/tafsir/29.html","/tafsir/3.html":"/en/tafsir/3.html","/tafsir/30.html":"/en/tafsir/30.html","/tafsir/31.html":"/en/tafsir/31.html","/tafsir/32.html":"/en/tafsir/32.html","/tafsir/33.html":"/en/tafsir/33.html","/tafsir/34.html":"/en/tafsir/34.html","/tafsir/35.html":"/en/tafsir/35.html","/tafsir/36.html":"/en/tafsir/36.html","/tafsir/37.html":"/en/tafsir/37.html","/tafsir/38.html":"/en/tafsir/38.html","/tafsir/39.html":"/en/tafsir/39.html","/tafsir/4.html":"/en/tafsir/4.html","/tafsir/40.html":"/en/tafsir/40.html","/tafsir/41.html":"/en/tafsir/41.html","/tafsir/42.html":"/en/tafsir/42.html","/tafsir/43.html":"/en/tafsir/43.html","/tafsir/44.html":"/en/tafsir/44.html","/tafsir/45.html":"/en/tafsir/45.html","/tafsir/46.html":"/en/tafsir/46.html","/tafsir/47.html":"/en/tafsir/47.html","/tafsir/48.html":"/en/tafsir/48.html","/tafsir/49.html":"/en/tafsir/49.html","/tafsir/5.html":"/en/tafsir/5.html","/tafsir/50.html":"/en/tafsir/50.html","/tafsir/51.html":"/en/tafsir/51.html","/tafsir/52.html":"/en/tafsir/52.html","/tafsir/53.html":"/en/tafsir/53.html","/tafsir/54.html":"/en/tafsir/54.html","/tafsir/55.html":"/en/tafsir/55.html","/tafsir/56.html":"/en/tafsir/56.html","/tafsir/57.html":"/en/tafsir/57.html","/tafsir/58.html":"/en/tafsir/58.html","/tafsir/59.html":"/en/tafsir/59.html","/tafsir/6.html":"/en/tafsir/6.html","/tafsir/60.html":"/en/tafsir/60.html","/tafsir/61.html":"/en/tafsir/61.html","/tafsir/62.html":"/en/tafsir/62.html","/tafsir/63.html":"/en/tafsir/63.html","/tafsir/64.html":"/en/tafsir/64.html","/tafsir/65.html":"/en/tafsir/65.html","/tafsir/66.html":"/en/tafsir/66.html","/tafsir/67.html":"/en/tafsir/67.html","/tafsir/68.html":"/en/tafsir/68.html","/tafsir/69.html":"/en/tafsir/69.html","/tafsir/7.html":"/en/tafsir/7.html","/tafsir/70.html":"/en/tafsir/70.html","/tafsir/71.html":"/en/tafsir/71.html","/tafsir/72.html":"/en/tafsir/72.html","/tafsir/73.html":"/en/tafsir/73.html","/tafsir/74.html":"/en/tafsir/74.html","/tafsir/75.html":"/en/tafsir/75.html","/tafsir/76.html":"/en/tafsir/76.html","/tafsir/77.html":"/en/tafsir/77.html","/tafsir/78.html":"/en/tafsir/78.html","/tafsir/79.html":"/en/tafsir/79.html","/tafsir/8.html":"/en/tafsir/8.html","/tafsir/80.html":"/en/tafsir/80.html","/tafsir/81.html":"/en/tafsir/81.html","/tafsir/82.html":"/en/tafsir/82.html","/tafsir/83.html":"/en/tafsir/83.html","/tafsir/84.html":"/en/tafsir/84.html","/tafsir/85.html":"/en/tafsir/85.html","/tafsir/86.html":"/en/tafsir/86.html","/tafsir/87.html":"/en/tafsir/87.html","/tafsir/88.html":"/en/tafsir/88.html","/tafsir/89.html":"/en/tafsir/89.html","/tafsir/9.html":"/en/tafsir/9.html","/tafsir/90.html":"/en/tafsir/90.html","/tafsir/91.html":"/en/tafsir/91.html","/tafsir/92.html":"/en/tafsir/92.html","/tafsir/93.html":"/en/tafsir/93.html","/tafsir/94.html":"/en/tafsir/94.html","/tafsir/95.html":"/en/tafsir/95.html","/tafsir/96.html":"/en/tafsir/96.html","/tafsir/97.html":"/en/tafsir/97.html","/tafsir/98.html":"/en/tafsir/98.html","/tafsir/99.html":"/en/tafsir/99.html","/tafsir/compare.html":"/en/tafsir/compare.html","/tafsir/sources.html":"/en/tafsir/sources.html","/tajweed/":"/en/tajweed/","/taqweem/":"/en/taqweem/","/tasbeeh/":"/en/tasbeeh/","/tasbih/":"/en/tasbih/","/terms/":"/en/terms/","/tools/":"/en/tools/","/ulama/":"/en/ulama/","/ulum/":"/en/ulum/","/usra-help/":"/en/usra-help/","/usra-masar/":"/en/usra-masar/","/usra-tools/":"/en/usra-tools/","/usra/":"/en/usra/","/usra/help/":"/en/usra-help/","/usra/m/masar-al-usra-al-mubtadia/":"/en/usra-masar/","/usra/tools/":"/en/usra-tools/","/wasaya/":"/en/wasaya/","/zakat/":"/en/zakat/"};
  var EN2AR = {};
  for (var k in AR2EN) { if (AR2EN.hasOwnProperty(k)) { EN2AR[AR2EN[k]] = k; } }
  /* صفحتان إنجليزيتان لقسم واحد: كلتاهما تعود إلى /irth/ */
  EN2AR['/en/mawarith/'] = '/irth/';

  function here() {
    var p = location.pathname.replace(/index\.html$/, '');
    if (p.charAt(p.length - 1) !== '/') p += '/';
    return p;
  }
  function isEnPath(p) { return p === '/en/' || p.indexOf('/en/') === 0; }

  /* مسار مقابل من الخريطة، ثم الأب درجة درجة (قسم القسم)، ثم رئيسية اللغة */
  function look(M, p) {
    var cands = [p];
    var q = p.replace(/\/$/, '');
    if (q && q !== p) cands.push(q);
    if (p.charAt(p.length - 1) !== '/') cands.push(p + '/');
    for (var i = 0; i < cands.length; i++) { if (M[cands[i]]) return M[cands[i]]; }
    var cur = p.replace(/\/$/, '/');
    for (var j = 0; j < 8; j++) {
      var par = cur.replace(/[^\/]+\/?$/, '');
      if (!par || par === cur) break;
      if (M[par]) return M[par];
      cur = par;
    }
    return null;
  }
  function arFor(p) {
    return look(EN2AR, p) || '/';
  }
  function enFor(p) {
    return look(AR2EN, p) || '/en/';
  }

  var CSS = '.jn-lang-sw{display:inline-flex;align-items:center;gap:2px;padding:3px;border-radius:999px;'
          + 'background:rgba(255,255,255,.10);border:1px solid rgba(255,255,255,.28);direction:ltr;'
          + 'font:700 13px/1 "Segoe UI",Tahoma,Arial,sans-serif;vertical-align:middle;white-space:nowrap}'
          + '.jn-lang-sw .jn-la{display:inline-block;padding:7px 12px;border-radius:999px;text-decoration:none;'
          + 'color:#FFF8E7;opacity:.78;cursor:pointer}'
          + '.jn-lang-sw .jn-la:hover{opacity:1}'
          + '.jn-lang-sw .jn-la.on{background:#E9C46F;color:#0b2035;opacity:1;cursor:default}'
          + '@media(max-width:520px){.jn-lang-sw .jn-la{padding:6px 9px;font-size:12px}}';

  function mount() {
    var bar = document.getElementById('jnBar');
    if (!bar || bar.querySelector('.jn-lang-sw')) return;
    if (!document.getElementById('jn-lang-css')) {
      var st = document.createElement('style'); st.id = 'jn-lang-css'; st.textContent = CSS;
      document.head.appendChild(st);
    }
    var p = here(), onEn = isEnPath(p);
    var wrap = document.createElement('span');
    wrap.className = 'jn-lang-sw';
    wrap.setAttribute('role', 'group');
    wrap.setAttribute('aria-label', 'Language / اللغة');

    var ar = document.createElement(onEn ? 'a' : 'span');
    ar.className = 'jn-la' + (onEn ? '' : ' on');
    ar.textContent = 'العربية';
    if (onEn) { ar.href = arFor(p); } else { ar.setAttribute('aria-current', 'true'); }

    var en = document.createElement(onEn ? 'span' : 'a');
    en.className = 'jn-la' + (onEn ? ' on' : '');
    en.textContent = 'English';
    if (onEn) { en.setAttribute('aria-current', 'true'); } else { en.href = enFor(p); }

    wrap.appendChild(ar);
    wrap.appendChild(en);
    wrap.addEventListener('click', function (e) {
      var t = e.target;
      if (t && t.tagName === 'A') {
        try { localStorage.setItem('jq_lang', onEn ? 'ar' : 'en'); } catch (err) {}
      }
    });
    var menu = document.getElementById('jnMenuBtn');
    if (menu && menu.parentNode === bar) bar.insertBefore(wrap, menu); else bar.appendChild(wrap);
  }

  /* ===== نظام الخطوط: الموديول كامل في js/jn-fonts.js — بيتحمّل هنا على كل صفحات جَنَّة =====
     (الرئيسية بتحمّله بسطر <script> في index.html لأنها ما بتحمّلش jn-bar.js) */
  (function () {
    if (document.querySelector('script[data-jn-fonts-js]')) return;
    var s = document.createElement('script');
    s.src = '/js/jn-fonts.js?v=20261229g';
    s.defer = true;
    s.setAttribute('data-jn-fonts-js', '1');
    (document.head || document.documentElement).appendChild(s);
  })();

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
  setTimeout(mount, 700);
  setTimeout(mount, 1800);
})();

/* ===== عدّاد تنزيل التطبيق — ٣٠ ديسمبر ٢٠٢٦ =====
   js/counter-hit.js (اللي كان بيسجّل التنزيلات) مش محمّل في أي صفحة، فالعدّاد
   وقف على ٥٧ ومابقاش بيزيد. ده بيسجّل ضغطة التحميل الحقيقية على أي صفحة فيها
   لينك APK — من غير أي عدّ زيارات، عشان رقم الزيارات ما يتغيّرش.
   - بيكتب على نفس المفتاح quran، فالرقم بيكمل من ٥٧ وما بيبدأش من الصفر.
   - تنزيلات بس: لينك .apk أو data-apk-download، مش كتب ولا ملفات ولا زيارات.
   - ضغطة واحدة = زيادة واحدة (حارس window.__jnApkCount).
   - الضغطة بتتحفظ في طابور على الجهاز، ولو الخدمة واقعة بتتبعت أول ما ترجع. */
(function () {
  if (window.__jnApkCount) return; window.__jnApkCount = 1;
  var SVC = 'https://sami-counters.samisaleh875.workers.dev/api/count';
  var SITE = 'quran';
  var QK = 'jn.apk.q';

  function vid() {
    try {
      var v = localStorage.getItem('jn_vid_v1');
      if (!v) { v = 'j' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10); localStorage.setItem('jn_vid_v1', v); }
      return v;
    } catch (e) { return ''; }
  }
  function readQ() { try { return Number(localStorage.getItem(QK)) || 0; } catch (e) { return 0; } }
  function writeQ(n) { try { localStorage.setItem(QK, String(n)); } catch (e) {} }

  var flushing = false, tries = 0;
  function flush() {
    var n = readQ();
    if (!n || flushing) return;
    flushing = true;
    var url = SVC + '?site=' + SITE + '&type=download&n=' + n + '&vid=' + encodeURIComponent(vid());
    fetch(url, { method: 'POST', mode: 'cors', cache: 'no-store' })
      .then(function (r) {
        if (!r.ok) throw new Error('bad');
        writeQ(Math.max(0, readQ() - n));   /* بنخصم بعد ما الإرسال ينجح، مش قبله */
        tries = 0; flushing = false;
      })
      .catch(function () {
        flushing = false;                   /* الطابور بيفضل زي ما هو */
        if (tries < 20) { tries++; setTimeout(flush, Math.min(60000, 5000 * tries)); }
      });
  }

  document.addEventListener('click', function (ev) {
    var a = ev.target && ev.target.closest ? ev.target.closest('a[href]') : null;
    if (!a) return;
    var h = a.getAttribute('href') || '';
    if (!(/\.apk(\?|$)/i.test(h) || a.hasAttribute('data-apk-download'))) return;
    writeQ(readQ() + 1);
    flush();
  }, true);

  window.addEventListener('online', flush);
  flush();                                  /* أي ضغطة قديمة ما اتبعتتش تتبعت دلوقتي */
})();
