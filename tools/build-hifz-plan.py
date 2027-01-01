#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""build-hifz-plan.py — صفحة خطة الحفظ /hifz/plan.html (بند ٦)، idempotent.

المحرّك موجود أصلًا في /hifzplan.js (يبني خطة يومية بمراجعة وتثبيت) لكن مفيش
صفحة بتحمّله. السكربت ده يبني الصفحة من قالب hifz/index.html ويوصل العناصر
اللي المحرّك مستنيها: hp_type · hp_num · hp_per · hp_msg · hp_mk · hp_out.
"""
import io, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TPL = os.path.join(ROOT, "hifz", "index.html")
OUT = os.path.join(ROOT, "hifz", "plan.html")

CSS = """<style id="jn-hp-css">
.jn-hp{background:#ffffff;border:1px solid #cfe3ec;border-radius:16px;padding:16px;margin:16px 0}
.jn-hp-f{display:grid;gap:12px;grid-template-columns:1fr 1fr}
.jn-hp-f label{display:flex;flex-direction:column;gap:6px;font-size:16px;font-weight:700;color:#1a2438}
.jn-hp-f select,.jn-hp-f input{min-height:48px;padding:10px 12px;border-radius:12px;border:1.5px solid #b9d4e2;background:#fff;color:#1a2438;font-family:inherit;font-size:16px}
.jn-hp-wide{grid-column:1/-1}
.jn-hp-mk{min-height:52px;border-radius:12px;border:1.5px solid #c99a1e;background:#fdf6e3;color:#1a2438;font-family:inherit;font-size:17px;font-weight:800;cursor:pointer}
.jn-hp-msg{margin:10px 0 0;font-size:16px;color:#6b4d12;min-height:1.2em}
@media (max-width:520px){.jn-hp-f{grid-template-columns:1fr}}
</style>"""

BODY = """<main class="hz">
  <h1>خطة الحفظ</h1>
  <p class="sub">اختار هدفك: سورة كاملة أو جزء، وحدّد آيات جديدة كل يوم. الخطة بتبني جدولًا يوميًا بمراجعة وتثبيت، وبتتحفظ على جهازك.</p>
  <nav class="nav">
    <a href="/hifz/">الحفظ</a> · <a href="/hifz/plan.html" class="on">خطة الحفظ</a> ·
    <a href="/hifz/mem.html">خريطة المحفوظ</a> · <a href="/hifz/quiz.html">الاختبار</a> ·
    <a href="/hifz/review.html">المراجعة</a> · <a href="/dashboard/">لوحة الزائر</a>
  </nav>
  <section class="jn-hp">
    <div class="jn-hp-f">
      <label>الهدف<select id="hp_type"><option value="sura">سورة</option><option value="juz">جزء</option></select></label>
      <label>السورة أو الجزء<select id="hp_num"></select></label>
      <label>آيات جديدة في اليوم<input id="hp_per" type="number" min="1" max="40" value="5" inputmode="numeric"></label>
      <label class="jn-hp-wide">ابدأ الخطة<button class="jn-hp-mk" type="button" id="hp_mk">اعمل الخطة</button></label>
    </div>
    <p class="jn-hp-msg" id="hp_msg" role="status" aria-live="polite"></p>
  </section>
  <div id="hp_out"></div>
  <noscript><p class="sub">الخطة تحتاج تشغيل الجافاسكريبت.</p></noscript>
</main>"""

SCRIPTS = ('<script src="/hifz/names.js?v=20261231b" defer></script>\n'
           '<script src="/hifz/store.js?v=20261231b" defer></script>\n'
           '<script src="/hifzplan.js?v=20270102a" defer></script>\n')


def run():
    s = io.open(TPL, encoding="utf-8").read()
    s = re.sub(r"<title>.*?</title>", "<title>خطة الحفظ | جَنَّةُ القُرءَان</title>", s, count=1, flags=re.S)
    s = re.sub(r'<meta name="description" content="[^"]*">',
               '<meta name="description" content="خطة حفظ يومية تُبنى على مقاسك: سورة أو جزء، عدد آيات جديد كل يوم، مع أيام مراجعة وتثبيت وتقدّم محفوظ على جهازك.">',
               s, count=1)
    new, n = re.subn(r'<main class="hz">.*?</main>', lambda m: BODY, s, count=1, flags=re.S)
    if n != 1:
        sys.exit("مفيش <main class=\"hz\"> في القالب")
    s = new
    if "jn-hp-css" not in s:
        s = s.replace("</head>", CSS + "</head>", 1)
    for tag in SCRIPTS.strip().split("\n"):
        if tag not in s:
            s = s.replace("</body>", tag + "\n</body>", 1)
    io.open(OUT, "w", encoding="utf-8").write(s)
    print("hifz/plan.html: %d بايت" % os.path.getsize(OUT))


if __name__ == "__main__":
    run()
