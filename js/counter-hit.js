/* عدّاد جَنَّة — قراءة من /counters.json (ملف ستاتيك، صفر طلبات Worker للقراءة)
   والكتابة بس هي اللي بتلمس الخدمة: زيارة واحدة في الجلسة + ضغطة تحميل.
   الضغطات بتتجمّع في localStorage وبتتبعت في طلب واحد كل ٣٠ ثانية (أو عند إغلاق الصفحة).
   لو الخدمة واقعة، الأرقام الستاتيك تفضل ظاهرة — العدّاد ما بيختفيش. */
(function () {
  'use strict';
  /* DISABLED: العدّاد الخارجي (workers.dev) اتشال بأمر سامي — الأرقام تتحسب محليًا. */
  return;
  var SVC = 'https://sami-counters.samisaleh875.workers.dev/api/count';
  var SITE = 'quran';
  var LS = 'jn_q_v1';
  var SS = 'jn_seen_v1';
  var VIDK = 'jn_vid_v1';

  // معرّف زائر دائم — الخدمة بترفض أي ضغطة من غير vid (قاعدة ٢١ ديسمبر)
  function vid() {
    try {
      var v = localStorage.getItem(VIDK);
      if (!v) {
        v = 'j' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
        localStorage.setItem(VIDK, v);
      }
      return v;
    } catch (e) { return ''; }
  }

  function isInternal() {
    try {
      if (location.search.indexOf('internal=1') >= 0) return true;
      if (localStorage.getItem('sami_internal') === '1') return true;
    } catch (e) {}
    return false;
  }
  function readQ() {
    try { return JSON.parse(localStorage.getItem(LS) || '{}') || {}; } catch (e) { return {}; }
  }
  function writeQ(q) {
    try { localStorage.setItem(LS, JSON.stringify(q)); } catch (e) {}
  }
  function add(type) {
    var q = readQ();
    q[type] = (Number(q[type]) || 0) + 1;
    writeQ(q);
  }
  function flush(sync) {
    var q = readQ();
    var v = Number(q.view) || 0, d = Number(q.download) || 0;
    if (!v && !d) return;
    // نصفّر الطابور قبل الإرسال، ونرجّعه لو فشل
    writeQ({});
    function send(type, n) {
      if (!n) return;
      var url = SVC + '?site=' + SITE + '&type=' + type + '&n=' + n + '&vid=' + encodeURIComponent(vid());
      fetch(url, { method: 'POST', keepalive: !!sync, mode: 'cors' }).then(function (r) {
        if (!r.ok) throw new Error('bad');
      }).catch(function () {
        var back = readQ();
        back[type] = (Number(back[type]) || 0) + n;
        writeQ(back);
      });
    }
    send('view', v);
    send('download', d);
  }

  if (isInternal()) return;

  // زيارة واحدة في الجلسة
  try {
    if (!sessionStorage.getItem(SS)) {
      sessionStorage.setItem(SS, '1');
      add('view');
    }
  } catch (e) { add('view'); }

  // ضغطة تحميل حقيقية (APK)
  document.addEventListener('click', function (ev) {
    var a = ev.target && ev.target.closest ? ev.target.closest('a[href]') : null;
    if (!a) return;
    var h = a.getAttribute('href') || '';
    if (/\.apk(\?|$)/i.test(h) || a.hasAttribute('data-apk-download')) {
      add('download');
      setTimeout(function () { flush(false); }, 800);
    }
  }, true);

  setInterval(function () { flush(false); }, 30000);
  window.addEventListener('pagehide', function () { flush(true); });
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') flush(true);
  });
})();
