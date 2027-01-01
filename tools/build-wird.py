#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""build-wird.py — يبني /wird/ (الورد اليومي) من قالب صفحة المفضلة.

الفكرة: صفحة جديدة بنفس كروم الموقع (هيدر/فتات/فوتر/ثيم) من غير نسخ يدوي،
والفرق كله في المحتوى + عنوان الصفحة + السكربتات. أي تعديل في القالب
بيوصل للصفحة بإعادة تشغيل السكربت.

    python3 tools/build-wird.py            # يبني wird/index.html
    python3 tools/build-wird.py --check    # يتحقق من القواعد (بوابات النشر)
"""
import io
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TPL = os.path.join(ROOT, "favorites", "index.html")
OUT = os.path.join(ROOT, "wird", "index.html")

TITLE = "الورد اليومي | أوراد الصلاة والقرآن والذكر والدعاء — جَنَّةُ القُرءَانِ"
DESC = ("ورد يومي بسبعة أوراد: الصلوات الخمس، ورد القرآن، الأذكار، الاستغفار، "
        "الصلاة على النبي، التدبر، والدعاء. علّم على ما أنجزته، ويُحفظ تقدّمك "
        "وسلسلة أيامك على جهازك وحده — ويعمل بلا إنترنت.")
CANON = "/wird/"

CSS = """
<style id="wird-css">
#wirdp{margin-top:18px;display:block}
#wirdp *{box-sizing:border-box}
.wird-lead{font-size:17px;line-height:1.9;margin:0 0 6px}
#wirdp .wird-top{background:#0c152c!important;border:1px solid rgba(251,191,36,.30)!important;border-radius:16px;padding:14px 16px;margin:0 0 16px;box-shadow:none!important}
#wirdp .wird-bar{height:12px;border-radius:99px;background:rgba(148,163,184,.22);overflow:hidden}
#wirdp .wird-bar-fill{height:100%;width:0;background:#fbbf24;border-radius:99px;transition:width .35s ease}
#wirdp .wird-meta{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-top:9px;font-size:15px;color:#f1f5f9!important;background:none!important;padding:0!important;border:0!important}
#wirdp .wird-meta span{color:inherit!important;background:none!important;border:0!important;padding:0!important}
#wirdp .wird-meta span:last-child{color:#fbbf24!important}
#wirdp .wd-item{background:#0c152c!important;border:1px solid rgba(251,191,36,.22)!important;border-radius:16px;padding:14px 16px;margin:0 0 12px;box-shadow:none!important;color:#f1f5f9}
#wirdp .wd-head{display:block;margin:0 0 6px}
#wirdp .wd-head h3{margin:0;font-size:19px;color:#f1f5f9!important;background:none!important;border:0!important;padding:0!important;display:block}
#wirdp .wd-hint{display:block;font-size:14px;color:#94a3b8!important;background:none!important;border:0!important;padding:2px 0 0!important;margin:0}
#wirdp .wd-row{display:grid;grid-template-columns:58px 1fr 58px;gap:10px;align-items:center;margin:10px 0;direction:rtl}
#wirdp .wd-prog{text-align:center;font-size:18px;font-weight:800;color:#fbbf24!important;background:none!important;border:0!important;padding:0!important;box-shadow:none!important}
#wirdp .wd-b{display:inline-flex!important;align-items:center!important;justify-content:center!important;min-height:48px;min-width:56px;font-family:inherit!important;font-size:17px!important;font-weight:700!important;line-height:1.2!important;border-radius:12px!important;border:1.5px solid rgba(251,191,36,.55)!important;background:transparent!important;background-image:none!important;color:#f1f5f9!important;box-shadow:none!important;cursor:pointer;padding:8px 14px!important;text-decoration:none!important;width:auto}
#wirdp .wd-b:hover{background:rgba(251,191,36,.14)!important}
#wirdp .wd-b:focus-visible{outline:3px solid #fbbf24;outline-offset:2px}
#wirdp .wd-b.is-on{background:#fbbf24!important;color:#0a1226!important;border-color:#fbbf24!important}
#wirdp .wd-foot{display:flex!important;gap:10px;flex-wrap:wrap;margin:0;padding:0;border:0!important;background:none!important}
#wirdp .wd-foot .wd-done{flex:1 1 140px}
#wirdp .wd-rem{display:flex!important;gap:10px;flex-wrap:wrap;align-items:center;margin-top:10px;padding:0!important;border:0!important;background:none!important;font-size:15px;color:#cbd5e1!important}
#wirdp .wd-rem label{display:inline-flex!important;align-items:center;gap:8px;background:none!important;border:0!important;padding:0!important;margin:0!important;color:#cbd5e1!important;font-size:15px!important;box-shadow:none!important}
#wirdp .wd-rem input[type=time]{font-family:inherit!important;font-size:16px!important;padding:8px 10px!important;border-radius:10px!important;border:1px solid rgba(148,163,184,.45)!important;background:#0a1226!important;color:#f1f5f9!important;min-width:120px;width:auto!important;height:auto!important;margin:0!important}
#wirdp .wd-st{margin:10px 0 0!important;font-size:14px;color:#94a3b8!important;background:none!important;border:0!important;padding:0!important}
#wirdp .wird-note{font-size:15px;line-height:1.8;color:#94a3b8!important;margin:14px 0 0;background:none!important;border:0!important}
#wirdp .wird-note.is-done{color:#fbbf24!important;font-weight:700}
.wird-banner{position:sticky;bottom:12px;margin:14px auto 0;max-width:680px;background:#fbbf24!important;color:#0a1226!important;font-weight:800;padding:12px 16px;border-radius:12px;text-align:center;z-index:50}
.wird-how{margin:6px 0 0;padding-inline-start:22px;line-height:2;font-size:16px}
.wird-how li{margin-bottom:4px}
.wird-entry a{color:inherit}
@media (max-width:420px){#wirdp .wd-row{grid-template-columns:54px 1fr 54px}#wirdp .wd-prog{font-size:16px}}
</style>
"""

BODY = """<main class="page-main" id="main">
 <div class="pband">
  <div class="wrap">
   <a class="pback" href="/"><svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20"><path d="M9 6l6 6-6 6"/></svg><span>رجوع</span></a>
   <nav class="pcrumb" aria-label="مسار"><a href="/">الرئيسية</a><span>›</span><b>الورد اليومي</b></nav>
   <h1 class="ptitle">الورد اليومي</h1>
  </div>
 </div>
 <div class="wrap page-body">
  <p class="wird-lead">سبعة أوراد تجمع صلاتك وقرآنك وذكرك ودعاءك في صفحة واحدة. علّم على كل ورد تُنجزه، ويُحفظ تقدّمك وسلسلة أيامك على جهازك وحده — بلا حساب وبلا إرسال إلى أي خادم.</p>
  <div id="wirdp"></div>
  <noscript>
   <div class="wd-item">
    <h3>الأوراد السبعة</h3>
    <ul class="wird-how">
     <li>الصلوات الخمس — ٥ صلوات</li>
     <li>ورد القرآن — ٤ صفحات</li>
     <li>ورد الأذكار — صباح ومساء</li>
     <li>ورد الاستغفار — ١٠٠ مرة</li>
     <li>الصلاة على النبي — ١٠٠ مرة</li>
     <li>ورد التدبر — آية مع تفسيرها</li>
     <li>ورد الدعاء — دعاء من الأدعية المأثورة</li>
    </ul>
    <p class="wird-note">العدّادات تحتاج تشغيل الجافاسكريبت في المتصفح. الأوراد نفسها مكتوبة أعلاه وتعمل من غيرها.</p>
   </div>
  </noscript>
  <h2 class="sh2">كيف يعمل</h2>
  <ul class="wird-how">
   <li>«+» يزيد عدّاد الورد، و«−» ينقصه. الورد بيتعلّم تلقائيًا لما يوصل لهدفه.</li>
   <li>«تم» يعلّم الورد كاملًا ويزيد سلسلة أيامك يومًا واحدًا في اليوم.</li>
   <li>«تذكير» يعمل والموقع مفتوح في تبويب أو تطبيق. لو قفلت الصفحة تمامًا لن يصل التنبيه.</li>
   <li>كل شيء محفوظ على جهازك وحده (localStorage)، ويتصفّر تلقائيًا بعد منتصف الليل.</li>
  </ul>
  <h2 class="sh2">روابط نافعة</h2>
  <p><a href="/quran/">المصحف</a> · <a href="/adhkar/">الأذكار</a> · <a href="/prayer-times/">مواقيت الصلاة</a> · <a href="/tasbih/">المسبحة</a> · <a href="/duaa/">الأدعية</a> · <a href="/tafsir/">التفسير</a></p>
 </div>
</main>"""

SCRIPTS = '<script src="/js/wirds.js?v=20270101a" defer></script>\n'


def build():
    src = io.open(TPL, encoding="utf-8").read()

    # ١) الثيم على <html>
    src = re.sub(r"<html([^>]*)>",
                 lambda m: "<html" + m.group(1) + ("" if "data-jn-theme" in m.group(1) else ' data-jn-theme="dark"') + ">",
                 src, count=1)

    # ٢) العنوان والوصف والكانونيكال
    src = re.sub(r"<title>.*?</title>", "<title>" + TITLE + "</title>", src, count=1, flags=re.S)
    src = re.sub(r'<meta property="og:url" content="[^"]*">',
                 '<meta property="og:url" content="' + CANON + '">', src, count=1)
    src = re.sub(r'<meta name="description" content="[^"]*">',
                 '<meta name="description" content="' + DESC + '">', src, count=1)
    src = re.sub(r'<link rel="canonical" href="[^"]*">',
                 '<link rel="canonical" href="' + CANON + '">', src, count=1)
    src = re.sub(r'<meta property="og:title" content="[^"]*">',
                 '<meta property="og:title" content="' + TITLE + '">', src, count=1)
    src = re.sub(r'<meta property="og:description" content="[^"]*">',
                 '<meta property="og:description" content="' + DESC + '">', src, count=1)
    src = re.sub(r'<meta name="twitter:title" content="[^"]*">',
                 '<meta name="twitter:title" content="' + TITLE + '">', src, count=1)
    src = re.sub(r'<meta name="twitter:description" content="[^"]*">',
                 '<meta name="twitter:description" content="' + DESC + '">', src, count=1)

    # ٣) المحتوى
    new, n = re.subn(r'<main class="page-main" id="main">.*?</main>', BODY, src, count=1, flags=re.S)
    if n != 1:
        sys.exit("مش لاقي بلوك <main> في القالب")
    src = new

    # ٤) الستايل والسكربت
    if "wird-css" not in src:
        src = src.replace("</head>", CSS + "</head>", 1)
    if "/js/wirds.js" not in src:
        src = src.replace("</body>", SCRIPTS + "</body>", 1)

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    io.open(OUT, "w", encoding="utf-8").write(src)
    print("wird/index.html:", len(src.encode("utf-8")), "bytes")


def check():
    src = io.open(OUT, encoding="utf-8").read()
    bad = []
    for token in ("data-jn-theme", "<header", 'href="/wird/"', "/js/wirds.js", "id=\"wirdp\"",
                  "الصلوات الخمس", "ورد القرآن", "ورد الأذكار", "ورد الاستغفار",
                  "الصلاة على النبي", "ورد التدبر", "ورد الدعاء"):
        if token not in src:
            bad.append(token)
    # اللينكات الداخلية كلها موجودة؟
    for href in set(re.findall(r'href="(/[^"#?]*)"', src)):
        p = href.lstrip("/")
        cand = [os.path.join(ROOT, p), os.path.join(ROOT, p, "index.html"), os.path.join(ROOT, p + ".html")]
        if not any(os.path.exists(c) for c in cand):
            bad.append("404:" + href)
    if bad:
        print("FAIL", bad)
        return 1
    print("CHECK OK —", len(src), "حرف · ٧ أوراد · الثيم والهيدر واللينكات سليمة")
    return 0


if __name__ == "__main__":
    if "--check" in sys.argv:
        sys.exit(check())
    build()
