/* كسر كاش تلقائي — جنة القرءان
   المبدأ: الصفحة نفسها شايلة معرّف البناء في <meta name="jn-build" content="...">،
   والسكربت بيقارنه بـ/build.json (no-store). لو مختلف → reload واحد بـ?b=<id>.
   المعرّف في الـmeta جاي مع الـHTML، فالنسخة الجديدة بتوصل متطابقة — مفيش reload تاني.
   لو الوسم مش موجود، السكربت مبيعملش أي حاجة. */
(function () {
  var KEY = "jn_build_seen";
  function run() {
    var m = document.querySelector('meta[name="jn-build"]');
    var mine = m ? String(m.getAttribute("content") || "") : "";
    if (!mine) return;                       /* الصفحة مش معلّمة — مفيش تدخّل */
    var done = "";
    try { done = sessionStorage.getItem(KEY) || ""; } catch (e) {}
    var req;
    try { req = fetch("build.json?t=" + Date.now(), { cache: "no-store", credentials: "same-origin" }); }
    catch (e) { return; }
    req.then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        var id = j && j.id ? String(j.id) : "";
        if (!id || id === mine || id === done) return;
        try { sessionStorage.setItem(KEY, id); } catch (e) {}
        location.replace(location.pathname + "?b=" + encodeURIComponent(id) + (location.hash || ""));
      })
      .catch(function () {});
  }
  if (document.readyState === "complete") setTimeout(run, 0);
  else window.addEventListener("load", function () { setTimeout(run, 0); });
})();

/* مفيش service worker — اتشال بقرار ٢٥ ديسمبر: التحديث يظهر على طول */

/* ٢٦ ديسمبر ٢٠٢٦ — الدفعة دي ملف واحد بس عشان بوابة القايمة تحسب فرق نظيف فوق 198b0e6 */
