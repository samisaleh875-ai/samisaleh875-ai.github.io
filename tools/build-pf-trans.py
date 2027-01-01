#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""build-pf-trans.py — فهرس الترجمة الإنجليزية للبحث الفوري (بند ١٨).

المصدر: quran-english-pickthall-1930.json (٦٢٣٦ آية، ترجمة بيكثال ١٩٣٠).
المخرَج: search/trans/en-<n>.json — أربعة أجزاء كل واحد ~١٥٠٠ آية، عشان
الصفحة تحمّل جزء واحد بس أول ما الزائر يكتب بحث لاتيني.
كل عنصر: [سورة، آية، نص الترجمة]. الرابط في الصفحة: /quran/S.html#aN.
"""
import io, json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "quran-english-pickthall-1930.json")
OUT = os.path.join(ROOT, "search", "trans")
PARTS = 4

d = json.load(io.open(SRC, encoding="utf-8"))
items = [[v["surah"], v["ayah"], v["translation"].strip()] for v in d["verses"]]
items.sort(key=lambda x: (x[0], x[1]))
os.makedirs(OUT, exist_ok=True)
size = (len(items) + PARTS - 1) // PARTS
man = {"v": 1, "edition": d.get("edition"), "attribution": d.get("attribution"),
       "count": len(items), "parts": []}
total = 0
for i in range(PARTS):
    part = items[i * size:(i + 1) * size]
    if not part:
        continue
    f = os.path.join(OUT, "en-%d.json" % (i + 1))
    io.open(f, "w", encoding="utf-8").write(json.dumps(
        {"v": 1, "part": i + 1, "count": len(part), "items": part},
        ensure_ascii=False, separators=(",", ":")))
    total += os.path.getsize(f)
    man["parts"].append({"file": "/search/trans/en-%d.json" % (i + 1), "count": len(part)})
    print("  en-%d.json %4d آية %6d بايت" % (i + 1, len(part), os.path.getsize(f)))
io.open(os.path.join(OUT, "index.json"), "w", encoding="utf-8").write(
    json.dumps(man, ensure_ascii=False, separators=(",", ":")))
print("الترجمة: %d آية في %d أجزاء (%d بايت) · %s" % (len(items), len(man["parts"]), total, man["edition"]))
