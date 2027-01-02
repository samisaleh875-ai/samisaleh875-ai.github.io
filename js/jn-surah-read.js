/* ==========================================================================
   jn-surah-read.js — تفسير بنقرة واحدة وسماع الكلمة مع الصوت · جَنَّة القُرءَان
   --------------------------------------------------------------------------
   بيشتغل في صفحات السور /quran/<n>.html بس. بيضيف:
   ١) نقرة على أي آية = ورقة التفسير (الميسر) لنفس الآية فورًا.
   ٢) زرار «استمع» في الورقة = تلاوة الآية مع إضاءة الكلمة اللي بتتلى.
   نص المصحف ما بيتغيّرش: كل الإضافات عناصر جديدة، والكلمات بتتلفّ وقت التشغيل فقط.
   ========================================================================== */
(function () {
  'use strict';
  var m = location.pathname.match(/\/(?:quran|surah)\/(\d{1,3})\.html$/);
  if (!m) return;
  var S = parseInt(m[1], 10);
  if (!(S >= 1 && S <= 114)) return;

  var PS = [].slice.call(document.querySelectorAll('p.a[id^="a"]'));
  if (!PS.length) return;

  /* القرّاء: العجمي (المفضّل عند سامي) ثم الحصري والمنشاوي وعبد الباسط والمعيقلي.
     أحمد بن علي العجمي متشال من الموقع كله — سامي ما بيحبهوش. */
  /* القراء — كل مُعرّف متحقَّق على everyayah.com (طلب 206 على 002001.mp3) */
  var RECS = [
    ['Ahmed_Ibn_Ali_Al_Ajamy_128kbps', 'أحمد بن علي العجمي'],
    ['Husary_128kbps', 'محمود خليل الحصري'],
    ['Minshawy_Murattal_128kbps', 'محمد صديق المنشاوي'],
    ['Abdul_Basit_Murattal_192kbps', 'عبد الباسط عبد الصمد'],
    ['MaherAlMuaiqly128kbps', 'ماهر المعيقلي'],
    ['Abdurrahmaan_As-Sudais_192kbps', 'عبد الرحمن السديس'],
    ['Saood_ash-Shuraym_128kbps', 'سعود الشريم'],
    ['Ghamadi_40kbps', 'سعد الغامدي'],
    ['Yasser_Ad-Dussary_128kbps', 'ياسر الدوسري'],
    ['Muhammad_Ayyoub_128kbps', 'محمد أيوب'],
    ['Hudhaify_128kbps', 'علي الحذيفي'],
    ['Ali_Jaber_64kbps', 'علي جابر'],
    ['Fares_Abbad_64kbps', 'فارس عباد'],
    ['Abdullaah_3awwaad_Al-Juhaynee_128kbps', 'عبد الله الجهني'],
    ['Hani_Rifai_192kbps', 'هاني الرفاعي'],
    ['Muhsin_Al_Qasim_192kbps', 'محسن القاسم']
  ];
  var REC_KEY = 'jn_reciter';
  var rec = 'Husary_128kbps';   /* الافتراضي: عنده توقيتات كلمات (تظليل) */
  try {
    var r0 = localStorage.getItem(REC_KEY);
    /* أي قيمة قديمة مش في القائمة (زي Ahmed_Ibn_Ali_Al_Ajamy) بتتطنّش */
    if (r0) { for (var ri = 0; ri < RECS.length; ri++) { if (RECS[ri][0] === r0) { rec = r0; break; } } }
  } catch (e) {}

  /* التفاسير المتاحة في ورقة الآية */
  var EDS = [
    { k: 'muyassar', n: 'الميسر', book: 'الميسر في تفسير القرآن الكريم', who: 'مجمع الملك فهد لطباعة المصحف الشريف، بإذن مركز تفسير (QuranEnc)', dir: 'tafsir-data/v2/muyassar' },
    { k: 'saadi', n: 'السعدي', book: 'تيسير الكريم الرحمن', who: 'عبد الرحمن بن ناصر السعدي — ملك عام', dir: 'tafsir-data/v2/saadi' },
    { k: 'ibnkathir', n: 'ابن كثير', book: 'تفسير القرآن العظيم', who: 'ابن كثير — ملك عام · QUL', dir: 'tafsir-data/v2-grouped/ibnkathir' },
    { k: 'tabari', n: 'الطبري', book: 'جامع البيان', who: 'الطبري — ملك عام · QUL', dir: 'tafsir-data/v2-grouped/tabari' },
    { k: 'qurtubi', n: 'القرطبي', book: 'الجامع لأحكام القرآن', who: 'القرطبي — ملك عام · QUL', dir: 'tafsir-data/v2-grouped/qurtubi' },
    { k: 'jalalayn', n: 'الجلالين', book: 'تفسير الجلالين', who: 'المحلي والسيوطي — ملك عام · quranpedia.net', dir: 'tafsir-data/v2-grouped/jalalayn' }
  ];
  var ED_KEY = 'jn_taf_ed', ed = 'muyassar';
  try { var e0 = localStorage.getItem(ED_KEY); if (e0 && EDS.some(function (x) { return x.k === e0; })) ed = e0; } catch (e) {}
  function edMeta() { return EDS.filter(function (x) { return x.k === ed; })[0] || EDS[0]; }

  var D = '٠١٢٣٤٥٦٧٨٩';
  function ar(x) { return String(x).replace(/[0-9]/g, function (c) { return D[+c]; }); }
  function pad3(x) { return ('00' + x).slice(-3); }

  var suraName = (document.querySelector('h1.ptitle') || document.querySelector('h1') || {}).textContent || ('سورة ' + S);
  suraName = suraName.replace(/\s+/g, ' ').trim();

  var byN = {};
  PS.forEach(function (p) {
    var n = parseInt(p.id.slice(1), 10);
    if (n > 0) byN[n] = p;
  });

  /* ---------------- الورقة ---------------- */
  var back = document.createElement('div');
  back.className = 'jns-back'; back.hidden = true;
  var sheet = document.createElement('div');
  sheet.className = 'jns-sheet'; sheet.hidden = true;
  sheet.setAttribute('role', 'dialog');
  sheet.setAttribute('aria-modal', 'true');
  sheet.setAttribute('aria-labelledby', 'jnsTitle');
  sheet.setAttribute('dir', 'rtl');
  sheet.innerHTML =
    '<div class="jns-h"><b id="jnsTitle">التفسير</b>' +
    '<button class="jns-x" type="button" id="jnsX" aria-label="إغلاق">✕</button></div>' +
    '<div class="jns-body">' +
    '<div class="jns-q" id="jnsQ"></div>' +
    '<p class="jns-t" id="jnsT">…</p>' +
    '<p class="jns-src" id="jnsSrc">التفسير: «الميسر في تفسير القرآن الكريم» — مجمع الملك فهد لطباعة المصحف الشريف، بإذن مركز تفسير (QuranEnc).</p>' +
    '</div>' +
    '<div class="jns-f">' +
    '<button class="jns-b dark" type="button" id="jnsPlay">▶ استمع للآية</button>' +
    '<button class="jns-b" type="button" id="jnsPrev">السابقة</button>' +
    '<button class="jns-b" type="button" id="jnsNext">التالية</button>' +
    '<select id="jnsRec" aria-label="القارئ">' +
    RECS.map(function (r) { return '<option value="' + r[0] + '">' + r[1] + '</option>'; }).join('') +
    '</select>' +
    '<select id="jnsEd" aria-label="التفسير">' +
    EDS.map(function (x) { return '<option value="' + x.k + '">' + x.n + '</option>'; }).join('') +
    '</select></div>' +
    '<div class="jns-f jns-f2">' +
    '<button class="jns-b" type="button" id="jnsCopy" title="انسخ الآية وتفسيرها">نسخ</button>' +
    '<button class="jns-b" type="button" id="jnsPrint" title="اطبع الآية وتفسيرها">طباعة</button>' +
    '<button class="jns-b gold" type="button" id="jnsImg" title="اعمل صورة للآية وشاركها">صورة</button>' +
    '<button class="jns-b" type="button" id="jnsSave" title="احفظ الآية في المفضلة">حفظ</button>' +
    '<a class="jns-b" id="jnsTasmee" href="#" title="سمّع الآية بصوتك">تسميع</a>' +
    '<span class="jns-note" id="jnsNote" role="status" aria-live="polite"></span></div>' +
    '<div class="jns-f jns-f3">' +
    '<label class="jns-l">التكرار <select id="jnsRep" aria-label="تكرار الآية">' +
      '<option value="1">مرة</option><option value="2">٢</option><option value="3">٣</option><option value="5">٥</option><option value="0">بلا حد</option></select></label>' +
    '<label class="jns-l">السرعة <select id="jnsRate" aria-label="سرعة التلاوة">' +
      '<option value="0.75">٠٫٧٥×</option><option value="1" selected>١×</option><option value="1.25">١٫٢٥×</option><option value="1.5">١٫٥×</option></select></label>' +
    '<label class="jns-l">مؤقت النوم <select id="jnsSleep" aria-label="مؤقت النوم">' +
      '<option value="0">مقفول</option><option value="5">٥ دقايق</option><option value="10">١٠ دقايق</option><option value="15">١٥ دقيقة</option><option value="30">٣٠ دقيقة</option></select></label>' +
    '</div>';
  /* صفحات السور عندها سكربت بيشيل أي عنصر مباشر في body غير معروف،
     فبنعلّق الورقة جوه main عشان ما تتشالش. */
  var host = document.querySelector('main') || document.body;
  host.appendChild(back);
  host.appendChild(sheet);
  /* أنماط صف النسخ/الطباعة/الصورة — من غير ما نلمس ملفات الـCSS المتفرّعة */
  if (!document.getElementById('jns-share-css')) {
    var st = document.createElement('style');
    st.id = 'jns-share-css';
    st.textContent = '.jns-f2{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:center;margin-top:8px}' +
      '.jns-f2 .jns-b{min-height:44px}' +
      '.jns-b.gold{background:#e3c07a;color:#0a1226;border-color:#e3c07a;font-weight:700}' +
      '.jns-note{font-size:13px;color:#e3c07a;min-height:1em}' +
      '.jns-f3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:10px;margin-bottom:56px}' +
      '.jns-f3 .jns-l{display:flex;flex-direction:column;gap:4px;font-size:12.5px;line-height:1.4;color:#174638 !important;font-weight:700}' +
      '.jns-f3 select{width:100%;min-height:40px;border-radius:10px;border:1px solid rgba(201,162,74,.45);background:#0b1a2b;color:#f3e8d0;padding:0 6px;font:inherit;font-size:13px}' +
      '@media print{.jns-back,.jns-sheet,.hdr,.nav,.jn-net,footer,.jns-hint{display:none!important}}';
    document.head.appendChild(st);
  }
  var qEl = sheet.querySelector('#jnsQ'), tEl = sheet.querySelector('#jnsT'),
      titleEl = sheet.querySelector('#jnsTitle'), recSel = sheet.querySelector('#jnsRec');
  recSel.value = rec;
  /* القراء اللي عندهم ملفات توقيتات كلمات في /data/wordtime/ (١١٤ سورة لكل واحد).
     التظليل بيشتغل معاهم بس — مش بنوعد بيه مع غيرهم. */
  var HAS_WT = { Husary_128kbps: 1, MaherAlMuaiqly128kbps: 1, Abdul_Basit_Murattal_192kbps: 1, Minshawy_Murattal_128kbps: 1 };
  function paintHint() {
    if (!hint) return;
    hint.textContent = HAS_WT[rec]
      ? 'اضغط على أي آية لتفسيرها، وزر «استمع» يقرأها مع إضاءة الكلمة التي تُتلى.'
      : 'اضغط على أي آية لتفسيرها، وزر «استمع» يقرأها. (تظليل الكلمات متاح مع: الحصري · المعيقلي · عبد الباسط · المنشاوي).';
  }
  recSel.addEventListener('change', function () { rec = this.value; try { localStorage.setItem(REC_KEY, rec); } catch (e) {} paintHint(); });

  /* ---------------- تكرار · سرعة · مؤقت نوم ---------------- */
  var repSel = sheet.querySelector('#jnsRep'), rateSel = sheet.querySelector('#jnsRate'),
      sleepSel = sheet.querySelector('#jnsSleep');
  try {
    var sv = JSON.parse(localStorage.getItem('jns.player') || '{}');
    if (sv.rate) { rate = sv.rate; if (rateSel) rateSel.value = String(sv.rate); }
    if (sv.rep !== undefined) { repN = sv.rep; repLeft = repN || 1; if (repSel) repSel.value = String(sv.rep); }
  } catch (e) {}
  function savePlayer() { try { localStorage.setItem('jns.player', JSON.stringify({ rate: rate, rep: repN })); } catch (e) {} }
  if (repSel) repSel.addEventListener('change', function () { repN = parseInt(this.value, 10) || 0; repLeft = repN || 1; savePlayer(); note(repN === 0 ? 'تكرار بلا حد' : 'تكرار ' + ar(repN)); });
  if (rateSel) rateSel.addEventListener('change', function () {
    rate = parseFloat(this.value) || 1; savePlayer();
    if (audio) { try { audio.playbackRate = rate; } catch (e) {} }
    note('السرعة ' + this.options[this.selectedIndex].textContent);
  });
  var sleepTimer = null;
  if (sleepSel) sleepSel.addEventListener('change', function () {
    var m = parseInt(this.value, 10) || 0;
    clearTimeout(sleepTimer); sleepT = m; sleepEnd = m ? Date.now() + m * 60000 : 0;
    if (!m) { note('مؤقت النوم مقفول'); return; }
    note('هيتوقف بعد ' + ar(m) + ' دقيقة');
    sleepTimer = setTimeout(function () { stop(); note('مؤقت النوم: وقف التشغيل'); }, m * 60000);
  });

  var hint = document.createElement('p');
  hint.className = 'jns-hint';
  paintHint();
  var h2 = document.querySelector('h2.sh2');
  var firstP = PS[0];
  if (h2 && h2.parentNode) h2.parentNode.insertBefore(hint, h2.nextSibling);
  else if (firstP && firstP.parentNode) firstP.parentNode.insertBefore(hint, firstP);

  /* ---------------- التفسير ---------------- */
  var tcache = {};
  function tafsirFor(a) {
    var k = ed + '|' + S;
    if (tcache[k]) return Promise.resolve(tcache[k]);
    var meta = edMeta();
    return fetch('/' + meta.dir + '/' + pad3(S) + '.json', { credentials: 'omit' })
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
      .then(function (j) { tcache[k] = j; return j; })
      .catch(function () { return null; });
  }
  function pickTaf(j, a) {
    if (!j) return '';
    var g = j.ayat || j.x || {};
    var v = g[String(a)];
    if (v === undefined) v = g[S + ':' + a];
    while (v && typeof v === 'string' && g[v] !== undefined) v = g[v];
    if (typeof v === 'string') return v;
    return v && v.text ? v.text : '';
  }
  function setSrc() {
    var m = edMeta(), el = sheet.querySelector('#jnsSrc');
    if (el) el.textContent = 'التفسير: «' + m.book + '» — ' + m.who + '.';
  }

  /* ---------------- الصوت ---------------- */
  var audio = null, hl = null, playing = false, cur = 0;
  var rate = 1, repN = 1, repLeft = 1, sleepT = 0, sleepEnd = 0;

  function stop() {
    playing = false;
    if (hl) { hl.stop(); hl = null; }
    if (audio) { try { audio.pause(); } catch (e) {} audio = null; }
  }

  function play(a) {
    stop();
    cur = a;
    var url = 'https://everyayah.com/data/' + rec + '/' + pad3(S) + pad3(a) + '.mp3';
    var au = new Audio(url);
    audio = au;
    playing = true;
    au.playbackRate = rate;
    au.onended = function () {
      if (!playing) return;
      if (repN === 0 || repLeft > 1) {           /* تكرار الآية نفسها */
        if (repN !== 0) repLeft--;
        try { au.currentTime = 0; } catch (e) {}
        au.playbackRate = rate;
        var p2 = au.play(); if (p2 && p2.catch) p2.catch(function () {});
        return;
      }
      repLeft = repN;
      var n = a + 1;
      if (byN[n]) { open(n, false); play(n); }
      else { playing = false; }
    };
    au.onerror = function () { playing = false; tEl.dataset.err = '1'; };
    au.play().catch(function () { playing = false; });
    hl = JNW.attach(au, qEl, rec, S, a);
  }

  /* ---------------- الفتح والإغلاق ---------------- */
  var cur = 0, curTxt = '', curTafsir = '';
  function open(a, announce) {
    var p = byN[a];
    if (!p) return;
    cur = a;
    titleEl.textContent = suraName + ' · الآية ' + ar(a);
    var txt = p.textContent.replace(/\s*[\u0660-\u0669]+\s*$/, '').trim();
    curTxt = txt; curTafsir = '';
    qEl.textContent = txt;
    var end = document.createElement('span');
    end.className = 'ayah-end';
    end.textContent = ' ۝' + ar(a);
    qEl.appendChild(end);
    tEl.className = 'jns-t load';
    tEl.textContent = 'جارٍ تحميل التفسير…';
    tafsirFor(a).then(function (j) {
      if (cur !== a) return;
      var t = pickTaf(j, a);
      curTafsir = t || '';
      tEl.className = 'jns-t';
      tEl.textContent = t || ('لا يوجد نص تفسير لهذه الآية في ' + edMeta().n + '.');
    });
    var ts = sheet.querySelector('#jnsTasmee');
    if (ts) ts.href = '/tasmee3/?s=' + S + '&a=' + a;
    paintSave();
    back.hidden = false; sheet.hidden = false;
    requestAnimationFrame(function () { back.classList.add('on'); sheet.classList.add('on'); });
    document.documentElement.style.overflow = 'hidden';
    try { history.replaceState(null, '', location.pathname + '#a' + a); } catch (e) {}
    if (announce !== false) sheet.querySelector('#jnsX').focus({ preventScroll: true });
  }

  function close() {
    stop();
    back.classList.remove('on'); sheet.classList.remove('on');
    document.documentElement.style.overflow = '';
    setTimeout(function () { back.hidden = true; sheet.hidden = true; }, 220);
    try { history.replaceState(null, '', location.pathname); } catch (e) {}
  }

  back.addEventListener('click', close);
  sheet.querySelector('#jnsX').addEventListener('click', close);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !sheet.hidden) close(); });
  var edSel = sheet.querySelector('#jnsEd');
  if (edSel) {
    edSel.value = ed;
    edSel.addEventListener('change', function () {
      ed = this.value;
      try { localStorage.setItem(ED_KEY, ed); } catch (e) {}
      setSrc();
      if (!sheet.hidden && cur) open(cur, false);
    });
  }
  setSrc();
  sheet.querySelector('#jnsPlay').addEventListener('click', function () { play(cur); });
  sheet.querySelector('#jnsPrev').addEventListener('click', function () { if (byN[cur - 1]) { stop(); open(cur - 1); } });
  sheet.querySelector('#jnsNext').addEventListener('click', function () { if (byN[cur + 1]) { stop(); open(cur + 1); } });

  /* ---------------- نسخ · طباعة · صورة ---------------- */
  var noteEl = sheet.querySelector('#jnsNote');
  var shareLoading = null;
  function withShare(fn) {
    if (window.JNShare) { fn(window.JNShare); return; }
    if (!shareLoading) {
      shareLoading = new Promise(function (res) {
        var s = document.createElement('script');
        s.src = '/js/jn-share.js'; s.async = true;
        s.onload = function () { res(true); };
        s.onerror = function () { res(false); };
        document.head.appendChild(s);
      });
    }
    shareLoading.then(function (ok) {
      if (window.JNShare) fn(window.JNShare);
      else note('تعذّر تحميل أدوات المشاركة — تأكد من الاتصال');
    });
  }
  function note(t) {
    if (!noteEl) return;
    noteEl.textContent = t;
    clearTimeout(note._t);
    note._t = setTimeout(function () { noteEl.textContent = ''; }, 2800);
  }
  function cite() { return suraName + ' · الآية ' + ar(cur) + ' — جَنَّةُ القُرءَانِ'; }

  sheet.querySelector('#jnsCopy').addEventListener('click', function () {
    withShare(function (SH) {
      var t = curTxt + (curTafsir ? '\n\nالتفسير (' + edMeta().n + '): ' + curTafsir : '') + '\n\n' + cite();
      Promise.resolve(SH.copy(t)).then(function (ok) {
        note(ok === false ? 'النسخ مش متاح — حدّد النص وانسخه' : 'اتنسخت الآية والتفسير');
      });
    });
  });
  sheet.querySelector('#jnsPrint').addEventListener('click', function () {
    withShare(function (SH) {
      var h = '<div class="jp-h">' + suraName + ' · الآية ' + ar(cur) + '</div>' +
        '<div class="jp-b" style="font-size:18pt;line-height:2.3;text-align:center">' + curTxt +
        ' <span class="ayah-end">۝' + ar(cur) + '</span></div>' +
        (curTafsir ? '<div class="jp-t"><b>التفسير (' + edMeta().n + '):</b> ' + curTafsir + '</div>' : '');
      SH.printHTML(h, suraName + ' · ' + ar(cur));
    });
  });
  sheet.querySelector('#jnsImg').addEventListener('click', function () {
    var b = this, old = b.textContent;
    b.disabled = true; b.textContent = 'جارٍ التحضير…';
    withShare(function (SH) {
      SH.ayahImage({ surah: suraName, ayah: cur, text: curTxt, tafsir: curTafsir })
        .then(function (blob) { return SH.saveOrShare(blob, 'jannat-ayah-' + S + '-' + cur + '.png', suraName + ' · ' + ar(cur)); })
        .then(function () { note('الصورة جاهزة — احفظها أو شاركها'); })
        .catch(function () { note('تعذّر إنشاء الصورة'); })
        .then(function () { b.disabled = false; b.textContent = old; });
    });
  });

  /* ---------------- حفظ في المفضلة ---------------- */
  /* نفس مخزن jn.favs اللي بيقرأه /favorites/ والـdashboard، بنفس الشكل
     {t:'ayah',s,a,nm,ts} — من غير ما نعتمد على تحميل jn-state في الصفحة. */
  var saveBtn = sheet.querySelector('#jnsSave');
  function favList() {
    try { var v = JSON.parse(localStorage.getItem('jn.favs') || '[]'); return Array.isArray(v) ? v : []; }
    catch (e) { return []; }
  }
  function favIndex(a) {
    var f = favList();
    for (var j = 0; j < f.length; j++) { if (f[j] && f[j].t === 'ayah' && f[j].s === S && f[j].a === a) return j; }
    return -1;
  }
  function paintSave() {
    if (!saveBtn) return;
    saveBtn.textContent = cur && favIndex(cur) >= 0 ? 'محفوظة ✓' : 'حفظ';
  }
  if (saveBtn) saveBtn.addEventListener('click', function () {
    if (!cur) return;
    var f = favList(), i = favIndex(cur);
    if (i >= 0) { f.splice(i, 1); note('اتشالت من المفضلة'); }
    else { f.unshift({ t: 'ayah', s: S, a: cur, nm: suraName, ts: Date.now() }); note('اتحفظت في المفضلة'); }
    try { localStorage.setItem('jn.favs', JSON.stringify(f.slice(0, 300))); }
    catch (e) { note('الحفظ مش متاح على الجهاز ده'); }
    paintSave();
  });

  PS.forEach(function (p) {
    p.addEventListener('click', function (e) {
      var t = e.target;
      if (t && t.tagName === 'B') return;           /* رقم الآية = المفضلة، مش التفسير */
      var a = parseInt(p.id.slice(1), 10);
      if (!a) return;
      open(a);
    });
  });

  /* رابط مشاركة مباشر: /quran/N.html#a12 يفتح تفسير الآية ١٢ */
  var h = location.hash.match(/^#a(\d+)$/);
  if (h) { var n0 = parseInt(h[1], 10); if (byN[n0]) setTimeout(function () { open(n0); }, 120); }

  window.JNS = { open: open, close: close, state: function () { return { surah: S, ayah: cur, playing: playing }; } };
})();
