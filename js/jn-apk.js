/* عدّاد تنزيل الـAPK — للصفحات اللي مش محمّلة js/jn-bar.js (الرئيسية وصفحات التطبيق وغيرها).
   نفس مفاتيح jn-bar.js بالظبط: ضغطة = زيادة واحدة على مفتاح quran، وطابور يشتغل والخدمة واقعة.
   لو jn-bar.js موجود على الصفحة، الحارس window.__jnApkCount بيمنع العدّ المزدوج. */
(function () {
  "use strict";
  if (window.__jnApkCount) return; window.__jnApkCount = 1;
  var SVC = 'https://sami-counters.samisaleh875.workers.dev/api/count';
  var SITE = 'quran';
  var QK = 'jn.apk.q';

  function vid() {
    try {
      var v = localStorage.getItem('jn_vid_v1');
      if (!v) { v = 'j' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10); localStorage.setItem('jn_vid_v1', v); }
      return v;
    } catch (e) { return ''; }
  }
  function readQ() { try { return Number(localStorage.getItem(QK)) || 0; } catch (e) { return 0; } }
  function writeQ(n) { try { localStorage.setItem(QK, String(n)); } catch (e) {} }

  var flushing = false, tries = 0;
  function flush() {
    var n = readQ();
    if (!n || flushing) return;
    flushing = true;
    var url = SVC + '?site=' + SITE + '&type=download&n=' + n + '&vid=' + encodeURIComponent(vid());
    fetch(url, { method: 'POST', mode: 'cors', cache: 'no-store' })
      .then(function (r) {
        if (!r.ok) throw new Error('bad');
        writeQ(Math.max(0, readQ() - n));   /* بنخصم بعد ما الإرسال ينجح، مش قبله */
        tries = 0; flushing = false;
      })
      .catch(function () {
        flushing = false;                   /* الطابور بيفضل زي ما هو */
        if (tries < 20) { tries++; setTimeout(flush, Math.min(60000, 5000 * tries)); }
      });
  }

  /* زيادة فورية في الرقم المعروض على الصفحة، لو موجود */
  function bumpDisplay() {
    var els = [document.getElementById('ctr-dl'), document.getElementById('aCntDl')];
    for (var i = 0; i < els.length; i++) {
      var el = els[i]; if (!el) continue;
      var t = el.textContent || '';
      var m = t.match(/[0-9٠-٩]+/);
      if (!m) continue;
      var isAr = /[٠-٩]/.test(m[0]);
      var cur = isAr
        ? Number(m[0].replace(/[٠-٩]/g, function (ch) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(ch); })) || 0
        : Number(m[0]) || 0;
      if (!cur) continue;
      el.textContent = t.replace(m[0], isAr
        ? String(cur + 1).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.charAt(Number(d)); })
        : String(cur + 1));
    }
  }

  document.addEventListener('click', function (ev) {
    var a = ev.target && ev.target.closest ? ev.target.closest('a[href]') : null;
    if (!a) return;
    var h = a.getAttribute('href') || '';
    if (!(/\.apk(\?|$)/i.test(h) || a.hasAttribute('data-apk-download'))) return;
    writeQ(readQ() + 1);
    bumpDisplay();
    flush();
  }, true);

  window.addEventListener('online', flush);
  flush();                                  /* أي ضغطة قديمة ما اتبعتتش تتبعت دلوقتي */
})();
