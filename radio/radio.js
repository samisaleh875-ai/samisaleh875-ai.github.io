/* الإذاعة الإسلامية — واجهة صفحة /radio/.
 * التشغيل والإيقاف وإعادة الاتصال ومؤقت النوم في radio/engine.js (نواة مقتبسة من
 * melied/quran-radio — MIT). الملف ده بيوصل الواجهة بالنواة ويحمل التبويبات والقراء والمفضلة.
 */
(function () {
  'use strict';
  var LS_LAST = 'jannat.radio.last.v2', LS_VOL = 'jannat.radio.vol.v1', LS_SLEEP = 'jannat.radio.sleep.v1';
  var S = window.RD_STRINGS || {};
  var EN = (document.documentElement.lang || 'ar').toLowerCase().indexOf('en') === 0;
  function TT(k, d) { return (S[k] !== undefined && S[k] !== null) ? S[k] : d; }
  function recName(r) { return (EN && r.e) ? r.e : r.n; }
  function recMoshaf(r) { return (EN && r.me) ? r.me : (r.m || ''); }

  var audio = document.getElementById('rdAudio');
  if (!audio) { return; }
  var playBtn = document.getElementById('rdPlay'), stopBtn = document.getElementById('rdStop'),
      muteBtn = document.getElementById('rdMute'), volEl = document.getElementById('rdVol'),
      nowName = document.getElementById('rdNowName'), nowSub = document.getElementById('rdNowSub'),
      stateEl = document.getElementById('rdState'), msgEl = document.getElementById('rdMsg'),
      altsEl = document.getElementById('rdAlts'), srcLink = document.getElementById('rdSrc');

  var cur = null;

  function setState(key, text) { stateEl.setAttribute('data-s', key); stateEl.textContent = text; }
  function setMsg(text, type) {
    msgEl.textContent = text || '';
    if (type) { msgEl.setAttribute('data-t', type); } else { msgEl.removeAttribute('data-t'); }
  }
  function setPlaying(on) {
    playBtn.textContent = on ? '❚❚' : '▶';
    playBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    playBtn.setAttribute('aria-label', on ? 'إيقاف' : 'تشغيل');
    var bPlay = document.getElementById('rdBtnPlay');
    if (bPlay) {
      bPlay.textContent = on ? '■ إيقاف' : '▶ تشغيل';
      bPlay.disabled = false;
      bPlay.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  }
  function hideAlts() { altsEl.hidden = true; while (altsEl.children.length > 1) { altsEl.removeChild(altsEl.lastChild); } }

  function showAlts() {
    hideAlts();
    var list = document.querySelectorAll('.rd-station[data-kind="live"]');
    var shownAlts = 0;
    for (var i = 0; i < list.length; i++) {
      if (shownAlts >= 6) { break; }
      if (cur && list[i].getAttribute('data-id') === cur.id) { continue; }
      (function (el) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'rd-btn';
        b.textContent = el.getAttribute('data-name');
        b.addEventListener('click', function () {
          choose({ kind: 'live', id: el.getAttribute('data-id'), name: el.getAttribute('data-name'),
                   sub: el.getAttribute('data-entity') || '', src: el.getAttribute('data-src'),
                   official: el.getAttribute('data-official') || '' });
        });
        altsEl.appendChild(b); shownAlts++;
      })(list[i]);
    }
    if (cur && cur.official) {
      var a = document.createElement('a');
      a.className = 'rd-btn'; a.href = cur.official; a.target = '_blank'; a.rel = 'noopener';
      a.textContent = TT('official', 'المصدر الرسمي ↗');
      altsEl.appendChild(a);
    }
    altsEl.hidden = false;
  }

  function remember() {
    if (!cur) { return; }
    try { localStorage.setItem(LS_LAST, JSON.stringify(cur)); } catch (e) {}
  }

  function paintNow() {
    if (!cur) { return; }
    nowName.textContent = cur.name;
    nowSub.textContent = cur.sub || '';
    if (cur.official) { srcLink.href = cur.official; srcLink.hidden = false; } else { srcLink.hidden = true; }
    paintCards();
  }

  /* كل كارت محطة بيحمل حالته: ▶ تشغيل · ■ إيقاف + «يعمل الآن» للمحطة الشغالة بس */
  function paintCards() {
    var cards = document.querySelectorAll('.rd-station, .rd-ritem');
    var playing = !!(cur && ENG && ENG.playing);
    for (var i = 0; i < cards.length; i++) {
      var same = !!(cur && cards[i].getAttribute('data-id') === cur.id && cards[i].getAttribute('data-kind') === cur.kind);
      var live = cards[i].getAttribute('data-kind') === 'live';
      if (same) { cards[i].classList.add('is-on'); } else { cards[i].classList.remove('is-on'); }
      if (live && same && playing) { cards[i].classList.add('is-playing'); } else { cards[i].classList.remove('is-playing'); }
      var icon = cards[i].querySelector('.rd-st-play');
      if (icon) { icon.textContent = (live && same && playing) ? '■' : (live ? '▶' : icon.textContent); }
      var badge = cards[i].querySelector('.rd-st-state');
      if (badge) { badge.hidden = !(live && same && playing); }
      var btn = cards[i].querySelector('.rd-station-main');
      if (btn && live) {
        var nm = cards[i].getAttribute('data-name') || '';
        btn.setAttribute('aria-label', (same && playing ? 'إيقاف ' : 'تشغيل ') + nm);
        btn.setAttribute('aria-pressed', (same && playing) ? 'true' : 'false');
      }
    }
  }

  /* ---- قائمة المحطات من الصفحة نفسها (مولّدة من radio/stations.json) ---- */
  function stationList() {
    var out = [], cards = document.querySelectorAll('.rd-station[data-kind="live"]');
    for (var i = 0; i < cards.length; i++) {
      out.push({
        id: cards[i].getAttribute('data-id'),
        name: cards[i].getAttribute('data-name'),
        sub: cards[i].getAttribute('data-entity') || '',
        src: cards[i].getAttribute('data-src'),
        official: cards[i].getAttribute('data-official') || ''
      });
    }
    return out;
  }

  /* ---- النواة ---- */
  var ENG = window.JannatRadioEngine.create({
    audio: audio,
    hlsUrl: '/js/hls.light.min.js',
    stations: stationList,
    onStation: function (item, meta) {
      cur = item;
      remember();
      paintNow();
      if (meta && meta.failover) { setMsg('تعذّر الاتصال — جارٍ التحويل تلقائيًا إلى «' + item.name + '».', 'warn'); }
    },
    onFailover: function () {},
    onState: function (s, x) {
      paintCards();
      if (s === 'connecting') {
        setState('connecting', x && x.tries ? TT('retrying', 'إعادة المحاولة') + ' (' + x.tries + ' / ' + (x.max || 4) + ')' : TT('connecting', 'جارٍ الاتصال…'));
        setMsg(x && x.buffering ? TT('loading', 'جارٍ التحميل…') : TT('connectingMsg', 'جارٍ الاتصال بالمصدر…'));
        setPlaying(false);
      } else if (s === 'reconnecting') {
        setState('connecting', x && x.tries ? TT('retrying', 'إعادة المحاولة') + ' (' + x.tries + ' / ' + (x.max || 4) + ')' : TT('loading', 'جارٍ التحميل…'));
      } else if (s === 'playing') {
        setPlaying(true);
        setState('playing', TT('playing', 'يعمل الآن'));
        setMsg('');
        hideAlts();
        syncMini();
      } else if (s === 'stopped') {
        setPlaying(false);
        setState('idle', TT('stopped', 'متوقف'));
        setMsg(x && x.reason === 'sleep' ? TT('sleepDone', 'انتهى مؤقت النوم وأوقف التشغيل.') : TT('stoppedMsg', 'أوقف التشغيل.'));
        syncMini();
      } else if (s === 'blocked') {
        setPlaying(false);
        setState('blocked', TT('blocked', 'بانتظار ضغطة التشغيل'));
        setMsg(TT('blockedMsg', 'منع المتصفح بدء الصوت تلقائيًا. اضغط زر التشغيل ▶ للسماح به.'), 'warn');
      } else if (s === 'error') {
        setPlaying(false);
        setState('error', TT('failed', 'متعذّر التشغيل'));
        setMsg(TT('failedMsg', 'لم يستجب هذا المصدر. جرّب مصدرًا بديلًا من الأزرار التالية، أو افتح المشغّل الرسمي.'), 'err');
        showAlts();
      } else if (s === 'hls-unavailable') {
        setPlaying(false);
        var dead = x && x.station && x.station.id;
        var card = dead ? document.querySelector('.rd-station[data-id="' + dead + '"]') : null;
        if (card) { card.parentNode.removeChild(card); }
        try { sessionStorage.setItem('jannat.radio.hls-off', '1'); } catch (e) {}
        var n2 = document.querySelectorAll('.rd-station[data-kind="live"]').length;
        var t2 = document.getElementById('rdStTotal'), c2 = document.getElementById('rdStCount');
        if (t2) { t2.textContent = toArabicDigits(n2); }
        if (c2) { c2.textContent = '(' + toArabicDigits(n2) + ')'; }
        setState('error', TT('hlsOff', 'البث ده محتاج HLS'));
        setMsg(TT('hlsOffMsg', 'البث الرسمي المصري بيلزمه مشغّل HLS ومش متاح على المتصفح ده — شيلناه من القايمة. باقي المحطات شغالة عادي.'), 'warn');
        showAlts();
      } else if (s === 'other-tab') {
        setPlaying(false);
        setState('idle', TT('otherTab', 'يعمل في تبويب آخر'));
        setMsg(TT('otherTabMsg', 'الإذاعة شغالة في تبويب تاني — وقفت هنا عشان متشتغلش مرتين.'), 'warn');
        syncMini();
      } else if (s === 'sleep-set') {
        setMsg(TT('sleepSet', 'هيتوقف التشغيل تلقائيًا بعد ') + x.minutes + TT('minutesUnit', ' دقيقة.'), '');
      } else if (s === 'sleep-tick') {
        var m = Math.floor(x.remain / 60000), ss = Math.round((x.remain % 60000) / 1000);
        var lab = document.getElementById('rdSleepLeft');
        if (lab) { lab.textContent = TT('sleepLeft', 'باقي ') + m + ':' + (ss < 10 ? '0' : '') + ss; }
      } else if (s === 'sleep-done' || s === 'sleep-off') {
        var l2 = document.getElementById('rdSleepLeft');
        if (l2) { l2.textContent = ''; }
      }
    }
  });

  function choose(item) {
    return chooseImpl(item);
  }
  window.JannatRadioPickStation = function (it) { return choose(it); };
  function chooseImpl(item) {
    setMsg('');
    ENG.play(item);
  }

  var lastToggle = 0;
  playBtn.addEventListener('click', function () {
    if (!cur) { setMsg(TT('pickFirst', 'اختر محطة أو قارئًا أولًا.'), 'warn'); return; }
    /* ضغطتين متتاليتين في أقل من نص ثانية = ضغطة واحدة (بعض سكربتات الصفحة بتعيد النداء) */
    var now = Date.now();
    if (now - lastToggle < 500) { return; }
    lastToggle = now;
    ENG.toggle();
  });
  stopBtn.addEventListener('click', function () { ENG.stop('user'); });

  function setVol(v) {
    v = ENG.setVolume(v);
    volEl.value = v;
    if (muteBtn) {
      var on = v === 0;
      muteBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      muteBtn.textContent = on ? TT('unmute', 'إلغاء الكتم') : TT('mute', 'كتم الصوت');
    }
    try { localStorage.setItem(LS_VOL, String(v)); } catch (e) {}
  }
  volEl.addEventListener('input', function () { setVol(volEl.value); });
  if (muteBtn) {
    muteBtn.addEventListener('click', function () {
      var m = ENG.toggleMute();
      muteBtn.setAttribute('aria-pressed', m ? 'true' : 'false');
      muteBtn.textContent = m ? TT('unmute', 'إلغاء الكتم') : TT('mute', 'كتم الصوت');
    });
  }

  /* ---- مؤقت النوم ---- */
  var sleepBtns = document.querySelectorAll('[data-sleep]');
  for (var sb = 0; sb < sleepBtns.length; sb++) {
    (function (b) {
      b.addEventListener('click', function () {
        var mins = parseInt(b.getAttribute('data-sleep'), 10) || 0;
        for (var k = 0; k < sleepBtns.length; k++) { sleepBtns[k].setAttribute('aria-pressed', 'false'); }
        b.setAttribute('aria-pressed', 'true');
        if (!mins) { ENG.sleepCancel(); setMsg(''); } else { ENG.sleep(mins); }
        try { localStorage.setItem(LS_SLEEP, String(mins)); } catch (e) {}
      });
    })(sleepBtns[sb]);
  }

  /* ---- بحث المحطات ---- */
  var stSearch = document.getElementById('rdStationSearch');
  if (stSearch) {
    stSearch.addEventListener('input', function () { filterStations(); });
  }
  function normAr(s) {
    return String(s || '')
      .replace(/[\u064B-\u0652\u0670\u06D6-\u06ED\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/ة/g, 'ه')
      .replace(/\s+/g, ' ').trim();
  }
  var activeCat = 'all';
  function filterStations() {
    var q = normAr(stSearch ? stSearch.value : '');
    var cards = document.querySelectorAll('.rd-station[data-kind="live"]');
    var visible = 0;
    for (var i = 0; i < cards.length; i++) {
      var catOk = activeCat === 'all' || cards[i].getAttribute('data-cat') === activeCat;
      var textOk = !q || normAr(cards[i].getAttribute('data-name')).indexOf(q) >= 0 ||
                   normAr(cards[i].getAttribute('data-entity')).indexOf(q) >= 0;
      var show = catOk && textOk;
      cards[i].style.display = show ? '' : 'none';
      if (show) { visible++; }
    }
    var empty = document.getElementById('rdStationEmpty');
    if (empty) { empty.hidden = visible !== 0; }
  }

  /* ---- المحطات ---- */
  var liveCards = document.querySelectorAll('.rd-station[data-kind="live"]');
  for (var s = 0; s < liveCards.length; s++) {
    (function (card) {
      card.querySelector('.rd-station-main').addEventListener('click', function () {
        var id = card.getAttribute('data-id');
        /* نفس المحطة وهي شغالة → إيقاف من نفس السطر */
        if (cur && cur.id === id && ENG.playing) { ENG.stop('user'); return; }
        choose({ kind: 'live', id: id, name: card.getAttribute('data-name'),
                 sub: card.getAttribute('data-entity') || '', src: card.getAttribute('data-src'),
                 official: card.getAttribute('data-official') || '' });
      });
    })(liveCards[s]);
  }

  /* ---- التبويبات ---- */
  var tabs = [document.getElementById('tabStations'), document.getElementById('tabReciters'), document.getElementById('tabFav')];
  var panels = [document.getElementById('panelStations'), document.getElementById('panelReciters'), document.getElementById('panelFav')];
  function showTab(i) {
    for (var k = 0; k < tabs.length; k++) {
      var on = k === i;
      tabs[k].classList[on ? 'add' : 'remove']('is-on');
      tabs[k].setAttribute('aria-selected', on ? 'true' : 'false');
      tabs[k].tabIndex = on ? 0 : -1;
      panels[k].hidden = !on;
    }
    if (i === 1) { loadReciters(); }
    if (i === 2) { renderFav(); }
  }
  for (var t = 0; t < tabs.length; t++) {
    (function (i) {
      tabs[i].addEventListener('click', function () { showTab(i); });
      tabs[i].addEventListener('keydown', function (e) {
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault();
          var n = (i + (e.key === 'ArrowLeft' ? 1 : tabs.length - 1)) % tabs.length;
          showTab(n); tabs[n].focus();
        }
      });
    })(t);
  }

  /* ---- المفضلة (محلية فقط) ---- */
  var favs = [];
  try { favs = JSON.parse(localStorage.getItem(LS_FAV) || '[]') || []; } catch (e) { favs = []; }
  function favKey(t, id) { return t + ':' + id; }
  function isFav(t, id) { for (var i = 0; i < favs.length; i++) { if (favs[i].t === t && favs[i].id === id) { return true; } } return false; }
  function saveFav() { try { localStorage.setItem(LS_FAV, JSON.stringify(favs)); } catch (e) {} }
  function toggleFav(t, id, n, extra) {
    if (isFav(t, id)) {
      favs = favs.filter(function (f) { return !(f.t === t && f.id === id); });
    } else {
      var o = { t: t, id: id, n: n };
      if (extra) { for (var k in extra) { if (extra.hasOwnProperty(k)) { o[k] = extra[k]; } } }
      favs.push(o);
    }
    saveFav(); syncStars(); renderFav();
  }
  function syncStars() {
    var btns = document.querySelectorAll('.rd-fav');
    for (var i = 0; i < btns.length; i++) {
      var key = btns[i].getAttribute('data-fav') || '';
      var parts = key.split(':');
      var on = isFav(parts[0], parts.slice(1).join(':'));
      btns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
      btns[i].textContent = on ? '★' : '☆';
    }
  }
  var stationFavBtns = document.querySelectorAll('.rd-fav');
  for (var f = 0; f < stationFavBtns.length; f++) {
    (function (btn) {
      btn.addEventListener('click', function () {
        var card = btn.parentNode;
        toggleFav('station', card.getAttribute('data-id'), card.getAttribute('data-name'),
                  { sub: card.getAttribute('data-entity') || '', src: card.getAttribute('data-src') || '',
                    official: card.getAttribute('data-official') || '' });
      });
    })(stationFavBtns[f]);
  }
  function renderFav() {
    var box = document.getElementById('rdFavBody');
    if (!box) { return; }
    box.innerHTML = '';
    if (!favs.length) {
      var p = document.createElement('p');
      p.className = 'rd-empty';
      p.textContent = TT('noFav','لا توجد عناصر في المفضلة بعد. اضغط النجمة ☆ بجانب أي محطة أو قارئ لإضافته.');
      box.appendChild(p);
      return;
    }
    var h3s = document.createElement('h3'); h3s.textContent = TT('stationsH','المحطات'); box.appendChild(h3s);
    var madeS = false;
    for (var i = 0; i < favs.length; i++) {
      if (favs[i].t !== 'station') { continue; }
      madeS = true;
      box.appendChild(favRow(favs[i], function (it) {
        choose({ kind: 'live', id: it.id, name: it.n, sub: it.sub || '', src: it.src, official: it.official || '' });
      }));
    }
    if (!madeS) { var e1 = document.createElement('p'); e1.className = 'rd-hint'; e1.textContent = TT('noFavStations','لا محطات في المفضلة.'); box.appendChild(e1); }
    var h3r = document.createElement('h3'); h3r.textContent = TT('recitersH','القراء'); box.appendChild(h3r);
    var madeR = false;
    for (var j = 0; j < favs.length; j++) {
      if (favs[j].t !== 'reciter') { continue; }
      madeR = true;
      box.appendChild(favRow(favs[j], function (it) {
        var rec = findReciter(it.id);
        if (rec) { selectReciter(rec); showTab(1); }
        else { setMsg(TT('recMissing','هذا القارئ غير موجود في القائمة الحالية.'), 'warn'); }
      }));
    }
    if (!madeR) { var e2 = document.createElement('p'); e2.className = 'rd-hint'; e2.textContent = TT('noFavReciters','لا قراء في المفضلة.'); box.appendChild(e2); }
  }
  function favRow(item, onOpen) {
    var row = document.createElement('div'); row.className = 'rd-ritem';
    var b = document.createElement('button'); b.type = 'button'; b.className = 'rd-ritem-main';
    var n = document.createElement('span'); n.className = 'rd-rn'; n.textContent = item.n;
    var s = document.createElement('span'); s.className = 'rd-rm'; s.textContent = item.t === 'station' ? TT('stationWord','محطة') : TT('reciterWord','قارئ');
    b.appendChild(n); b.appendChild(s);
    b.addEventListener('click', function () { onOpen(item); });
    var x = document.createElement('button'); x.type = 'button'; x.className = 'rd-fav';
    x.setAttribute('aria-pressed', 'true'); x.setAttribute('aria-label', TT('removeFav','إزالة من المفضلة')); x.textContent = '★';
    x.addEventListener('click', function () { toggleFav(item.t, item.id, item.n); });
    row.appendChild(b); row.appendChild(x);
    return row;
  }

  /* ---- القراء ---- */
  var reciters = null, recLoading = false, filtered = [], shown = 0, PAGE = 40, cat = 'all', selectedRec = null;
  function norm(s) {
    return String(s || '')
      .replace(/[\u064B-\u0652\u0670\u06D6-\u06ED\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/ة/g, 'ه')
      .replace(/\s+/g, ' ').trim();
  }
  function categoryOf(r) {
    var m = r.m || '';
    if (m.indexOf('مجود') >= 0) { return 'mujawwad'; }
    if (m.indexOf('مرتل') >= 0) { return 'murattal'; }
    return 'other';
  }
  function loadReciters() {
    if (reciters || recLoading) { return; }
    recLoading = true;
    var xhr = new XMLHttpRequest();
    xhr.open('GET', '/radio/reciters.json', true);
    xhr.onload = function () {
      recLoading = false;
      if (xhr.status < 200 || xhr.status >= 300) { setMsg(TT('loadFail','تعذّر تحميل قائمة القراء. أعد تحميل الصفحة.'), 'err'); return; }
      try {
        var data = JSON.parse(xhr.responseText);
        reciters = data.reciters || [];
        if (EN && data.surahs_en) { surahNames = data.surahs_en; } else if (data.surahs) { surahNames = data.surahs; }
      } catch (e) { setMsg(TT('parseFail','تعذّر قراءة قائمة القراء.'), 'err'); return; }
      var tot = document.getElementById('rdRecTotal'), cnt = document.getElementById('rdRecCount');
      var ar = EN ? String(reciters.length) : toArabicDigits(reciters.length);
      if (tot) { tot.textContent = ar; }
      if (cnt) { cnt.textContent = '(' + ar + ')'; }
      applyFilter();
      restoreIfReciter();
    };
    xhr.onerror = function () { recLoading = false; setMsg(TT('netFail','تعذّر تحميل قائمة القراء. تحقّق من الاتصال.'), 'err'); };
    xhr.send();
  }
  function toArabicDigits(n) {
    return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; });
  }
  function findReciter(id) {
    if (!reciters) { return null; }
    for (var i = 0; i < reciters.length; i++) { if (String(reciters[i].id) === String(id)) { return reciters[i]; } }
    return null;
  }

  function applyFilter() {
    if (!reciters) { return; }
    var q = norm(document.getElementById('rdSearch').value);
    filtered = reciters.filter(function (r) {
      if (cat !== 'all' && categoryOf(r) !== cat) { return false; }
      if (!q) { return true; }
      return norm(r.n).indexOf(q) >= 0 || norm(r.m).indexOf(q) >= 0 || norm(r.e || '').indexOf(q) >= 0;
    });
    shown = 0;
    document.getElementById('rdRecList').innerHTML = '';
    renderMore();
  }
  function renderMore() {
    var list = document.getElementById('rdRecList');
    var end = Math.min(filtered.length, shown + PAGE);
    for (var i = shown; i < end; i++) { list.appendChild(recRow(filtered[i])); }
    shown = end;
    document.getElementById('rdMore').hidden = shown >= filtered.length;
    document.getElementById('rdEmpty').hidden = filtered.length !== 0;
  }
  function recRow(r) {
    var row = document.createElement('div');
    row.className = 'rd-ritem';
    row.setAttribute('data-kind', 'reciter');
    row.setAttribute('data-id', String(r.id));
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'rd-ritem-main';
    var n = document.createElement('span'); n.className = 'rd-rn'; n.textContent = recName(r);
    var m = document.createElement('span'); m.className = 'rd-rm'; m.textContent = recMoshaf(r);
    b.appendChild(n); b.appendChild(m);
    b.addEventListener('click', function () { selectReciter(r); });
    var x = document.createElement('button');
    x.type = 'button'; x.className = 'rd-fav'; x.setAttribute('data-fav', 'reciter:' + r.id);
    var on = isFav('reciter', String(r.id));
    x.setAttribute('aria-pressed', on ? 'true' : 'false');
    x.setAttribute('aria-label', on ? TT('removeFav','إزالة من المفضلة') : TT('addFav','إضافة إلى المفضلة'));
    x.textContent = on ? '★' : '☆';
    x.addEventListener('click', function () { toggleFav('reciter', String(r.id), recName(r), { m: r.m }); });
    row.appendChild(b); row.appendChild(x);
    return row;
  }
  document.getElementById('rdSearch').addEventListener('input', applyFilter);
  var chips = document.querySelectorAll('.rd-chip');
  for (var c = 0; c < chips.length; c++) {
    (function (chip) {
      chip.addEventListener('click', function () {
        for (var i = 0; i < chips.length; i++) { chips[i].classList.remove('is-on'); }
        chip.classList.add('is-on');
        cat = chip.getAttribute('data-cat');
        applyFilter();
      });
    })(chips[c]);
  }
  document.getElementById('rdMore').addEventListener('click', renderMore);

  var surahNames = [];
  function available(r, n) {
    var l = String(r.l || '');
    if (l === '1-114') { return true; }
    var parts = l.split(',');
    for (var i = 0; i < parts.length; i++) {
      if (parts[i].indexOf('-') > 0) {
        var ab = parts[i].split('-');
        if (n >= parseInt(ab[0], 10) && n <= parseInt(ab[1], 10)) { return true; }
      } else if (parseInt(parts[i], 10) === n) { return true; }
    }
    return false;
  }
  function pad3(n) { return ('00' + n).slice(-3); }
  function selectReciter(r) {
    selectedRec = r;
    var box = document.getElementById('rdSurahBox');
    box.hidden = false;
    document.getElementById('rdSurahTitle').textContent = recName(r);
    document.getElementById('rdSurahSub').textContent = recMoshaf(r) + TT('surahPick',' — اختر سورة للاستماع. التلاوة المسجَّلة تختلف عن البث الإذاعي.');
    var grid = document.getElementById('rdSurahGrid');
    grid.innerHTML = '';
    for (var i = 1; i <= 114; i++) {
      var btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'rd-sbtn';
      btn.setAttribute('data-surah', String(i));
      var nm = surahNames[i - 1] || ((EN ? 'Surah ' : 'سورة ') + i);
      btn.textContent = (EN ? String(i) : toArabicDigits(i)) + '. ' + nm;
      if (!available(r, i)) { btn.disabled = true; btn.title = TT('unavailable','غير متاحة لهذا القارئ'); }
      (function (num, el) {
        el.addEventListener('click', function () { playSurah(r, num, el); });
      })(i, btn);
      grid.appendChild(btn);
    }
    var rows = document.querySelectorAll('.rd-ritem[data-kind="reciter"]');
    for (var k = 0; k < rows.length; k++) {
      if (rows[k].getAttribute('data-id') === String(r.id)) { rows[k].classList.add('is-on'); } else { rows[k].classList.remove('is-on'); }
    }
    if (window.innerWidth < 900) { box.scrollIntoView({ block: 'nearest' }); }
  }
  function playSurah(r, num, el) {
    var url = r.s + pad3(num) + '.mp3';
    var nm = surahNames[num - 1] || ((EN ? 'Surah ' : 'سورة ') + num);
    var btns = document.querySelectorAll('.rd-sbtn');
    for (var i = 0; i < btns.length; i++) { btns[i].classList.remove('is-on'); }
    if (el) { el.classList.add('is-on'); }
    choose({ kind: 'reciter', id: 'reciter:' + r.id, name: (EN ? 'Surah ' : 'سورة ') + nm + ' — ' + recName(r),
             sub: r.m || 'تلاوة مسجَّلة', src: url, official: 'https://www.mp3quran.net/ar/reciters' });
  }

  /* ---- استعادة آخر اختيار ---- */
  var pendingLast = null;
  function restoreIfReciter() {
    if (!pendingLast || pendingLast.kind !== 'reciter' || !reciters) { return; }
    var r = findReciter(String(pendingLast.id).replace('reciter:', ''));
    if (r) { selectReciter(r); }
    pendingLast = null;
  }
  function restoreLast() {
    var raw = null;
    try { raw = localStorage.getItem(LS_LAST); } catch (e) {}
    if (!raw) { return; }
    var it;
    try { it = JSON.parse(raw); } catch (e) { return; }
    if (!it || !it.src) { return; }
    cur = it;
    paintNow();
    setState('idle', 'جاهز');
    setMsg(TT('lastPrefix','آخر ما اخترته: ') + it.name + TT('lastSuffix','. اضغط ▶ للاستماع.'), '');
    if (it.kind === 'reciter') { pendingLast = it; }
  }

  /* ---- مشغّل مصغّر للهاتف ---- */
  var mini = document.createElement('div');
  mini.className = 'rd-mini';
  mini.innerHTML = '<button type="button" class="rd-mplay" aria-label="تشغيل أو إيقاف">▶</button>' +
                   '<span class="rd-mname"></span>' +
                   '<button type="button" class="rd-mclose" aria-label="إغلاق الشريط">✕</button>';
  document.body.appendChild(mini);
  var mPlay = mini.querySelector('.rd-mplay'), mName = mini.querySelector('.rd-mname'), mClose = mini.querySelector('.rd-mclose');
  var miniClosed = false;
  mPlay.addEventListener('click', function () { playBtn.click(); });
  mClose.addEventListener('click', function () { miniClosed = true; mini.classList.remove('is-on'); document.body.classList.remove('rd-hasmini'); });
  function syncMini() {
    var card = document.getElementById('rdPlayerCard');
    var past = card ? (card.getBoundingClientRect().bottom < 0) : false;
    var want = !!cur && !miniClosed && (past || !audio.paused);
    if (want) { mini.classList.add('is-on'); document.body.classList.add('rd-hasmini'); }
    else { mini.classList.remove('is-on'); document.body.classList.remove('rd-hasmini'); }
    if (cur) { mName.textContent = cur.name; }
    mPlay.textContent = audio.paused ? '▶' : '❚❚';
  }
  window.addEventListener('scroll', function () { if (window.innerWidth <= 760) { syncMini(); } else { mini.classList.remove('is-on'); document.body.classList.remove('rd-hasmini'); } });
  audio.addEventListener('play', syncMini);
  audio.addEventListener('pause', syncMini);

  /* ---- إقلاع ---- */
  try {
    var v = localStorage.getItem(LS_VOL);
    if (v !== null) { volEl.value = v; }
    setVol(volEl.value);
  } catch (e) { setVol(100); }
  if (window.innerWidth <= 760) {
    document.addEventListener('visibilitychange', function () { if (document.hidden) { mini.classList.remove('is-on'); } });
  }
  restoreLast();
  syncStars();
  renderFav();
  /* تحميل أسماء السور من الملف نفسه عند الحاجة */
  window.rdSetSurahNames = function (arr) { surahNames = arr || []; };
  /* ---- تصفية المحطات ---- */
  /* ---- شرائح تصنيف المحطات (مع البحث) ---- */
  var sChips = document.querySelectorAll('.rd-chip[data-scat]');
  function countInCat(c) {
    if (c === 'all') { return document.querySelectorAll('.rd-station[data-kind="live"]').length; }
    return document.querySelectorAll('.rd-station[data-kind="live"][data-cat="' + c + '"]').length;
  }
  for (var sc = 0; sc < sChips.length; sc++) {
    (function (chip) {
      var c = chip.getAttribute('data-scat');
      if (c !== 'all' && countInCat(c) === 0) { chip.hidden = true; return; }
      chip.addEventListener('click', function () {
        for (var k = 0; k < sChips.length; k++) { sChips[k].classList.remove('is-on'); }
        chip.classList.add('is-on');
        activeCat = c;
        filterStations();
      });
    })(sChips[sc]);
  }
  /* ---- HLS: لو المتصفح مش بيدعم MSE، أو المكتبة فشلت قبل كده، نشيل محطات m3u8 من القايمة ---- */
  (function () {
    var noMse = !(window.MediaSource || window.ManagedMediaSource);
    var known = false;
    try { known = sessionStorage.getItem('jannat.radio.hls-off') === '1'; } catch (e) {}
    if (!noMse && !known) { return; }
    var hs = document.querySelectorAll('.rd-station[data-fmt="hls"]');
    for (var i = 0; i < hs.length; i++) { hs[i].parentNode.removeChild(hs[i]); }
    if (hs.length) {
      setMsg(TT('hlsOffMsg', 'البث الرسمي المصري بيلزمه مشغّل HLS ومش متاح على المتصفح ده — شيلناه من القايمة. باقي المحطات شغالة عادي.'), 'warn');
    }
  })();

  /* ---- عدّاد المحطات: من الصفحة نفسها، مش رقم مكتوب بالإيد ---- */
  (function () {
    var n = document.querySelectorAll('.rd-station[data-kind="live"]').length;
    var t = document.getElementById('rdStTotal'), c = document.getElementById('rdStCount');
    if (t) { t.textContent = toArabicDigits(n); }
    if (c) { c.textContent = '(' + toArabicDigits(n) + ')'; }
  })();

  /* ---- زر الاستماع بجانب بوابة الحرمين ---- */
  var gatePlay = document.querySelector('.rd-gate-play');
  if (gatePlay) {
    gatePlay.addEventListener('click', function () {
      var el = document.querySelector('.rd-station[data-id="station-saudi"]');
      if (!el) { return; }
      choose({ kind: 'live', id: 'station-saudi', name: el.getAttribute('data-name'),
               sub: el.getAttribute('data-entity') || '', src: el.getAttribute('data-src'),
               official: el.getAttribute('data-official') || '' });
    });
  }
})();
