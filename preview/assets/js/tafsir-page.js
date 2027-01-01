/* صفحة تفسير سورة: تجلب الأجزاء عند الطلب وتخزّنها للعمل بلا نت. */
(function () {
  'use strict';
  var box = document.getElementById('tfBody');
  if (!box) return;
  var n = box.getAttribute('data-surah');
  var parts = parseInt(box.getAttribute('data-parts') || '1', 10);
  var NAMES = [['muyassar','التفسير الميسر'],['saadi','تيسير الكريم الرحمن'],['ibn-kathir','تفسير ابن كثير'],
               ['tabari','جامع البيان (الطبري)'],['qurtubi','الجامع لأحكام القرآن (القرطبي)'],['jalalayn','تفسير الجلالين']];
  var AR = '٠١٢٣٤٥٦٧٨٩';
  function ar(v) { return String(v).replace(/[0-9]/g, function (d) { return AR[+d]; }); }
  function esc(t) { return String(t == null ? '' : t); }
  var status = document.getElementById('tfStatus');
  var CACHE = 'tafsir-v1';

  function partUrl(i) {
    return '../tafsir/data/s' + ('00' + n).slice(-3) + '-' + i + '.json';
  }
  function fetchPart(i) {
    var url = partUrl(i);
    return fetch(url, { credentials: 'same-origin' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.clone().json().then(function (d) {
        if (window.caches && caches.open) caches.open(CACHE).then(function (c) { c.put(url, r); }).catch(function () {});
        return d;
      });
    }).catch(function (e) {
      if (window.caches && caches.match) {
        return caches.match(url).then(function (hit) {
          if (hit) return hit.json();
          throw e;
        });
      }
      throw e;
    });
  }
  function render(list) {
    var frag = document.createDocumentFragment();
    list.forEach(function (rec) {
      var d = document.createElement('div'); d.className = 't'; d.id = 'a' + rec.a;
      var nn = document.createElement('p'); nn.className = 'n'; nn.textContent = 'الآية ' + ar(rec.a); d.appendChild(nn);
      var ay = document.createElement('p'); ay.className = 'ay'; ay.textContent = esc(rec.t); d.appendChild(ay);
      NAMES.forEach(function (pair) {
        var txt = rec.x && rec.x[pair[0]];
        if (!txt) return;
        var b = document.createElement('div'); b.className = 'tfbox';
        var ed = document.createElement('p'); ed.className = 'ed'; ed.textContent = pair[1]; b.appendChild(ed);
        var tf = document.createElement('p'); tf.className = 'tf'; tf.textContent = txt; b.appendChild(tf);
        d.appendChild(b);
      });
      frag.appendChild(d);
    });
    box.appendChild(frag);
  }
  function done() { if (status && status.parentNode) status.parentNode.removeChild(status); }
  var i = 1;
  function step() {
    if (i > parts) { done(); return; }
    fetchPart(i).then(function (list) {
      render(list); i++;
      if (status) status.textContent = 'جارٍ تحميل التفسير… (' + ar(Math.min(i - 1, parts)) + ' من ' + ar(parts) + ')';
      step();
    }).catch(function () {
      if (status) {
        status.textContent = 'محتاج نت لتحميل التفسير — نص القرآن شغال.';
        status.style.color = '#7A1F1F';
      }
    });
  }
  step();
})();
