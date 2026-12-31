/* service worker — مفتاح إيقاف (٣١ ديسمبر ٢٠٢٦)

   التطبيق القديم كان بيسجّل service worker على /app/ بيخزّن الصفحة والملفات
   في الكاش، فمستخدم عنده التسجيل القديم ممكن يفضل يشوف نسخة قديمة من /app/
   مهما ننشر. الملف ده بيعمل العكس بالظبط: بيمسح كاشات التطبيق القديم،
   بيلغي التسجيل نفسه، ويرجّع أي تاب مفتوح على /app/ يجيب الصفحة من الشبكة.

   مالوش fetch handler خالص — مش بيخزّن ولا بيردّ على أي طلب. */

self.addEventListener('install', function () {
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil((async function () {
    /* ١) كاشات التطبيق القديم بس (qapp1…qapp5 وqapp2-adhan-v1).
          كاشات الموقع نفسه (sw.js الرئيسي) مابنلمسهاش — /app/ بيسجّلها
          عن طريق jn-bar.js، ومسحها كان هيمسح أوفلاين الموقع كله. */
    try {
      var keys = await caches.keys();
      await Promise.all(keys.map(function (k) {
        return /^qapp/i.test(k) ? caches.delete(k) : Promise.resolve(false);
      }));
    } catch (e) {}

    /* ٢) نمسك التابات المفتوحة قبل إلغاء التسجيل */
    var scope = self.registration.scope;
    var clients = [];
    try {
      clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    } catch (e) {}

    /* ٣) نلغي التسجيل نفسه — بعد كده مفيش SW على /app/ */
    try { await self.registration.unregister(); } catch (e) {}

    /* ٤) كل تاب مفتوح على /app/ يعيد التحميل من الشبكة */
    for (var i = 0; i < clients.length; i++) {
      var c = clients[i];
      if (!c || !c.url || c.url.indexOf(scope) !== 0) continue;
      try { await c.navigate(c.url); } catch (e) {}
    }
  })());
});
