/* ==========================================================================
   qibla-live.js — بوصلة القبلة الحية في /qibla/ · جَنَّة القُرءَان
   --------------------------------------------------------------------------
   جاي من تطبيق «القرآن والقبلة» (assets/app/js/qibla-live.js) قبل ما التطبيق
   يتشال من الموقع، ومتكيّف مع حساب الاتجاه الموجود عندنا في نفس الصفحة
   (window.__qiblaBearing) بدل حساب التطبيق.

   بيلف السهم مع حركة الهاتف، وفيه:
   • قراءة webkitCompassHeading (iOS) أو absolute alpha (أندرويد).
   • طلب إذن المستشعر على iOS 13+.
   • تنعيم على ١٤ عيّنة + كشف قفزة كبيرة (الهاتف اتلف).
   • تحذير لو المستشعر مش مستقر (فرق > ٢٢°) أو مش بيبعت قراءة خلال ٤ ثوانٍ.
   • معايرة يدوية (الهاتف على الشمال) و±٥° وتصفير، محفوظة في localStorage.
   • لو مفيش مستشعر أو الإذن اترفض: بيسكت ويسيب الزاوية الثابتة زي ما هي.
   كل الحساب على الجهاز، ومفيش أي طلب شبكة.
   ========================================================================== */
(function () {
  'use strict';
  var K_CAL = 'jn.qibla.cal';
  var host, arrow, msgEl, rowsEl, btnsEl;
  var heading = null, cal = 0, abs = false, samples = [], listening = false;
  var denied = false, supported = null, stalled = false, stallT = null;

  function loadCal() { try { cal = +JSON.parse(localStorage.getItem(K_CAL) || '0') || 0; } catch (e) { cal = 0; } }
  function saveCal() { try { localStorage.setItem(K_CAL, JSON.stringify(cal)); } catch (e) {} }
  function norm(a) { a = a % 360; return a < 0 ? a + 360 : a; }
  var AR = '٠١٢٣٤٥٦٧٨٩';
  function ar(n) { return String(n).replace(/[0-9]/g, function (d) { return AR[+d]; }); }
  function bearingNow() {
    var la = parseFloat((document.getElementById('qb-lat') || {}).value);
    var lo = parseFloat((document.getElementById('qb-lon') || {}).value);
    if (isNaN(la) || isNaN(lo) || !window.__qiblaBearing) return null;
    return window.__qiblaBearing(la, lo);
  }

  function spread() {
    if (samples.length < 4) return 0;
    var ref = samples[0], out = [];
    samples.forEach(function (s) { var d = norm(s - ref); if (d > 180) d -= 360; out.push(d); });
    return Math.max.apply(null, out) - Math.min.apply(null, out);
  }

  function onOrient(e) {
    var h = null;
    if (typeof e.webkitCompassHeading === 'number' && !isNaN(e.webkitCompassHeading)) h = e.webkitCompassHeading;
    else if (e.absolute === true && typeof e.alpha === 'number') h = norm(360 - e.alpha);
    else if (typeof e.alpha === 'number' && abs !== true) h = norm(360 - e.alpha);
    if (h === null || isNaN(h)) return;
    abs = (e.absolute === true) || (typeof e.webkitCompassHeading === 'number');
    if (heading != null) { var jump = Math.abs(norm(h - heading)); if (jump > 60 && jump < 300) samples = []; }
    heading = h; stalled = false;
    if (stallT) { clearTimeout(stallT); stallT = null; }
    samples.push(h); if (samples.length > 14) samples.shift();
    paint();
  }

  function start() {
    if (listening) return;
    if (!('DeviceOrientationEvent' in window)) { supported = false; paint(); return; }
    supported = true;
    window.addEventListener('deviceorientationabsolute', onOrient, true);
    window.addEventListener('deviceorientation', onOrient, true);
    listening = true; paint();
    if (stallT) clearTimeout(stallT);
    stallT = setTimeout(function () { if (listening && heading == null) { stalled = true; paint(); } }, 4000);
  }

  function stop() {
    if (!listening) return;
    window.removeEventListener('deviceorientationabsolute', onOrient, true);
    window.removeEventListener('deviceorientation', onOrient, true);
    listening = false; samples = []; heading = null; stalled = false;
    if (stallT) { clearTimeout(stallT); stallT = null; }
  }

  function askIos() {
    var D = window.DeviceOrientationEvent;
    if (!D || typeof D.requestPermission !== 'function') { start(); return; }
    D.requestPermission().then(function (r) {
      if (r === 'granted') { denied = false; start(); } else { denied = true; paint(); }
    }).catch(function () { denied = true; paint(); });
  }

  function paint() {
    if (!host) return;
    var q = bearingNow();
    if (arrow) {
      if (heading == null) { /* سايب السهم على الزاوية الثابتة اللي رسمتها الصفحة */ }
      else arrow.style.transform = 'rotate(' + (q - norm(heading - cal)) + 'deg)';
    }
    if (!rowsEl) return;
    if (heading == null) {
      rowsEl.innerHTML = '';
      if (denied) msgEl.innerHTML = 'الجهاز رفض إذن المستشعر. اسمح بالحركة والاتجاه من إعدادات المتصفح، وبعدها اضغط «تشغيل البوصلة».';
      else if (stalled) msgEl.innerHTML = 'الجهاز ما بعتش قراءة من المستشعر. الزاوية المكتوبة فوق كافية: خذ الشمال من بوصلة أخرى وأدر الهاتف بالزاوية نفسها.';
      else if (supported === false) msgEl.innerHTML = 'مفيش مستشعر اتجاه في الجهاز ده، فالبوصلة الحية مش هتشتغل. الزاوية فوق كافية مع أي بوصلة.';
      else if (listening) msgEl.innerHTML = 'البوصلة شغالة… استنى قراءة من المستشعر.';
      else msgEl.innerHTML = 'شغّل البوصلة وأدر الهاتف، والسهم هيلف معاك لحد ما يواجه القبلة.';
      return;
    }
    var h = norm(heading - cal), diff = norm(q - h);
    var side = diff <= 180 ? 'يمين' : 'شمال';
    var dshow = diff <= 180 ? diff : 360 - diff;
    var shaky = spread() > 22;
    rowsEl.innerHTML =
      '<div class="qb-live-row"><span>اتجاه الجهاز</span><b dir="ltr">' + ar(Math.round(h)) + '°</b></div>' +
      '<div class="qb-live-row"><span>القبلة</span><b dir="ltr">' + ar(Math.round(q)) + '°</b></div>' +
      '<div class="qb-live-row"><span>فرق عن القبلة</span><b>' + (dshow < 2 ? 'على القبلة ✓' : ar(Math.round(dshow)) + '° ' + side) + '</b></div>';
    msgEl.innerHTML = shaky
      ? 'المستشعر مش مستقر — حرّك الهاتف على شكل رقم ٨ بعيد عن المعادن، وبعدها عاير.'
      : (abs ? '' : 'البوصلة نسبية مش مطلقة — استخدم المعايرة تحت.');
    rowsEl.querySelectorAll('.qb-live-row').forEach(function (r) {
      hard(r, {'color':'#22384a'});
      hard(r.querySelector('b'), {'color':'#71562b'});
    });
    btnsEl.hidden = false;
  }

  function hard(el, props) {
    if (!el) return;
    for (var k in props) { try { el.style.setProperty(k, props[k], 'important'); } catch (e) {} }
  }
  function build() {
    var calc = document.getElementById('qb-calc');
    if (!calc) return false;
    if (document.getElementById('qb-live')) return true;
    host = document.createElement('div');
    host.className = 'qb-live'; host.id = 'qb-live';
    host.innerHTML =
      '<h3>البوصلة الحية</h3>' +
      '<p class="qb-live-msg" id="qb-live-msg">شغّل البوصلة وأدر الهاتف، والسهم هيلف معاك لحد ما يواجه القبلة.</p>' +
      '<div class="qb-live-rows" id="qb-live-rows"></div>' +
      '<div class="qb-live-btns" id="qb-live-btns" hidden>' +
        '<button type="button" class="qb-btn" id="qb-cal">معايرة: الهاتف على الشمال</button>' +
        '<button type="button" class="qb-btn" id="qb-minus">−٥°</button>' +
        '<button type="button" class="qb-btn" id="qb-plus">+٥°</button>' +
        '<button type="button" class="qb-btn" id="qb-reset">تصفير</button>' +
      '</div>' +
      '<button type="button" class="qb-btn qb-primary" id="qb-start">تشغيل البوصلة</button>';
    calc.appendChild(host);
    /* ألوان الورقة بالـinline لأن قواعد الموقع بتتغلب على أي !important في ستايل عادي */
    hard(host, {'background':'#fffdf7','border-color':'#e2d9c2'});
    hard(host.querySelector('h3'), {'color':'#71562b'});
    hard(document.getElementById('qb-live-msg'), {'color':'#3f5a72'});
    hard(document.getElementById('qb-live-rows'), {'color':'#22384a'});
    document.querySelectorAll('.qb-fiqh-wrap .qb-fiqh').forEach(function (a) { hard(a, {'background':'#09101f'}); });
    msgEl = document.getElementById('qb-live-msg');
    rowsEl = document.getElementById('qb-live-rows');
    btnsEl = document.getElementById('qb-live-btns');
    arrow = document.getElementById('qb-arrow');
    document.getElementById('qb-start').addEventListener('click', function () {
      var needPerm = (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === 'function' && !listening && !denied);
      if (needPerm) askIos(); else start();
    });
    document.getElementById('qb-cal').addEventListener('click', function () {
      if (heading == null) return;
      cal = heading; saveCal(); paint();
    });
    document.getElementById('qb-minus').addEventListener('click', function () { cal = norm(cal + 5); saveCal(); paint(); });
    document.getElementById('qb-plus').addEventListener('click', function () { cal = norm(cal - 5); saveCal(); paint(); });
    document.getElementById('qb-reset').addEventListener('click', function () { cal = 0; saveCal(); paint(); });
    return true;
  }

  function init() {
    if (!build()) return;
    loadCal();
    paint();
    /* لو الصفحة أعادت الحساب بزاوية جديدة، السهم الثابت بيتحدّث من عندها؛
       وإحنا بنرسم تاني عشان ما يضيعش التظليل. */
    document.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('[data-qb]') : null;
      if (t) setTimeout(paint, 0);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.JNQibla = { start: start, stop: stop, state: function () {
    return { heading: heading, cal: cal, listening: listening, denied: denied, stalled: stalled, supported: supported };
  }, feed: function (h) { onOrient({ absolute: true, alpha: 360 - h }); } };
})();
