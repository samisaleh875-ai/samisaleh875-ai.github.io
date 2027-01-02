#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""قاعدة أصول واحدة لموقع جَنَّة.

صور المصحف بتتنقل في البناء وبقت محلية (BASE = "/")، وكتب PDF بتفضل على CDN
على الفرع/الوسم — الاستثناء ده موثّق في CDN.md ومتحقّق في --check.

  python3 tools/apply_asset_base.py                 # يطبّق BASE على الموقع كله
  python3 tools/apply_asset_base.py --check         # بوابة: مفيش حاجة برّه BASE
  python3 tools/apply_asset_base.py --base URL      # قاعدة مؤقتة (تجربة/محاكاة قطع)
  python3 tools/apply_asset_base.py --fallback URL  # الاحتياطي (افتراضيًا GitHub خام على نفس الفرع)
  python3 tools/apply_asset_base.py --dry-run

اللي بيعمله:
  ١) يولّد js/jn-assets.js من القالب اللي تحت (المتغيّر + حماية الصور).
  ٢) بيستبدل أي بادئة CDN قديمة في كل ملفات الموقع بـ BASE.
  ٣) في --check: بيفشل لو أي ملف فيه بادئة تانية، أو js/jn-assets.js مش متزامن،
     أو أي صفحة لسه بتنادي أصل اتنقل محليًا.

تبديل الـCDN (jsDelivr → Statically أو نطاق خاص) = تعديل BASE + تشغيل السكربت.
"""
import argparse
import os
import re
import sys

# ══════════════════════════════════════════════════════════════════════════
# الأصول في فرع منفصل جوه نفس مستودع الموقع — GitHub Pages بيبني من main بس،
# فحجم الموقع المنشور بيفضل صغير، والـCDN بيقرأ الفرع التاني عادي.
ASSET_REPO = "samisaleh875-ai/samisaleh875-ai.github.io"
# مثبّت على وسم، مش فرع متحرك: jsDelivr بيكاش الفرع ساعات، والوسم ثابت للأبد.
# أي تغيير في الأصول = وسم جديد + تعديل السطر ده + تشغيل السكربت.
ASSET_REF = "assets-20270102"
BASE = "/"
# الاحتياطي التلقائي: نفس الملفات من GitHub مباشرة لو jsDelivr وقع أو رجّع 404
FALLBACK = "/"
# ══════════════════════════════════════════════════════════════════════════

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CONFIG = os.path.join("js", "jn-assets.js")

SKIP_DIRS = {".git", ".github", "_site", "_shuyukh_src", "node_modules", "out", "guard-out"}
SELF = "tools/apply_asset_base.py"   # السكربت نفسه ما بيتعدّلش (BASE بتاعه هو المصدر)
TEXT_EXT = {
    ".html", ".htm", ".js", ".mjs", ".cjs", ".json", ".css", ".xml", ".txt",
    ".md", ".yml", ".yaml", ".py", ".webmanifest", ".svg", ".csv",
}

# مستودع الأصول بس — أي jsDelivr تاني (زي spa5k/tafsir_api في app-core.js) ما بيتلمسش
ASSET_REPOS = (ASSET_REPO,)
JSDELIVR_RE = re.compile(
    r"https?://cdn\.jsdelivr\.net/gh/(?:%s)@[A-Za-z0-9_.\-]+/"
    % "|".join(re.escape(r) for r in ASSET_REPOS)
)

# مسارات اتنقلت للمستودع المنفصل: ممنوع تفضل مكتوبة محليًا في أي صفحة/سكربت.
MIGRATED_LOCAL = [
    # صور المصحف بقت محلية بقصد (بتتنقل في البناء) — ممنوع ترجع CDN.
    # كتب PDF مستثناة: مش في المستودع ولا بتتنقل في البناء، فبتفضل على الـCDN.
    (re.compile(r"""["'(]/books/sira[12]\.pdf"""), "مسار PDF محلي — الكتب على الـCDN"),
]

