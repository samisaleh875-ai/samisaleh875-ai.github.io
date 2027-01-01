#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""fix-cache.py — صفر `force-cache` في الموقع + إصدار في مسارات بيانات محلية (idempotent).

ليه: `force-cache` بيخلي المتصفح يستخدم نسخة قديمة من غير ما يسأل السيرفر،
فالمستخدم يشوف بيانات قديمة (زي «سورة undefined»). القاعدة:
  • أي طلب محلي لبيانات (.json/.txt) → `cache:'no-cache'` + `?v=<إصدار>`.
  • أي طلب خارجي (API) → `cache:'no-cache'` (السيرفر يقرر).
"""
import glob, io, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
V = "20270102a"
changed = []


def fix(text):
    n = 0
    # ١) force-cache → no-cache (بأي شكل اقتباس)
    for pat in (r"cache:\s*'force-cache'", r'cache:\s*"force-cache"'):
        text, k = re.subn(pat, "cache:'no-cache'", text)
        n += k
    # ٢) fetch محلي لملف json/txt من غير ?v= → نضيف الإصدار
    def add_v(m):
        url = m.group(2)
        if "?" in url or url.startswith("http"):
            return m.group(0)
        return m.group(1) + url + "?v=" + V + m.group(3)
    text, k = re.subn(r"""(fetch\(\s*['"])(/[^'"?]+\.(?:json|txt))(['"])""", add_v, text)
    return text, n, k


def run():
    for f in glob.glob(os.path.join(ROOT, "**", "*.js"), recursive=True) + \
             glob.glob(os.path.join(ROOT, "**", "*.html"), recursive=True):
        if "/node_modules/" in f or "/search/pagefind/" in f:
            continue
        s = io.open(f, encoding="utf-8", errors="ignore").read()
        if "force-cache" not in s and "fetch('/" not in s:
            continue
        new, n1, n2 = fix(s)
        if new != s:
            io.open(f, "w", encoding="utf-8").write(new)
            changed.append((os.path.relpath(f, ROOT), n1, n2))
    print("ملفات اتغيّرت: %d · force-cache اتشال: %d · مسارات بيانات اتضاف لها ?v=%s: %d" %
          (len(changed), sum(c[1] for c in changed), V, sum(c[2] for c in changed)))
    for f, a, b in changed[:10]:
        print("  %-40s force-cache %d · ?v %d" % (f, a, b))
    return 0


if __name__ == "__main__":
    sys.exit(run())
