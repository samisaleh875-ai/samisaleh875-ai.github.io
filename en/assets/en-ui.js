/* English interface for the pages under /en/.
   Some shared scripts of the site draw their labels in Arabic. This file
   replaces those labels with English on the English pages only, and leaves
   every Arabic text of the Qur'an, the hadith and the adhkar alone.
   Plain ES5: runs on Chrome 109 and on weak Android browsers. */
(function () {
  'use strict';
  if (window.__jnEnUi) return;
  window.__jnEnUi = true;

  var MAP = {
    'مواقع': 'Sites',
    'الخطوط': 'Fonts',
    'حجم الخط': 'Font size',
    'شكل الخط': 'Font family',
    'الخط الأساسي': 'Default font',
    'حفظ هذا القسم': 'Save this section',
    'التبديل إلى العربية': 'Switch to Arabic',
    'عربي': 'Arabic',
    'أميري': 'Amiri',
    'تجوال': 'Tajawal',
    'ريم كوفي': 'Reem Kufi',
    'نوتو كوفي': 'Noto Kufi',
    'عارف رقعة': 'Aref Ruqaa',
    'المراعي': 'Almarai',
    'لطيف': 'Lateef',
    'شهرزاد': 'Scheherazade',
    'نسخ': 'Naskh',
    'بحث': 'Search',
    'إغلاق': 'Close',
    'المزيد': 'More',
    'الأقسام': 'Sections',
    'الرئيسية': 'Home',
    'المكتبة': 'Library',
    'شبكة المعرفة': 'Knowledge network',
    'مِعراج': "Mi'raj",
    'العربية': 'English',
    'اللغة': 'Language',
    'الوضع الليلي والنهاري': 'Night and day mode',
    'اختيار الألوان': 'Choose colours',
    'القائمة': 'Menu',
    'الأدوات': 'Tools',
    'الإذاعة': 'Radio',
    'رجوع': 'Back',
    'تقدم': 'Next',
    'التالي': 'Next',
    'السابق': 'Previous',
    'حفظ': 'Save',
    'خط': 'Font',
    'أقسام الموقع': 'Site sections',
    'الفجر': 'Fajr',
    'الشروق': 'Sunrise',
    'الظهر': 'Dhuhr',
    'العصر': 'Asr',
    'المغرب': 'Maghrib',
    'العشاء': 'Isha',
    'الإمساك': 'Imsak',
    'سورة': 'Surah',
    'آية': 'Verse',
    'آيات': 'Verses',
    'اليوم': 'Today',
    'غدًا': 'Tomorrow',
    'جارٍ التحميل': 'Loading',
    'جنة القرآن': "Jannat Al-Qur'an",
    'جَنَّةُ القُرآنِ': "Jannat Al-Qur'an"
  };

  function inside(node) {
    for (var el = node.parentNode; el && el.nodeType === 1; el = el.parentNode) {
      var tag = el.tagName.toLowerCase();
      if (tag === 'script' || tag === 'style' || tag === 'textarea') return true;
      if (el.getAttribute('lang') === 'ar') return true;
      if (el.getAttribute('dir') === 'rtl') return true;
    }
    return false;
  }

  function relabel(node) {
    var t = node.nodeValue;
    if (!t) return;
    var key = t.replace(/^\s+|\s+$/g, '');
    if (!key || key.length > 40) return;
    var hit = MAP[key];
    if (!hit) return;
    if (inside(node)) return;
    node.nodeValue = t.replace(key, hit);
  }

  function attrs(root) {
    var els = root.querySelectorAll('[aria-label],[title],[alt],[placeholder]');
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (inside(el)) continue;
      for (var k = 0; k < 4; k++) {
        var a = ['aria-label', 'title', 'alt', 'placeholder'][k];
        var v = el.getAttribute(a);
        if (v && MAP[v.replace(/^\s+|\s+$/g, '')]) {
          el.setAttribute(a, MAP[v.replace(/^\s+|\s+$/g, '')]);
        }
      }
    }
  }

  function walk(root) {
    if (!root) return;
    if (document.createTreeWalker) {
      var w = document.createTreeWalker(root, 4 /* NodeFilter.SHOW_TEXT */, null, false);
      var n;
      while ((n = w.nextNode())) relabel(n);
    }
    if (root.querySelectorAll) attrs(root);
  }

  function boot() {
    walk(document.body);
    try {
      new MutationObserver(function (list) {
        for (var i = 0; i < list.length; i++) {
          var added = list[i].addedNodes;
          for (var j = 0; j < added.length; j++) {
            if (added[j].nodeType === 1) walk(added[j]);
            else if (added[j].nodeType === 3) relabel(added[j]);
          }
        }
      }).observe(document.body, { childList: true, subtree: true });
    } catch (e) {}
    setTimeout(function () { walk(document.body); }, 400);
    setTimeout(function () { walk(document.body); }, 1500);
    setTimeout(function () { walk(document.body); }, 3000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
