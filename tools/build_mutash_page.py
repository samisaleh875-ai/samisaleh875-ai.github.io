#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""يبني صفحة المتشابهات اللفظية /quran/mutash/ من data/mutash.json + نص qtext كما هو."""
import glob, json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = "https://samisaleh875-ai.github.io"
AR = "٠١٢٣٤٥٦٧٨٩"
def ar(n): return "".join(AR[int(c)] for c in str(n))

def load():
    names, ayas = {}, {}
    xml = open(os.path.join(ROOT, 'quran-data.xml'), encoding='utf-8').read()
    for i, a, _st, nm in re.findall(r'<sura index="(\d+)" ayas="(\d+)" start="(\d+)" name="([^"]*)"', xml):
        names[int(i)] = nm; ayas[int(i)] = int(a)
    txt = {}
    for f in glob.glob(os.path.join(ROOT, 'qtext', 's*.txt')):
        s = int(re.search(r's(\d+)\.txt$', f).group(1))
        for line in open(f, encoding='utf-8'):
            p = line.rstrip('\n').split('|')
            if len(p) >= 3 and p[2].strip():
                txt[(s, int(p[1]))] = p[2].strip()
    return names, txt

CSS = """
@font-face{font-family:'JNQuran';src:url('/fonts/KFGQPC-Hafs-V30.woff2') format('woff2');font-display:swap}
html{background:#d5e1ee !important}
html[data-rd="1"] body.jn-mut-page{background:#d5e1ee !important;color:#12313a !important}
body.jn-mut-page{margin:0;font-family:'JNaskh','Noto Naskh Arabic',Amiri,'Traditional Arabic',serif;font-size:21px;line-height:1.9;font-weight:600}
body.jn-mut-page .wrap{max-width:820px;margin:0 auto;padding:14px}
body.jn-mut-page nav{font-size:16px;margin:6px 0 10px;color:#3f5a72}
body.jn-mut-page nav a{color:#0b5f7a;text-decoration:none}
body.jn-mut-page h1{font-size:26px;color:#0e7490;margin:6px 0 4px}
body.jn-mut-page .meta{font-size:16px;color:#3f5a72;margin:0 0 6px}
body.jn-mut-page .hint{font-size:16px;color:#3f5a72;margin:0 0 16px;line-height:1.8}
body.jn-mut-page .grp{background:#fffdf7;border:1px solid #b9cddb;border-radius:14px;padding:10px 12px;margin:0 0 12px}
body.jn-mut-page .grp .refs{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px}
body.jn-mut-page .grp .refs a{display:inline-block;font-size:15px;color:#0b5f7a;text-decoration:none;border:1px solid #b9cddb;border-radius:10px;padding:5px 10px;background:#fffdf7;min-height:36px}
body.jn-mut-page .grp .refs .num{font-size:15px;color:#71562b;font-weight:700;align-self:center;margin-inline-end:4px}
body.jn-mut-page .ayah-end{color:#8a6a2a;font-size:.66em;white-space:nowrap;padding:0 3px;font-family:'JNaskh',serif}
html body.jn-mut-page p.ay{font-family:'JNQuran','Amiri',serif!important;font-size:26px;line-height:2.15;color:#12202e!important;margin:0 0 10px;text-align:justify;word-spacing:1px;font-weight:400}
body.jn-mut-page .ay b{font-size:15px;color:#0e7490;font-weight:700;margin:0 4px}
body.jn-mut-page .note{font-size:15px;color:#3f5a72;margin:18px 0 4px;line-height:1.8}
body.jn-mut-page .pager{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;align-items:center;margin:18px 0}
body.jn-mut-page .pager a{font-size:16px;color:#0b5f7a;text-decoration:none;border:1px solid #b9cddb;border-radius:10px;padding:8px 14px;background:#fffdf7;min-height:40px}
body.jn-mut-page .pager .pg{font-size:15px;color:#3f5a72}
body.jn-mut-page footer{font-size:15px;color:#3f5a72;text-align:center;margin:18px 0 8px}
body.jn-mut-page footer a{color:#0b5f7a;text-decoration:none}
@media(max-width:480px){body.jn-mut-page{font-size:19px}body.jn-mut-page .wrap{padding:10px}body.jn-mut-page h1{font-size:22px}html body.jn-mut-page p.ay{font-size:24px;line-height:2.1}}
"""

