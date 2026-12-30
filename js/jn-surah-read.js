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

  var RECS = [
    ['Husary_128kbps', 'محمود خليل الحصري'],
    ['Minshawy_Murattal_128kbps', 'محمد صديق المنشاوي'],
    ['Abdul_Basit_Murattal_192kbps', 'عبد الباسط عبد الصمد'],
    ['MaherAlMuaiqly128kbps', 'ماهر المعيقلي'],
    ['Alafasy_128kbps', 'مشاري العفاسي']
  ];
  var REC_KEY = 'jn_reciter';
  var rec = 'Husary_128kbps';
  try { var r0 = localStorage.getItem(REC_KEY); if (r0) rec = r0; } catch (e) {}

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
    '<p class="jns-src">التفسير: «الميسر في تفسير القرآن الكريم» — مجمع الملك فهد لطباعة المصحف الشريف، بإذن مركز تفسير (QuranEnc).</p>' +
    '</div>' +
    '<div class="jns-f">' +
    '<button class="jns-b dark" type="button" id="jnsPlay">▶ استمع للآية</button>' +
    '<button class="jns-b" type="button" id="jnsPrev">السابقة</button>' +
    '<button class="jns-b" type="button" id="jnsNext">التالية</button>' +
    '<select id="jnsRec" aria-label="القارئ">' +
    RECS.map(function (r) { return '<option value="' + r[0] + '">' + r[1] + '</option>'; }).join('') +
    '</select></div>';
  /* صفحات السور عندها سكربت بيشيل أي عنصر مباشر في body غير معروف،
     فبنعلّق الورقة جوه main عشان ما تتشالش. */
  var host = document.querySelector('main') || document.body;
  host.appendChild(back);
  host.appendChild(sheet);
  var qEl = sheet.querySelector('#jnsQ'), tEl = sheet.querySelector('#jnsT'),
      titleEl = sheet.querySelector('#jnsTitle'), recSel = sheet.querySelector('#jnsRec');
  recSel.value = rec;
  recSel.addEventListener('change', function () { rec = this.value; try { localStorage.setItem(REC_KEY, rec); } catch (e) {} });

  var hint = document.createElement('p');
  hint.className = 'jns-hint';
  hint.textContent = 'اضغط على أي آية لتفسيرها، وزر «استمع» يقرأها مع إضاءة الكلمة التي تُتلى.';
  var h2 = document.querySelector('h2.sh2');
  var firstP = PS[0];
  if (h2 && h2.parentNode) h2.parentNode.insertBefore(hint, h2.nextSibling);
  else if (firstP && firstP.parentNode) firstP.parentNode.insertBefore(hint, firstP);

  /* ---------------- التفسير ---------------- */
  var tcache = {};
  function tafsirFor(a) {
    var from = 1 + 20 * Math.floor((a - 1) / 20);
    var k = from;
    if (tcache[k]) return Promise.resolve(tcache[k]);
    return fetch('/tafsir-data/m/' + S + '-' + from + '.json', { credentials: 'omit' })
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
      .then(function (j) { tcache[k] = j; return j; })
      .catch(function () { return null; });
  }

  /* ---------------- الصوت ---------------- */
  var audio = null, hl = null, playing = false, cur = 0;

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
    au.onended = function () {
      if (!playing) return;
      var n = a + 1;
      if (byN[n]) { open(n, false); play(n); }
      else { playing = false; }
    };
    au.onerror = function () { playing = false; tEl.dataset.err = '1'; };
    au.play().catch(function () { playing = false; });
    hl = JNW.attach(au, qEl, rec, S, a);
  }

  /* ---------------- الفتح والإغلاق ---------------- */
  function open(a, announce) {
    var p = byN[a];
    if (!p) return;
    cur = a;
    titleEl.textContent = suraName + ' · الآية ' + ar(a);
    var txt = p.textContent.replace(/\s*[\u0660-\u0669]+\s*$/, '').trim();
    qEl.textContent = txt;
    var end = document.createElement('span');
    end.className = 'ayah-end';
    end.textContent = ' ۝' + ar(a);
    qEl.appendChild(end);
    tEl.className = 'jns-t load';
    tEl.textContent = 'جارٍ تحميل التفسير…';
    tafsirFor(a).then(function (j) {
      if (cur !== a) return;
      var t = j && j.x ? j.x[String(a)] : '';
      tEl.className = 'jns-t';
      tEl.textContent = t || 'لا يوجد نص تفسير لهذه الآية في ملف الميسر.';
    });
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
  sheet.querySelector('#jnsPlay').addEventListener('click', function () { play(cur); });
  sheet.querySelector('#jnsPrev').addEventListener('click', function () { if (byN[cur - 1]) { stop(); open(cur - 1); } });
  sheet.querySelector('#jnsNext').addEventListener('click', function () { if (byN[cur + 1]) { stop(); open(cur + 1); } });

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
