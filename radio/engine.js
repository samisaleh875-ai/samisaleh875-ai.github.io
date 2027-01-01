/*!
 * engine.js — نواة تشغيل الإذاعة لصفحة /radio/ في موقع جَنَّة القرءان.
 *
 * الأصل: مشروع melied/quran-radio — https://github.com/melied/quran-radio (ترخيص MIT).
 * الملف ده اقتباس معدَّل من player داخل public/preview.html في المشروع الأصلي:
 *   startStream · stopStream · scheduleRetry · changeRadio · updateMediaSession · sleepSet
 * الترخيص الكامل: radio/vendor/quran-radio/LICENSE — والتفاصيل: PROVENANCE.md
 *
 * اللي اتغيّر عن الأصل (باقي التفاصيل في PROVENANCE.md):
 *   • المحطات بقت تيجي من عناصر الصفحة المولّدة من radio/stations.json، مش من مصفوفة مكتوبة في الكود.
 *   • إضافة دعم HLS (m3u8) عبر hls.js للبث الرسمي المصري.
 *   • إضافة مراقب تعليق (watchdog) للبث اللي بيقف من غير ما يبعت error.
 *   • الإيقاف بيرجّع نفس المحطة عند التشغيل، ومش بيعيد التحميل إلا لما الصوت يتطلب ذلك.
 *   • كل النصوص عربية، والواجهة بتتحدّث من غير ما تعتمد على Font Awesome.
 *
 * الاستخدام:
 *   var eng = JannatRadioEngine.create({ audio: el, hlsUrl: '/js/hls.light.min.js',
 *                                        onState: fn, onStation: fn, onFailover: fn });
 *   eng.play({ id, name, sub, src, official });
 *   eng.toggle(); eng.stop(); eng.setVolume(80); eng.toggleMute(); eng.sleep(30);
 */
