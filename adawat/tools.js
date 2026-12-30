/* ==========================================================================
   أدوات جَنَّة القرءان — تعمل في المتصفح بلا خادم ولا حساب
   ملف واحد، بلا مكتبات. يُحمَّل بـ defer، ولا يرسل شيئًا إلى أي جهة.
   ========================================================================== */
(function (root) {
  "use strict";

  /* ---------- 1) التقويم الهجري: تحويل بين الهجري والميلادي ---------- */
  var H = {
    /* تحويل تاريخ ميلادي إلى رقم اليوم اليولياني */
    gToJDN: function (y, m, d) {
      var a = Math.floor((14 - m) / 12), y2 = y + 4800 - a, m2 = m + 12 * a - 3;
      return d + Math.floor((153 * m2 + 2) / 5) + 365 * y2 +
        Math.floor(y2 / 4) - Math.floor(y2 / 100) + Math.floor(y2 / 400) - 32045;
    },
    jdnToG: function (jdn) {
      var a = jdn + 32044, b = Math.floor((4 * a + 3) / 146097), c = a - Math.floor(146097 * b / 4);
      var d2 = Math.floor((4 * c + 3) / 1461), e = c - Math.floor(1461 * d2 / 4);
      var m2 = Math.floor((5 * e + 2) / 153);
      return {
        d: e - Math.floor((153 * m2 + 2) / 5) + 1,
        m: m2 + 3 - 12 * Math.floor(m2 / 10),
        y: 100 * b + d2 - 4800 + Math.floor(m2 / 10)
      };
    },
    /* التحويل إلى هجري بالحساب الفلكي التقويمي (قد يختلف يومًا عن الرؤية) */
    gToH: function (y, m, d) {
      var jdn = this.gToJDN(y, m, d);
      var l0 = jdn - 1948440 + 10632;
      var n = Math.floor((l0 - 1) / 10631);
      var l = l0 - 10631 * n + 354;
      var j = Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) +
              Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
      l = l - Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
          Math.floor(j / 16) * Math.floor((15238 * j) / 43) + 29;
      var mm = Math.floor((24 * l) / 709), dd = l - Math.floor((709 * mm) / 24);
      var yy = 30 * n + j - 30;
      return { y: yy, m: mm, d: dd };
    },
    hToJDN: function (y, m, d) {
      return Math.floor((11 * y + 3) / 30) + 354 * y + 30 * m -
        Math.floor((m - 1) / 2) + d + 1948440 - 386;
    },
    hToG: function (y, m, d) { return this.jdnToG(this.hToJDN(y, m, d)); },
    months: ["محرم", "صفر", "ربيع الأول", "ربيع الآخر", "جمادى الأولى", "جمادى الآخرة",
             "رجب", "شعبان", "رمضان", "شوال", "ذو القعدة", "ذو الحجة"],
    days: ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"],
    dayName: function (g) {
      var jdn = this.gToJDN(g.y, g.m, g.d);
      return this.days[(jdn + 1) % 7];
    },
    fmtH: function (h) { return h.d + " " + this.months[h.m - 1] + " " + h.y + " هـ"; },
    fmtG: function (g) {
      var mm = ("0" + g.m).slice(-2), dd = ("0" + g.d).slice(-2);
      return g.y + "-" + mm + "-" + dd;
    }
  };

  /* ---------- 2) حساب العمر بالتقويم الهجري ---------- */
  function hijriAge(birthG, todayG) {
    var b = H.gToH(birthG.y, birthG.m, birthG.d);
    var t = H.gToH(todayG.y, todayG.m, todayG.d);
    var y = t.y - b.y, m = t.m - b.m, d = t.d - b.d;
    if (d < 0) { m -= 1; d += 30; }
    if (m < 0) { y -= 1; m += 12; }
    var gY = todayG.y - birthG.y;
    var gM = todayG.m - birthG.m, gD = todayG.d - birthG.d;
    if (gD < 0) { gM -= 1; gD += 30; }
    if (gM < 0) { gY -= 1; gM += 12; }
    return { hijri: { y: y, m: m, d: d }, greg: { y: gY, m: gM, d: gD },
             birthHijri: b, todayHijri: t, totalDays: H.gToJDN(todayG.y, todayG.m, todayG.d) - H.gToJDN(birthG.y, birthG.m, birthG.d) };
  }

  root.JTH = H;
  root.JT_hijriAge = hijriAge;

  /* ---------- 3) حاسبة الزكاة ---------- */
  function zakat(inp) {
    var gp = +inp.goldPrice || 0, sp = +inp.silverPrice || 0;
    var cash = +inp.cash || 0, goldG = +inp.goldG || 0, silverG = +inp.silverG || 0;
    var business = +inp.business || 0, debts = +inp.debts || 0;
    var goldValue = goldG * gp, silverValue = silverG * sp;
    var net = cash + goldValue + silverValue + business - debts;
    var nisabGold = 85 * gp, nisabSilver = 595 * sp, nisab = 0, basis = "—";
    if (nisabGold > 0 && nisabSilver > 0) {
      nisab = Math.min(nisabGold, nisabSilver);
      basis = (nisab === nisabSilver) ? "قيمة ٥٩٥ جرامًا من الفضة (وهو الأحوط للفقراء)" : "قيمة ٨٥ جرامًا من الذهب";
    } else if (nisabGold > 0) { nisab = nisabGold; basis = "قيمة ٨٥ جرامًا من الذهب"; }
    else if (nisabSilver > 0) { nisab = nisabSilver; basis = "قيمة ٥٩٥ جرامًا من الفضة"; }
    var reached = nisab > 0 && net >= nisab;
    var due = reached ? net * 0.025 : 0;
    return { net: net, nisab: nisab, basis: basis, reached: reached, due: due,
             goldValue: goldValue, silverValue: silverValue,
             goldNisab: nisabGold, silverNisab: nisabSilver };
  }

  /* ---------- 4) حاسبة الميراث (نطاق محدود ومعلن) ---------- */
  /* تدعم: الزوج/الزوجات، الأب، الأم، الجد، الجدة، الأبناء، البنات، الإخوة والأخوات الأشقاء.
     ولا تدعم: أولاد الابن، الإخوة لأب أو لأم، الأعمام، ذوي الأرحام، ولا مسائل الجد مع الإخوة.
     الحساب على قواعد الجمهور مع ترجيح مذهب الحنابلة في الجد، والنتيجة استرشادية. */
  function mirath(inp) {
    var M = +inp.estate || 0;
    var husband = +inp.husband || 0, wives = +inp.wives || 0;
    var ab = !!inp.ab, um = !!inp.um, jadd = !!inp.jadd, jadda = !!inp.jadda;
    var sons = +inp.sons || 0, daus = +inp.daughters || 0;
    var bros = +inp.brothers || 0, sis = +inp.sisters || 0;

    var warns = [], res = [];
    if (husband && wives) { warns.push("لا يجتمع زوج وزوجة في مسألة واحدة."); return { error: warns[0] }; }
    if (ab && jadd) { jadd = false; warns.push("الجد لا يرث مع وجود الأب، فحُجب."); }
    if (um && jadda) { jadda = false; warns.push("الجدة لا ترث مع وجود الأم، فحُجبت."); }
    var hasDesc = (sons + daus) > 0;
    var sibCount = bros + sis;
    var hasFatherOrGrand = ab || jadd;
    if (hasFatherOrGrand) {
      if (bros || sis) warns.push("الإخوة لا يرثون مع وجود الأب أو الجد، فحُجبوا.");
      bros = 0; sis = 0;
    }
    if (hasDesc) {
      if (bros || sis) warns.push("الإخوة لا يرثون مع وجود الفرع الوارث (ابن أو بنت)، فحُجبوا.");
      bros = 0; sis = 0;
    }
    if (sibCount && hasDesc) sibCount = 0;

    var fixed = [];  /* {name, frac} */
    var resid = null; /* asabah holders */

    /* الزوجية */
    if (husband) fixed.push({ name: "الزوج", frac: hasDesc ? 1/4 : 1/2 });
    if (wives) fixed.push({ name: wives > 1 ? ("الزوجات (" + wives + ")") : "الزوجة", frac: hasDesc ? 1/8 : 1/4 });

    /* الأم */
    var umFrac = 0;
    if (um) {
      var spouseOnly = (husband || wives) && ab && !hasDesc && !sibCount;
      if (spouseOnly) {
        var spShare = husband ? 1/2 : 1/4;
        umFrac = (1 - spShare) / 3;   /* العمريتان: ثلث الباقي */
      } else if (hasDesc || sibCount >= 2) { umFrac = 1/6; }
      else { umFrac = 1/3; }
      fixed.push({ name: "الأم", frac: umFrac });
    }

    /* الأب أو الجد */
    var fatherName = ab ? "الأب" : (jadd ? "الجد" : null);
    var fatherFixed = 0;
    if (fatherName) {
      if (hasDesc) { fatherFixed = 1/6; fixed.push({ name: fatherName, frac: 1/6 }); }
      else resid = { name: fatherName, kind: "father" };
    }

    /* الجدة */
    if (jadda) fixed.push({ name: "الجدة", frac: 1/6 });

    /* الأولاد */
    var dausFrac = 0;
    if (sons > 0) {
      resid = { name: "الأبناء", kind: "children", sons: sons, daus: daus };
    } else if (daus > 0) {
      dausFrac = (daus === 1) ? 1/2 : 2/3;
      fixed.push({ name: daus === 1 ? "البنت" : ("البنات (" + daus + ")"), frac: dausFrac });
    }

    /* الإخوة الأشقاء */
    var sisFrac = 0;
    if (bros > 0) {
      if (resid && resid.kind === "father") { /* الأب يحجب الإخوة */ }
      else resid = { name: "الإخوة الأشقاء", kind: "siblings", bros: bros, sis: sis };
    } else if (sis > 0) {
      if (hasDesc && daus > 0) {
        /* الأخوات مع البنات عصبة */
        resid = { name: "الأخوات مع البنات", kind: "sistersWithDaughters", sis: sis };
      } else {
        sisFrac = (sis === 1) ? 1/2 : 2/3;
        fixed.push({ name: sis === 1 ? "الأخت الشقيقة" : ("الأخوات الشقيقات (" + sis + ")"), frac: sisFrac });
      }
    }

    /* الجمع والعول */
    var sum = fixed.reduce(function (a, x) { return a + x.frac; }, 0);
    var awl = false;
    if (sum > 1 + 1e-9) { awl = true; fixed.forEach(function (x) { x.frac = x.frac / sum; }); sum = 1; }
    var remainder = Math.max(0, 1 - sum);

    /* صاحب الباقي */
    if (resid && remainder > 1e-9) {
      if (resid.kind === "father") {
        res.push({ name: resid.name, frac: remainder, note: "عصبة" });
      } else if (resid.kind === "children") {
        var shares = resid.sons * 2 + resid.daus;
        var per = remainder / shares;
        if (resid.sons) res.push({ name: "الأبناء (" + resid.sons + ")", frac: per * 2 * resid.sons, note: "للذكر مثل حظ الأنثيين" });
        if (resid.daus) res.push({ name: "البنات (" + resid.daus + ")", frac: per * resid.daus, note: "للذكر مثل حظ الأنثيين" });
        remainder = 0;
      } else if (resid.kind === "siblings") {
        var s2 = resid.bros * 2 + resid.sis;
        var p2 = remainder / s2;
        if (resid.bros) res.push({ name: "الإخوة الأشقاء (" + resid.bros + ")", frac: p2 * 2 * resid.bros, note: "عصبة" });
        if (resid.sis) res.push({ name: "الأخوات الشقيقات (" + resid.sis + ")", frac: p2 * resid.sis, note: "عصبة مع الإخوة" });
        remainder = 0;
      } else if (resid.kind === "sistersWithDaughters") {
        res.push({ name: "الأخوات الشقيقات (" + resid.sis + ")", frac: remainder, note: "عصبة مع البنات" });
        remainder = 0;
      }
    } else if (resid && remainder <= 1e-9) {
      warns.push("لم يبقَ للأخوة أو للأب شيء بعد الفروض، فقد استغرقت الفروض التركة (مسألة عولية).");
    }

    /* الردّ إذا لم يوجد عصبة */
    if (remainder > 1e-9 && !resid && fixed.length) {
      var eligible = fixed.filter(function (x) { return x.name !== "الزوج" && x.name !== "الزوجة" && x.name.indexOf("الزوجات") !== 0; });
      var base = eligible.reduce(function (a, x) { return a + x.frac; }, 0);
      if (base > 0) {
        eligible.forEach(function (x) { x.frac += remainder * (x.frac / base); });
        warns.push("لا يوجد عصبة، فرُدّ الباقي على أصحاب الفروض ما عدا الزوج أو الزوجة.");
        remainder = 0;
      }
    }
    if (remainder > 1e-9) warns.push("بقي جزء من التركة لا يستحقه أحد من المذكورين في هذه الحاسبة، فراجع عالِمًا.");

    fixed.forEach(function (x) { res.push({ name: x.name, frac: x.frac, note: awl ? "فرض مع العول" : "فرض" }); });
    res.sort(function (a, b) { return b.frac - a.frac; });
    var out = res.map(function (x) {
      return { name: x.name, frac: x.frac, amount: M * x.frac, note: x.note };
    });
    return { shares: out, awl: awl, warnings: warns, total: out.reduce(function (a, x) { return a + x.frac; }, 0) };
  }

  /* ---------- 5) مسافة السفر (للسؤال عن القصر) ---------- */
  function distanceKm(lat1, lon1, lat2, lon2) {
    var R = 6371.0088, toR = Math.PI / 180;
    var dLat = (lat2 - lat1) * toR, dLon = (lon2 - lon1) * toR;
    var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * toR) * Math.cos(lat2 * toR) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
  }

  root.JT_zakat = zakat;
  root.JT_mirath = mirath;
  root.JT_distanceKm = distanceKm;

  /* ---------- 6) البحث في القرآن والحديث (من ملفات الموقع نفسها) ---------- */
  var SURAH = ["الفاتحة","البقرة","آل عمران","النساء","المائدة","الأنعام","الأعراف","الأنفال","التوبة","يونس",
  "هود","يوسف","الرعد","إبراهيم","الحجر","النحل","الإسراء","الكهف","مريم","طه","الأنبياء","الحج","المؤمنون",
  "النور","الفرقان","الشعراء","النمل","القصص","العنكبوت","الروم","لقمان","السجدة","الأحزاب","سبأ","فاطر","يس",
  "الصافات","ص","الزمر","غافر","فصلت","الشورى","الزخرف","الدخان","الجاثية","الأحقاف","محمد","الفتح","الحجرات",
  "ق","الذاريات","الطور","النجم","القمر","الرحمن","الواقعة","الحديد","المجادلة","الحشر","الممتحنة","الصف",
  "الجمعة","المنافقون","التغابن","الطلاق","التحريم","الملك","القلم","الحاقة","المعارج","نوح","الجن","المزمل",
  "المدثر","القيامة","الإنسان","المرسلات","النبأ","النازعات","عبس","التكوير","الانفطار","المطففين","الانشقاق",
  "البروج","الطارق","الأعلى","الغاشية","الفجر","البلد","الشمس","الليل","الضحى","الشرح","التين","العلق","القدر",
  "البينة","الزلزلة","العاديات","القارعة","التكاثر","العصر","الهمزة","الفيل","قريش","الماعون","الكوثر","الكافرون",
  "النصر","المسد","الإخلاص","الفلق","الناس"];

  function norm(s) {
    if (!s) return "";
    s = s.replace(/[\u064B-\u0652\u0670\u0640\u06D6-\u06ED\u0610-\u061A]/g, "");
    s = s.replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/ؤ/g, "و").replace(/ئ/g, "ي");
    s = s.replace(/[^\u0621-\u064A0-9a-zA-Z\s]/g, " ");
    return s.replace(/\s+/g, " ").trim();
  }

  var cacheQ = null, cacheH = null, loading = {};

  function loadQuran() {
    if (cacheQ) return Promise.resolve(cacheQ);
    if (loading.q) return loading.q;
    loading.q = fetch("/app/data/quran.json").then(function (r) { return r.json(); })
      .then(function (d) { cacheQ = d; return d; });
    return loading.q;
  }
  function loadHadith() {
    if (cacheH) return Promise.resolve(cacheH);
    if (loading.h) return loading.h;
    loading.h = fetch("/app/data/hadith.json").then(function (r) { return r.json(); })
      .then(function (d) { cacheH = d; return d; });
    return loading.h;
  }

  function searchQuran(q, limit) {
    limit = limit || 60;
    var words = norm(q).split(" ").filter(Boolean);
    if (!words.length) return Promise.resolve([]);
    return loadQuran().then(function (arr) {
      var out = [];
      for (var i = 0; i < arr.length && out.length < limit; i++) {
        var s = arr[i][0], a = arr[i][1], txt = arr[i][2], nt = norm(txt);
        var ok = true;
        for (var w = 0; w < words.length; w++) { if (nt.indexOf(words[w]) < 0) { ok = false; break; } }
        if (ok) out.push({ surah: s, ayah: a, text: txt });
      }
      return out;
    });
  }

  function searchHadith(q, limit) {
    limit = limit || 40;
    var words = norm(q).split(" ").filter(Boolean);
    if (!words.length) return Promise.resolve([]);
    return loadHadith().then(function (arr) {
      var out = [];
      for (var i = 0; i < arr.length && out.length < limit; i++) {
        var it = arr[i], nt = norm(it.t);
        var ok = true;
        for (var w = 0; w < words.length; w++) { if (nt.indexOf(words[w]) < 0) { ok = false; break; } }
        if (ok) out.push(it);
      }
      return out;
    });
  }

  function snippet(text, q, len) {
    len = len || 260;
    var k = text.indexOf("صلى الله عليه وسلم");
    if (k > 0 && k < text.length - 40) text = text.slice(k + "صلى الله عليه وسلم".length);
    var plain = text.replace(/^[\s"\u060C.:\-]+/, "").replace(/\s+/g, " ").trim();
    var n = norm(plain), w = norm(q).split(" ")[0] || "";
    var idx = n.indexOf(w);
    if (idx < 0) return plain.slice(0, len) + (plain.length > len ? "…" : "");
    var start = Math.max(0, idx - 90);
    var piece = plain.slice(start, start + len);
    return (start > 0 ? "…" : "") + piece + (plain.length > start + len ? "…" : "");
  }

  root.JT_searchQuran = searchQuran;
  root.JT_searchHadith = searchHadith;
  root.JT_norm = norm;
  root.JT_SURAH = SURAH;
  root.JT_snippet = snippet;

  /* ---------- 7) ربط الواجهة ---------- */
  function $(id) { return document.getElementById(id); }
  function num(id) { var e = $(id); return e ? parseFloat(e.value.replace(/[٠-٩]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩".indexOf(d); })) || 0 : 0; }
  function fmt(n) {
    if (!isFinite(n)) return "—";
    var s = (Math.round(n * 100) / 100).toLocaleString("en-US");
    return s.replace(/[0-9]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[+d]; });
  }
  var GMON = ["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
  function fmtGAr(g) { return arNum(g.d) + " " + GMON[g.m - 1] + " " + arNum(g.y) + " م"; }
  function arNum(n) { return String(n).replace(/[0-9]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[+d]; }); }

  function init() {
    if (!document.body) return;

    /* محوّل التاريخ */
    var btnC = $("jt-conv-btn");
    if (btnC) btnC.addEventListener("click", function () {
      var dir = $("jt-conv-dir").value, out = $("jt-conv-out");
      var y = num("jt-conv-y"), m = num("jt-conv-m"), d = num("jt-conv-d");
      if (!y || !m || !d) { out.textContent = "أدخل التاريخ كاملًا."; return; }
      var g, h;
      if (dir === "g2h") {
        g = { y: y, m: m, d: d };
        h = H.gToH(y, m, d);
        out.innerHTML = "<b>" + H.fmtH(h) + "</b><br>الموافق " + fmtGAr(g) + " · " + H.dayName(g);
      } else {
        h = { y: y, m: m, d: d };
        g = H.hToG(y, m, d);
        out.innerHTML = "<b>" + fmtGAr(g) + "</b><br>الموافق " + H.fmtH(h) + " · " + H.dayName(g);
      }
    });

    /* العمر الهجري */
    var btnA = $("jt-age-btn");
    if (btnA) btnA.addEventListener("click", function () {
      var v = $("jt-age-date").value, out = $("jt-age-out");
      if (!v) { out.textContent = "اختر تاريخ الميلاد."; return; }
      var p = v.split("-");
      var b = { y: +p[0], m: +p[1], d: +p[2] };
      var t = new Date();
      var today = { y: t.getFullYear(), m: t.getMonth() + 1, d: t.getDate() };
      var r = hijriAge(b, today);
      out.innerHTML = "<b>عمرك بالهجري: " + arNum(r.hijri.y) + " سنة و" + arNum(r.hijri.m) + " شهرًا و" + arNum(r.hijri.d) + " يومًا</b><br>" +
        "وبالميلادي: " + arNum(r.greg.y) + " سنة و" + arNum(r.greg.m) + " شهرًا و" + arNum(r.greg.d) + " يومًا<br>" +
        "تاريخ ميلادك بالهجري: " + H.fmtH(r.birthHijri) + "<br>" +
        "عدد أيام عمرك: " + arNum(r.totalDays) + " يومًا";
    });

    /* الزكاة */
    var btnZ = $("jt-zak-btn");
    if (btnZ) btnZ.addEventListener("click", function () {
      var r = zakat({ cash: num("jt-z-cash"), goldG: num("jt-z-gold"), silverG: num("jt-z-silver"),
        business: num("jt-z-biz"), debts: num("jt-z-debt"), goldPrice: num("jt-z-gp"), silverPrice: num("jt-z-sp") });
      var out = $("jt-zak-out");
      var html = "<b>صافي المال الزكوي: " + fmt(r.net) + "</b><br>";
      html += "النصاب: " + (r.nisab ? fmt(r.nisab) + " (" + r.basis + ")" : "أدخل سعر الذهب أو الفضة لحساب النصاب") + "<br>";
      html += r.reached ? "<b>بلغ مالك النصاب، والزكاة الواجبة: " + fmt(r.due) + "</b> (٢٫٥٪)"
                        : "لم يبلغ مالك النصاب، فلا زكاة فيه حتى يبلغ ويحول عليه الحول.";
      if (r.nisab) html += "<br><small>نصاب الذهب: " + fmt(r.goldNisab) + " · نصاب الفضة: " + fmt(r.silverNisab) + "</small>";
      out.innerHTML = html;
    });

    /* الميراث */
    var btnM = $("jt-mir-btn");
    if (btnM) btnM.addEventListener("click", function () {
      var inp = { estate: num("jt-m-estate"), husband: $("jt-m-husband").checked ? 1 : 0,
        wives: num("jt-m-wives"), ab: $("jt-m-ab").checked, um: $("jt-m-um").checked,
        jadd: $("jt-m-jadd").checked, jadda: $("jt-m-jadda").checked,
        sons: num("jt-m-sons"), daughters: num("jt-m-daughters"),
        brothers: num("jt-m-brothers"), sisters: num("jt-m-sisters") };
      var out = $("jt-mir-out");
      if (!inp.estate) { out.textContent = "أدخل قيمة التركة بعد سداد الديون وتنفيذ الوصية."; return; }
      var r = mirath(inp);
      if (r.error) { out.textContent = r.error; return; }
      var rows = r.shares.map(function (s) {
        return "<tr><td>" + s.name + "</td><td>" + (Math.round(s.frac * 10000) / 100) + "٪</td><td>" +
          fmt(s.amount) + "</td><td>" + s.note + "</td></tr>";
      }).join("");
      var html = '<div style="overflow-x:auto"><table class="jt-tbl"><thead><tr><th>الوارث</th><th>النصيب</th><th>المقدار</th><th>صفة النصيب</th></tr></thead><tbody>' + rows + "</tbody></table></div>";
      if (r.awl) html += '<p class="jt-warn">المسألة عولية: زادت الفروض على التركة، فقُسمت بالنسب (العول).</p>';
      if (r.warnings.length) html += '<p class="jt-warn">' + r.warnings.join(" ") + "</p>";
      out.innerHTML = html;
    });

    /* المسافة */
    var btnD = $("jt-dist-btn");
    if (btnD) btnD.addEventListener("click", function () {
      var a = distanceKm(num("jt-d-lat1"), num("jt-d-lon1"), num("jt-d-lat2"), num("jt-d-lon2"));
      var out = $("jt-dist-out");
      if (!isFinite(a) || a === 0) { out.textContent = "أدخل الإحداثيات الأربعة."; return; }
      out.innerHTML = "<b>المسافة على سطح الأرض: " + fmt(a) + " كم</b> (خط مستقيم).<br>" +
        "<small>المسافة الفعلية بالطريق أطول من ذلك. وحدّ القصر مسألة خلافية بين الفقهاء، فاسأل عالمًا في بلدك قبل العمل.</small>";
    });

    /* بحث القرآن */
    var btnQ = $("jt-q-btn");
    if (btnQ) btnQ.addEventListener("click", function () {
      var q = $("jt-q-in").value, out = $("jt-q-out");
      if (!q.trim()) return;
      out.textContent = "جارٍ البحث في المصحف…";
      searchQuran(q).then(function (list) {
        if (!list.length) { out.textContent = "لا نتيجة بهذه الكلمات. جرّب كلمة واحدة أو جذرًا أقصر."; return; }
        out.innerHTML = list.map(function (x) {
          return '<div class="jt-res"><span class="jt-ayah">' + x.text + "</span>" +
            '<a href="/quran/' + x.surah + '.html">سورة ' + SURAH[x.surah - 1] + ": " + arNum(x.ayah) + "</a></div>";
        }).join("") + '<p class="jt-more">النتائج الأولى فقط (' + arNum(list.length) + "). ضيّق البحث بكلمة أخرى.</p>";
      }).catch(function () { out.textContent = "تعذّر تحميل نص المصحف. تحقّق من الاتصال ثم أعد المحاولة."; });
    });

    /* بحث الحديث */
    var btnHd = $("jt-h-btn");
    if (btnHd) btnHd.addEventListener("click", function () {
      var q = $("jt-h-in").value, out = $("jt-h-out");
      if (!q.trim()) return;
      out.textContent = "جارٍ البحث في الأحاديث…";
      searchHadith(q).then(function (list) {
        if (!list.length) { out.textContent = "لا نتيجة في مجموعة الأحاديث المختارة في الموقع. جرّب كلمة أخرى."; return; }
        out.innerHTML = list.map(function (x) {
          return '<div class="jt-res"><span class="jt-matn">' + snippet(x.t, q) + "</span>" +
            '<a href="' + (x.u || "#") + '" target="_blank" rel="noopener">' + x.b + "، رقم " + x.n +
            (x.ch ? " — " + x.ch : "") + "</a></div>";
        }).join("") + '<p class="jt-more">البحث في مجموعة الأحاديث المحفوظة في الموقع (' + arNum(1033) + " حديثًا). وللتفصيل في التخريج يُراجع المصدر.</p>";
      }).catch(function () { out.textContent = "تعذّر تحميل ملف الأحاديث. تحقّق من الاتصال ثم أعد المحاولة."; });
    });
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
  }
})(typeof window !== "undefined" ? window : globalThis);
