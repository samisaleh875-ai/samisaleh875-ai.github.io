/* مبدّل اللغة — نسخة ٤ (٣٠ ديسمبر ٢٠٢٦)
   القاعدة: مفيش لينك إلا لمسار متأكد إنه موجود.
   - الخريطة /lang/pairs.json هي المصدر الوحيد: مسار عربي ↔ مسار إنجليزي.
   - لو المسار نفسه مش في الخريطة، بنطلع درجة درجة للأب (قسم القسم) لحد ما نلاقي مسار.
   - لو مفيش أي مقابل في الخريطة: مفيش زرار خالص. مش بنبني لينك من قالب أبدًا،
     ومش بنعمل أي طلب شبكة للتخمين (النسخة القديمة كانت بتعمل HEAD على مسارات وهمية
     فبتطلّع ٤٠٤ في الكونسول).
   - الزرار بيظهر بعد ما نعرف المقابل، مش قبله. */
(function () {
  'use strict';
  if (window.__jnLangSwitch) return;
  window.__jnLangSwitch = 1;

  var path = location.pathname;
  var isEn = /^\/en(\/|$)/.test(path) ||
    (document.documentElement.getAttribute('lang') || '').toLowerCase().indexOf('en') === 0;
  var label = isEn ? 'العربية' : 'English';
  var want = isEn ? 'ar' : 'en';
  var MAP_URL = '/lang/pairs.json';

  function norm(p) {
    var q = p.replace(/index\.html$/, '');
    if (q.charAt(q.length - 1) !== '/') q += '/';
    return q;
  }

  /* المسار نفسه، ثم نفسه بدون سلاش، ثم نفسه بسلاش، ثم الأب درجة درجة (٨ درجات) */
  function look(M, p) {
    var cands = [p];
    var q = p.replace(/\/$/, '');
    if (q && q !== p) cands.push(q);
    if (p.charAt(p.length - 1) !== '/') cands.push(p + '/');
    for (var i = 0; i < cands.length; i++) { if (M[cands[i]]) return M[cands[i]]; }
    var cur = p.replace(/\/$/, '/');
    for (var j = 0; j < 8; j++) {
      var par = cur.replace(/[^\/]+\/?$/, '');
      if (!par || par === cur) break;
      if (M[par]) return M[par];
      cur = par;
    }
    return null;
  }

  function hideNative() {
    var sw = document.querySelector('.jn-lang-sw');
    if (sw) sw.style.display = 'none';
  }

  function mount(target) {
    if (!target) return;                       /* مفيش مقابل متأكد ⇒ مفيش زرار */
    hideNative();
    if (document.getElementById('jnLangSwitch')) return;
    var a = document.createElement('a');
    a.id = 'jnLangSwitch';
    a.href = target;                           /* الهدف من الخريطة، مش من قالب */
    a.textContent = label;
    a.setAttribute('hreflang', want);
    a.setAttribute('lang', want);
    a.setAttribute('aria-label', isEn ? 'التبديل إلى العربية' : 'Switch to English');
    a.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;' +
      'height:34px;padding:0 12px;border-radius:999px;' +
      'border:1.5px solid rgba(201,162,78,.6);background:#0b1c2c;' +
      'color:#e9c46f;text-decoration:none;font:700 14px/1 Tahoma,Arial,sans-serif;' +
      'white-space:nowrap;flex:0 0 auto';

    var bar = document.getElementById('jnBar');
    var head = document.querySelector('header');
    if (bar) {
      a.style.marginInline = '4px';
      bar.insertBefore(a, bar.firstChild);
    } else if (head) {
      /* جوّه الزجاج: الزرار كان بيتحط كأخ مباشر للهيدر فيزحّ .hdr-in
         ويقف على الخلفية الكحلي برّه البانل. دلوقتي بيدخل جوه صف الأدوات. */
      a.style.marginInline = '8px';
      var tools = head.querySelector('.tools');
      if (tools) {
        tools.appendChild(a);
      } else {
        var inner = head.querySelector('.hdr-in');
        (inner || head).insertBefore(a, (inner || head).firstChild);
      }
    } else {
      a.style.position = 'fixed';
      a.style.top = '7px';
      a.style.insetInlineStart = '10px';
      a.style.zIndex = '2147483000';
      (document.body || document.documentElement).appendChild(a);
    }
  }

  function wireGlobe(a) {
    var g = document.getElementById('langbtn');
    if (!g) {
      var cands = document.querySelectorAll('[aria-label]');
      for (var i = 0; i < cands.length; i++) {
        if ((cands[i].getAttribute('aria-label') || '').trim() === 'اللغة') { g = cands[i]; break; }
      }
    }
    if (!g || g.getAttribute('data-jnLangWired') === '1') return;
    g.setAttribute('data-jnLangWired', '1');
    g.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      if (a && a.href) location.href = a.href;
    }, true);
  }

  function start() {
    var xhr = new XMLHttpRequest();
    xhr.open('GET', MAP_URL, true);
    xhr.onreadystatechange = function () {
      if (xhr.readyState !== 4) return;
      var map = null;
      try { map = JSON.parse(xhr.responseText); } catch (e) { map = null; }
      if (!map || !map.ar_to_en) return;       /* الخريطة مش موجودة ⇒ مفيش زرار، ومفيش تخمين */
      var M = map.ar_to_en;
      if (isEn) {
        M = {};
        for (var k in map.ar_to_en) { if (map.ar_to_en.hasOwnProperty(k)) M[map.ar_to_en[k]] = k; }
        M['/en/mawarith/'] = '/irth/';         /* صفحتان إنجليزيتان لقسم واحد */
      }
      var target = look(M, norm(path));
      if (!target) return;
      mount(target);
      var a = document.getElementById('jnLangSwitch');
      wireGlobe(a);
    };
    xhr.send();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
