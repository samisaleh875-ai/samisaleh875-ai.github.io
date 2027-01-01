/* ============================================================
   جَنَّة القرءان — موجة التلاوة (WaveSurfer)
   لا تُحمَّل المكتبة إلا عند أول تشغيل فعلي. لو فشل التحميل أو لم يوجد
   ملف صوت، يبقى المشغل العادي كما هو (بديل رحب).
   ============================================================ */
(function () {
  'use strict';

  var ROOT = window.JN_ROOT || '';
  var audio = document.querySelector('audio[data-waveform]');
  var host = document.getElementById('jnWave');
  if (!audio || !host) return;

  var started = false;

  function srcOf() {
    return audio.currentSrc || audio.getAttribute('src') || '';
  }

  function upgrade() {
    if (started) return;
    var src = srcOf();
    if (!src || src === 'undefined') return;
    started = true;

    var s = document.createElement('script');
    s.src = ROOT + 'assets/js/vendor/wavesurfer.min.js';
    s.onerror = function () { host.hidden = true; };
    s.onload = function () {
      if (!window.WaveSurfer) { host.hidden = true; return; }
      try {
        var ws = window.WaveSurfer.create({
          container: host,
          url: src,
          height: 46,
          waveColor: 'rgba(233,196,111,.38)',
          progressColor: '#e9c46f',
          cursorColor: '#f5c451',
          barWidth: 2,
          barGap: 2,
          barRadius: 2,
          normalize: true
        });
        host.hidden = false;
        host.removeAttribute('aria-hidden');
        window.__wavesurfer = ws;
        ws.on('error', function () { host.hidden = true; });
      } catch (e) {
        host.hidden = true;   /* البديل: مشغل الصوت العادي */
      }
    };
    document.head.appendChild(s);
  }

  audio.addEventListener('play', upgrade, { once: true });
  var btn = document.getElementById('jnPlay');
  if (btn) btn.addEventListener('click', upgrade, true);
})();
