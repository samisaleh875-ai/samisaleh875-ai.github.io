#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""patch-hifz-mark.py — أداة «علّم كحفظت» في /hifz/ (بند ٦/٨)، idempotent."""
import io, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = os.path.join(ROOT, "hifz", "index.html")

CSS = """<style id="jn-hm-css">
.jn-hm{background:#ffffff;border:1px solid #cfe3ec;border-radius:16px;padding:14px;margin:18px 0}
.jn-hm-head{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;margin:0 0 12px}
.jn-hm-cnt{margin:0;font-size:16px;font-weight:700;color:#1a2438}
.jn-hm-sel{min-height:48px;padding:8px 12px;border-radius:12px;border:1.5px solid #b9d4e2;background:#fff;color:#1a2438;font-family:inherit;font-size:16px}
.jn-hm-grid{display:grid;gap:8px;max-height:520px;overflow:auto}
.jn-hm-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;padding:8px 10px;border:1px solid #e2eef6;border-radius:12px;background:#fbfdff}
.jn-hm-n{font-size:16px;color:#1a2438;font-weight:700}
.jn-hm-btns{display:flex;gap:6px}
.jn-hm-b{min-height:44px;padding:8px 14px;border-radius:10px;border:1.5px solid #cfe3ec;background:#fff;color:#1a2438;font-family:inherit;font-size:15px;font-weight:700;cursor:pointer}
.jn-hm-b.on{border-color:#c99a1e;background:#fdf6e3;color:#6b4d12}
.jn-hm-b.on[aria-pressed="true"]:first-child{background:#fff}
</style>"""

BLOCK = ('<section class="jn-hm-sec"><h2 class="jn-hm-h">علّم حفظك</h2>'
         '<p class="jn-hm-p">اختار السورة وحدّد حالتها: لم أبدأ · حفظت · أراجع. '
         'التعليم بيتحفظ على جهازك، وبيظهر في لوحة الزائر وخريطة المحفوظ والمراجعة.</p>'
         '<div data-jn-hifz-mark></div></section>')

JS = '<script src="/js/jn-hifz-mark.js?v=20270102a" defer></script>'


def run():
    s = io.open(P, encoding="utf-8").read()
    if "data-jn-hifz-mark" in s:
        s = re.sub(r'<section class="jn-hm-sec">.*?</section>', lambda m: BLOCK, s, count=1, flags=re.S)
    else:
        if "</main>" not in s:
            sys.exit("مفيش </main> في hifz/index.html")
        s = s.replace("</main>", BLOCK + "\n</main>", 1)
    if "jn-hm-css" not in s:
        s = s.replace("</head>", CSS + "</head>", 1)
    if "jn-hifz-mark.js" not in s:
        s = s.replace("</body>", JS + "</body>", 1)
    io.open(P, "w", encoding="utf-8").write(s)
    print("hifz/index.html: أداة التعليم ✓ (%d بايت)" % os.path.getsize(P))


if __name__ == "__main__":
    run()
