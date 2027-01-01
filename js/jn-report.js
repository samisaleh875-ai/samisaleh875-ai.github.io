/* ==========================================================================
   jn-report.js — مركز البلاغات · جَنَّةُ القُرءَانِ
   --------------------------------------------------------------------------
   بلاغ عن رابط لا يعمل أو خطأ في نص/حديث/مصدر أو مشكلة عرض أو اقتراح.
   مفيش خادم: البلاغ بيتبعت بالبريد من جهاز الزائر نفسه، أو بيتنسخ، أو بيتحفظ
   على الجهاز لحد ما يبعته. الصفحة اللي فيها المشكلة بتتملا لوحدها من الرابط.
   ========================================================================== */
(function () {
  'use strict';
  var EN = (document.documentElement.lang || 'en').indexOf('en') === 0;
  function T(a, e) { return EN ? e : a; }
  var MAIL = 'samisaleh875@gmail.com';
  var K = 'jq_reports_v1';
  var TYPES = [
    ['link', T('رابط لا يعمل', 'Broken link')],
    ['ayah', T('خطأ في آية أو نص قرآني', 'Error in a verse')],
    ['hadith', T('خطأ في حديث أو تخريج', 'Error in a hadith')],
    ['source', T('مصدر أو حقوق', 'Source or rights')],
    ['view', T('مشكلة في العرض على جهازي', 'Display problem')],
    ['idea', T('اقتراح تطوير', 'Suggestion')]
  ];

  function ls(d) { try { var a = JSON.parse(localStorage.getItem(K) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function save(a) { try { localStorage.setItem(K, JSON.stringify(a)); } catch (e) {} }

  function pageNow() {
    var q = new URLSearchParams(location.search);
    var p = q.get('page') || q.get('url');
    if (p) { try { p = decodeURIComponent(p); } catch (e) {} return p; }
    if (document.referrer) { try { var u = new URL(document.referrer); if (u.host === location.host) return u.pathname + u.search; } catch (e) {} }
    return '';
  }

  function build() {
    var host = document.getElementById('reportp');
    if (!host) return;
    var opts = TYPES.map(function (t) { return '<option value="' + t[0] + '">' + t[1] + '</option>'; }).join('');
    host.innerHTML =
      '<form class="rform" id="rForm" novalidate>' +
      '<label class="rrow"><span>' + T('نوع البلاغ', 'Type') + '</span><select id="rType" required>' + opts + '</select></label>' +
      '<label class="rrow"><span>' + T('الصفحة', 'Page') + '</span><input id="rPage" type="text" inputmode="url" placeholder="/quran/2.html" value="' + pageNow() + '"></label>' +
      '<label class="rrow rrow-wide"><span>' + T('التفاصيل', 'Details') + '</span><textarea id="rText" rows="5" required placeholder="' + T('اكتب اللي شفته: إيه اللي غلط وفين بالظبط.', 'What is wrong and where exactly.') + '"></textarea></label>' +
      '<label class="rrow"><span>' + T('بريدك (اختياري)', 'Your email (optional)') + '</span><input id="rMail" type="email" inputmode="email" placeholder="name@example.com"></label>' +
      '<div class="rbtns">' +
      '<button type="submit" class="rbtn rbtn-main">' + T('أرسل البلاغ', 'Send report') + '</button>' +
      '<button type="button" class="rbtn" id="rCopy">' + T('انسخ البلاغ', 'Copy report') + '</button>' +
      '<button type="button" class="rbtn" id="rKeep">' + T('احفظه على الجهاز', 'Save on device') + '</button>' +
      '</div>' +
      '<p class="rmsg" id="rMsg" role="status" aria-live="polite"></p>' +
      '</form>' +
      '<p class="rnote">' + T('مفيش خادم بيستقبل البلاغ: الزر بيفتح برنامج البريد على جهازك والرسالة جاهزة، ولو مفيش بريد عندك استخدم «انسخ» وابعتها من أي مكان، أو «احفظه» ويرجع لك هنا.', 'There is no server: the button opens your mail app with the message ready. Use Copy or Save if you have no mail app.') + '</p>' +
      '<h2 class="sh2">' + T('بلاغاتك المحفوظة', 'Your saved reports') + '</h2>' +
      '<div id="rList"></div>';
    bind(); list();
  }

  function data() {
    var t = document.getElementById('rType');
    var p = document.getElementById('rPage');
    var x = document.getElementById('rText');
    var m = document.getElementById('rMail');
    var typeLabel = '';
    TYPES.forEach(function (k) { if (k[0] === t.value) typeLabel = k[1]; });
    return {
      type: t.value, typeLabel: typeLabel,
      page: (p.value || '').trim(),
      text: (x.value || '').trim(),
      mail: (m.value || '').trim(),
      at: new Date().toISOString()
    };
  }

  function asText(d) {
    return T('بلاغ على موقع جَنَّةُ القُرءَانِ', 'Jannat Al-Qur\'an — report') + '\n' +
      T('النوع: ', 'Type: ') + d.typeLabel + '\n' +
      T('الصفحة: ', 'Page: ') + (d.page || '-') + '\n' +
      T('التاريخ: ', 'Date: ') + d.at.slice(0, 16).replace('T', ' ') + '\n' +
      (d.mail ? T('للتواصل: ', 'Contact: ') + d.mail + '\n' : '') +
      T('التفاصيل: ', 'Details: ') + d.text + '\n';
  }

  function bind() {
    var msg = document.getElementById('rMsg');
    function say(t) { if (msg) { msg.textContent = t; clearTimeout(say._t); say._t = setTimeout(function () { msg.textContent = ''; }, 5000); } }

    document.getElementById('rForm').onsubmit = function (ev) {
      ev.preventDefault();
      var d = data();
      if (!d.text) { say(T('اكتب التفاصيل الأول', 'Please describe the problem')); return; }
      var subj = T('بلاغ: ', 'Report: ') + d.typeLabel + (d.page ? ' — ' + d.page : '');
      location.href = 'mailto:' + MAIL + '?subject=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(asText(d));
      say(T('لو مافتحش برنامج البريد، استخدم «انسخ البلاغ»', 'If no mail app opened, use Copy report'));
    };

    document.getElementById('rCopy').onclick = function () {
      var d = data();
      if (!d.text) { say(T('اكتب التفاصيل الأول', 'Please describe the problem')); return; }
      var txt = asText(d);
      var done = function (ok) { say(ok === false ? T('النسخ مش متاح — حدّد النص وانسخه', 'Copy not available') : T('اتنسخ البلاغ — ابعته على ' + MAIL, 'Copied — send it to ' + MAIL)); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(function () { done(true); }, function () { done(fallback(txt)); });
      } else done(fallback(txt));
    };

    document.getElementById('rKeep').onclick = function () {
      var d = data();
      if (!d.text) { say(T('اكتب التفاصيل الأول', 'Please describe the problem')); return; }
      var a = ls(); a.unshift(d); save(a.slice(0, 50));
      say(T('اتحفظ على جهازك', 'Saved on this device'));
      list();
    };
  }

  function fallback(t) {
    var ta = document.createElement('textarea');
    ta.value = t; ta.style.cssText = 'position:fixed;top:-1000px';
    document.body.appendChild(ta); ta.select();
    var ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta); return ok;
  }

  function list() {
    var host = document.getElementById('rList');
    if (!host) return;
    var a = ls();
    if (!a.length) { host.innerHTML = '<p class="rnote">' + T('مفيش بلاغات محفوظة.', 'No saved reports.') + '</p>'; return; }
    host.innerHTML = a.map(function (d, i) {
      return '<div class="ritem"><div class="ritem-h"><b>' + d.typeLabel + '</b><span>' + (d.page || '') + '</span></div>' +
        '<p>' + String(d.text).replace(/[<>]/g, '') + '</p>' +
        '<div class="ritem-f"><span>' + d.at.slice(0, 10) + '</span>' +
        '<button type="button" class="rbtn rbtn-sm" data-i="' + i + '">' + T('حذف', 'Delete') + '</button></div></div>';
    }).join('');
    Array.prototype.forEach.call(host.querySelectorAll('button[data-i]'), function (b) {
      b.onclick = function () {
        var a2 = ls(); a2.splice(parseInt(b.getAttribute('data-i'), 10), 1); save(a2); list();
      };
    });
  }

  function boot() { if (document.getElementById('reportp')) build(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
