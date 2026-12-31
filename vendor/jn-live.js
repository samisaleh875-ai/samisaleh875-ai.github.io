/* jn-live.js — أرقام حية من counts.json (جَنَّة) */
import './number-flow.bundle.js';

var liveEls = {};
function paintLive(data) {
  document.querySelectorAll('.jn-live b[data-live]').forEach(function (b) {
    var k = b.getAttribute('data-live'), v = Number(data[k]);
    if (!isFinite(v)) return;
    if (!liveEls[k]) {
      var el = document.createElement('number-flow');
      el.setAttribute('aria-label', String(v));
      b.textContent = ''; b.appendChild(el); liveEls[k] = el; el.update(v);
    } else { liveEls[k].update(v); }
  });
  var t = document.getElementById('jnLiveTime');
  /* آخر تحديث = وقت نشر الصفحة نفسه (GitHub Pages بيحطّه في Last-Modified)،
     ولو مش متاح نرجع لوقت بناء الموقع في build.json، وبعدها لوقت العدّادات. */
  if (t) {
    var stamp = null;
    if (document.lastModified) { var d1 = new Date(document.lastModified); if (!isNaN(d1)) stamp = d1; }
    if (!stamp && data.updated) { var d2 = new Date(data.updated); if (!isNaN(d2)) stamp = d2; }
    if (stamp) {
      try { t.textContent = new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }).format(stamp); return; }
      catch (e) {}
    }
  }
  if (t && data.updated) {
    try { t.textContent = new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }).format(new Date(data.updated)); }
    catch (e) { t.textContent = data.updated; }
  }
}
function loadLive() {
  var url = document.documentElement.getAttribute('data-counts-url') || '/jannat-v3/counts.json';
  fetch(url, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(paintLive).catch(function () { });
}
document.querySelectorAll('.stat b[data-nf]').forEach(function (b) {
  var v = b.getAttribute('data-nf');
  customElements.whenDefined('number-flow').then(function () {
    var el = document.createElement('number-flow'); el.setAttribute('aria-label', v);
    b.textContent = ''; b.appendChild(el); el.update(Number(v));
  });
});
customElements.whenDefined('number-flow').then(loadLive);
setInterval(loadLive, 15000);

/* الشريط يختفي وقت السكرول ويرجع لما يقف */
(function () {
  var bar = document.getElementById('jnLive');
  if (!bar) return;
  if (getComputedStyle(bar).position === 'static') return;
  var t = 0;
  window.addEventListener('scroll', function () {
    bar.classList.add('is-hidden');
    clearTimeout(t);
    t = setTimeout(function () { bar.classList.remove('is-hidden'); }, 650);
  }, { passive: true });
})();
