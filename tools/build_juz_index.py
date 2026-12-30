#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""يبني فهرس الأجزاء والأحزاب والأرباع في /quran/juz/index.html

المصادر (كلها في المستودع، بلا شبكة):
  quran-data.xml            حدود الأجزاء (٣٠) والأرباع (٢٤٠) — بيانات Tanzil.net بترخيص CC-BY
                            والأحزاب (٦٠) = كل أربعة أرباع (الاصطلاح المعتمد)
  mushaf/hafs/index.json    بدايات صفحات مصحف المدينة (٦٠٤) → رقم صفحة كل قسم

التشغيل:  python3 tools/build_juz_index.py
"""
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "quran", "juz", "index.html")
SITE = "https://samisaleh875-ai.github.io"
AR = "٠١٢٣٤٥٦٧٨٩"


def ar(n):
    return "".join(AR[int(c)] for c in str(n))


def load():
    xml = open(os.path.join(ROOT, "quran-data.xml"), encoding="utf-8").read()
    suras = re.findall(
        r'<sura index="(\d+)" ayas="(\d+)" start="(\d+)" name="([^"]*)"', xml)
    names, ayas = {}, {}
    for i, a, _st, nm in suras:
        names[int(i)] = nm
        ayas[int(i)] = int(a)
    juz = [(int(s), int(a)) for s, a in
           re.findall(r'<juz index="\d+" sura="(\d+)" aya="(\d+)"', xml)]
    q = [(int(s), int(a)) for s, a in
         re.findall(r'<quarter index="\d+" sura="(\d+)" aya="(\d+)"', xml)]
    pages = json.load(open(os.path.join(ROOT, "mushaf", "hafs", "index.json"),
                           encoding="utf-8"))["start"]
    assert len(names) == 114 and len(juz) == 30 and len(q) == 240, "بيانات ناقصة"
    # الأحزاب = كل أربعة أرباع، فلازم كل حزب يبدأ مع ربع
    for i in range(30):
        assert q[8 * i] == juz[i], "الربع %d لا يوافق الجزء %d" % (8 * i + 1, i + 1)
    return names, ayas, juz, q, pages


def prev_ayah(s, a, ayas):
    return (s, a - 1) if a > 1 else (s - 1, ayas[s - 1])


def page_of(s, a, pages):
    best = 1
    for p, ss, aa in pages:
        if ss < s or (ss == s and aa <= a):
            best = p
        else:
            break
    return best


def rng(s1, a1, s2, a2, names):
    """حد القسم: سطر أول «السورة س:آ» وسطر ثانٍ «إلى س:آ» — أوضح في العربية وأثبت في العرض الضيق."""
    left = "%s %s:%s" % (names[s1], ar(s1), ar(a1))
    right = ("%s" % ar(a2)) if s1 == s2 else "%s %s:%s" % (names[s2], ar(s2), ar(a2))
    return left, "إلى " + right


def cells(starts, names, ayas, pages, kind, label, with_page):
    out = []
    for i, (s, a) in enumerate(starts):
        es, ea = prev_ayah(*starts[i + 1], ayas) if i + 1 < len(starts) else (114, 6)
        n = i + 1
        p = page_of(s, a, pages)
        base = "/quran/reader/?s=%d&amp;a=%d" % (s, a)
        frm, to = rng(s, a, es, ea, names)
        aria = "%s %s — %s %s" % (label, ar(n), frm, to)
        cell = ['<li class="cell"><a class="read" href="%s&amp;v=mushaf" aria-label="%s"><b>%s</b>'
                '<span class="rng"><span class="from">%s</span><span class="to">%s</span></span></a>'
                % (base, aria, ar(n), frm, to)]
        if with_page:
            cell.append('<a class="pg" href="%s&amp;v=image" aria-label="%s %s في المصحف، صفحة %s">ص %s</a>'
                        % (base, label, ar(n), ar(p), ar(p)))
        cell.append("</li>")
        out.append("".join(cell))
    return "\n".join(out)


HEAD = """<!DOCTYPE html><html lang="ar" dir="rtl" data-jn-dark="0" data-jn-theme="light" data-rd="1"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>فهرس الأجزاء والأحزاب والأرباع — القرآن الكريم | جنة القرءان</title>
<meta name="description" content="فهرس الأجزاء الثلاثين والأحزاب الستين والأرباع المئتين والأربعين: حد كل قسم من أي آية إلى أي آية، ورقم صفحته في مصحف المدينة، ورابط يفتح القارئ من أوله.">
<link rel="canonical" href="SITE/quran/juz/">
<meta property="og:type" content="article"><meta property="og:title" content="فهرس الأجزاء والأحزاب والأرباع — القرآن الكريم">
<meta property="og:description" content="٣٠ جزءًا · ٦٠ حزبًا · ٢٤٠ ربعًا، بحدودها وأرقام صفحاتها — اضغط لتقرأ من أول القسم.">
<meta property="og:url" content="SITE/quran/juz/"><meta property="og:locale" content="ar_AR">
<meta property="og:site_name" content="جَنَّةُ القُرءانِ">
<script type="application/ld+json">{"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"الرئيسية","item":"SITE/"},{"@type":"ListItem","position":2,"name":"القرآن الكريم","item":"SITE/quran/"},{"@type":"ListItem","position":3,"name":"فهرس الأجزاء والأحزاب","item":"SITE/quran/juz/"}]}</script>
<link rel="icon" href="/assets/img/icon-96.png" sizes="96x96">
<link rel="apple-touch-icon" href="/assets/img/icon-192.png">
<link rel="preload" href="/fonts/noto-naskh.woff2?v=20261229d" as="font" type="font/woff2" crossorigin>
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'">
<meta name="referrer" content="strict-origin-when-cross-origin">
<link rel="stylesheet" href="/brand/jannat-v1/reading.css?v=20261229g">
<link rel="stylesheet" href="/assets/css/jn-typography.css?v=20261229d">
<link rel="manifest" href="/manifest.webmanifest">
<style>
html{background:#d5e1ee !important}
html[data-rd="1"] body.jn-juz-page{background:#d5e1ee !important;color:#12313a !important}
body.jn-juz-page{margin:0;font-family:'JNaskh','Noto Naskh Arabic',Amiri,'Traditional Arabic',serif;font-size:21px;line-height:1.9;font-weight:600}
body.jn-juz-page .wrap{max-width:820px;margin:0 auto;padding:14px}
body.jn-juz-page nav{font-size:16px;margin:6px 0 10px;color:#3f5a72}
body.jn-juz-page nav a{color:#0b5f7a;text-decoration:none}
body.jn-juz-page h1{font-size:26px;color:#0e7490;margin:6px 0 4px}
body.jn-juz-page .meta{font-size:16px;color:#3f5a72;margin:0 0 6px}
body.jn-juz-page .hint{font-size:16px;color:#3f5a72;margin:0 0 14px}
body.jn-juz-page h2{font-size:21px;color:#0e7490;margin:20px 0 8px}
body.jn-juz-page h2 .cnt{font-size:15px;color:#3f5a72;font-weight:600}
body.jn-juz-page ol.grid{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(152px,1fr));gap:8px}
body.jn-juz-page li.cell{display:flex;flex-direction:column;gap:4px;margin:0}
body.jn-juz-page a.read{display:block;flex:1;background:#fffdf7;border:1px solid #b9cddb;border-radius:12px;padding:8px 10px;text-decoration:none;min-height:56px}
body.jn-juz-page a.read b{display:block;font-size:22px;color:#71562b;line-height:1.4;font-weight:700}
body.jn-juz-page a.read .rng{display:block;font-size:15px;color:#3f5a72;line-height:1.5;font-weight:600}
body.jn-juz-page a.read .rng span{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
body.jn-juz-page a.pg{display:block;text-align:center;font-size:15px;color:#0b5f7a;text-decoration:none;border:1px solid #b9cddb;border-radius:10px;padding:5px 6px;background:#fffdf7;min-height:36px}
body.jn-juz-page details{margin:10px 0;border:0}
body.jn-juz-page summary{cursor:pointer;font-size:21px;color:#0e7490;padding:10px 12px;background:#fffdf7;border:1px solid #b9cddb;border-radius:12px;min-height:48px;list-style:none;font-weight:700}
body.jn-juz-page summary::-webkit-details-marker{display:none}
body.jn-juz-page summary::before{content:'▸';color:#0b5f7a;margin-inline-end:8px}
body.jn-juz-page details[open] summary::before{content:'▾'}
body.jn-juz-page summary .cnt{font-size:15px;color:#3f5a72;font-weight:600}
body.jn-juz-page .note{font-size:15px;color:#3f5a72;margin:18px 0 4px;line-height:1.8}
body.jn-juz-page footer{font-size:15px;color:#3f5a72;text-align:center;margin:18px 0 8px}
body.jn-juz-page footer a{color:#0b5f7a;text-decoration:none}
@media(max-width:480px){body.jn-juz-page{font-size:19px}body.jn-juz-page .wrap{padding:10px}body.jn-juz-page h1{font-size:22px}body.jn-juz-page ol.grid{grid-template-columns:repeat(auto-fill,minmax(148px,1fr));gap:6px}}
</style>
</head><body class="jn-juz-page"><div class="wrap">
<nav><a href="SITE/">جنة القرءان</a> › <a href="SITE/quran/">القرآن الكريم</a> › فهرس الأجزاء والأحزاب</nav>
<h1>فهرس الأجزاء والأحزاب والأرباع</h1>
<p class="meta">٣٠ جزءًا · ٦٠ حزبًا · ٢٤٠ ربعًا</p>
<p class="hint">اضغط على أي قسم لتقرأ من أوله في القارئ، أو على «ص» لتفتح صفحته في المصحف.</p>
<main>
<section id="juz">
<h2>الأجزاء <span class="cnt">٣٠</span></h2>
<ol class="grid">
JuzCells
</ol>
</section>
<details id="hizb">
<summary>الأحزاب <span class="cnt">٦٠</span></summary>
<ol class="grid">
HizbCells
</ol>
</details>
<details id="quarter">
<summary>الأرباع <span class="cnt">٢٤٠</span></summary>
<ol class="grid">
QuarterCells
</ol>
</details>
<p class="note">حدود الأجزاء والأرباع من بيانات <a href="https://tanzil.net/res/text/metadata/quran-data.xml" rel="noopener">Tanzil.net</a> بترخيص CC-BY، والحزب أربعة أرباع. أرقام الصفحات من مصحف المدينة النبوية (حفص، ٦٠٤ صفحات) نفسه الذي يعرضه القارئ.</p>
</main>
<footer><a href="SITE/quran/">فهرس السور</a> · <a href="SITE/quran/reader/">أنماط القراءة</a> · <a href="SITE/quran/search.html">البحث في القرآن</a></footer>
</div></body></html>
"""


def main():
    names, ayas, juz, q, pages = load()
    html = (HEAD.replace("SITE", SITE)
            .replace("JuzCells", cells(juz, names, ayas, pages, "juz", "الجزء", True))
            .replace("HizbCells", cells([q[4 * i] for i in range(60)], names, ayas, pages,
                                        "hizb", "الحزب", True))
            .replace("QuarterCells", cells(q, names, ayas, pages, "quarter", "الربع", False)))
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    open(OUT, "w", encoding="utf-8").write(html)
    print("كتبت %s — %d بايت" % (os.path.relpath(OUT, ROOT), len(html.encode())))
    print("جزم %d · أحزاب %d · أرباع %d" % (len(juz), 60, len(q)))
    for i in (0, 1, 2, 29):
        s, a = juz[i]
        print("  الجزء %d: %s:%d صفحة %d" % (i + 1, s, a, page_of(s, a, pages)))


if __name__ == "__main__":
    main()
