/* تسجيل الـService Worker — المسار والـscope من جذر الموقع المحسوب في كل صفحة */
(function () {
  if (!('serviceWorker' in navigator)) return;
  var root = (typeof window.JN_ROOT === 'string' ? window.JN_ROOT : '') || './';
  window.addEventListener('load', function () {
    navigator.serviceWorker.register(root + 'sw.js', { scope: root }).catch(function () { /* لا نكسر الصفحة */ });
  });
})();
