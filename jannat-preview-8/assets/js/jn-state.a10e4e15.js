/* جَنَّة — حالة الزائر: آخر موضع قراءة + المفضلة. محلي على الجهاز فقط، ولا يُرسل لأي خادم. */
(function () {
  'use strict';
  var K_LAST = 'jn.last', K_FAV = 'jn.favs';
  function rd(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function wr(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function favs() { var f = rd(K_FAV, []); return Array.isArray(f) ? f : []; }
  function key(o) { return o.t + ':' + (o.t === 'ayah' ? (o.s + ':' + o.a) : o.u); }
  function has(o) { var k = key(o); return favs().some(function (x) { return key(x) === k; }); }
  function toggle(o) {
    var f = favs(), k = key(o), i = -1, j;
    for (j = 0; j < f.length; j++) { if (key(f[j]) === k) { i = j; break; } }
    if (i >= 0) { f.splice(i, 1); wr(K_FAV, f); return false; }
    o.ts = Date.now(); f.unshift(o); wr(K_FAV, f.slice(0, 300)); return true;
  }
  var toastEl = null, toastT = 0;
  function toast(msg) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'jn-toast'; toastEl.setAttribute('role', 'status'); document.body.appendChild(toastEl); }
    toastEl.textContent = msg; toastEl.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('on'); }, 1700);
  }
  var api = { favs: favs, toggle: toggle, has: has, lastRead: function () { return rd(K_LAST, null); }, setLastRead: function (o) { return wr(K_LAST, o); }, toast: toast };
  window.JNState = api;

  var path = location.pathname;
  var brandEl = document.querySelector('a.brand');
  var ROOT = (brandEl && brandEl.getAttribute('href')) || '/';
  var mSura = path.match(/\/quran\/(\d+)\.html$/);
  var sura = mSura ? parseInt(mSura[1], 10) : 0;

  /* ── آخر موضع قراءة ── */
  if (sura) {
    var ayahs = [].slice.call(document.querySelectorAll('.sura-text .a'));
    if (ayahs.length) {
      var h1 = document.querySelector('h1.ptitle');
      var nm = h1 ? h1.textContent.trim() : ('سورة ' + sura);
      var pending = false;
      function markLast() {
        pending = false;
        var line = window.innerHeight * 0.45, cur = ayahs[0], i;
        for (i = 0; i < ayahs.length; i++) { if (ayahs[i].getBoundingClientRect().top <= line) cur = ayahs[i]; else break; }
        var n = parseInt((cur.id || '').replace('a', ''), 10);
        if (!n) return;
        api.setLastRead({ s: sura, a: n, nm: nm, t: Date.now() });
      }
      window.addEventListener('scroll', function () { if (!pending) { pending = true; setTimeout(markLast, 700); } }, { passive: true });
      markLast();
      /* استعادة الموضع عند العودة لنفس السورة من غير رابط آية */
      if (!location.hash) {
        var last = api.lastRead();
        if (last && last.s === sura && last.a > 1) {
          var tgt = document.getElementById('a' + last.a);
          if (tgt) {
            setTimeout(function () {
              tgt.scrollIntoView({ block: 'center' });
              tgt.classList.add('jn-here');
              setTimeout(function () { tgt.classList.remove('jn-here'); }, 2600);
              toast('رجعت لموضعك: الآية ' + last.a);
            }, 260);
          }
        }
      }
      /* المفضلة: الضغط على رقم الآية */
      var hint = document.querySelector('.sura-hint');
      if (!hint) {
        hint = document.createElement('p'); hint.className = 'sura-hint';
        hint.innerHTML = 'اضغط على رقم الآية تحفظها في <a href="' + path.replace(/quran\/\d+\.html$/, 'favorites/') + '">المفضلة</a>، وموضعك يُحفظ تلقائيًا.';
        var card = document.querySelector('.sura-text');
        if (card && card.parentNode) card.parentNode.insertBefore(hint, card);
      }
      ayahs.forEach(function (a) {
        var n = parseInt((a.id || '').replace('a', ''), 10);
        if (!n) return;
        if (has({ t: 'ayah', s: sura, a: n })) a.classList.add('jn-fav');
        var b = a.querySelector('b');
        if (!b) return;
        b.style.cursor = 'pointer';
        b.addEventListener('click', function (ev) {
          ev.preventDefault();
          var txt = a.textContent.replace(/\s+/g, ' ').trim().slice(0, 160);
          var on = toggle({ t: 'ayah', s: sura, a: n, nm: nm, txt: txt });
          a.classList.toggle('jn-fav', on);
          toast(on ? 'حُفظت الآية ' + n + ' في المفضلة' : 'أُزيلت الآية ' + n + ' من المفضلة');
        });
      });
    }
  }

  /* ── زر حفظ القسم ── */
  var band = document.querySelector('.pband .wrap');
  if (band && !sura) {
    var ti = (document.title || '').split('|')[0].replace(/—/g, '').trim();
    var rec = { t: 'sec', u: path, ti: ti };
    var btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'jn-secfav';
    function paint() { var on = has(rec); btn.classList.toggle('on', on); btn.innerHTML = (on ? '★' : '☆') + '<span>' + (on ? 'محفوظ في المفضلة' : 'حفظ هذا القسم') + '</span>'; }
    btn.addEventListener('click', function () {
      var on = toggle(rec); paint();
      toast(on ? 'حُفظ القسم في المفضلة' : 'أُزيل القسم من المفضلة');
    });
    paint(); band.appendChild(btn);
  }

  /* ── بطاقة «أكمل القراءة» في فهرس السور ── */
  if (/\/quran\/$/.test(path)) {
    var L = api.lastRead();
    var host = document.querySelector('.page-body');
    if (L && L.s && host) {
      var card = document.createElement('a');
      card.className = 'jn-resume'; card.href = ROOT + 'quran/' + L.s + '.html#a' + L.a;
      card.innerHTML = '<b>أكمل قراءتك</b><span>' + (L.nm || ('سورة ' + L.s)) + ' — الآية ' + L.a + '</span><i>متابعة ›</i>';
      host.insertBefore(card, host.firstChild);
    }
  }

  /* ── صفحة المفضلة ── */
  var root = document.getElementById('fav-root');
  if (root) {
    var elA = document.getElementById('fav-ayahs'), elS = document.getElementById('fav-secs'), elN = document.getElementById('fav-notes');
    var cA = document.getElementById('c-ayah'), cS = document.getElementById('c-sec'), cN = document.getElementById('c-note');
    function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
    function render() {
      var f = favs(), ay = f.filter(function (x) { return x.t === 'ayah'; }), se = f.filter(function (x) { return x.t === 'sec'; });
      if (cA) cA.textContent = ay.length; if (cS) cS.textContent = se.length; if (cN) cN.textContent = '0';
      elA.innerHTML = ay.length ? ay.map(function (x) {
        return '<li class="fav-item"><a href="' + ('/quran/' + x.s + '.html#a' + x.a).replace(/^\/quran/, 'quran') + '"><b>' + esc(x.nm || ('سورة ' + x.s)) + ' — ' + x.a + '</b><span>' + esc(x.txt || '') + '</span></a><button type="button" data-k="ayah" data-s="' + x.s + '" data-a="' + x.a + '" class="fav-del" aria-label="حذف">✕</button></li>';
      }).join('') : '<li class="fav-empty">لا آيات محفوظة بعد. افتح أي سورة واضغط رقم الآية.</li>';
      elS.innerHTML = se.length ? se.map(function (x) {
        return '<li class="fav-item"><a href="' + esc(x.u.replace(/^\//, '')) + '"><b>' + esc(x.ti || x.u) + '</b></a><button type="button" data-k="sec" data-u="' + esc(x.u) + '" class="fav-del" aria-label="حذف">✕</button></li>';
      }).join('') : '<li class="fav-empty">لا أقسام محفوظة بعد.</li>';
      elA.querySelectorAll('.fav-del').forEach(function (b) {
        b.addEventListener('click', function () { toggle({ t: 'ayah', s: +b.dataset.s, a: +b.dataset.a }); render(); });
      });
      elS.querySelectorAll('.fav-del').forEach(function (b) {
        b.addEventListener('click', function () { toggle({ t: 'sec', u: b.dataset.u }); render(); });
      });
    }
    render();
    var code = document.getElementById('fav-code'), exp = document.getElementById('fav-exp'), imp = document.getElementById('fav-imp'), clr = document.getElementById('fav-clear');
    function b64enc(s) { return btoa(unescape(encodeURIComponent(s))); }
    function b64dec(s) { return decodeURIComponent(escape(atob(s))); }
    if (exp) exp.addEventListener('click', function () {
      var f = favs(); code.value = f.length ? 'JANNAT1:' + b64enc(JSON.stringify(f)) : '';
      toast(f.length ? 'الكود جاهز: انسخه للجهاز الآخر' : 'لا يوجد محفوظ بعد');
    });
    if (imp) imp.addEventListener('click', function () {
      var v = (code.value || '').trim(); if (v.indexOf('JANNAT1:') !== 0) { toast('الكود غير صالح'); return; }
      try {
        var arr = JSON.parse(b64dec(v.slice(8)));
        if (!Array.isArray(arr)) throw 0;
        var cur = favs(), seen = {}; cur.forEach(function (x) { seen[key(x)] = 1; });
        arr.forEach(function (x) { if (x && x.t && !seen[key(x)]) { cur.push(x); seen[key(x)] = 1; } });
        wr(K_FAV, cur.slice(0, 300)); render(); toast('تم الاستيراد');
      } catch (e) { toast('الكود غير صالح'); }
    });
    if (clr) clr.addEventListener('click', function () {
      if (!favs().length) { toast('لا يوجد محفوظ'); return; }
      wr(K_FAV, []); render(); toast('تم حذف المحفوظ من هذا الجهاز');
    });
  }
  /* ── تسجيل عامل الخدمة (نفس نطاق الموقع) ── */
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', function () {
      try { navigator.serviceWorker.register(ROOT + 'sw.js', { scope: ROOT }).catch(function () {}); } catch (e) {}
    });
  }
})();
