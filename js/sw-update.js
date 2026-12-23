/* تحديث تلقائي: أي نسخة جديدة من sw.js تاخد المكان → الصفحة المفتوحة تعيد تحميل نفسها مرة واحدة.
   إعادة تحميل واحدة لكل تحميل صفحة، ومفيش إعادة تحميل عند أول زيارة (أول claim). */
(function () {
  if (!("serviceWorker" in navigator)) return;
  var sawController = !!navigator.serviceWorker.controller;
  var done = false;
  function reloadOnce() {
    if (done || window.__swReloaded) return;
    if (!sawController) { sawController = true; return; }
    done = true; window.__swReloaded = true;
    try { location.reload(); } catch (e) {}
  }
  try {
    navigator.serviceWorker.addEventListener("controllerchange", reloadOnce);
    navigator.serviceWorker.addEventListener("message", function (e) {
      if (e && e.data && (e.data.type === "sw-activated" || e.data.type === "sw-updated")) reloadOnce();
    });
    navigator.serviceWorker.ready.then(function (reg) {
      function watch(sw) {
        if (!sw) return;
        sw.addEventListener("statechange", function () {
          if (sw.state === "installed" && navigator.serviceWorker.controller) {
            try { sw.postMessage({ type: "skip-waiting" }); } catch (e) {}
          }
        });
      }
      if (reg.waiting && navigator.serviceWorker.controller) {
        try { reg.waiting.postMessage({ type: "skip-waiting" }); } catch (e) {}
      }
      watch(reg.installing);
      reg.addEventListener("updatefound", function () { watch(reg.installing); });
      function check() { try { reg.update(); } catch (e) {} }
      check();
      try { setInterval(check, 60000); } catch (e) {}
      document.addEventListener("visibilitychange", function () { if (!document.hidden) check(); });
    }).catch(function () {});
  } catch (e) {}
})();
