#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""patch-wird.py — يربط صفحة /wird/ بالموقع (idempotent: تشغيله مرتين مش بيضاعف حاجة).

١) manifest.webmanifest: اختصار «الورد اليومي» → /wird/
٢) sitemap.xml: يضيف https://samisaleh875-ai.github.io/wird/ في مكانه الأبجدي
٣) sw.js: يضيف wird/ وjs/wirds.js وjs/jn-share.js لقايمة CORE (أوفلاين)
٤) روابط دخول من صفحات الأذكار والمسبحة والحفظ والمفضلة
"""
import io
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = "https://samisaleh875-ai.github.io"
URL = SITE + "/wird/"
LINK_HTML = ('<p class="wird-entry" style="margin:14px 0 0;font-size:16px;line-height:1.9">'
             '<a href="/wird/"><b>الورد اليومي</b></a> — سبعة أوراد (صلاة · قرآن · ذكر · استغفار · '
             'صلاة على النبي · تدبر · دعاء) تُعلَّم وتُحفظ على جهازك.</p>')

changed = []


def read(p):
    return io.open(os.path.join(ROOT, p), encoding="utf-8").read()


def write(p, s):
    io.open(os.path.join(ROOT, p), "w", encoding="utf-8").write(s)


# ١) المانيفست
mf = "manifest.webmanifest"
m = json.loads(read(mf))
sc = m.setdefault("shortcuts", [])
if not any(s.get("url") == "/wird/" for s in sc):
    sc.append({
        "name": "الورد اليومي",
        "short_name": "وردي",
        "description": "سبعة أوراد يومية بعدّاد وسلسلة",
        "url": "/wird/",
        "icons": [{"src": "/brand/jannat-v2/icon-192.png", "sizes": "192x192", "type": "image/png"}],
    })
    write(mf, json.dumps(m, ensure_ascii=False, indent=2) + "\n")
    changed.append(mf)

# ٢) خريطة الموقع
sm = "sitemap.xml"
s = read(sm)
if URL not in s:
    entry = "  <url><loc>%s</loc><lastmod>2027-01-01</lastmod></url>\n" % URL
    lines = s.split("\n")
    pos = None
    for i, ln in enumerate(lines):
        mm = re.search(r"<loc>([^<]+)</loc>", ln)
        if mm and mm.group(1) > URL:
            pos = i
            break
    if pos is None:
        pos = max(i for i, ln in enumerate(lines) if "</urlset>" not in ln and ln.strip())
        lines.insert(pos + 1, entry.rstrip("\n"))
    else:
        lines.insert(pos, entry.rstrip("\n"))
    write(sm, "\n".join(lines))
    changed.append(sm)

# ٣) الـservice worker
sw = "sw.js"
s = read(sw)
add = []
for p in ("wird/", "js/wirds.js", "js/jn-share.js"):
    if ("'" + p + "'") not in s:
        add.append("'" + p + "'")
if add:
    s = s.replace("  'assets/js/jn-state.a10e4e15.js'\n]",
                  "  'assets/js/jn-state.a10e4e15.js',\n  " + ", ".join(add) + "\n]", 1)
    if add[0] not in s.split("const CORE")[1].split("];")[0]:
        sys.exit("sw.js: مقدرتش أضيف على CORE")
    write(sw, s)
    changed.append(sw)

# ٤) روابط الدخول
for page in ("favorites/index.html", "tasbih/index.html", "adhkar/index.html", "hifz/index.html"):
    p = os.path.join(ROOT, page)
    if not os.path.exists(p):
        continue
    s = read(page)
    if 'href="/wird/"' in s:
        continue
    if "</main>" in s:
        s = s.replace("</main>", LINK_HTML + "\n</main>", 1)
    else:
        s = s.replace("</body>", LINK_HTML + "\n</body>", 1)
    write(page, s)
    changed.append(page)

print("اتغيّر:", ", ".join(changed) if changed else "مفيش (كان مربوط أصلًا)")