(function (global) {
  'use strict';

  var HLS_TIMEOUT = 12000;

  function create(opts) {
    opts = opts || {};
    var audio = opts.audio;
    if (!audio) { throw new Error('JannatRadioEngine: مفيش عنصر صوت'); }
    var hlsUrl = opts.hlsUrl || '/js/hls.light.min.js';
    var onState = opts.onState || function () {};
    var onStation = opts.onStation || function () {};
    var onFailover = opts.onFailover || function () {};
    var listProvider = opts.stations || function () { return []; };

    var cur = null;              /* المحطة الحالية */
    var wantPlaying = false;     /* نية المستخدم — هي اللي بتقرر إعادة الاتصال */
    var tries = 0, retryTimer = null, watchdog = null;
    var MAX_TRIES = 4;           /* ٤ محاولات على نفس المصدر، وبعدها تحويل تلقائي */
    var BACKOFF = [1500, 3000, 6000, 12000];
    var lastTime = -1, stalled = 0;
    var hlsLib = null, hlsInst = null;
    var failed = [];             /* مصادر فشلت في الجلسة دي */
    var sleepEndAt = 0, sleepTick = null, sleepBaseVol = null;
    var state = 'idle';          /* idle | connecting | playing | reconnecting | stopped | error */
    var TAB_ID = Math.random().toString(36).slice(2);
    var chan = null;

    function setState(s, extra) {
      state = s;
      onState(s, extra || {});
    }

    function clearRetry() { if (retryTimer) { clearTimeout(retryTimer); retryTimer = null; } }

    function destroyHls() {
      if (hlsInst) { try { hlsInst.destroy(); } catch (e) {} hlsInst = null; }
    }

    /* ---------- HLS ---------- */
    function playHls(src, done) {
      if (!(global.MediaSource || global.ManagedMediaSource)) { done(new Error('hls-unsupported')); return; }
      function start() {
        try {
          destroyHls();
          hlsInst = new global.Hls({ enableWorker: true, lowLatencyMode: false });
          hlsInst.loadSource(src);
          hlsInst.attachMedia(audio);
          hlsInst.on(global.Hls.Events.MANIFEST_PARSED, function () { done(null); });
          hlsInst.on(global.Hls.Events.ERROR, function (ev, d) {
            if (d && d.fatal) { done(new Error('hls-' + (d.details || 'fatal'))); }
          });
        } catch (e) { done(e); }
      }
      if (global.Hls) { start(); return; }
      if (hlsLib) { hlsLib.addEventListener('load', start); return; }
      hlsLib = document.createElement('script');
      hlsLib.src = hlsUrl;
      hlsLib.addEventListener('load', start);
      hlsLib.addEventListener('error', function () { done(new Error('hls-lib')); });
      document.head.appendChild(hlsLib);
    }

    function isHls(src) { return /\.m3u8(\?|$)/i.test(src || ''); }

    /* ---------- التشغيل ---------- */
    function play(item) {
      if (!item || !item.src) { return; }
      var same = cur && cur.id === item.id;
      cur = item;
      wantPlaying = true;
      tries = 0;
      clearRetry();
      failed = failed.filter(function (f) { return f !== item.src; });
      onStation(item, { same: !!same });
      setState('connecting', { station: item });
      updateMediaSession('playing');
      start();
    }

    function start() {
      if (!cur) { return; }
      clearRetry();
      destroyHls();
      setState(tries ? 'reconnecting' : 'connecting', { tries: tries, station: cur });

      if (isHls(cur.src)) {
        playHls(cur.src, function (err) {
          if (err) { fail(err); return; }
          audio.play().then(function () { playing(); })['catch'](function (e) { onPlayError(e); });
        });
        return;
      }

      /* البث المباشر مالوش بافر نستأنف منه: كل تشغيل بياخد المصدر من جديد */
      audio.src = cur.src;
      audio.load();
      var p;
      try { p = audio.play(); } catch (e) { fail(e); return; }
      if (p && p.then) { p.then(function () { playing(); })['catch'](function (e) { onPlayError(e); }); }
    }

    function playing() {
      tries = 0;
      failed = failed.filter(function (f) { return f !== (cur && cur.src); });
      lastTime = audio.currentTime;
      stalled = 0;
      setState('playing', { station: cur });
      updateMediaSession('playing');
    }

    function onPlayError(err) {
      var name = (err && err.name) || '';
      if (name === 'NotAllowedError') {
        wantPlaying = false;
        setState('blocked', { station: cur });
        return;
      }
      if (name === 'AbortError') { return; }   /* إيقاف مقصود */
      fail(err);
    }

    function fail(err) {
      var msg = String((err && err.message) || err || '');
      if (msg === 'hls-lib' || msg === 'hls-unsupported') {
        wantPlaying = false;
        destroyHls();
        setState('hls-unavailable', { station: cur, error: msg });
        updateMediaSession('none');
        return;
      }
      if (!wantPlaying) { return; }
      if (tries < MAX_TRIES) {
        tries++;
        var delay = BACKOFF[tries - 1] || 8000;
        setState('reconnecting', { tries: tries, max: MAX_TRIES, error: String((err && err.message) || err || '') });
        clearRetry();
        retryTimer = setTimeout(start, delay);
        return;
      }
      failover(err);
    }

    /* تحويل تلقائي لمحطة تانية شغالة — من نفس قائمة الصفحة */
    function failover(err) {
      var all = (listProvider() || []).filter(function (s) { return s && s.src && s.src !== (cur && cur.src); });
      if (cur) { failed.push(cur.src); }
      var next = null;
      for (var i = 0; i < all.length; i++) {
        if (failed.indexOf(all[i].src) < 0) { next = all[i]; break; }
      }
      if (!next) {
        wantPlaying = false;
        setState('error', { station: cur, error: String((err && err.message) || err || '') });
        updateMediaSession('none');
        return;
      }
      tries = 0;
      clearRetry();
      cur = next;
      onFailover(next);
      onStation(next, { failover: true });
      setState('reconnecting', { station: next, failover: true });
      start();
    }

    /* ---------- الإيقاف الحقيقي ---------- */
    function stop(reason) {
      wantPlaying = false;
      tries = 0;
      clearRetry();
      /* الترتيب مهم: وقف الصوت الأول، وبعدين نفكّ HLS، وبعدين نشيل المصدر */
      try { audio.pause(); } catch (e) {}
      destroyHls();
      try { audio.removeAttribute('src'); } catch (e) {}
      try { audio.srcObject = null; } catch (e) {}
      try { audio.load(); } catch (e) {}
      /* لو hls.js رجّع التشغيل بعد التفكيك، نأكد الوقوف مرة تانية */
      setTimeout(function () {
        if (!wantPlaying && !audio.paused) { try { audio.pause(); } catch (e) {} }
      }, 250);
      lastTime = -1; stalled = 0;
      updateMediaSession('none');
      setState('stopped', { station: cur, reason: reason || 'user' });
    }

    function toggle() { if (wantPlaying && !audio.paused) { stop('user'); } else { play(cur); } }

    /* ---------- الصوت ---------- */
    function setVolume(v) {
      v = Math.max(0, Math.min(100, parseInt(v, 10) || 0));
      audio.volume = v / 100;
      audio.muted = v === 0;
      return v;
    }
    function toggleMute() { audio.muted = !audio.muted; return audio.muted; }

    /* ---------- MediaSession ---------- */
    function updateMediaSession(playbackState) {
      if (!('mediaSession' in navigator)) { return; }
      try {
        if (cur && global.MediaMetadata) {
          navigator.mediaSession.metadata = new global.MediaMetadata({
            title: cur.name || 'إذاعة القرآن الكريم',
            artist: cur.sub || 'جَنَّةُ القُرءانِ',
            album: 'الإذاعة الإسلامية'
          });
        }
        navigator.mediaSession.playbackState = playbackState;
      } catch (e) {}
    }
    if ('mediaSession' in navigator) {
      try {
        navigator.mediaSession.setActionHandler('play', function () { play(cur); });
        navigator.mediaSession.setActionHandler('pause', function () { stop('mediaSession'); });
        navigator.mediaSession.setActionHandler('stop', function () { stop('mediaSession'); });
        navigator.mediaSession.setActionHandler('nexttrack', function () { step(1); });
        navigator.mediaSession.setActionHandler('previoustrack', function () { step(-1); });
      } catch (e) {}
    }

    function step(dir) {
      var all = listProvider() || [];
      if (!all.length || !cur) { return; }
      var i = 0;
      for (var k = 0; k < all.length; k++) { if (all[k].src === cur.src) { i = k; break; } }
      var n = (i + dir + all.length) % all.length;
      play(all[n]);
    }

    /* ---------- أحداث عنصر الصوت ---------- */
    audio.addEventListener('playing', function () { if (wantPlaying) { playing(); } });
    audio.addEventListener('waiting', function () { if (wantPlaying) { setState('reconnecting', { station: cur, buffering: true }); } });
    audio.addEventListener('pause', function () {
      if (!wantPlaying) { updateMediaSession('none'); }
    });
    ['error', 'stalled', 'ended', 'abort'].forEach(function (evt) {
      audio.addEventListener(evt, function () {
        if (!wantPlaying) { return; }
        if (evt === 'abort') { return; }
        fail(new Error(evt));
      });
    });
    global.addEventListener('online', function () {
      if (wantPlaying && retryTimer) { tries = 0; start(); }
    });

    /* مراقب التعليق: بث بيسكت من غير error */
    watchdog = setInterval(function () {
      if (!wantPlaying || audio.paused) { return; }
      if (audio.currentTime === lastTime) {
        stalled += 3;
        if (stalled >= 21) { stalled = 0; fail(new Error('stalled')); }
      } else { lastTime = audio.currentTime; stalled = 0; }
    }, 3000);

    /* ---------- مؤقت النوم ---------- */
    function sleep(minutes) {
      sleepCancel(true);
      if (!minutes) { return; }
      sleepBaseVol = audio.volume;
      sleepEndAt = Date.now() + minutes * 60000;
      sleepTick = setInterval(function () {
        var remain = sleepEndAt - Date.now();
        if (remain <= 0) {
          sleepCancel(true);
          if (wantPlaying) { stop('sleep'); }
          onState('sleep-done', {});
          return;
        }
        if (remain <= 15000 && sleepBaseVol !== null) {
          audio.volume = Math.max(0, sleepBaseVol * (remain / 15000));
        }
        onState('sleep-tick', { remain: remain });
      }, 1000);
      onState('sleep-set', { minutes: minutes });
    }
    function sleepCancel(silent) {
      if (sleepTick) { clearInterval(sleepTick); sleepTick = null; }
      sleepEndAt = 0;
      if (sleepBaseVol !== null) { audio.volume = sleepBaseVol; sleepBaseVol = null; }
      if (!silent) { onState('sleep-off', {}); }
    }

    /* ---------- تبويب واحد بيشغّل ---------- */
    try {
      if ('BroadcastChannel' in global) {
        chan = new BroadcastChannel('jannat-radio');
        chan.onmessage = function (ev) {
          var m = ev.data || {};
          if (m.type === 'play' && m.tab !== TAB_ID && wantPlaying) {
            wantPlaying = false;
            clearRetry();
            try { audio.pause(); } catch (e) {}
            setState('other-tab', {});
          }
        };
      }
    } catch (e) { chan = null; }
    var origPlay = play;
    play = function (item) { origPlay(item); if (chan) { try { chan.postMessage({ type: 'play', tab: TAB_ID }); } catch (e) {} } };

    return {
      play: play,
      toggle: toggle,
      stop: stop,
      start: start,
      setVolume: setVolume,
      toggleMute: toggleMute,
      sleep: sleep,
      sleepCancel: sleepCancel,
      next: function () { step(1); },
      prev: function () { step(-1); },
      get station() { return cur; },
      get state() { return state; },
      get playing() { return wantPlaying && !audio.paused; },
      get muted() { return audio.muted; }
    };
  }

  global.JannatRadioEngine = { create: create };
})(window);
