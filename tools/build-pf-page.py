#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""build-pf-page.py — يبني /search/tafsir/ كصفحة خفيفة (بلا قشرة الموقع الثقيلة).

قياس Playwright: صفحة البحث بقشرة الموقع = ٤٧٧ كيلو (خط أميري ١٢٦ك + system.css ٩١ك + layer ٤٦ك + خطين Plex ٨٧ك)
→ ٧.٤ ثانية على Slow 3G. الصفحة دي بتشيل كل ده: CSS مضمّن ~٧ كيلو، خطوط النظام،
والهيدر بسيط بنفس الهوية (كحلي/ذهبي). الهدف: أول نتيجة تحت ٣ ثواني على شبكة مبطّئة.

    python3 tools/build-pf-page.py [--check]
"""
import io
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "search", "tafsir", "index.html")

CSS = """
:root{--bg:#eef6fb;--bg2:#ffffff;--ink:#1a2438;--muted:#4a5568;--gold:#8a5f10;--line:#cfe3ec}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--ink);font-family:"Segoe UI",Tahoma,"Noto Naskh Arabic",system-ui,sans-serif;font-size:17px;line-height:1.8}
a{color:var(--gold)}
.hdr{border-bottom:1px solid #cfe3ec;background:#ffffff}
.hdr-in{max-width:960px;margin:auto;display:flex;align-items:center;gap:12px;padding:12px 16px;flex-wrap:wrap}
.brand{display:flex;align-items:center;gap:10px;color:var(--gold);text-decoration:none;font-weight:700;font-size:19px}
.brand svg{width:34px;height:34px}
.nav{margin-inline-start:auto;display:flex;gap:8px;flex-wrap:wrap}
.nav a{color:#1a2438;text-decoration:none;border:1px solid #cfe3ec;border-radius:10px;padding:7px 12px;font-size:15px}
.nav a[aria-current]{border-color:var(--gold);color:var(--gold)}
main{max-width:960px;margin:0 auto;padding:18px 16px 40px}
.crumb{font-size:14px;color:var(--muted);margin:0 0 6px}
h1{font-size:26px;margin:0 0 10px;color:#1a2438}
.lead{color:#3d5766;font-size:17px;margin:0 0 14px}
.pf-wrap{background:var(--bg2);border:1px solid #cfe3ec;border-radius:16px;padding:14px}
.pf-bar{display:flex;gap:8px;align-items:center}
#pfQ{flex:1;font:inherit;font-size:17px;padding:13px 14px;border-radius:12px;border:1.5px solid #b9d4e2;background:#ffffff;color:#1a2438;min-height:52px;width:100%}
#pfQ:focus{outline:none;border-color:#1a2438;box-shadow:none}
#pfQ::-webkit-search-cancel-button,#pfQ::-webkit-search-decoration{-webkit-appearance:none;appearance:none;display:none}
.pf-clear{min-height:48px;min-width:48px;font-size:18px;border-radius:12px;border:1.5px solid #b9d4e2;background:#ffffff;color:#8a5f10;cursor:pointer}
.pf-msg{font-size:15px;color:var(--muted);margin:8px 0 12px;min-height:1.2em}
.pf-item{background:#ffffff;border:1px solid #cfe3ec;border-radius:12px;padding:12px 14px;margin:0 0 10px}
.pf-t{font-size:17px;font-weight:700;color:#8a5f10;text-decoration:none;display:block;margin-bottom:6px}
.pf-t b{color:#b8860b}
.pf-x{margin:0;font-size:15px;line-height:1.9;color:#22384a}
.pf-x[dir="ltr"]{text-align:left;direction:ltr;unicode-bidi:isolate}
.pf-x mark{background:#fde68a;color:#3a2a00;border-radius:4px;padding:0 2px}
.pf-more{display:block;width:100%;min-height:50px;font:inherit;font-size:16px;font-weight:700;border-radius:12px;border:1.5px solid #b9d4e2;background:#ffffff;color:#1a2438;padding:12px;cursor:pointer;margin:8px 0 0}
.note{font-size:14px;color:#4a5568;margin:14px 0 0}
.src{margin-top:26px;border-top:1px solid #cfe3ec;padding-top:12px;font-size:13px;color:#4a5568}
@media(max-width:560px){h1{font-size:22px}.nav a{font-size:14px;padding:6px 10px}}
"""

HTML = """<!DOCTYPE html>
<html lang="ar" dir="rtl" data-jn-theme="dark" data-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>بحث في التفسير والأذكار | جَنَّةُ القُرءَانِ</title>
<meta name="description" content="بحث فوري في تفسير القرآن الكريم وفي الأذكار: اكتب كلمة وتلاقي الآيات التي وردت في تفسيرها والأذكار التي فيها الكلمة — يعمل بلا إنترنت بعد أول زيارة.">
<link rel="canonical" href="/search/tafsir/">
<meta property="og:title" content="بحث في التفسير والأذكار | جَنَّةُ القُرءَانِ">
<meta property="og:description" content="بحث فوري في التفسير والأذكار — محرك Pagefind وفهرس ستاتيكي يعمل بلا إنترنت.">
<meta property="og:url" content="/search/tafsir/">
<meta name="theme-color" content="#050d1c">
<style>%s</style>
</head>
<body>
<header class="hdr"><div class="hdr-in">
  <a class="brand" href="/" aria-label="جَنَّةُ القُرآنِ">
    <svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="24" cy="24" r="21"/><path d="M15.5 34.5V23.4a8.5 8.5 0 0 1 17 0v11.1"/><path d="M11.6 34.5h24.8"/></svg>
    <span>جَنَّةُ القُرآنِ</span>
  </a>
  <nav class="nav" aria-label="التنقل">
    <a href="/">الرئيسية</a>
    <a href="/search/">البحث</a>
    <a href="/search/tafsir/" aria-current="page">التفسير والأذكار</a>
  </nav>
</div></header>
<main>
  <p class="crumb"><a href="/">الرئيسية</a> › <a href="/search/">البحث</a> › التفسير والأذكار</p>
  <h1>بحث في التفسير والأذكار</h1>
  <p class="lead">اكتب كلمة من التفسير أو من الذكر. البحث بيشتغل على جهازك من فهرس جاهز، فنتايجه فورية وبتفضل شغالة بلا إنترنت بعد أول زيارة.</p>
  <div class="pf-wrap"><div id="pfsearch"></div></div>
  <noscript><p class="note">البحث يحتاج جافاسكريبت. تقدر تستخدم <a href="/search/">البحث العام</a>.</p></noscript>
  <p class="note">الفهرس مبني بمحرك <a href="https://github.com/pagefind/pagefind" target="_blank" rel="noopener">Pagefind</a> — ٣٩٥ صفحة (تفسير الميسر + الأذكار).</p>
  <p class="src">جَنَّةُ القُرءَانِ — مجانًا وبلا إعلانات.</p>
</main>
<script src="/js/jn-pf.js?v=20270101b" defer></script>
</body>
</html>
"""


def build():
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    io.open(OUT, "w", encoding="utf-8").write(HTML % CSS)
    print("search/tafsir/index.html:", len((HTML % CSS).encode("utf-8")), "bytes")


def check():
    s = io.open(OUT, encoding="utf-8").read()
    bad = []
    for t in ("data-jn-theme", 'id="pfsearch"', "/js/jn-pf.js", "Pagefind", "التفسير والأذكار"):
        if t not in s:
            bad.append(t)
    if "system.6d5777c1.css" in s or "amiri" in s:
        bad.append("لسه بيحمّل قشرة ثقيلة")
    for href in set(re.findall(r'href="(/[^"#?]*)"', s)):
        q = href.lstrip("/")
        if not any(os.path.exists(os.path.join(ROOT, c)) for c in (q, os.path.join(q, "index.html"), q + ".html")):
            bad.append("404:" + href)
    if bad:
        print("FAIL", bad); return 1
    print("CHECK OK —", len(s), "حرف · خفيفة وبلا خطوط ويب")
    return 0


if __name__ == "__main__":
    if "--check" in sys.argv:
        sys.exit(check())
    build()
