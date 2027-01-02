/* jn-reader: عارض PDF داخل الموقع — ES5 + dynamic import لـ pdf.js 4.4.168 */
(function () {
  'use strict';
  var PDFJS = '/assets/vendor/pdfjs/pdf.min.mjs';
  var WORKER = '/assets/vendor/pdfjs/pdf.worker.min.mjs';
  var CACHE = 'jn-books-v1';

  function ar(n) {
    return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; });
  }
  function el(id) { return document.getElementById(id); }

  var root = document.getElementById('jn-reader');
  if (!root) { return; }
  var PDF_URL = root.getAttribute('data-pdf');
  var state = { doc: null, page: 1, pages: 0, zoom: 1, fit: true, rendering: false, pending: null };

  var cv = el('jn-rd-canvas');
  var ctx = cv ? cv.getContext('2d') : null;
  var status = el('jn-rd-status');
  var prevB = el('jn-rd-prev'), nextB = el('jn-rd-next'), zin = el('jn-rd-zin'), zout = el('jn-rd-zout'),
      fitB = el('jn-rd-fit'), goB = el('jn-rd-go'), pin = el('jn-rd-page'), pcount = el('jn-rd-count'),
      tocBox = el('jn-rd-toc'), tocBtn = el('jn-rd-tocbtn');

  function say(t, bad) {
    if (!status) { return; }
    status.textContent = t || '';
    status.className = 'jn-rd-status' + (bad ? ' jn-rd-err' : '');
  }

  /* ---------- تحميل الملف: كاش أولًا (أوفلاين) ثم الشبكة ---------- */
  function loadBytes(url) {
    if (!window.caches) { return fetch(url, { mode: 'cors' }).then(function (r) { return r.arrayBuffer(); }); }
    var req = new Request(url, { mode: 'cors', credentials: 'omit' });
    return caches.open(CACHE).then(function (c) {
      return c.match(req).then(function (hit) {
        if (hit) { return hit.arrayBuffer(); }
        return fetch(req).then(function (r) {
          if (!r || !r.ok) { throw new Error('HTTP ' + (r ? r.status : 0)); }
          return c.put(req, r.clone()).then(function () {
            return r.arrayBuffer();
          }).catch(function () { return r.arrayBuffer(); });
        });
      });
    });
  }

  function loadLib() {
    return import(PDFJS).then(function (m) {
      try { m.GlobalWorkerOptions.workerSrc = WORKER; } catch (e) {}
      return m;
    });
  }

  function fitWidthScale(page) {
    var stage = document.querySelector('.jn-rd-stage');
    var avail = (stage ? stage.clientWidth : root.clientWidth) - 16;
    var vp = page.getViewport({ scale: 1 });
    var s = avail / vp.width;
    return Math.max(0.2, Math.min(3, s));
  }

  function render() {
    if (!state.doc) { return; }
    if (state.rendering) { state.pending = state.page; return; }
    state.rendering = true;
    var n = state.page;
    state.doc.getPage(n).then(function (page) {
      var scale = state.fit ? fitWidthScale(page) : state.zoom;
      if (!state.fit) { scale = state.zoom; }
      state.lastScale = scale;
      var vp = page.getViewport({ scale: scale });
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.floor(vp.width * dpr);
      cv.height = Math.floor(vp.height * dpr);
      cv.style.width = Math.floor(vp.width) + 'px';
      cv.style.height = Math.floor(vp.height) + 'px';
      return page.render({ canvasContext: ctx, viewport: vp, transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : null }).promise;
    }).then(function () {
      state.rendering = false;
      if (pcount) { pcount.textContent = ar(state.page) + ' / ' + ar(state.pages) + '  (' + state.page + '/' + state.pages + ')'; }
      if (pin) { pin.value = state.page; }
      if (prevB) { prevB.disabled = state.page <= 1; }
      if (nextB) { nextB.disabled = state.page >= state.pages; }
      if (state.pending && state.pending !== state.page) { var p = state.pending; state.pending = null; go(p); }
    }).catch(function (e) {
      state.rendering = false;
      say('تعذّر عرض الصفحة: ' + (e && e.message ? e.message : e), true);
    });
  }

  function go(n) {
    n = Math.max(1, Math.min(state.pages || 1, n | 0));
    if (n === state.page && cv && cv.width) { return; }
    state.page = n;
    render();
  }

  function buildToc(doc) {
    if (!tocBox || !tocBtn) { return; }
    doc.getOutline().then(function (items) {
      if (!items || !items.length) { return; }
      tocBtn.hidden = false;
      var ul = document.createElement('ul');
      function walk(list, host, depth) {
        for (var i = 0; i < list.length && i < 200; i++) {
          (function (it) {
            var li = document.createElement('li');
            var b = document.createElement('button');
            b.type = 'button';
            b.textContent = it.title;
            b.style.paddingRight = (depth * 14) + 'px';
            b.onclick = function () {
              if (!it.dest) { return; }
              var d = it.dest;
              if (typeof d === 'string') {
                doc.getDestination(d).then(function (arr) {
                  if (!arr) { return; }
                  doc.getPageIndex(arr[0]).then(function (idx) { go(idx + 1); });
                });
              } else if (d && d.length) {
                doc.getPageIndex(d[0]).then(function (idx) { go(idx + 1); });
              }
            };
            li.appendChild(b);
            host.appendChild(li);
            if (it.items && it.items.length) { var sub = document.createElement('ul'); host.appendChild(sub); walk(it.items, sub, depth + 1); }
          }(items[i]));
        }
      }
      walk(items, ul, 0);
      tocBox.appendChild(ul);
    }).catch(function () {});
  }

  /* ---------- الأحداث ---------- */
  if (prevB) { prevB.onclick = function () { go(state.page - 1); }; }
  if (nextB) { nextB.onclick = function () { go(state.page + 1); }; }
  function curScale() { return state.fit ? (state.lastScale || 1) : state.zoom; }
  if (zin) { zin.onclick = function () { var s0 = curScale(); state.fit = false; state.zoom = Math.min(4, s0 * 1.25); render(); }; }
  if (zout) { zout.onclick = function () { var s0 = curScale(); state.fit = false; state.zoom = Math.max(0.2, s0 / 1.25); render(); }; }
  if (fitB) { fitB.onclick = function () { state.fit = true; render(); }; }
  if (goB) { goB.onclick = function () { if (pin) { go(parseInt(pin.value, 10) || 1); } }; }
  if (pin) { pin.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); go(parseInt(pin.value, 10) || 1); } }; }
  if (tocBtn) { tocBtn.onclick = function () { if (tocBox) { tocBox.hidden = !tocBox.hidden; } }; }
  document.addEventListener('keydown', function (e) {
    if (e.target && /input|textarea/i.test(e.target.tagName)) { return; }
    if (e.key === 'ArrowLeft') { go(state.page + 1); }
    if (e.key === 'ArrowRight') { go(state.page - 1); }
  });
  /* تقليب بالإصبع */
  var sx = 0, sy = 0;
  var stage = document.querySelector('.jn-rd-stage');
  if (stage) {
    stage.addEventListener('touchstart', function (e) { var t = e.touches[0]; sx = t.clientX; sy = t.clientY; }, { passive: true });
    stage.addEventListener('touchend', function (e) {
      var t = e.changedTouches[0]; var dx = t.clientX - sx, dy = t.clientY - sy;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) { go(dx > 0 ? state.page - 1 : state.page + 1); }
    }, { passive: true });
  }
  var rt = null;
  window.addEventListener('resize', function () {
    if (!state.fit) { return; }
    clearTimeout(rt); rt = setTimeout(render, 250);
  });

  /* ---------- التشغيل ---------- */
  say('جارٍ تحميل الكتاب…');
  var t0 = Date.now();
  function bgCache(url) {
    if (!window.caches) { return; }
    caches.open(CACHE).then(function (c) {
      c.match(url).then(function (hit) {
        if (hit) { return; }
        fetch(url).then(function (r) { if (r && r.ok) { c.put(url, r.clone()).catch(function () {}); } }).catch(function () {});
      });
    }).catch(function () {});
  }

  /* تنزيل واحد بس: الملف بيتخزّن في الكاش ومنه لـpdf.js.
     (وضع Range على jsDelivr بيفشل بسبب CORS فيرجّع الملف كامل — فبنستخدم مسار واحد) */
  function openDoc(pdfjs) {
    return loadBytes(PDF_URL).then(function (buf) {
      return pdfjs.getDocument({ data: new Uint8Array(buf) }).promise;
    });
  }

  loadLib().then(function (pdfjs) {
    return openDoc(pdfjs);
  }).then(function (doc) {
    state.doc = doc;
    state.pages = doc.numPages;
    if (pcount) { pcount.textContent = ar(1) + ' / ' + ar(state.pages) + '  (1/' + state.pages + ')'; }
    say('الكتاب جاهز · ' + ar(state.pages) + ' صفحة (' + state.pages + ') · ' + Math.round((Date.now() - t0) / 100) / 10 + ' ث');
    render();
    buildToc(doc);
    root.setAttribute('data-ready', '1');
  }).catch(function (e) {
    say('تعذّر فتح الكتاب: ' + (e && e.message ? e.message : e) + ' — جرّب تحديث الصفحة.', true);
  });
}());
