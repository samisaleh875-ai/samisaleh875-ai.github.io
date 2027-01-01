/* جَنَّة — قاعدة الأصول الواحدة (CDN) · ملف مولَّد آليًا من tools/apply_asset_base.py
   ما تعدّلوش بالإيد: عدّل BASE في السكربت وشغّله. كل مسار أصل تقيل (صور المصحف · PDF)
   بيتحل من هنا. القاعدتين بالترتيب: jsDelivr ثم GitHub خام لو jsDelivr وقع أو رجّع 404،
   ولو الاتنين فشلوا بتظهر خانة بديلة بدل أيقونة الصورة المكسورة. */
window.JN_ASSET_BASE = "https://cdn.jsdelivr.net/gh/samisaleh875-ai/samisaleh875-ai.github.io@assets-20270102/";
window.JN_ASSET_FALLBACK = "https://raw.githubusercontent.com/samisaleh875-ai/samisaleh875-ai.github.io/assets-20270102/";
(function () {
  "use strict";
  var MSG = "تعذّر تحميل الصفحة — اتأكد من الاتصال ثم أعد المحاولة";
  var BASES = [];
  var seed = [window.JN_ASSET_BASE, window.JN_ASSET_FALLBACK];
  for (var s = 0; s < seed.length; s++) { if (seed[s]) BASES.push(String(seed[s])); }
  var bi = 0;
  var fails = (window.JN_ASSET_FAILS = window.JN_ASSET_FAILS || []);
  var cssDone = false;

  function asset(p, idx) {
    var b = BASES[typeof idx === "number" ? idx : bi] || "";
    return b + String(p == null ? "" : p).replace(/^\/+/, "");
  }

  function ensureCss() {
    if (cssDone || document.getElementById("jn-asset-css")) { cssDone = true; return; }
    cssDone = true;
    var el = document.createElement("style");
    el.id = "jn-asset-css";
    el.textContent =
      ".jn-asset-fail{display:flex;flex-direction:column;align-items:center;justify-content:center;" +
      "gap:12px;min-height:200px;padding:20px 16px;border:1px dashed #B9AD90;border-radius:12px;" +
      "background:#FFFCF5;color:#3D4C44;text-align:center;font-size:15px;line-height:1.7}" +
      ".jn-asset-fail p{margin:0;max-width:32em}" +
      ".jn-asset-fail button{min-height:44px;padding:0 20px;border-radius:12px;border:1px solid #C9BFA6;" +
      "background:#F3EFE3;color:#174638;font:inherit;font-size:15px;cursor:pointer}";
    (document.head || document.documentElement).appendChild(el);
  }

  function bust(u) { return u + (u.indexOf("?") < 0 ? "?" : "&") + "jnr=" + Date.now(); }

  function restore(img) {
    var box = img && img.__jnBox;
    if (box && box.parentNode) box.parentNode.replaceChild(img, box);
    if (img) { img.removeAttribute("data-jn-failed"); img.__jnBox = null; }
  }

  function placeholder(img, path) {
    if (!img || img.getAttribute("data-jn-failed")) return;
    img.setAttribute("data-jn-failed", "1");
    fails.push(path);
    try { ensureCss(); } catch (e) {}
    var box = document.createElement("div");
    box.className = "jn-asset-fail";
    box.setAttribute("role", "img");
    box.setAttribute("aria-label", (img.getAttribute("alt") || "صورة") + " — تعذّر التحميل");
    var h = 0;
    try { h = img.getBoundingClientRect().height; } catch (e) {}
    if (h > 80) box.style.minHeight = Math.round(h) + "px";
    var p = document.createElement("p");
    p.textContent = img.getAttribute("data-jn-fail") || MSG;
    var btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = "إعادة المحاولة";
    btn.addEventListener("click", function () {
      restore(img);
      img.removeAttribute("data-jn-try");
      img.src = bust(asset(img.getAttribute("data-jn-asset") || ""));
    });
    box.appendChild(p);
    box.appendChild(btn);
    if (img.parentNode) img.parentNode.replaceChild(box, img);
    img.__jnBox = box;
    try { document.dispatchEvent(new CustomEvent("jn-asset-fail", { detail: { path: path } })); } catch (e) {}
  }

  /* الانتقال للقاعدة الاحتياطية: بيرجّع true لو فيه قاعدة تانية */
  function failover() {
    if (bi + 1 >= BASES.length) return false;
    bi++;
    var imgs = document.querySelectorAll("img[data-jn-asset]");
    for (var i = 0; i < imgs.length; i++) {
      var im = imgs[i];
      if (!im.getAttribute("data-jn-failed") && !im.getAttribute("data-jn-try")) continue;
      restore(im);
      im.removeAttribute("data-jn-try");
      im.setAttribute("data-jn-src", asset(im.getAttribute("data-jn-asset")));
      im.src = im.getAttribute("data-jn-src");
    }
    try { document.dispatchEvent(new CustomEvent("jn-asset-failover", { detail: { base: BASES[bi] } })); } catch (e) {}
    return true;
  }

  /* فشل صورة: قاعدة تانية → وإلا محاولة تانية واحدة → وإلا خانة بديلة */
  function onFail(img, path) {
    if (failover()) return;
    var n = parseInt(img.getAttribute("data-jn-try") || "0", 10);
    if (n < 1) {
      img.setAttribute("data-jn-try", String(n + 1));
      setTimeout(function () {
        if (!img.getAttribute("data-jn-failed")) img.src = bust(img.getAttribute("data-jn-src") || img.src);
      }, 1000);
      return;
    }
    placeholder(img, path);
  }

  function watch(img) {
    if (!img || img.getAttribute("data-jn-watch")) return img;
    img.setAttribute("data-jn-watch", "1");
    var path = img.getAttribute("data-jn-asset") || img.getAttribute("src") || "";
    if (!img.getAttribute("data-jn-src") && img.getAttribute("src")) img.setAttribute("data-jn-src", img.getAttribute("src"));
    img.addEventListener("error", function () { onFail(img, path); });
    img.addEventListener("load", function () { img.style.opacity = ""; });
    if (img.complete && img.naturalWidth === 0 && img.getAttribute("src")) onFail(img, path);
    return img;
  }

  /* يضبط src من القاعدة الحالية ويربط حماية الفشل — بتستعمله صفحات المصحف */
  function setImg(img, path) {
    if (!img) return null;
    restore(img);
    img.setAttribute("data-jn-asset", String(path).replace(/^\/+/, ""));
    img.setAttribute("data-jn-src", asset(path));
    img.removeAttribute("data-jn-try");
    img.src = img.getAttribute("data-jn-src");
    return watch(img);
  }

  function bindAll(root) {
    var list = (root || document).querySelectorAll("img[data-jn-asset]");
    for (var i = 0; i < list.length; i++) watch(list[i]);
  }

  window.JNA = asset;
  window.JN = window.JN || {};
  window.JN.asset = asset;
  window.JN.setImg = setImg;
  window.JN.bindAll = bindAll;
  window.JN.failover = failover;
  window.JN.bases = function () { return BASES.slice(); };
  window.JN.assetFails = fails;

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { bindAll(); });
  else bindAll();
})();
