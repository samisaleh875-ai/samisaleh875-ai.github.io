/* تحميل المحطات على دفعات: أول ٦٠ محطة، والباقي بـ«اعرض المزيد» أو بالبحث.
   البيانات من /radio/stations.json — الصفحة نفسها بقت خفيفة. */
(function () {
  var grid = document.getElementById('rdLiveGrid') || document.querySelector('.rd-grid');
  if (!grid) { return; }
  var PAGE = 60;
  var all = [], shown = 0, query = '';
  var searchEl = document.getElementById('rdStationSearch');
  var emptyEl = document.getElementById('rdStationEmpty');
  var moreBtn = document.getElementById('rdStationMore');
  if (!moreBtn) {
    moreBtn = document.createElement('button');
    moreBtn.type = 'button';
    moreBtn.className = 'rd-more';
    moreBtn.id = 'rdStationMore';
    moreBtn.textContent = 'اعرض المزيد من المحطات';
    grid.parentNode.insertBefore(moreBtn, grid.nextSibling);
  }
  moreBtn.hidden = true;

  function norm(s) {
    return String(s || '')
      .replace(/[\u064B-\u0652\u0670\u06D6-\u06ED\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/ة/g, 'ه')
      .replace(/\s+/g, ' ').trim().toLowerCase();
  }
  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function card(st) {
    var d = document.createElement('div');
    d.className = 'rd-station';
    d.setAttribute('data-kind', 'live');
    d.setAttribute('data-cat', st.type || 'live');
    d.setAttribute('data-id', st.id);
    d.setAttribute('data-name', st.name);
    d.setAttribute('data-src', st.src);
    d.setAttribute('data-entity', st.entity || '');
    d.setAttribute('data-fmt', st.format || 'mp3');
    var ext = st.gate ? '<a class="rd-st-ext" href="' + esc(st.gate) + '" target="_blank" rel="noopener" aria-label="الموقع الرسمي">↗</a>' : '';
    d.innerHTML = '<button type="button" class="rd-station-main" data-id="' + esc(st.id) + '">' +
      '<span class="rd-st-play" aria-hidden="true">▶</span>' +
      '<span class="rd-st-tx"><span class="rd-st-name">' + esc(st.name) + '</span>' +
      '<span class="rd-st-sub">' + esc(st.entity || '') + '</span>' +
      '<span class="rd-st-state" hidden>يعمل الآن</span></span></button>' + ext;
    d.querySelector('.rd-station-main').addEventListener('click', function () {
      if (typeof window.JannatRadioPickStation === 'function') {
        window.JannatRadioPickStation({ kind: 'live', id: st.id, name: st.name, sub: st.entity || '', src: st.src, official: st.gate || '' });
      }
    });
    return d;
  }
  function matches(st) {
    if (!query) { return true; }
    return norm(st.name).indexOf(query) >= 0 || norm(st.entity).indexOf(query) >= 0 ||
           norm(st.country).indexOf(query) >= 0 || norm(st.category_ar).indexOf(query) >= 0;
  }
  function render(reset) {
    if (reset) { grid.innerHTML = ''; shown = 0; }
    var list = all.filter(matches);
    var next = list.slice(shown, shown + PAGE);
    for (var i = 0; i < next.length; i++) { grid.appendChild(card(next[i])); }
    shown += next.length;
    moreBtn.hidden = shown >= list.length;
    if (emptyEl) { emptyEl.hidden = list.length !== 0; }
    if (window.__rdStationFilter) { window.__rdStationFilter(); }
  }
  function onSearch() {
    query = norm(searchEl ? searchEl.value : '');
    render(true);
  }
  if (searchEl) { searchEl.addEventListener('input', onSearch); }
  moreBtn.addEventListener('click', function () { render(false); });

  function toAr(n) {
    return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; });
  }
  function setTotal(n) {
    var c = document.getElementById('rdStCount'), t = document.getElementById('rdStTotal');
    if (c) { c.textContent = '(' + toAr(n) + ')'; }
    if (t) { t.textContent = toAr(n); }
  }
  fetch('stations.json', { cache: 'no-cache' })
    .then(function (r) { return r.json(); })
    .then(function (d) {
      all = (d.stations || []).filter(function (s) { return s && s.src && (!s.verified || s.verified.ok !== false); });
      setTotal(all.length);
      render(true);
    })
    .catch(function () {
      /* لو الملف مش متاح، سيب الكروت اللي في الصفحة زي ما هي */
      moreBtn.hidden = true;
    });
})();