HEAD = """<!DOCTYPE html><html lang="ar" dir="rtl" data-jn-dark="0" data-jn-theme="light" data-rd="1"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>المتشابهات اللفظية في القرآن الكريم | جنة القرءان</title>
<meta name="description" content="GROUPS مجموعة من الآيات التي تشترك في N كلمات متتابعة أو أكثر، مستخرجة من نص المصحف نفسه، مع رابط لكل آية في القارئ.">
<link rel="canonical" href="SITE/quran/mutash/">
<meta property="og:type" content="article"><meta property="og:title" content="المتشابهات اللفظية في القرآن الكريم">
<meta property="og:description" content="GROUPS مجموعة من الآيات المتشابهة لفظًا، من نص المصحف نفسه.">
<meta property="og:url" content="SITE/quran/mutash/"><meta property="og:locale" content="ar_AR">
<meta property="og:site_name" content="جَنَّةُ القُرءانِ">
<link rel="icon" href="/assets/img/icon-96.png" sizes="96x96">
<link rel="preload" href="/fonts/KFGQPC-Hafs-V30.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/noto-naskh.woff2?v=20261229d" as="font" type="font/woff2" crossorigin>
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'">
<meta name="referrer" content="strict-origin-when-cross-origin">
<link rel="stylesheet" href="/brand/jannat-v1/reading.css?v=20261229g">
<link rel="stylesheet" href="/assets/css/jn-typography.css?v=20261229d">
<link rel="manifest" href="/manifest.webmanifest">
<style>CSS</style>
</head><body class="jn-mut-page"><div class="wrap">
<nav><a href="SITE/">جنة القرءان</a> › <a href="SITE/quran/">القرآن الكريم</a> › المتشابهات اللفظية</nav>
<h1>المتشابهات اللفظية</h1>
<p class="meta">GROUPS مجموعة · كل مجموعة آيات تشترك في N كلمات متتابعة أو أكثر</p>
<p class="hint">هذه المجموعات مستخرجة من نص المصحف نفسه: تُطبَّع الآيات من الحركات وعلامات الوقف، ثم تُجمع كل آية مع الآيات التي تشاركها مقطعًا من {{N}} كلمات متتابعة. النص المعروض هو نص المصحف بلا تغيير، والرقم أمام كل آية يفتحها في القارئ.</p>
<main>
GROUPS_HTML
<p class="note">الطريقة حسابية على النص وحده، بلا خدمة خارجية ولا تخمين. المقاطع التي تتكرر في أكثر من ست آيات لا تُعدّ تشابهًا فتُسقَط، والمجموعة لا تتجاوز ست آيات. النص من qtext المستخدم في القارئ.</p>
</main>
<footer><a href="SITE/quran/">فهرس السور</a> · <a href="SITE/quran/reader/">أنماط القراءة</a> · <a href="SITE/quran/search.html">البحث في القرآن</a></footer>
</div></body></html>
"""

PER_PAGE = 50


def page_html(groups, idx, total_pages, names, txt, n, total):
    """يبني صفحة واحدة: idx من ٠ إلى total_pages-١."""
    out = []
    for i, g in enumerate(groups, idx * PER_PAGE + 1):
        refs = []
        for s, a in g['ayahs']:
            refs.append('<a href="/quran/reader/?s=%d&amp;a=%d&amp;v=mushaf">%s %s:%s</a>'
                        % (s, a, names[s], ar(s), ar(a)))
        body = []
        for s, a in g['ayahs']:
            body.append('<p class="ay"><b>%s:%s</b> %s<span class="ayah-end">\u06dd%s</span></p>'
                        % (ar(s), ar(a), txt[(s, a)], ar(a)))
        out.append('<div class="grp" id="g%d"><div class="refs"><span class="num">%s</span>%s</div>%s</div>'
                   % (i, ar(i), ''.join(refs), ''.join(body)))
    pager = ''
    if total_pages > 1:
        prev = 'index.html' if idx == 1 else '%d.html' % idx
        nxt = '%d.html' % (idx + 2)
        bits = []
        if idx > 0:
            bits.append('<a class="pv" href="%s">الصفحة السابقة</a>' % prev)
        bits.append('<span class="pg">الصفحة %s من %s</span>' % (ar(idx + 1), ar(total_pages)))
        if idx < total_pages - 1:
            bits.append('<a class="pv" href="%s">الصفحة التالية</a>' % nxt)
        pager = '<div class="pager">%s</div>' % ''.join(bits)
    base = SITE + '/quran/mutash/' + ('index.html' if idx == 0 else '%d.html' % (idx + 1))
    title = 'المتشابهات اللفظية في القرآن الكريم' + ('' if idx == 0 else ' — صفحة %s' % ar(idx + 1))
    h = (HEAD.replace('SITE', SITE).replace('CSS', CSS)
         .replace('GROUPS_HTML', '\n'.join(out) + pager)
         .replace('GROUPS', ar(total))
         .replace('N كلمات', '%s كلمات' % ar(n)).replace('{{N}}', ar(n)))
    h = h.replace('<link rel="canonical" href="' + SITE + '/quran/mutash/">',
                  '<link rel="canonical" href="%s">' % base)
    h = h.replace('<title>المتشابهات اللفظية في القرآن الكريم | جنة القرءان</title>',
                  '<title>%s | جنة القرءان</title>' % title)
    return h


def main():
    d = json.load(open(os.path.join(ROOT, 'data', 'mutash.json'), encoding='utf-8'))
    n = d['n']; groups = d['groups']
    names, txt = load()
    total_pages = max(1, (len(groups) + PER_PAGE - 1) // PER_PAGE)
    d_out = os.path.join(ROOT, 'quran', 'mutash')
    os.makedirs(d_out, exist_ok=True)
    # ننظّف صفحات قديمة قبل الكتابة
    for f in glob.glob(os.path.join(d_out, '*.html')):
        os.remove(f)
    for idx in range(total_pages):
        chunk = groups[idx * PER_PAGE:(idx + 1) * PER_PAGE]
        h = page_html(chunk, idx, total_pages, names, txt, n, len(groups))
        name = 'index.html' if idx == 0 else '%d.html' % (idx + 1)
        open(os.path.join(d_out, name), 'w', encoding='utf-8').write(h)
        print('  %s — %d كيلوبايت · %d مجموعة' % (name, len(h.encode()) / 1024, len(chunk)))
    print('صفحات: %d · مجموعات: %d' % (total_pages, len(groups)))


if __name__ == '__main__':
    main()
