/* ============================================================
   جَنَّةُ القُرآنِ — تفاعل الصفحة الرئيسية
   السمة · حجم الخط · الوقت والتاريخ · الصلاة القادمة والعدّ التنازلي
   البحث · مشغل التلاوة · «المزيد من الأقسام»
   لا يولّد أي نص قرآني: يقرأ من assets/data فقط.
   ============================================================ */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var LS = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  function nf(n) {
    try { return new Intl.NumberFormat('ar-EG', { useGrouping: false }).format(n); } catch (e) { return String(n); }
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function safeDate(fmt, d) {
    try { return new Intl.DateTimeFormat(fmt[0], fmt[1]).format(d); } catch (e) { return ''; }
  }
  function fetchJSON(url) {
    return fetch(url, { credentials: 'same-origin' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  }

  /* ---------------- السمات ---------------- */
  var THEMES = ['night', 'light', 'dim', 'contrast'];
  var LABEL = { night: 'الوضع الليلي', light: 'الوضع الفاتح', dim: 'وضع مريح منخفض الإضاءة', contrast: 'تباين عالٍ' };
  function setTheme(t) {
    if (THEMES.indexOf(t) < 0) t = 'night';
    document.documentElement.setAttribute('data-theme', t);
    LS.set('jn:theme', t);
    var b = $('#jnTheme');
    if (b) { b.setAttribute('aria-label', 'اختيار الألوان — الحالي: ' + LABEL[t]); b.setAttribute('title', LABEL[t]); }
  }
  setTheme(LS.get('jn:theme') || document.documentElement.getAttribute('data-theme') || 'night');
  var themeBtn = $('#jnTheme');
  if (themeBtn) themeBtn.addEventListener('click', function () {
    var cur = document.documentElement.getAttribute('data-theme') || 'night';
    setTheme(THEMES[(THEMES.indexOf(cur) + 1) % THEMES.length]);
  });

  /* ---------------- حجم الخط ---------------- */
  var steps = [100, 112, 125];
  var scale = parseInt(LS.get('jn:scale') || '100', 10);
  if (steps.indexOf(scale) < 0) scale = 100;
  function applyScale() {
    document.documentElement.style.fontSize = scale + '%';
    LS.set('jn:scale', String(scale));
    var b = $('#jnScale');
    if (b) { b.setAttribute('aria-label', 'حجم الخط — الحالي ' + nf(scale) + '٪'); b.setAttribute('title', 'حجم الخط: ' + nf(scale) + '٪'); }
  }
  applyScale();
  var scaleBtn = $('#jnScale');
  if (scaleBtn) scaleBtn.addEventListener('click', function () {
    scale = steps[(steps.indexOf(scale) + 1) % steps.length];
    applyScale();
  });

  /* ---------------- الوقت والتاريخ ---------------- */
  var elClock = $('#jnClock'), elHijri = $('#jnHijri'), elGreg = $('#jnGreg');
  function tickClock() {
    var d = new Date();
    if (elClock) elClock.textContent = safeDate(['ar-EG', { hour: '2-digit', minute: '2-digit' }], d);
    if (elHijri) elHijri.textContent = safeDate(['ar-SA-u-ca-islamic-umalqura', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }], d);
    if (elGreg) elGreg.textContent = safeDate(['ar-EG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }], d) + ' م';
  }
  tickClock();
  window.setInterval(tickClock, 20000);

  /* ---------------- الصلاة القادمة ---------------- */
  var PRAYERS = [['Fajr', 'الفجر'], ['Dhuhr', 'الظهر'], ['Asr', 'العصر'], ['Maghrib', 'المغرب'], ['Isha', 'العشاء']];
  var METHOD = 5;
  var METHOD_LABEL = 'الهيئة المصرية العامة للمساحة';
  var timings = null;
  var countdownTimer = null;

  var statusEl = $('#jnTimesStatus');
  var nextNameEl = $('#jnNextName');
  var countEl = $('#jnCountdown');

  function parseToday(hhmm) {
    var m = /^(\d{1,2}):(\d{2})/.exec(hhmm || '');
    if (!m) return null;
    var d = new Date();
    d.setHours(parseInt(m[1], 10), parseInt(m[2], 10), 0, 0);
    return d;
  }

  function nextPrayer() {
    if (!timings) return null;
    var now = new Date();
    for (var i = 0; i < PRAYERS.length; i++) {
      var t = parseToday(timings[PRAYERS[i][0]]);
      if (t && t.getTime() > now.getTime()) return { name: PRAYERS[i][1], at: t };
    }
    /* بعد العشاء: فجر الغد */
    var f = parseToday(timings.Fajr);
    if (f) { f.setDate(f.getDate() + 1); return { name: 'الفجر', at: f, tomorrow: true }; }
    return null;
  }

  function paintCountdown() {
    var np = nextPrayer();
    if (!np || !countEl) return;
    var diff = Math.max(0, np.at.getTime() - Date.now());
    var hh = Math.floor(diff / 3600000);
    var mm = Math.floor((diff % 3600000) / 60000);
    var ss = Math.floor((diff % 60000) / 1000);
    countEl.textContent = 'باقي ' + nf(hh) + ':' + nf(pad2(mm)) + ':' + nf(pad2(ss)) + (np.tomorrow ? ' (غدًا)' : '');
  }

  var CITIES = [
    { ar: 'دسوق', lat: 31.1333, lon: 30.6467 },
    { ar: 'القاهرة', lat: 30.0444, lon: 31.2357 },
    { ar: 'الإسكندرية', lat: 31.2001, lon: 29.9187 },
    { ar: 'طنطا', lat: 30.7865, lon: 31.0004 },
    { ar: 'المنصورة', lat: 31.0409, lon: 31.3785 }
  ];
  var CITY_KEY = 'jn:city';

  function readCity() {
    try {
      var v = localStorage.getItem(CITY_KEY);
      if (v) { for (var i = 0; i < CITIES.length; i++) if (CITIES[i].ar === v) return CITIES[i]; }
    } catch (e) {}
    return CITIES[0];
  }
  function writeCity(name) { try { localStorage.setItem(CITY_KEY, name); } catch (e) {} }

  function computeTimes(city, lat, lon) {
    var a = window.adhan;
    if (!a) return null;
    var co = new a.Coordinates(lat, lon);
    var params = a.CalculationMethod.Egyptian();
    var pt = new a.PrayerTimes(co, new Date(), params);
    var f = function (d) { return pad2(d.getHours()) + ':' + pad2(d.getMinutes()); };
    return { Fajr: f(pt.fajr), Sunrise: f(pt.sunrise), Dhuhr: f(pt.dhuhr), Asr: f(pt.asr), Maghrib: f(pt.maghrib), Isha: f(pt.isha) };
  }

  function applyTimes(cityName, lat, lon) {
    var t = computeTimes(cityName, lat, lon);
    if (!t) {
      if (statusEl) statusEl.textContent = 'تعذّر حساب المواقيت محليًا.';
      return;
    }
    timings = t;
    window.JN_TIMES = t;
    try { document.dispatchEvent(new CustomEvent('jn:times', { detail: t })); } catch (e2) {}
    try { localStorage.setItem('jn:times', JSON.stringify({ d: new Date().toDateString(), t: t })); } catch (e3) {}
    var np = nextPrayer();
    if (nextNameEl && np) nextNameEl.textContent = np.name + ' · ' + (safeDate(['ar-EG', { hour: '2-digit', minute: '2-digit' }], np.at) || '');
    if (statusEl) statusEl.textContent = cityName + ' · ' + METHOD_LABEL;
    var sel = $('#jnCity');
    if (sel) sel.value = cityName;
    paintCountdown();
    if (countdownTimer) window.clearInterval(countdownTimer);
    countdownTimer = window.setInterval(paintCountdown, 1000);
  }

  function loadTimes() {
    var city = readCity();
    applyTimes(city.ar, city.lat, city.lon);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(function (pos) {
        applyTimes('موقعك الحالي', pos.coords.latitude, pos.coords.longitude);
      }, function () {}, { timeout: 6000, maximumAge: 600000 });
    }
  }

  var citySel = $('#jnCity');
  if (citySel) {
    CITIES.forEach(function (c) {
      var o = document.createElement('option');
      o.value = c.ar; o.textContent = c.ar; citySel.appendChild(o);
    });
    citySel.value = readCity().ar;
    citySel.addEventListener('change', function () {
      var c = CITIES[0];
      for (var i = 0; i < CITIES.length; i++) if (CITIES[i].ar === citySel.value) c = CITIES[i];
      writeCity(c.ar);
      applyTimes(c.ar, c.lat, c.lon);
    });
  }
  if (nextNameEl) loadTimes();

  /* ---------------- آية للتدبّر + المشغل ---------------- */
  (function initAyah() {
    var textEl = $('#jnAyahText'), refEl = $('#jnAyahRef'), audio = $('#jnAudio');
    var playBtn = $('#jnPlay'), prevBtn = $('#jnPrev'), nextBtn = $('#jnNext');
    var metaEl = $('#jnPlayerMeta'), errEl = $('#jnAudioErr');
    var list = [], idx = 0;

    function setTrack(i) {
      if (!list.length) return;
      idx = ((i % list.length) + list.length) % list.length;
      var a = list[idx];
      if (textEl) textEl.textContent = a.text;
      if (refEl) refEl.textContent = a.surahName + ' · الآية ' + nf(a.ayah);
      if (metaEl) metaEl.textContent = 'تلاوة: مشاري العفاسي';
      if (audio) {
        if (a.audio) { audio.src = a.audio; audio.load(); }
        else { audio.removeAttribute('src'); if (playBtn) { playBtn.disabled = true; playBtn.setAttribute('aria-label', 'لا تلاوة مرفقة'); } }
      }
      if (errEl) errEl.textContent = '';
      if (playBtn) playBtn.setAttribute('aria-label', 'تشغيل التلاوة');
    }

    if (!textEl) return;
    fetchJSON((window.JN_ROOT||'')+'assets/data/ayat.json').then(function (d) {
      list = d || [];
      var now = new Date();
      var start = new Date(now.getFullYear(), 0, 0);
      var day = Math.floor((now - start) / 86400000);
      setTrack(list.length ? day % list.length : 0);
    }).catch(function () {
      if (textEl) textEl.textContent = 'تعذّر تحميل نص الآية من بيانات المشروع.';
      if (refEl) refEl.textContent = 'أعد تحميل الصفحة عند عودة الاتصال.';
      if (playBtn) playBtn.disabled = true;
    });

    if (playBtn && audio) {
      playBtn.addEventListener('click', function () {
        if (!audio.src) return;
        if (audio.paused) {
          var pr = audio.play();
          if (pr && pr.catch) pr.catch(function () {
            if (errEl) errEl.textContent = 'تعذّر تشغيل التلاوة. تحقّق من الاتصال ثم أعد المحاولة.';
          });
        } else audio.pause();
      });
      audio.addEventListener('play', function () { playBtn.setAttribute('aria-label', 'إيقاف التلاوة'); });
      audio.addEventListener('pause', function () { playBtn.setAttribute('aria-label', 'تشغيل التلاوة'); });
      audio.addEventListener('error', function () {
        if (errEl) errEl.textContent = 'تعذّر تحميل ملف التلاوة. جرّب آية أخرى أو أعد المحاولة لاحقًا.';
      });
      audio.addEventListener('ended', function () { setTrack(idx + 1); });
    }
    if (nextBtn) nextBtn.addEventListener('click', function () { setTrack(idx + 1); });
    if (prevBtn) prevBtn.addEventListener('click', function () { setTrack(idx - 1); });
  })();

  /* ---------------- المزيد من الأقسام ---------------- */
  (function initMore() {
    var btn = $('#jnMoreBtn'), g6 = $('#g6');
    if (!btn || !g6) return;
    btn.addEventListener('click', function () {
      var open = g6.hasAttribute('hidden');
      if (open) g6.removeAttribute('hidden'); else g6.setAttribute('hidden', '');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.textContent = open ? 'أقل من الأقسام' : 'المزيد من الأقسام (٤٢)';
    });
  })();

  /* ---------------- البحث ---------------- */
  (function initSearch() {
    var box = $('#jnSearch'), input = $('#jnSearchInput'), results = $('#jnSearchResults');
    var openBtn = $('#jnSearchBtn'), closeBtn = $('#jnSearchClose'), heroInput = $('#jnHeroSearch');
    if (!box || !input || !results) return;
    /* البحث صار في search.js (آيات + سور + أقسام) — لا نسجّل بحثًا ثانيًا */
    if (window.JN_QURAN_SEARCH) return;

    var index = [], lastFocus = null, surahs = [];

    function norm(s) {
      return (s || '')
        .replace(/[\u0617-\u061A\u064B-\u0652\u0670\u06D6-\u06ED\u0640]/g, '')
        .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
        .replace(/\s+/g, ' ').trim();
    }

    function build() {
      index = [];
      index = [];
      $$('.scard').forEach(function (c) {
        var t = $('.scard-t', c);
        if (t) index.push({ t: t.textContent.trim(), tag: 'قسم', href: c.getAttribute('href') });
      });
      $$('.start-card').forEach(function (c) {
        var t = $('b', c);
        if (t) index.push({ t: t.textContent.trim(), tag: 'قسم', href: c.getAttribute('href') });
      });
      $$('.strip a, .most a').forEach(function (a) {
        index.push({ t: a.textContent.trim(), tag: 'صفحة', href: a.getAttribute('href') });
      });
    }

    function render(q) {
      var nq = norm(q);
      results.innerHTML = '';
      if (!nq) {
        var p = document.createElement('p');
        p.className = 'jn-search-empty';
        p.textContent = 'اكتب اسم سورة أو قسم.';
        results.appendChild(p);
        return;
      }
      if (!index.length) build();
      var pool = index.concat(surahs);
      var hits = pool.filter(function (it) { return norm(it.t).indexOf(nq) >= 0; }).slice(0, 24);
      if (!hits.length) {
        var e = document.createElement('p');
        e.className = 'jn-search-empty';
        e.textContent = 'لا نتائج مطابقة.';
        results.appendChild(e);
        return;
      }
      hits.forEach(function (it) {
        var a = document.createElement('a');
        a.className = 'jn-res';
        a.href = it.href || '#';
        var t = document.createElement('span');
        t.className = 'jn-res-t';
        t.textContent = it.t;
        var tag = document.createElement('span');
        tag.className = 'jn-res-tag';
        tag.textContent = it.tag;
        a.appendChild(t); a.appendChild(tag);
        a.addEventListener('click', close);
        results.appendChild(a);
      });
    }

    function open() {
      lastFocus = document.activeElement;
      box.hidden = false;
      box.classList.add('is-open');
      input.value = '';
      render('');
      input.focus();
    }
    function close() {
      box.hidden = true;
      box.classList.remove('is-open');
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    if (openBtn) openBtn.addEventListener('click', open);
    if (closeBtn) closeBtn.addEventListener('click', close);
    if (heroInput) heroInput.addEventListener('focus', function () { heroInput.blur(); open(); });
    box.addEventListener('click', function (e) { if (e.target === box) close(); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !box.hidden) close();
      if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); open(); }
    });
    input.addEventListener('input', function () { render(input.value); });

    build();
    fetchJSON((window.JN_ROOT||'')+'assets/data/surahs.json').then(function (d) {
      surahs = (d || []).map(function (s) { return { t: s.name, tag: 'سورة', href: (window.JN_ROOT || '') + 'surah/' + s.n + '.html' }; });
    }).catch(function () {});
  })();
})();


