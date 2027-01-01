/* ==========================================================================
   wirds.js v2 (20270101) — الورد اليومي · جَنَّةُ القُرءَانِ
   --------------------------------------------------------------------------
   سبعة أوراد: الصلوات الخمس · القرآن · الأذكار · الاستغفار · الصلاة على النبي ·
   التدبر · الدعاء. لكل ورد عدّاد وهدف وسلسلة أيام، والكل محفوظ على الجهاز وحده
   (localStorage) ولا يُرسل إلى أي خادم. المنبه يعمل والموقع مفتوح.
   متوافق مع كروم ١٠٩ (لا optional chaining ولا nullish).
   ========================================================================== */
(function () {
  'use strict';
  var KEY = 'jq.wirds.v1';
  var EN = (document.documentElement.lang || 'ar').indexOf('en') === 0;

  var DEF = [
    { id: 'salah',   ar: 'الصلوات الخمس',        en: 'The five prayers',        target: 5,   unit: 'صلوات',  go: '/prayer-times/', hint: 'الفروض الخمسة في وقتها' },
    { id: 'quran',   ar: 'ورد القرآن',           en: 'Quran portion',           target: 4,   unit: 'صفحات',  go: '/quran/',        hint: '٤ صفحات في المصحف' },
    { id: 'adhkar',  ar: 'ورد الأذكار',          en: 'Adhkar',                  target: 2,   unit: 'مرتين',  go: '/adhkar/',       hint: 'أذكار الصباح والمساء' },
    { id: 'istigh',  ar: 'ورد الاستغفار',        en: 'Istighfar',               target: 100, unit: 'مرة',    go: '/tasbih/',       hint: '١٠٠ استغفار' },
    { id: 'salawat', ar: 'الصلاة على النبي',     en: 'Blessings on the Prophet', target: 100, unit: 'مرة',   go: '/tasbih/',       hint: '١٠٠ مرة' },
    { id: 'tadab',   ar: 'ورد التدبر',           en: 'Reflection',              target: 1,   unit: 'آية',    go: '/tafsir/',       hint: 'آية مع تفسيرها' },
    { id: 'duaa',    ar: 'ورد الدعاء',           en: 'Supplication',            target: 1,   unit: 'دعاء',   go: '/duaa/',         hint: 'دعاء من الأدعية المأثورة' }
  ];

  function T(ar, en) { return EN ? en : ar; }
  function today() {
    var d = new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function ar(n) { return String(n).replace(/[0-9]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'[+c]; }); }
  function num(n) { return EN ? String(n) : ar(n); }

  function load() {
    var s = null;
    try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { s = null; }
    if (!s || typeof s !== 'object') s = {};
    if (!s.items) s.items = {};
    DEF.forEach(function (w) {
      var it = s.items[w.id] || {};
      s.items[w.id] = {
        n: +(it.n || 0), target: +(it.target || w.target), done: !!it.done,
        day: it.day || '', streak: +(it.streak || 0), last: it.last || '',
        time: it.time || '', on: !!it.on, fired: it.fired || ''
      };
    });
    if (!s.day) s.day = today();
    return s;
  }
  var S = load();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

  function rollDay() {
    var t = today();
    if (S.day === t) return;
    S.day = t;
    DEF.forEach(function (w) {
      var it = S.items[w.id];
      if (it.day !== t) { it.done = false; it.n = 0; it.day = t; it.fired = ''; }
    });
    save();
  }

  function doneCount() {
    var k = 0;
    DEF.forEach(function (w) { if (S.items[w.id].done) k++; });
    return k;
  }

  function html() {
    var out = [];
    out.push('<div class="wird-top">' +
      '<div class="wird-bar" role="progressbar" aria-valuemin="0" aria-valuemax="' + DEF.length + '" aria-valuenow="0" id="wBarWrap">' +
      '<div class="wird-bar-fill" id="wBar"></div></div>' +
      '<div class="wird-meta"><span id="wSum"></span><span id="wStreak"></span></div>' +
      '</div>');
    DEF.forEach(function (w) {
      out.push('<section class="wd-item" data-w="' + w.id + '">' +
        '<header class="wd-head"><h3>' + (EN ? w.en : w.ar) + '</h3>' +
        '<span class="wd-hint">' + T(w.hint, '') + '</span></header>' +
        '<div class="wd-row">' +
        '<button class="wd-b wd-minus" type="button" aria-label="' + T('أنقص', 'minus') + '">−</button>' +
        '<div class="wd-prog" aria-live="polite"></div>' +
        '<button class="wd-b wd-plus" type="button" aria-label="' + T('زود', 'plus') + '">+</button>' +
        '</div>' +
        '<div class="wd-foot">' +
        '<button class="wd-b wd-done" type="button">' + T('تم', 'Done') + '</button>' +
        '<button class="wd-b wgo" type="button">' + T('افتح الورد', 'Open') + '</button>' +
        '</div>' +
        '<div class="wd-rem">' +
        '<label>' + T('تذكير', 'Remind') + ' <input class="wd-time" type="time" aria-label="' + T('وقت التذكير', 'reminder time') + '"></label>' +
        '<button class="wd-b won" type="button">' + T('تشغيل التذكير', 'Turn on') + '</button>' +
        '</div>' +
        '<p class="wd-st"></p>' +
        '</section>');
    });
    out.push('<p class="wird-note" id="wNote"></p>');
    return out.join('');
  }

  function setText(el, t) { if (el && el.textContent !== t) el.textContent = t; }

  function render() {
    var d = doneCount();
    var bar = document.getElementById('wBar');
    if (bar) bar.style.width = Math.round(d / DEF.length * 100) + '%';
    var wrap = document.getElementById('wBarWrap');
    if (wrap) wrap.setAttribute('aria-valuenow', String(d));
    setText(document.getElementById('wSum'), EN
      ? 'Today: ' + d + ' of ' + DEF.length + ' done'
      : 'النهاردة: ' + num(d) + ' من ' + num(DEF.length) + ' أوراد خلصت');
    var best = 0;
    DEF.forEach(function (w) { if (S.items[w.id].streak > best) best = S.items[w.id].streak; });
    setText(document.getElementById('wStreak'), best ? T('أطول سلسلة: ' + num(best) + ' يوم', 'Best streak: ' + best + ' day(s)') : T('لسه مفيش سلسلة', 'No streak yet'));

    DEF.forEach(function (w) {
      var it = S.items[w.id];
      var card = document.querySelector('.wd-item[data-w="' + w.id + '"]');
      if (!card) return;
      setText(card.querySelector('.wd-prog'), EN ? (it.n + ' of ' + it.target) : (num(it.n) + ' من ' + num(it.target) + ' ' + w.unit));
      var dn = card.querySelector('.wd-done');
      if (dn) {
        setText(dn, it.done ? T('خلص ✓', 'Done ✓') : T('تم', 'Done'));
        dn.className = 'wd-b wd-done' + (it.done ? ' is-on' : '');
        dn.setAttribute('aria-pressed', it.done ? 'true' : 'false');
      }
      var tm = card.querySelector('.wd-time');
      if (tm && tm.value !== (it.time || '')) tm.value = it.time || '';
      var on = card.querySelector('.won');
      if (on) {
        setText(on, it.on ? T('التذكير شغال', 'Reminder on') : T('تشغيل التذكير', 'Turn on'));
        on.className = 'wd-b won' + (it.on ? ' is-on' : '');
      }
      var st = T((it.done ? 'خلصت ورد النهاردة · ' : '') + (it.streak ? 'سلسلة ' + num(it.streak) + ' يوم' : 'لم تبدأ السلسلة بعد'),
        (it.done ? 'Done today · ' : '') + (it.streak ? 'streak ' + it.streak + ' day(s)' : 'no streak yet'));
      setText(card.querySelector('.wd-st'), st);
    });

    var note = document.getElementById('wNote');
    if (note) {
      if (d === DEF.length) {
        note.className = 'wird-note is-done';
        note.textContent = T('ما شاء الله — خلّصت أوراد النهاردة كلها. شهادة اليوم محفوظة على جهازك.', 'Well done — all of today\'s portions are complete.');
      } else {
        note.className = 'wird-note';
        note.textContent = T('كل حاجة محفوظة على جهازك وحده، ولا تُرسل إلى أي خادم. اليوم بيتصفّر لوحده بعد نص الليل.', 'Everything is saved on this device only. The day resets after midnight.');
      }
    }
  }

  function markDone(id) {
    var it = S.items[id], t = today();
    it.done = true; it.n = it.target;
    if (it.last !== t) {
      var y = new Date(Date.now() - 864e5);
      var ys = y.getFullYear() + '-' + ('0' + (y.getMonth() + 1)).slice(-2) + '-' + ('0' + y.getDate()).slice(-2);
      it.streak = (it.last === ys ? it.streak + 1 : 1);
      it.last = t; it.day = t;
    }
  }

  function notify(w) {
    var title = T('وقت ' + w.ar, 'Time for ' + w.en);
    var body = T(w.hint, w.en);
    try {
      if (window.Notification && Notification.permission === 'granted') new Notification(title, { body: body, tag: 'wird-' + w.id });
    } catch (e) {}
    var b = document.getElementById('wBanner');
    if (!b) {
      b = document.createElement('div'); b.id = 'wBanner'; b.className = 'wird-banner';
      b.setAttribute('role', 'status');
      (document.querySelector('main') || document.body).appendChild(b);
    }
    b.textContent = '⏰ ' + title + ' — ' + body;
    b.hidden = false;
    setTimeout(function () { b.hidden = true; }, 12000);
  }

  function tick() {
    rollDay();
    var now = new Date(), t = today();
    var hm = ('0' + now.getHours()).slice(-2) + ':' + ('0' + now.getMinutes()).slice(-2);
    DEF.forEach(function (w) {
      var it = S.items[w.id];
      if (!it.on || !it.time || it.done || it.fired === t) return;
      if (hm >= it.time) { it.fired = t; save(); notify(w); }
    });
    render();
  }

  function bind() {
    DEF.forEach(function (w) {
      var card = document.querySelector('.wd-item[data-w="' + w.id + '"]');
      if (!card) return;
      var it = S.items[w.id];
      card.querySelector('.wd-plus').onclick = function () {
        it.n = Math.min(it.target, it.n + 1);
        if (it.n >= it.target && !it.done) markDone(w.id);
        save(); render();
      };
      card.querySelector('.wd-minus').onclick = function () {
        it.n = Math.max(0, it.n - 1);
        if (it.n < it.target) it.done = false;
        save(); render();
      };
      card.querySelector('.wd-done').onclick = function () {
        if (it.done) { it.done = false; it.n = 0; } else { markDone(w.id); }
        save(); render();
      };
      card.querySelector('.wd-time').onchange = function () { it.time = this.value; save(); render(); };
      card.querySelector('.won').onclick = function () {
        if (it.on) { it.on = false; save(); render(); return; }
        if (!it.time) { alert(T('حدّد وقت التذكير الأول', 'Set a reminder time first')); return; }
        it.on = true;
        try { if (window.Notification && Notification.permission === 'default') Notification.requestPermission(); } catch (e) {}
        save(); render();
      };
      card.querySelector('.wgo').onclick = function () { location.href = w.go; };
    });
  }

  function mount() {
    var host = document.getElementById('wirdp');
    if (!host) return;
    host.innerHTML = html();
    bind(); render(); tick();
    setInterval(tick, 20000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) { rollDay(); render(); tick(); } });
    window.addEventListener('storage', function (e) { if (e.key === KEY) { S = load(); render(); } });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
