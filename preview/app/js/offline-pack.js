/* القراءة من غير نت — نسخة ٢ (٢٥ ديسمبر ٢٠٢٦)
   زرارين في الإعدادات: واحد ينزّل نص المصحف (quran.json + meta.json)،
   وواحد ينزّل التفسير (tafsir.json) لوحده عشان مايتجبرش على حجم زيادة.

   التخزين في IndexedDB (مش في كاش الـservice worker) عشان النصوص تفضل
   موجودة حتى لو الـsw اتشال أو الكاش اتمسح. التحميل لو اتقطع بيكمّل من
   مكانه بطلب Range، مش من الأول. */
(function () {
  'use strict';
  var DB = 'qapp2-off', ST = 'files', dbp = null;
  var Q = ['data/quran.json', 'data/meta.json'];
  var TF = ['data/tafsir.json'];
  var uis = {};

  /* ---------- IndexedDB ---------- */
  function db() {
    if (dbp) return dbp;
    dbp = new Promise(function (res, rej) {
      var r = indexedDB.open(DB, 1);
      r.onupgradeneeded = function () { r.result.createObjectStore(ST); };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
    });
    return dbp;
  }
  function idbGet(k) {
    return db().then(function (d) {
      return new Promise(function (res, rej) {
        var t = d.transaction(ST, 'readonly').objectStore(ST).get(k);
        t.onsuccess = function () { res(t.result || null); };
        t.onerror = function () { rej(t.error); };
      });
    });
  }
  function idbPut(k, v) {
    return db().then(function (d) {
      return new Promise(function (res, rej) {
        var t = d.transaction(ST, 'readwrite').objectStore(ST).put(v, k);
        t.onsuccess = function () { res(true); };
        t.onerror = function () { rej(t.error); };
      });
    });
  }
  function blobText(b) {
    if (b.text) return b.text();
    return new Promise(function (res, rej) {
      var fr = new FileReader();
      fr.onload = function () { res(String(fr.result)); };
      fr.onerror = function () { rej(fr.error); };
      fr.readAsText(b);
    });
  }

  /* ---------- واجهة عامة ---------- */
  window.QSTORE = {
    pull: function (u, onp) { return pull(u, onp); },
    json: function (u) {
      return idbGet(u).then(function (rec) {
        if (!rec || !rec.done || !rec.text) return null;
        try { return JSON.parse(rec.text); } catch (e) { return null; }
      }).catch(function () { return null; });
    },
    has: function (u) {
      return idbGet(u).then(function (rec) { return !!(rec && rec.done); }).catch(function () { return false; });
    },
    size: function (u) {
      return idbGet(u).then(function (rec) { return rec ? (rec.total || rec.got || 0) : 0; }).catch(function () { return 0; });
    }
  };

  function T(a, e) { return (window.QI && QI.lang && QI.lang !== 'ar') ? e : a; }
  function ar(n) { return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }
  function mb(b) { return ar((b / 1048576).toFixed(1)); }
  function persist() { try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {} }

  /* ---------- تحميل بيكمّل من مكانه ---------- */
  function pull(url, onp) {
    return idbGet(url).then(function (rec) {
      if (rec && rec.done && rec.text) return rec.text;
      rec = rec && rec.got ? rec : { got: 0, total: 0, done: false, parts: [] };
      var headers = {};
      if (rec.got > 0) headers.Range = 'bytes=' + rec.got + '-';
      return fetch(url, { headers: headers, cache: 'no-store' }).then(function (r) {
        if (r.status !== 206 && r.status !== 200) throw new Error('http ' + r.status);
        if (rec.got > 0 && r.status !== 206) rec = { got: 0, total: 0, done: false, parts: [] };
        var len = +r.headers.get('Content-Length') || 0;
        rec.total = rec.got + len;
        if (!r.body || !r.body.getReader) {
          return r.arrayBuffer().then(function (buf) {
            rec.parts.push(buf); rec.got += buf.byteLength;
            if (onp) onp(rec.got, rec.total);
            return save(rec, url);
          });
        }
        var rd = r.body.getReader(), flush = 0;
        return (function pump() {
          return rd.read().then(function (x) {
            if (x.done) return save(rec, url);
            var ch = x.value;
            rec.parts.push(ch.buffer && ch.byteOffset === 0 && ch.byteLength === ch.buffer.byteLength ? ch.buffer : ch.slice().buffer);
            rec.got += ch.byteLength;
            flush += ch.byteLength;
            if (onp) onp(rec.got, rec.total);
            if (flush >= 131072) { flush = 0; return idbPut(url, rec).then(pump); }
            return pump();
          });
        })();
      });
    });
  }
  function save(rec, url) {
    var blob = new Blob(rec.parts);
    return blobText(blob).then(function (txt) {
      return idbPut(url, { got: rec.got, total: rec.got, done: true, text: txt }).then(function () { return txt; });
    });
  }

  /* ---------- رسم الحالة ---------- */
  function paint(key, st) {
    var u = uis[key];
    if (!u) return;
    var b = u.btn, s = u.stat, bar = u.bar, fill = u.fill;
    if (!b) return;
    if (st.busy) {
      b.disabled = true;
      b.textContent = T('جارٍ التنزيل… ' + ar(st.pct || 0) + '٪', 'Downloading…');
      if (bar) { bar.hidden = false; if (fill) fill.style.width = Math.max(3, st.pct || 3) + '%'; }
      if (s) s.textContent = st.got ? T(mb(st.got) + ' من ' + mb(st.total) + ' ميجا', mb(st.got) + ' of ' + mb(st.total) + ' MB') : T('بنبدأ…', 'Starting…');
      return;
    }
    if (bar) bar.hidden = true;
    b.disabled = !!st.done;
    b.classList.toggle('saved', !!st.done);
    if (st.done) {
      b.textContent = T('محفوظ على الجهاز ✓', 'Saved on device ✓');
      if (s) s.textContent = T('تقرأ من غير نت.', 'Read offline.');
    } else if (st.err) {
      b.textContent = T(st.title, st.titleEn);
      if (s) s.textContent = T('التحميل وقف — دوس تاني ونكمّل من مكانه.', 'Paused — tap again to resume.');
    } else {
      b.textContent = T(st.title, st.titleEn);
      if (s) s.textContent = st.size ? T('حجمه ' + mb(st.size) + ' ميجا — مرة واحدة.', mb(st.size) + ' MB — once.') : T('مرة واحدة.', 'Once.');
    }
  }

  function group(key, files, title, titleEn) {
    var st = { title: title, titleEn: titleEn, busy: false, done: false, size: 0, pct: 0, got: 0, total: 0, err: false };
    st.refresh = function () {
      return Promise.all(files.map(function (f) { return window.QSTORE.has(f); })).then(function (r) {
        st.done = r.every(Boolean);
        paint(key, st);
      });
    };
    st.start = function () {
      if (st.busy || st.done) return;
      st.busy = true; st.err = false; st.pct = 0; st.got = 0; st.total = 0;
      persist();
      paint(key, st);
      var i = 0, base = 0;
      function next() {
        if (i >= files.length) {
          st.busy = false;
          return st.refresh();
        }
        var f = files[i++];
        return pull(f, function (got, total) {
          st.got = base + got; st.total = base + total;
          st.pct = st.total ? Math.min(99, Math.round(st.got / st.total * 100)) : 0;
          paint(key, st);
        }).then(function () {
          base = st.total || base;
          return next();
        }).catch(function () {
          st.busy = false; st.err = true;
          paint(key, st);
        });
      }
      next();
    };
    return st;
  }

  function row(key, title, files, btnTitle, btnTitleEn) {
    var g = group(key, files, btnTitle, btnTitleEn);
    var sheet = document.getElementById('setSheet');
    if (!sheet) return null;
    var panel = sheet.querySelector('.panel') || sheet;
    var el = document.createElement('div');
    el.className = 'setrow setcol';
    el.innerHTML = '<span>' + title + '</span>' +
      '<div class="seg"><button type="button" class="opBtn" id="op-' + key + '"></button></div>' +
      '<div class="opbar" id="opbar-' + key + '" hidden><i id="opfill-' + key + '"></i></div>' +
      '<span class="opstat" id="opstat-' + key + '"></span>';
    var first = panel.querySelector('.setrow');
    if (first && first.parentNode) first.parentNode.insertBefore(el, first); else panel.appendChild(el);
    uis[key] = {
      btn: document.getElementById('op-' + key),
      bar: document.getElementById('opbar-' + key),
      fill: document.getElementById('opfill-' + key),
      stat: document.getElementById('opstat-' + key)
    };
    uis[key].btn.addEventListener('click', g.start);
    /* الحجم قبل التحميل */
    Promise.all(files.map(function (f) {
      return fetch(f, { method: 'HEAD' }).then(function (r) { return +r.headers.get('Content-Length') || 0; }).catch(function () { return 0; });
    })).then(function (sz) {
      g.size = sz.reduce(function (a, b) { return a + b; }, 0);
      paint(key, g);
    });
    g.refresh();
    return g;
  }

  function offlineBar() {
    if (document.getElementById('opOff')) return;
    var off = document.createElement('div');
    off.id = 'opOff';
    off.hidden = true;
    off.textContent = T('بدون نت · تقرأ من المحفوظ', 'Offline · reading from device');
    document.body.appendChild(off);
    function sync() { off.hidden = !!navigator.onLine; }
    window.addEventListener('online', sync);
    window.addEventListener('offline', sync);
    sync();
  }

  function init() {
    if (window.__offPack) return;
    window.__offPack = true;
    if (!document.getElementById('setSheet')) return;
    row('q', T('القراءة من غير نت', 'Offline reading'), Q,
      T('نزّل القرآن للقراءة من غير نت', 'Download Quran for offline'), 'Download Quran for offline');
    row('t', T('التفسير من غير نت', 'Offline tafsir'), TF,
      T('نزّل التفسير', 'Download tafsir'), 'Download tafsir');
    offlineBar();
    persist();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
