/* ============================================================
   جَنَّة القرءان — تفاعل صفحة القراءة
   السمة وحجم الخط + عرض الآيات من بيانات المشروع + فهرس السور
   لا يولّد أي نص قرآني.
   ============================================================ */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var LS = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  function nf(n) {
    try { return new Intl.NumberFormat('ar-EG', { useGrouping: false }).format(n); } catch (e) { return String(n); }
  }

  /* ---------------- السمة ---------------- */
  var THEMES = ['night', 'light', 'dim', 'contrast'];
  var LABEL = { night: 'الوضع الليلي', light: 'الوضع الفاتح', dim: 'وضع مريح منخفض الإضاءة', contrast: 'تباين عالٍ' };
  function setTheme(t) {
    if (THEMES.indexOf(t) < 0) t = 'night';
    document.documentElement.setAttribute('data-theme', t);
    LS.set('jn:theme', t);
    var b = $('#jnTheme');
    if (b) b.setAttribute('aria-label', 'تغيير المظهر — الحالي: ' + LABEL[t]);
  }
  setTheme(LS.get('jn:theme') || document.documentElement.getAttribute('data-theme') || 'night');
  var tb = $('#jnTheme');
  if (tb) tb.addEventListener('click', function () {
    var cur = document.documentElement.getAttribute('data-theme') || 'night';
    setTheme(THEMES[(THEMES.indexOf(cur) + 1) % THEMES.length]);
  });

  /* ---------------- حجم الخط ---------------- */
  var steps = [100, 112, 125];
  var curScale = parseInt(LS.get('jn:scale') || '100', 10);
  if (steps.indexOf(curScale) < 0) curScale = 100;
  function applyScale() {
    document.documentElement.style.fontSize = curScale + '%';
    LS.set('jn:scale', String(curScale));
    var b = $('#jnScale');
    if (b) b.setAttribute('aria-label', 'حجم الخط — الحالي ' + nf(curScale) + '٪');
  }
  applyScale();
  var sb = $('#jnScale');
  if (sb) sb.addEventListener('click', function () {
    curScale = steps[(steps.indexOf(curScale) + 1) % steps.length];
    applyScale();
  });

  /* ---------------- الحالة الحالية ---------------- */

  function fetchJSON(url) {
    return fetch(url, { credentials: 'same-origin' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  }

  /* ---------------- الآيات ---------------- */
  var list = $('#ayahList');
  if (list) {
    fetchJSON((window.JN_ROOT||'')+'assets/data/fatiha.json').then(function (d) {
      list.innerHTML = '';
      (d.ayahs || []).forEach(function (a) {
        var card = document.createElement('article');
        card.className = 'ayah';
        var num = document.createElement('span');
        num.className = 'ayah-n';
        num.setAttribute('aria-label', 'الآية ' + nf(a.n));
        num.textContent = nf(a.n);
        var txt = document.createElement('p');
        txt.className = 'ayah-t';
        txt.lang = 'ar';
        txt.textContent = a.text;      /* النص كما هو من البيانات، بلا أي تحرير */
        card.appendChild(num);
        card.appendChild(txt);
        list.appendChild(card);
      });
      var chip = $('#ayahCountChip');
      if (chip) chip.textContent = nf((d.ayahs || []).length) + ' آيات';
      var sub = $('#surahSub');
      if (sub) sub.textContent = 'مكية · ' + nf((d.ayahs || []).length) + ' آيات · النص العثماني كما هو';
      var h1 = $('#surahName');
      if (h1 && d.name) h1.textContent = d.name;
    }).catch(function () {
      list.innerHTML = '';
      var p = document.createElement('p');
      p.className = 'jn-inline-note';
      p.textContent = 'تعذّر تحميل نص السورة من بيانات المشروع. أعد تحميل الصفحة عند عودة الاتصال.';
      list.appendChild(p);
    });
  }

  /* ---------------- فهرس السور ---------------- */
  var side = $('#sideList');
  if (side) {
    fetchJSON((window.JN_ROOT||'')+'assets/data/surahs.json').then(function (list2) {
      side.innerHTML = '';
      (list2 || []).forEach(function (s) {
        var a = document.createElement('a');
        var isCurrent = s.n === 1;
        a.href = isCurrent ? 'surah.html' : '/surah/';
        if (isCurrent) a.setAttribute('aria-current', 'true');
        var t = document.createElement('span');
        t.textContent = s.name;
        var n = document.createElement('b');
        n.textContent = nf(s.n);
        a.appendChild(t);
        a.appendChild(n);
        side.appendChild(a);
      });
    }).catch(function () {
      side.innerHTML = '';
      var p = document.createElement('p');
      p.className = 'jn-inline-note';
      p.style.padding = '8px';
      p.textContent = 'تعذّر تحميل فهرس السور.';
      side.appendChild(p);
    });
  }
})();
