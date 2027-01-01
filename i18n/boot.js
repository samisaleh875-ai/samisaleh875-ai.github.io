/* /i18n/boot.js — محمّل خفيف للغات (٢ يناير ٢٠٢٧)
   اللي بيعمله: لو الزائر اختار لغة غير العربية قبل كده، أو اللينك فيه ?lang=،
   بيحمّل المحرك /i18n/jn-i18n.js على طول. غير كده مفيش أي طلب شبكة،
   والمحرك بيتحمّل أول ما الزائر يدوس زر اللغة. ملف واحد لكل الصفحات.
   ES5 فقط: كروم ١٠٩ على ويندوز ٧. */
(function () {
  'use strict';
  if (window.__jnI18nBoot) { return; }
  window.__jnI18nBoot = 1;

  var ENGINE = '/i18n/jn-i18n.js';

  function load() {
    if (window.JN_I18N) { return; }
    if (window.__jnI18nLoading) { return; }
    window.__jnI18nLoading = 1;
    var s = document.createElement('script');
    s.src = ENGINE;
    s.async = true;
    s.onload = function () {
      window.__jnI18nLoading = 0;
      if (window.JN_I18N) { window.JN_I18N.start(); }
    };
    s.onerror = function () { window.__jnI18nLoading = 0; };
    (document.head || document.documentElement).appendChild(s);
  }

  var saved = null;
  try { saved = localStorage.getItem('jannat.lang'); } catch (e) {}
  var q = /[?&]lang=([a-zA-Z-]{2,5})/.exec(location.search);
  var ql = q ? q[1].toLowerCase().slice(0, 2) : '';
  if (ql && ql !== 'ar') { load(); }
  else if (saved && saved !== 'ar') { load(); }

  /* أي زر لغة في أي صفحة يفتح لوحة اللغات — مستمع على المستند فيمر قبل أي مستمع تاني */
  function openFrom(e) {
    var t = e.target;
    if (!t || !t.closest) { return; }
    if (!t.closest('#l-open,#langbtn,.lang-btn,.jn-lang-sw,[data-jn-lang-open]')) { return; }
    e.preventDefault();
    e.stopPropagation();
    window.__jnWantPanel = 1;
    load();
    if (window.JN_I18N) { window.JN_I18N.panel(); }
  }
  document.addEventListener('click', openFrom, true);

  window.JN_BOOT = { load: load };
}());
