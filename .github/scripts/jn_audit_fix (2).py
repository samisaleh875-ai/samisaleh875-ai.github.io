#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""jn_audit_fix.py — إصلاحات الفحص التقني الخارجي (٢٩ ديسمبر ٢٠٢٦).

المراحل (كل مرحلة مستقلة وتُشغَّل بأمر):
  pages   : إضافة الصفحات الناقصة التي كانت بتعمل ٤٠٤ (لينكات مكسورة).
  meta    : h1 لكل صفحة + عناوين مكررة + وصف + og:title.
  csp     : شيل 'unsafe-eval' من CSP (مش مستخدم في أي صفحة).
  cleanup : شيل ملفات الشغل والحجم الميت (يُشغَّل بعد موافقة سامي).

الاستثناءات بأمر سامي: /quran/ · /rights/ · ملفات الحديث · الخطوط · الهيدر · السبحة.
"""
import os
import re
import sys
import json
import html as H
import collections

ROOT = sys.argv[2] if len(sys.argv) > 2 else '.'
PHASE = sys.argv[1] if len(sys.argv) > 1 else 'pages'
BASE = 'https://samisaleh875-ai.github.io'

SKIP = ('quran/', 'rights/', 'rights-new/', 'hadith/', 'fonts/', 'assets/fonts/',
        '.git/', '.github/', 'node_modules/')
SKIP_FILES = {'quran.html', 'rights.html', 'hadith.html', 'tasbeeh.html'}

H1_STYLE = ('position:absolute!important;width:1px!important;height:1px!important;'
            'padding:0!important;margin:-1px!important;overflow:hidden!important;'
            'clip:rect(0 0 0 0)!important;white-space:nowrap!important;border:0!important')

TITLE_RE = re.compile(r'<title[^>]*>(.*?)</title>', re.S | re.I)
H1_RE = re.compile(r'<h1[\s>]', re.I)
DESC_RE = re.compile(r'<meta[^>]+name=["\']description["\']', re.I)
OG_RE = re.compile(r'<meta[^>]+property=["\']og:title["\']', re.I)
STUB_RE = re.compile(r'http-equiv=["\']?refresh|location\.(?:replace|href)\s*=', re.I)
AYAH_RE = re.compile(r'سورة\s+([^\s<—–\-]{2,25})\s*[—–\-]\s*الآية\s*([٠-٩0-9]+)')

SUFFIXES = [r'\s*[|—–]\s*جنة القرءان\s*$', r'\s*[|—–]\s*جَنَّةُ القُرءَانِ\s*$',
            r"\s*[|—–]\s*Jannat Al-Qur'an\s*$", r'\s*[|—–]\s*Jannat Al-Quran\s*$']
GENERIC = {'', 'جاري التحويل…', 'جاري التحويل...', 'الانتقال', 'جنة القرءان'}

# ---------------------------------------------------------------- الصفحات الناقصة
STUB = '''<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta name="robots" content="noindex,follow">
<link rel="canonical" href="{base}{target}">
<meta http-equiv="refresh" content="0; url={base}{target}">
<script>location.replace("{base}{target}");</script>
<style>body{{font-family:system-ui,"Segoe UI",Tahoma,sans-serif;background:#faf4e4;color:#1f2e27;margin:0;display:grid;place-items:center;min-height:100vh;font-size:18px;line-height:1.9;text-align:center;padding:24px}}a{{color:#0e7490}}</style>
<meta http-equiv="Cache-Control" content="no-cache, no-store, must-revalidate">
<meta http-equiv="Pragma" content="no-cache">
<meta http-equiv="Expires" content="0">
<script>addEventListener("pageshow",function(e){{if(e.persisted)location.reload();}});</script>
</head>
<body><div><p>{line}</p><p><a href="{base}{target}">{label}</a></p></div></body>
</html>
'''

STUBS = {
    'ad3iya/d/index.html': dict(
        title='أدعية الأنبياء — كل الأدعية | جنة القرءان',
        desc='صفحة الانتقال إلى فهرس أدعية الأنبياء الـ٦٥ في قسم الأدعية بجنة القرءان.',
        target='/ad3iya/',
        line='فهرس أدعية الأنبياء الـ٦٥ في قسم الأدعية.',
        label='الانتقال إلى أدعية الأنبياء'),
    'khaled/b/index.html': dict(
        title='رجال حول الرسول — كل الأعمال | جنة القرءان',
        desc='صفحة الانتقال إلى فهرس أعمال خالد محمد خالد في قسم رجال حول الرسول بجنة القرءان.',
        target='/khaled/',
        line='فهرس الأعمال الثلاثين في قسم رجال حول الرسول.',
        label='الانتقال إلى رجال حول الرسول'),
    'lugha/z/index.html': dict(
        title='لطائف لغوية — البطاقات | جنة القرءان',
        desc='صفحة الانتقال إلى فهرس البطاقات الثماني في قسم لطائف لغوية بجنة القرءان.',
        target='/lugha/',
        line='فهرس البطاقات الثماني في قسم لطائف لغوية.',
        label='الانتقال إلى لطائف لغوية'),
}


def build_compare():
    src = os.path.join(ROOT, 'tafsir/compare.html')
    s = open(src, encoding='utf-8').read()
    reps = [
        ('<html lang="ar" dir="rtl"', '<html lang="en" dir="ltr"'),
        ('<title>مقارنة التفاسير — الميسر والسعدي | جنة القرءان</title>',
         '<title>Compare the tafsirs — al-Muyassar and al-Sa\'di, verse by verse | Jannat Al-Qur\'an</title>'),
        ('<meta name="description" content="مقارنة تفسير الميسر وتفسير السعدي للآية الواحدة في جنة القرءان.">',
         '<meta name="description" content="Compare Tafsir al-Muyassar and Tafsir al-Sa\'di for the same verse, side by side, each column credited to its edition and source.">'),
        ('<link rel="canonical" href="https://samisaleh875-ai.github.io/tafsir/compare">',
         '<link rel="canonical" href="https://samisaleh875-ai.github.io/en/tafsir/compare">'),
        ('<meta property="og:title" content="مقارنة التفاسير — الميسر والسعدي | جنة القرءان">',
         '<meta property="og:title" content="Compare the tafsirs — al-Muyassar and al-Sa\'di, verse by verse | Jannat Al-Qur\'an">'),
        ('<meta property="og:url" content="https://samisaleh875-ai.github.io/tafsir/compare"><meta property="og:locale" content="ar_AR">',
         '<meta property="og:url" content="https://samisaleh875-ai.github.io/en/tafsir/compare"><meta property="og:locale" content="en_GB">'),
        ('<a class="skiplink" href="#main">تجاوز إلى المحتوى</a>',
         '<a class="skiplink" href="#main">Skip to the content</a>'),
        ('<nav><a href="/">جنة القرءان</a> › <a href="/tafsir/">التفسير</a> › المقارنة</nav>',
         '<nav><a href="/en/">Jannat Al-Qur\'an</a> › <a href="/en/tafsir/">Tafsir</a> › Comparison</nav>'),
        ('<h1>مقارنة التفاسير</h1>', '<h1>Compare the tafsirs</h1>'),
        ('<p class="meta">تفسيران موثّقان جانبًا، كل عمود باسم تفسيره وطبقته.</p>',
         '<p class="meta">Two documented tafsirs side by side, each column named with its tafsir and its edition.</p>'),
        ('<label for="cs" style="margin:0">السورة</label>', '<label for="cs" style="margin:0">Surah</label>'),
        ('<label for="ca" style="margin:0">الآية</label>', '<label for="ca" style="margin:0">Verse</label>'),
        ('<button type="button" id="cgo">اعرض</button>', '<button type="button" id="cgo">Show</button>'),
        ('<div id="cmpout"><p class="state">جارٍ التحميل…</p></div>',
         '<div id="cmpout"><p class="state">Loading…</p></div>'),
        ('<p class="note" style="margin-top:14px">اختلاف عبارات المفسرين قد يرجع إلى المنهج أو الاختصار أو اختلاف النقل، ولا يُرجّح الموقع رأيًا من عنده.</p>',
         '<p class="note" style="margin-top:14px">Differences between the two tafsirs may come from method, brevity or wording; the site does not prefer one opinion of its own.</p>'),
        ('<footer><p class="src"><a href="/tafsir/sources">المصادر والحقوق</a></p></footer>',
         '<footer><p class="src"><a href="/en/tafsir/sources">Sources and rights</a></p></footer>'),
    ]
    for a, b in reps:
        if a not in s:
            raise SystemExit('لم أجد النص المتوقع في tafsir/compare.html: %r' % a[:60])
        s = s.replace(a, b, 1)
    return s


def phase_pages(rep):
    for rel, cfg in STUBS.items():
        p = os.path.join(ROOT, rel)
        if os.path.exists(p):
            rep.append('موجود من قبل: %s' % rel)
            continue
        os.makedirs(os.path.dirname(p) or '.', exist_ok=True)
        open(p, 'w', encoding='utf-8').write(STUB.format(base=BASE, **cfg))
        rep.append('أُنشئ: %s' % rel)
    p = os.path.join(ROOT, 'en/tafsir/compare.html')
    if os.path.exists(p):
        rep.append('موجود من قبل: en/tafsir/compare.html')
    else:
        open(p, 'w', encoding='utf-8').write(build_compare())
        rep.append('أُنشئ: en/tafsir/compare.html')


# ---------------------------------------------------------------- h1 / وصف / عناوين
def text_of(fragment):
    fragment = re.sub(r'<script.*?</script>', ' ', fragment, flags=re.S | re.I)
    fragment = re.sub(r'<style.*?</style>', ' ', fragment, flags=re.S | re.I)
    fragment = re.sub(r'<[^>]+>', ' ', fragment)
    return re.sub(r'\s+', ' ', H.unescape(fragment)).strip()


def first_para(s):
    i = s.lower().find('<body')
    body = s[i:] if i >= 0 else s
    for m in re.finditer(r'<p[^>]*>(.*?)</p>', body, re.S | re.I):
        t = text_of(m.group(1))
        if len(t) >= 25:
            return t
    return ''


def clip(t, n=155):
    t = t.strip()
    if len(t) <= n:
        return t
    cut = t[:n]
    sp = cut.rfind(' ')
    if sp > n - 40:
        cut = cut[:sp]
    return cut.rstrip('،,. ') + '…'


def core_title(t):
    for s in SUFFIXES:
        t = re.sub(s, '', t)
    return t.strip()


def surah_names():
    try:
        d = json.load(open(os.path.join(ROOT, 'langs/data/surahs.json'), encoding='utf-8'))
        return {int(x['n']): x['name'] for x in d}
    except Exception:
        return {}


def html_files():
    out = []
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = [d for d in dirnames if d not in ('.git', 'node_modules')]
        for fn in filenames:
            if not fn.endswith('.html'):
                continue
            rel = os.path.relpath(os.path.join(dirpath, fn), ROOT).replace(os.sep, '/')
            if rel.startswith(SKIP) or rel in SKIP_FILES:
                continue
            out.append(rel)
    return sorted(out)


def phase_meta(rep):
    names = surah_names()
    files = html_files()
    state, titles = {}, collections.Counter()
    for rel in files:
        s = open(os.path.join(ROOT, rel), encoding='utf-8', errors='ignore').read()
        m = TITLE_RE.search(s)
        title = re.sub(r'\s+', ' ', m.group(1)).strip() if m else ''
        state[rel] = dict(s=s, title=title, stub=bool(STUB_RE.search(s)),
                          h1=bool(H1_RE.search(s)), desc=bool(DESC_RE.search(s)),
                          og=bool(OG_RE.search(s)))
        if title:
            titles[title] += 1

    stats = collections.Counter()
    changed = {}
    for rel in files:
        st = state[rel]
        s, title, stub = st['s'], st['title'], st['stub']
        if not title:
            stats['بدون عنوان — تخطّي'] += 1
            continue
        core = core_title(title)
        new_title = title

        if rel.startswith('tafsir-saadi/') and titles[title] > 1:
            m = re.search(r'url=/?tafsir/(\d+)', s) or re.search(r'location\.replace\("/tafsir/(\d+)"\)', s)
            n = int(m.group(1)) if m else None
            if n and n in names:
                new_title = 'تفسير السعدي — سورة %s | جنة القرءان' % names[n]
        elif titles[title] > 1 and re.match(r'duaa/d/[^/]+-\d+\.html$', rel):
            m = AYAH_RE.search(text_of(s))
            if m:
                new_title = '%s — سورة %s، الآية %s | جنة القرءان' % (core, m.group(1), m.group(2))
            else:
                fm = re.match(r'duaa/d/(.+)-(\d+)\.html$', rel)
                idx = int(fm.group(2))
                total = sum(1 for f in files if re.match(r'duaa/d/%s-\d+\.html$' % re.escape(fm.group(1)), f))
                new_title = '%s — الدعاء %d من %d | جنة القرءان' % (core, idx, total)

        if new_title != title:
            s = TITLE_RE.sub(lambda mm: '<title>' + H.escape(new_title, quote=True) + '</title>', s, count=1)
            s = re.sub(r'(<meta[^>]+property=["\']og:title["\'][^>]+content=["\'])(.*?)(["\'])',
                       lambda mm: mm.group(1) + H.escape(new_title, quote=True) + mm.group(3), s, count=1)
            stats['عنوان اتصلّح'] += 1
            core = core_title(new_title)
            title = new_title

        if not st['desc']:
            para = first_para(s)
            if len(para) >= 60:
                desc = clip(para)
            elif para:
                desc = clip('%s: %s' % (core, para))
            else:
                desc = clip('%s — من موقع جنة القرءان' % core)
            block = '<meta name="description" content="%s">' % H.escape(desc, quote=True)
            s = s.replace('</title>', '</title>\n' + block, 1) if '</title>' in s else s.replace('</head>', block + '\n</head>', 1)
            stats['وصف أُضيف'] += 1

        if not st['og']:
            block = '<meta property="og:title" content="%s">' % H.escape(title, quote=True)
            s = s.replace('</title>', '</title>\n' + block, 1) if '</title>' in s else s.replace('</head>', block + '\n</head>', 1)
            stats['og:title أُضيف'] += 1

        if not st['h1']:
            if stub:
                stats['h1 — تخطّي صفحة تحويل'] += 1
            elif core in GENERIC:
                stats['h1 — تخطّي عنوان عام'] += 1
            else:
                h1 = '<h1 style="%s">%s</h1>' % (H1_STYLE, H.escape(core, quote=True))
                m = re.search(r'<body[^>]*>', s, re.I)
                if m:
                    s = s[:m.end()] + h1 + s[m.end():]
                    stats['h1 أُضيف'] += 1
                else:
                    stats['h1 — مفيش body'] += 1

        if s != st['s']:
            changed[rel] = s

    for rel, s in changed.items():
        open(os.path.join(ROOT, rel), 'w', encoding='utf-8').write(s)
    rep.append('صفحات مفحوصة: %d · اتغيّرت: %d' % (len(files), len(changed)))
    for k in sorted(stats):
        rep.append('  %s: %d' % (k, stats[k]))


# ---------------------------------------------------------------- CSP
def phase_csp(rep):
    n = 0
    left = 0
    for rel in html_files():
        p = os.path.join(ROOT, rel)
        s = open(p, encoding='utf-8', errors='ignore').read()
        if "'unsafe-eval'" not in s:
            continue
        s2 = re.sub(r"\s*'unsafe-eval'", '', s)
        if s2 != s:
            open(p, 'w', encoding='utf-8').write(s2)
            n += 1
        if "'unsafe-eval'" in s2:
            left += 1
    rep.append("اتشال 'unsafe-eval' من %d صفحة · لسه موجود في %d" % (n, left))


# ---------------------------------------------------------------- التنضيف
CLEANUP = None  # يُملأ من ملف القائمة بعد موافقة سامي


def phase_cleanup(rep):
    listing = os.path.join(ROOT, 'reports/jn-audit-20261229-remove.txt')
    if not os.path.exists(listing):
        rep.append('مفيش قائمة حذف — تخطّي')
        return
    import subprocess
    paths = [l.strip() for l in open(listing, encoding='utf-8') if l.strip() and not l.startswith('#')]
    gone = 0
    for p in paths:
        full = os.path.join(ROOT, p)
        if os.path.exists(full):
            subprocess.run(['git', 'rm', '-q', '--', p], check=True, cwd=ROOT)
            gone += 1
    rep.append('اتشال %d ملف من %d' % (gone, len(paths)))


# ---------------------------------------------------------------- h1 مكرر
# ١٨ صفحة فيها h1 اتنين. نحوّل الزيادة h2 بكلاس بياخد نفس الستايل المحسوب بالظبط
# (القيم مقاسة من الصفحة الحيّة بـ getComputedStyle قبل التعديل).
H1DUP_RULES = {
    'A': ('font-size:1.5em;font-weight:700;color:#0b2035;line-height:1.35;margin:.67em 0;padding:0;border:0', 'left'),
    'B': ('font-size:1.5rem;font-weight:700;color:#17607e;line-height:1.35;margin:.67em 0;padding:0;border:0', 'left'),
    'C': ('font-size:22px;font-weight:800;color:#0b2035;line-height:1.5;margin:0;padding:0;border:0;text-align:right', None),
    'D': ('font-size:26px;font-weight:700;color:#0b2035;line-height:1.5;margin:6px 0 8px;padding:0;border:0;text-align:center', None),
}
H1DUP = {}
for _p in ('contact.html', 'copyright.html', 'privacy.html', 'terms.html',
           'cards/copyright.html', 'en/cards/copyright.html'):
    H1DUP[_p] = ('second', 'A')
for _p in ('app/contact.html', 'app/privacy.html'):
    H1DUP[_p] = ('second', 'B')
H1DUP['seera/timeline.html'] = ('second', 'D')
for _p in ('ulum/index.html', 'ulum/naskh/index.html', 'ulum/asbab-nuzul/index.html',
           'ulum/muhkam-mutashabih/index.html', 'ulum/gharib-quran/index.html',
           'ulum/awwal-ma-nazal/index.html', 'ulum/jam3-quran/index.html',
           'ulum/ijaz-bayani/index.html', 'ulum/makki-madani/index.html'):
    H1DUP[_p] = ('first', 'C')


def phase_h1dup(rep):
    n = 0
    for rel, (which, grp) in H1DUP.items():
        p = os.path.join(ROOT, rel)
        if not os.path.exists(p):
            rep.append('مش موجود: %s' % rel)
            continue
        s = open(p, encoding='utf-8', errors='ignore').read()
        if 'jn-h1dup' in s:
            decl, align = H1DUP_RULES[grp]
            imp = ';'.join(d.strip() + '!important' for d in decl.split(';') if d.strip())
            s2 = re.sub(r'<style id="jn-h1dup">.*?</style>',
                        '<style id="jn-h1dup">h2.jn-h1dup{%s}</style>' % imp, s, flags=re.S)
            def _fix(m):
                inner = m.group(2)
                txt = re.sub(r'<[^>]+>', '', inner)
                extra = ''
                if align and re.search(r'[A-Za-z]', txt) and not re.search(r'[\u0600-\u06FF]', txt):
                    extra = 'text-align:%s!important;' % align
                return '<h2 class="jn-h1dup" style="%s%s">%s</h2>' % (imp + ';', extra, inner)
            s2 = re.sub(r'<h2 class="jn-h1dup"[^>]*>(.*?)</h2>', _fix, s2, count=1, flags=re.S)
            if s2 != s:
                open(p, 'w', encoding='utf-8').write(s2)
                rep.append('اتحدّث بـ!important: %s' % rel)
            continue
        ms = list(re.finditer(r'<h1(\s[^>]*)?>(.*?)</h1>', s, re.S | re.I))
        if len(ms) < 2:
            rep.append('مفيش h1 مكرر: %s' % rel)
            continue
        m = ms[0] if which == 'first' else ms[1]
        attrs = (m.group(1) or '').strip()
        inner = m.group(2)
        decl, align = H1DUP_RULES[grp]
        extra = ''
        txt = re.sub(r'<[^>]+>', '', inner)
        if align and re.search(r'[A-Za-z]', txt) and not re.search(r'[\u0600-\u06FF]', txt):
            extra = 'text-align:%s;' % align
        attrs = attrs.replace('class="', 'class="jn-h1dup ', 1) if 'class="' in attrs else (attrs + ' class="jn-h1dup"')
        new = '<h2%s style="%s%s">%s</h2>' % (attrs, decl + ';', extra, inner)
        s = s[:m.start()] + new + s[m.end():]
        style = '<style id="jn-h1dup">h2.jn-h1dup{%s}</style>' % decl
        s = s.replace('</head>', style + '\n</head>', 1)
        open(p, 'w', encoding='utf-8').write(s)
        n += 1
    rep.append('صفحات اتعدلت: %d من %d' % (n, len(H1DUP)))


def main():
    rep = []
    rep.append('# تقرير jn_audit_fix — المرحلة: %s' % PHASE)
    if PHASE == 'pages':
        phase_pages(rep)
    elif PHASE == 'meta':
        phase_meta(rep)
    elif PHASE == 'csp':
        phase_csp(rep)
    elif PHASE == 'h1dup':
        phase_h1dup(rep)
    elif PHASE == 'cleanup':
        phase_cleanup(rep)
    else:
        raise SystemExit('مرحلة غير معروفة: %s' % PHASE)
    txt = '\n'.join(rep)
    print(txt)
    os.makedirs(os.path.join(ROOT, 'reports'), exist_ok=True)
    with open(os.path.join(ROOT, 'reports/jn-audit-%s.md' % PHASE), 'w', encoding='utf-8') as fh:
        fh.write(txt + '\n')


if __name__ == '__main__':
    main()
