#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""build-mutashabihat.py — يبني فهرس المتشابهات من نص المصحف اللي على الموقع نفسه.

مش بنولّد نص ولا بنغيّره: بنقرأ الآيات من صفحات /quran/<n>.html زي ما هي،
وبنطبعها (نشيل التشكيل) للمقارنة بس. الفهرس بيخرج في data/mutashabihat.json:

    {"built": "...", "ayahs": 6236, "groups": [ {"score": 0.82, "words": 6,
       "items": [ {"s": 2, "a": 255, "t": "..."}, ... ] } ]}

المتشابهات = آيات بتشترك في تسلسل كلمات طويل (٣ كلمات متتالية أو أكتر) وبتتشابه
بدرجة عالية، فالصفحة بتعرضها جنب بعض عشان الحافظ يفرّق بينها.
"""
import io
import json
import os
import re
import sys
import unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "data", "mutashabihat.json")

HARAKAT = re.compile("[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]")
TAG = re.compile(r"<[^>]+>")


def strip_html(s):
    s = re.sub(r"<b>[^<]*</b>\s*$", "", s)      # رقم الآية في آخر النص
    return TAG.sub("", s)


def normalize(s):
    s = unicodedata.normalize("NFKC", s)
    s = HARAKAT.sub("", s)
    s = (s.replace("أ", "ا").replace("إ", "ا").replace("آ", "ا").replace("ٱ", "ا")
           .replace("ى", "ي").replace("ئ", "ي").replace("ؤ", "و")
           .replace("ة", "ه").replace("ء", ""))
    s = re.sub(r"[^\u0621-\u064a\s]", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def load_ayahs():
    out = []
    for n in range(1, 115):
        p = os.path.join(ROOT, "quran", "%d.html" % n)
        if not os.path.exists(p):
            sys.exit("ناقص: quran/%d.html" % n)
        s = io.open(p, encoding="utf-8").read()
        for m in re.finditer(r'<p class="a"[^>]*id="a(\d+)"[^>]*>(.*?)</p>', s, re.S):
            a = int(m.group(1))
            raw = strip_html(m.group(2)).strip()
            if not raw:
                continue
            out.append({"s": n, "a": a, "t": raw, "n": normalize(raw)})
    return out


def main():
    ayahs = load_ayahs()
    print("آيات:", len(ayahs))
    by_key = {}
    for i, ay in enumerate(ayahs):
        w = ay["n"].split()
        ay["w"] = w
        for k in range(len(w) - 2):
            sh = " ".join(w[k:k + 3])
            by_key.setdefault(sh, []).append(i)

    pairs = {}
    for sh, ids in by_key.items():
        if len(ids) < 2 or len(ids) > 60:      # تسلسل شائع جدًا مش دليل تشابه
            continue
        for x in range(len(ids)):
            for y in range(x + 1, len(ids)):
                k = (ids[x], ids[y])
                pairs[k] = pairs.get(k, 0) + 1

    def longest_run(A, B):
        """أطول تسلسل كلمات متتالي مشترك (contiguous) — ده تعريف المتشابه."""
        a, b = A["w"], B["w"]
        best = 0
        prev = [0] * (len(b) + 1)
        for i in range(1, len(a) + 1):
            cur = [0] * (len(b) + 1)
            ai = a[i - 1]
            for j in range(1, len(b) + 1):
                if ai == b[j - 1]:
                    cur[j] = prev[j - 1] + 1
                    if cur[j] > best:
                        best = cur[j]
            prev = cur
        return best

    scored = []
    for (i, j), shared in pairs.items():
        if i == j:
            continue
        A, B = ayahs[i], ayahs[j]
        la, lb = len(A["w"]), len(B["w"])
        L = longest_run(A, B)
        short = min(la, lb)
        if L >= 4 or (L >= 3 and short <= 8):
            scored.append((round(L / float(short), 3), L, i, j))
    scored.sort(reverse=True)
    print("أزواج قوية:", len(scored))

    # تجميع: كل آية بتدخل مجموعة واحدة مع أقوى جيرانها
    groups, used = [], set()
    for jac, shared, i, j in scored:
        if i in used and j in used:
            continue
        members = [m for m in (i, j) if m not in used]
        if not members:
            continue
        g = {"score": jac, "shared": shared,
             "items": [{"s": ayahs[m]["s"], "a": ayahs[m]["a"], "t": ayahs[m]["t"]} for m in (i, j)]}
        groups.append(g)
        used.update((i, j))
        if len(groups) >= 1200:
            break

    groups.sort(key=lambda g: (-g["score"], -g["shared"]))
    data = {"built": __import__("datetime").datetime.utcnow().strftime("%Y-%m-%dT%H:%M:%SZ"),
            "ayahs": len(ayahs), "groups": groups}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    io.open(OUT, "w", encoding="utf-8").write(json.dumps(data, ensure_ascii=False, separators=(",", ":")))
    print("groups:", len(groups), "· bytes:", os.path.getsize(OUT))
    for g in groups[:3]:
        print("  %.2f | %s" % (g["score"], " / ".join("%d:%d" % (x["s"], x["a"]) for x in g["items"])))


if __name__ == "__main__":
    main()
