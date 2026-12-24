/* شريط «فيه نسخة جديدة» — نسخة عامة لكل مواقع سامي.
   الاستخدام: <script src="https://samisaleh875-ai.github.io/app/download/update-bar.js"
                      data-manifest="/<اسم-المستودع>/version.json" defer></script>
   المبدأ: البيان (version.json) فيه رقم النسخة ولينك التحميل الثابت.
   أول زيارة بتحفظ الرقم بهدوء، وأي مرة الرقم يتغيّر بيظهر شريط تحديث. */
(function () {
  "use strict";
  var me = document.currentScript;
  var manifest = (me && me.getAttribute("data-manifest")) || "/version.json";
  var KEY = "sami_app_ver::" + manifest;

  function show(v, apk) {
    if (document.getElementById("samiUpdBar")) return;
    var bar = document.createElement("div");
    bar.id = "samiUpdBar";
    bar.setAttribute("dir", "rtl");
    bar.style.cssText = "position:fixed;inset-inline:0;bottom:0;z-index:99999;background:#1f2937;color:#fff;font:600 15px/1.6 system-ui,Tahoma,Arial;padding:12px 14px;display:flex;gap:10px;align-items:center;justify-content:center;flex-wrap:wrap;box-shadow:0 -4px 16px rgba(0,0,0,.18)";
    var txt = document.createElement("span");
    txt.textContent = "فيه نسخة جديدة (" + v + ") — دوس تحديث ويتثبت فوق القديمة.";
    var a = document.createElement("a");
    a.href = apk;
    a.setAttribute("download", "");
    a.textContent = "تحديث";
    a.style.cssText = "background:#fff;color:#1f2937;padding:7px 18px;border-radius:8px;text-decoration:none;font-weight:800";
    var x = document.createElement("button");
    x.type = "button";
    x.textContent = "\u00d7";
    x.setAttribute("aria-label", "إغلاق");
    x.style.cssText = "background:transparent;border:0;color:#fff;font-size:22px;line-height:1;cursor:pointer;padding:0 6px";
    x.onclick = function () { try { localStorage.setItem(KEY, v); } catch (e) {} bar.remove(); };
    bar.appendChild(txt); bar.appendChild(a); bar.appendChild(x);
    document.body.appendChild(bar);
  }

  function run() {
    var req;
    try { req = fetch(manifest + "?t=" + Date.now(), { cache: "no-store" }); } catch (e) { return; }
    req.then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        var v = j && j.versionName ? String(j.versionName) : "";
        var apk = j && j.apk ? String(j.apk) : "";
        if (!v || !apk) return;
        var seen = "";
        try { seen = localStorage.getItem(KEY) || ""; } catch (e) {}
        if (!seen) { try { localStorage.setItem(KEY, v); } catch (e) {} return; }
        if (seen !== v) show(v, apk);
      })
      .catch(function () {});
  }

  if (document.readyState === "complete") setTimeout(run, 1200);
  else window.addEventListener("load", function () { setTimeout(run, 1200); });
})();