/* ---------------- spotlight + ميل المشهد ---------------- */
(function () {
  'use strict';
  var reduce = false;
  try { reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) {}

  var cards = document.querySelectorAll('.scard, .start-card');
  [].forEach.call(cards, function (card) {
    card.addEventListener('mousemove', function (ev) {
      var r = card.getBoundingClientRect();
      var x = ((ev.clientX - r.left) / Math.max(1, r.width)) * 100;
      var y = ((ev.clientY - r.top) / Math.max(1, r.height)) * 100;
      card.style.setProperty('--mx', x.toFixed(1) + '%');
      card.style.setProperty('--my', y.toFixed(1) + '%');
    });
    card.addEventListener('mouseleave', function () {
      card.style.setProperty('--mx', '50%');
      card.style.setProperty('--my', '0%');
    });
  });

  var stage = document.getElementById('jnHeroStage');
  var tilt = document.getElementById('jnHeroTilt');
  if (!stage || !tilt || reduce) return;
  var fine = true;
  try { fine = !(window.matchMedia && window.matchMedia('(pointer: coarse)').matches); } catch (e2) {}
  if (!fine) return;
  stage.addEventListener('mousemove', function (ev) {
    var r = stage.getBoundingClientRect();
    var px = (ev.clientX - r.left) / Math.max(1, r.width) - 0.5;
    var py = (ev.clientY - r.top) / Math.max(1, r.height) - 0.5;
    tilt.style.transform = 'perspective(1000px) rotateX(' + (-py * 7).toFixed(2) + 'deg) rotateY(' + (px * 9).toFixed(2) + 'deg)';
  });
  stage.addEventListener('mouseleave', function () {
    tilt.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg)';
  });
})();
