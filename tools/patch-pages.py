#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""patch-pages.py — يربط لوحة الزائر ومركز البلاغات بالموقع (idempotent).

١) sitemap.xml: +/dashboard/ +/report/
٢) sw.js: المسارين وسكربتاتهم في CORE (أوفلاين)
٣) روابط دخول من المفضلة والورد
٤) صفحات الحديث (٢٠٨): «أبلغ عن خطأ في هذا الحديث» تروح /report/ ومعاها مسار الصفحة
٥) صفحة الاتصال: رابط لمركز البلاغات
"""
import io
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = "https://samisaleh875-ai.github.io"
changed = []


def read(p):
    return io.open(os.path.join(ROOT, p), encoding="utf-8").read()


def write(p, s):
    io.open(os.path.join(ROOT, p), "w", encoding="utf-8").write(s)


# ١) sitemap
sm = "sitemap.xml"
s = read(sm)
adds = [u for u in (SITE + "/dashboard/", SITE + "/mutashabihat/", SITE + "/report/", SITE + "/tasmee3/", SITE + "/riwayat/", SITE + "/search/tafsir/", SITE + "/quiz/") if u not in s]
if adds:
    lines = s.split("\n")
    for url in adds:
        entry = "  <url><loc>%s</loc><lastmod>2027-01-01</lastmod></url>" % url
        pos = None
        for i, ln in enumerate(lines):
            m = re.search(r"<loc>([^<]+)</loc>", ln)
            if m and m.group(1) > url:
                pos = i
                break
        if pos is None:
            pos = max(i for i, ln in enumerate(lines) if "</urlset>" not in ln and ln.strip()) + 1
        lines.insert(pos, entry)
    write(sm, "\n".join(lines))
    changed.append(sm)

# ٢) الـservice worker
sw = "sw.js"
s = read(sw)
want = ["dashboard/", "report/", "mutashabihat/", "tasmee3/", "riwayat/", "search/tafsir/", "js/jn-dashboard.js", "js/jn-report.js", "js/jn-mutash.js", "js/jn-tasmee.js", "js/jn-riwayat.js", "js/jn-pf.js", "quiz/", "js/jn-quiz.js", "data/quiz.json"]
add = ["'" + p + "'" for p in want if ("'" + p + "'") not in s]
if add:
    core = s.split("const CORE")[1].split("];")[0]
    s = s.replace(core.rstrip(), core.rstrip().rstrip(",") + ",\n  " + ", ".join(add) + "\n", 1)
    write(sw, s)
    changed.append(sw)

# ٣) روابط الدخول
LINKS = '<a href="/dashboard/">لوحة الزائر</a> · <a href="/quiz/">الاختبارات</a> · <a href="/tasmee3/">التسميع</a> · <a href="/mutashabihat/">المتشابهات</a> · <a href="/report/">البلاغات</a> · '
for page, marker in (("favorites/index.html", '<a href="/tafsir/">التفسير</a>'),
                     ("wird/index.html", '<a href="/tafsir/">التفسير</a>'),
                     ("hifz/index.html", '<a href="/hifz/quiz.html">الاختبار</a>')):
    p = os.path.join(ROOT, page)
    if not os.path.exists(p):
        continue
    s = read(page)
    if 'href="/tasmee3/"' in s:
        continue
    if marker in s:
        s = s.replace(marker, LINKS + marker, 1)
        write(page, s)
        changed.append(page)

# ٤) صفحات الحديث
n = 0
hd = os.path.join(ROOT, "hadith")
for dirpath, _dirs, files in os.walk(hd):
    for f in files:
        if not f.endswith(".html"):
            continue
        p = os.path.join(dirpath, f)
        rel = os.path.relpath(p, ROOT).replace(os.sep, "/")
        s = io.open(p, encoding="utf-8").read()
        if 'href="/contact.html" rel="nofollow">أبلغ عن خطأ' not in s:
            continue
        s = s.replace('href="/contact.html" rel="nofollow">أبلغ عن خطأ',
                      'href="/report/?page=/%s" rel="nofollow">أبلغ عن خطأ' % rel)
        io.open(p, "w", encoding="utf-8").write(s)
        n += 1
if n:
    changed.append("hadith/*.html (%d صفحة)" % n)

# ٥) صفحة الاتصال
if os.path.exists(os.path.join(ROOT, "contact/index.html")):
    s = read("contact/index.html")
    if 'href="/report/"' not in s and "</main>" in s:
        s = s.replace("</main>", '<p><a href="/report/">مركز البلاغات</a> — أبلغ عن رابط لا يعمل أو خطأ في محتوى أو مصدر.</p>\n</main>', 1)
        write("contact/index.html", s)
        changed.append("contact/index.html")

print("اتغيّر:", " · ".join(changed) if changed else "مفيش (كان مربوط أصلًا)")
