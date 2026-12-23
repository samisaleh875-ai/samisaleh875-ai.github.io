/* كسر كاش تلقائي — جنة القرءان
   المشكلة: الزائر بيفضل شايف نسخة قديمة من صفحة لحد ما يعمل hard reload.
   الحل: كل صفحة فيها معرّف البناء اللي اتنشرت بيه. السكربت بيجيب /build.json
   بـ no-store ويقارن. لو مختلف → reload واحد بـ ?b=<id> (لينك جديد = مفيش كاش).
   حماية من اللوب: علامة في sessionStorage لنفس المعرّف — لو عملناها مرة، مش تاني. */
(function () {
  var BUILD = "20261224-0015"; /* نفس قيمة build.json وقت النشر */
  var KEY = "jn_build_seen";
  function reload(id) {
    var u = location.pathname + "?b=" + encodeURIComponent(id) + (location.hash || "");
    location.replace(u);
  }
  function run() {
    var done = "";
    try { done = sessionStorage.getItem(KEY) || ""; } catch (e) {}
    var req;
    try { req = fetch("/build.json?t=" + Date.now(), { cache: "no-store", credentials: "same-origin" }); }
    catch (e) { return; }
    req.then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        var id = j && j.id ? String(j.id) : "";
        if (!id || id === BUILD || id === done) return;
        try { sessionStorage.setItem(KEY, id); } catch (e) {}
        reload(id);
      })
      .catch(function () {});
  }
  /* بعد تحميل الصفحة — عشان مفيش وميض ولا تعطيل لأي حاجة */
  if (document.readyState === "complete") setTimeout(run, 0);
  else window.addEventListener("load", function () { setTimeout(run, 0); });
})();