TEMPLATE = r"""/* جَنَّة — قاعدة الأصول الواحدة (CDN) · ملف مولَّد آليًا من tools/apply_asset_base.py
   ما تعدّلوش بالإيد: عدّل BASE في السكربت وشغّله. كل مسار أصل تقيل (صور المصحف · PDF)
   بيتحل من هنا. القاعدتين بالترتيب: jsDelivr ثم GitHub خام لو jsDelivr وقع أو رجّع 404،
   ولو الاتنين فشلوا بتظهر خانة بديلة بدل أيقونة الصورة المكسورة. */
window.JN_ASSET_BASE = "__BASE__";
window.JN_ASSET_FALLBACK = "__FALLBACK__";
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
"""


def want(path):
    if os.path.splitext(path)[1].lower() not in TEXT_EXT:
        return False
    parts = path.replace(os.sep, "/").split("/")
    return not any(p in SKIP_DIRS for p in parts)


def walk():
    for base, dirs, files in os.walk(ROOT):
        dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
        for name in sorted(files):
            full = os.path.join(base, name)
            rel = os.path.relpath(full, ROOT).replace(os.sep, "/")
            if rel not in (SELF, CONFIG) and want(rel):
                yield rel, full


def current_base():
    p = os.path.join(ROOT, CONFIG)
    try:
        with open(p, encoding="utf-8") as f:
            m = re.search(r'window\.JN_ASSET_BASE\s*=\s*"([^"]*)"', f.read())
        return m.group(1) if m else ""
    except FileNotFoundError:
        return ""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true", help="بوابة: مفيش أي انحراف عن BASE")
    ap.add_argument("--base", default="", help="قاعدة مؤقتة للتجربة (مش بتتحفظ في الملفات)")
    ap.add_argument("--fallback", default="", help="القاعدة الاحتياطية (افتراضيًا GitHub خام)")
    ap.add_argument("--dry-run", action="store_true")
    a = ap.parse_args()

    base = (a.base or BASE).strip()
    if not base.endswith("/"):
        base += "/"
    fallback = a.fallback or FALLBACK
    old = current_base()

    prefixes = {base}
    if old and old != base:
        prefixes.add(old)
    # أي بادئة jsDelivr تانية للمستودع ده (فرع/وسم تاني) بتتحوّل للقاعدة الحالية
    drift_files, changed_files = [], []

    for rel, full in walk():
        with open(full, encoding="utf-8", errors="surrogateescape") as f:
            src = f.read()
        new = src
        for p in sorted(prefixes, key=len, reverse=True):
            if p and p != base and p in new:
                new = new.replace(p, base)
        # استثناء موثّق: كتب PDF مش في المستودع ولا بتتنقل في البناء، فبتفضل على الـCDN.
        new = JSDELIVR_RE.sub(lambda m, _s=new: m.group(0) if _s[m.end():m.end() + 6] == "books/" else base, new)

        if a.check:
            if new != src and rel != CONFIG:
                drift_files.append(rel)
            for rx, why in MIGRATED_LOCAL:
                if rx.search(src):
                    drift_files.append("%s  (%s)" % (rel, why))
            continue

        if new != src:
            changed_files.append(rel)
            if not a.dry_run:
                with open(full, "w", encoding="utf-8", errors="surrogateescape") as f:
                    f.write(new)

    # js/jn-assets.js مولَّد — دايما مطابق للقالب والقاعدة
    cfg_path = os.path.join(ROOT, CONFIG)
    generated = TEMPLATE.replace("__BASE__", base).replace("__FALLBACK__", fallback)
    try:
        with open(cfg_path, encoding="utf-8") as f:
            have = f.read()
    except FileNotFoundError:
        have = ""
    cfg_ok = have == generated
    if a.check:
        if not cfg_ok:
            drift_files.append("%s  (مش متزامن مع BASE)" % CONFIG)
        if drift_files:
            print("::error::قاعدة الأصول مش متسقة:")
            for d in sorted(set(drift_files)):
                print("  -", d)
            print("\nشغّل: python3 tools/apply_asset_base.py")
            return 1
        print("قاعدة الأصول متسقة ✅  BASE = %s" % base)
        return 0

    if not cfg_ok:
        changed_files.append(CONFIG)
        if not a.dry_run:
            os.makedirs(os.path.dirname(cfg_path), exist_ok=True)
            with open(cfg_path, "w", encoding="utf-8") as f:
                f.write(generated)

    print("BASE = %s" % base)
    print("ملفات اتغيّرت: %d" % len(changed_files))
    for c in changed_files:
        print("  ~", c)
    if a.dry_run:
        print("(dry-run — مفيش كتابة)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
