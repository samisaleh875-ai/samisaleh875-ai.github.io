(function () {
  'use strict';
  var K = 'jn_wc';
  function get() { try { return localStorage.getItem(K) || 'on'; } catch (e) { return 'on'; } }
  function set(v) { try { localStorage.setItem(K, v); } catch (e) {} }
  function apply() { document.documentElement.setAttribute('data-jn-wc', get() === 'on' ? 'on' : 'off'); }
  var st = document.createElement('style');
  st.id = 'jn-wc-style';
  st.textContent = 'html[data-jn-wc="off"] .jw.jw-on,html[data-jn-wc="off"] p.a .jw.jw-on,html[data-jn-dark="1"] html[data-jn-wc="off"] p.a .jw.jw-on,html[data-jn-theme="dark"] html[data-jn-wc="off"] p.a .jw.jw-on{background-color:transparent!important;box-shadow:none!important;-webkit-text-fill-color:inherit!important;color:inherit!important}#jnWcBtn{font:inherit;font-size:14px;line-height:1;padding:7px 12px;margin:0 0 8px;border-radius:999px;border:1px solid currentColor;background:transparent;color:inherit;opacity:.75;cursor:pointer}#jnWcBtn[aria-pressed="true"]{opacity:1;border-color:var(--gold,#c8a24a);color:var(--gold,#c8a24a);font-weight:700}';
  var old = document.getElementById('jn-wc-style'); if (old) old.remove();
  document.head.appendChild(st);
  apply();
  function makeBtn() {
    var b = document.createElement('button');
    b.type = 'button'; b.id = 'jnWcBtn'; b.textContent = 'تلوين الكلمة';
    b.setAttribute('aria-pressed', get() === 'on' ? 'true' : 'false');
    b.addEventListener('click', function () { set(get() === 'on' ? 'off' : 'on'); apply(); b.setAttribute('aria-pressed', get() === 'on' ? 'true' : 'false'); });
    return b;
  }
  function place() {
    if (document.getElementById('jnWcBtn')) return true;
    var first = document.getElementById('a1');
    if (!first || !first.parentNode) return false;
    first.parentNode.insertBefore(makeBtn(), first);
    return true;
  }
  if (!place()) { var n = 0, t = setInterval(function () { if (place() || ++n > 40) clearInterval(t); }, 250); }
})();
