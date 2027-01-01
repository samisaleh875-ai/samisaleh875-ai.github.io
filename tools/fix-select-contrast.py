#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""fix-select-contrast.py — قوائم الاختيار: نص أبيض على خلفية بيضا (idempotent).

المشكلة: صفحات كتير بتدي الـ<select> لون نص فاتح وخلفية غامقة، لكن عناصر
<option> بتاخد لون النظام (أبيض على أبيض) → المستخدم ما يشوفش النص.

الحل: بلوك ستايل صغير في كل صفحة فيها <select>:
  select{color-scheme:light}  → القائمة الأصلية تطلع فاتحة
  option/optgroup: خلفية بيضا ونص غامق صريح → مقروء على أي متصفح (كروم ١٠٩)
"""
import glob, io, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MARK = "jn-sel-fix"
CSS = """<style id="jn-sel-fix">
select{color-scheme:light}
select option,select optgroup{background:#ffffff!important;color:#0d1b2e!important}
input[type="text"],input[type="search"],input[type="number"],input[type="email"],textarea{color-scheme:light}
</style>"""


def run():
    files = []
    for f in glob.glob(os.path.join(ROOT, "**", "*.html"), recursive=True):
        s = io.open(f, encoding="utf-8").read()
        if "<select" in s and MARK not in s:
            s = s.replace("</head>", CSS + "</head>", 1)
            io.open(f, "w", encoding="utf-8").write(s)
            files.append(os.path.relpath(f, ROOT))
    print("صفحات فيها <select> واتظبطت: %d" % len(files))
    for x in files[:10]:
        print("  ", x)
    return 0


if __name__ == "__main__":
    sys.exit(run())
