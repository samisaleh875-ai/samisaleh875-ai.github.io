/* ==========================================================================
   jn-tasmee.js — التسميع الصوتي · جَنَّةُ القُرءَانِ
   --------------------------------------------------------------------------
   بتسجّل تلاوتك من الميكروفون، تحوّلها لنص على الجهاز نفسه (Whisper عبر
   transformers.js — من /app/js/tasme.js)، وتقارنها بكلمات الآية كلمة بكلمة،
   وتوريك النسبة والكلمات الناقصة أو المستبدلة.
   • الصوت ما بيطلعش لأي خادم — التحليل كله في المتصفح.
   • النموذج بيتنزّل مرة واحدة (٦٣ ميجا) وبيتخزن في المتصفح.
   • المقارنة على مستوى الكلمة، مش التجويد (مدّ/غنّة/إدغام) — وده مكتوب للزائر.
   ========================================================================== */
(function () {
  'use strict';
  var EN = (document.documentElement.lang || 'ar').indexOf('en') === 0;
  function T(a, e) { return EN ? e : a; }
  function ar(n) { return String(n).replace(/[0-9]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'[+c]; }); }
  function num(n) { return EN ? String(n) : ar(n); }

  var S = 1, A = 1, ayahText = '', stream = null, rec = null, chunks = [], busy = false;

  function el(id) { return document.getElementById(id); }
  function say(t) { var m = el('tsMsg'); if (m) m.textContent = t; }

  function surahName(n) {
    try { if (window.WNM && window.WNM[n - 1]) return window.WNM[n - 1]; } catch (e) {}
    return num(n);
  }

  /* ---------- جلب نص الآية من صفحة السورة نفسها (نص الموقع، مش نسخة تانية) ---------- */
  function loadAyah(s, a) {
    return fetch('/quran/' + s + '.html', { credentials: 'omit' })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
      .then(function (html) {
        var doc = new DOMParser().parseFromString(html, 'text/html');
        var p = doc.getElementById('a' + a);
        if (!p) throw new Error('no-ayah');
        var b = p.querySelector('b');
        if (b) b.parentNode.removeChild(b);
        return p.textContent.replace(/\s+/g, ' ').trim();
      });
  }

  function showAyah() {
    var box = el('tsAyah');
    if (!box) return;
    box.textContent = T('جارٍ تحميل الآية…', 'Loading…');
    loadAyah(S, A).then(function (t) {
      ayahText = t;
      box.textContent = t;
      el('tsRef').textContent = T('سورة ', 'Surah ') + surahName(S) + ' · ' + T('الآية ', 'ayah ') + num(A);
      var q = el('tsQuran'); if (q) q.href = '/quran/' + S + '.html#a' + A;
      el('tsGo').disabled = false;
    }).catch(function () {
      box.textContent = T('مش لاقي الآية دي.', 'Ayah not found.');
      el('tsGo').disabled = true;
    });
  }

  /* ---------- تحميل النموذج ---------- */
  function ensureModel() {
    if (!window.QTS) return Promise.reject(new Error('no-lib'));
    if (window.QTS.ready()) return Promise.resolve(window.QTS.ready());
    var bar = el('tsProg');
    if (bar) bar.hidden = false;
    say(T('بننزّل نموذج التسميع (٦٣ ميجا) مرة واحدة…', 'Downloading the model (63 MB) once…'));
    return window.QTS.load('light', function (p) {
      try {
        if (p && p.progress != null && bar) {
          var pct = Math.round(p.progress);
          bar.value = pct;
          say(T('تنزيل النموذج: ' + num(pct) + '٪', 'Model: ' + pct + '%'));
        }
      } catch (e) {}
    }).then(function () {
      if (bar) bar.hidden = true;
      say(T('النموذج جاهز — سمّع.', 'Model ready.'));
    });
  }

  /* ---------- التسجيل ---------- */
  function startRec() {
    if (busy) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      say(T('المتصفح ده مش بيدعم الميكروفون.', 'Microphone not supported here.'));
      return;
    }
    busy = true;
    el('tsGo').disabled = true;
    el('tsGo').textContent = T('بنسمع…', 'Listening…');
    navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
      .then(function (st) {
        stream = st; chunks = [];
        try { rec = new MediaRecorder(st, { mimeType: 'audio/webm' }); } catch (e) { rec = new MediaRecorder(st); }
        rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
        rec.onstop = function () {
          st.getTracks().forEach(function (t) { t.stop(); });
          stream = null;
          var blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
          analyse(blob);
        };
        rec.start();
        setTimeout(function () { if (rec && rec.state === 'recording') rec.stop(); }, 45000);
      })
      .catch(function (err) {
        busy = false;
        el('tsGo').disabled = false;
        el('tsGo').textContent = T('ابدأ التسميع', 'Start');
        say(err && err.name === 'NotAllowedError'
          ? T('لازم تسمح بالميكروفون من المتصفح.', 'Please allow the microphone.')
          : T('تعذّر فتح الميكروفون.', 'Could not open the microphone.'));
      });
  }

  function analyse(blob) {
    say(T('بنحوّل الصوت لنص…', 'Transcribing…'));
    el('tsGo').textContent = T('بنحلّل…', 'Analysing…');
    blob.arrayBuffer()
      .then(function (buf) { return window.QTS.decode(buf); })
      .then(function (f32) { return window.QTS.transcribe(f32); })
      .then(function (heard) { render(window.QTS.compare(ayahText, heard), heard); })
      .catch(function () { say(T('تعذّر التحليل — جرّب تاني.', 'Analysis failed — try again.')); })
      .then(function () {
        busy = false;
        el('tsGo').disabled = false;
        el('tsGo').textContent = T('سمّع تاني', 'Try again');
      });
  }

  function render(cmp, heard) {
    var box = el('tsRes');
    if (!box) return;
    var words = ayahText.split(/\s+/);
    var mark = {};
    (cmp.ops || []).forEach(function (o) {
      if (o.i == null) return;
      if (o.t === 'miss') mark[o.i] = 'miss';
      else if (o.t === 'sub') mark[o.i] = 'sub';
    });
    var html = words.map(function (w, i) {
      var k = mark[i];
      return k ? '<mark class="ts-' + k + '">' + w + '</mark>' : w;
    }).join(' ');
    box.innerHTML = '<div class="ts-score"><b>' + num(cmp.pct) + '٪</b><span>' +
      T('مطابقة الكلمات', 'word match') + '</span></div>' +
      '<p class="ts-words">' + html + '</p>' +
      '<p class="ts-note">' + T('مسموع: ', 'Heard: ') + '«' + String(heard || '').slice(0, 300) + '»</p>' +
      '<p class="ts-note">' + T('الناقص ' + num(cmp.miss) + ' · المستبدل ' + num(cmp.sub) + ' · الزايد ' + num(cmp.extra), 'missing ' + cmp.miss + ' · substituted ' + cmp.sub + ' · extra ' + cmp.extra) + '</p>';
    box.hidden = false;
  }

  function build() {
    var host = el('tsmRoot');
    if (!host) return;
    var q = new URLSearchParams(location.search);
    S = Math.min(114, Math.max(1, parseInt(q.get('s'), 10) || 1));
    A = Math.max(1, parseInt(q.get('a'), 10) || 1);

    var opts = '';
    for (var i = 1; i <= 114; i++) opts += '<option value="' + i + '">' + num(i) + ' · ' + surahName(i) + '</option>';
    host.innerHTML =
      '<div class="ts-pick">' +
      '<label>' + T('السورة', 'Surah') + '<select id="tsS">' + opts + '</select></label>' +
      '<label>' + T('الآية', 'Ayah') + '<input id="tsA" type="number" min="1" max="286" inputmode="numeric" value="' + A + '"></label>' +
      '</div>' +
      '<div class="ts-box"><div class="ts-head"><b id="tsRef"></b><a id="tsQuran" href="#" target="_blank" rel="noopener">' + T('افتح في المصحف', 'Open in the mushaf') + '</a></div>' +
      '<p class="ts-ayah" id="tsAyah">…</p></div>' +
      '<progress id="tsProg" max="100" value="0" hidden></progress>' +
      '<div class="ts-actions"><button type="button" class="ts-btn" id="tsGo" disabled>' + T('ابدأ التسميع', 'Start') + '</button>' +
      '<button type="button" class="ts-btn ts-btn-quiet" id="tsStop" hidden>' + T('وقّف', 'Stop') + '</button></div>' +
      '<p class="ts-msg" id="tsMsg" role="status" aria-live="polite"></p>' +
      '<div id="tsRes" hidden></div>' +
      '<p class="ts-note">' + T('الصوت بيتحلّل على جهازك وحده — ما بيتبعتش لأي خادم. المقارنة على مستوى الكلمة، مش التجويد (مدّ وغنّة وإدغام). أول مرة بيتنزّل نموذج ٦٣ ميجا ويتخزن في المتصفح.', 'Audio is analysed on your device only. Matching is word-level, not tajweed. The 63 MB model downloads once and is cached.') + '</p>';

    el('tsS').value = String(S);
    el('tsS').onchange = function () { S = parseInt(this.value, 10) || 1; showAyah(); };
    el('tsA').onchange = function () { A = Math.max(1, parseInt(this.value, 10) || 1); showAyah(); };
    el('tsGo').onclick = function () {
      if (!window.QTS) { say(T('مكتبة التحليل ما اتحمّلتش — أعد تحميل الصفحة.', 'Analysis library not loaded — reload.')); return; }
      ensureModel().then(startRec).catch(function () {
        say(T('تعذّر تنزيل النموذج — تأكد من الاتصال.', 'Model download failed — check your connection.'));
        el('tsGo').disabled = false;
      });
    };
    el('tsStop').onclick = function () { if (rec && rec.state === 'recording') rec.stop(); };

    showAyah();
    window.__TSM = { start: startRec, analyse: analyse, render: render, setAyah: function (t) { ayahText = t; } };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
