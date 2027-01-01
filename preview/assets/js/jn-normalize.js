/* ============================================================
   جَنَّة القرءان — تطبيع النص العربي للبحث
   ملف واحد يُستخدم في البناء (node) وفي المتصفح، حتى لا يختلف
   تطبيع الفهرس عن تطبيع كلمة البحث.
   لا يمسّ نص الآيات المحفوظ أو المعروض.
   ============================================================ */
(function (root, factory) {
  var fn = factory();
  if (typeof module === 'object' && module.exports) module.exports = fn;
  else root.JN_NORM = fn;
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* علامات التشكيل والرموز القرآنية — تُزال كلها */
  var MARKS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08FF\u0640\u0653-\u0655\uFEFF]/g;
  /* ما ليس عربيًا ولا رقمًا → مسافة */
  var NON = /[^\u0621-\u064A\u0660-\u0669\u06F0-\u06F9\u0030-\u0039]+/g;

  function base(s) {
    return String(s || '')
      .replace(MARKS, '')
      .replace(/[\u0622\u0623\u0625\u0671\u0672\u0673]/g, '\u0627') /* أ إ آ ٱ → ا */
      .replace(/\u0621/g, '')                                          /* ء تُحذف: «ءَامَنُوا» → «امنوا» */
      .replace(/\u0629/g, '\u0647')                                   /* ة → ه */
      .replace(/\u0649/g, '\u064A')                                   /* ى → ي */
      .replace(/\u0624/g, '\u0648')                                   /* ؤ → و */
      .replace(/\u0626/g, '\u064A')                                   /* ئ → ي */
      .replace(/[\u0660-\u0669]/g, function (c) {                     /* ٠-٩ → 0-9 */
        return String.fromCharCode(c.charCodeAt(0) - 0x0660 + 48);
      })
      .replace(/[\u06F0-\u06F9]/g, function (c) {
        return String.fromCharCode(c.charCodeAt(0) - 0x06F0 + 48);
      })
      .replace(NON, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /* «ال» التعريف اختيارية: نصدر صيغة أخرى بلا «ال» وبلا حرف جرّ ملتصق */
  var PREFIX = /^([وفبكل]?)(ال)?(.{3,})$/;

  function strip(token) {
    var m = PREFIX.exec(token);
    if (!m) return token;
    var rest = m[3];
    /* لا نقصّ كلمة حتى تبقى ثلاثة أحرف على الأقل بعد الحذف */
    if ((m[1] || m[2]) && rest.length >= 3) return rest;
    return token;
  }

  function normalize(s) {
    return base(s);
  }

  /* نص الفهرسة: الكلمات كما هي + صيغها بلا «ال» وحرف الجرّ */
  function indexText(s) {
    var b = base(s);
    if (!b) return '';
    var toks = b.split(' ');
    var extra = [];
    for (var i = 0; i < toks.length; i++) {
      var st = strip(toks[i]);
      if (st !== toks[i]) extra.push(st);
    }
    return extra.length ? b + ' ' + extra.join(' ') : b;
  }

  /* صيغ الاستعلام: نفس الصيغ، حتى تُطابق ما فُهرس */
  function queryVariants(q) {
    var b = base(q);
    if (!b) return [];
    var out = [b];
    var toks = b.split(' ');
    for (var i = 0; i < toks.length; i++) {
      var st = strip(toks[i]);
      if (st !== toks[i]) {
        var copy = toks.slice();
        copy[i] = st;
        out.push(copy.join(' '));
      }
    }
    return out;
  }

  normalize.indexText = indexText;
  normalize.queryVariants = queryVariants;
  return normalize;
}));
