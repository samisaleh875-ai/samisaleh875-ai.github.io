# -*- coding: utf-8 -*-
"""تطبيق اللغات على صفحات الموقع (٢ يناير ٢٠٢٧) — سكربت بناء واحد:
   ١) يحقن محمّل اللغات /i18n/boot.js في كل صفحة HTML (سطر واحد، محمّل مؤجل).
   ٢) يخلّي <link rel="canonical"> مطلق على النطاق الرسمي، ويضيفه لو ناقص.
   ٣) يبني عناقيد hreflang الحقيقية: ar + اللغات اللي لها صفحة فعلية + x-default،
      ويشيل أي hreflang قديم نسبي أو بيعلن لغة ملهاش صفحة.
   ٤) يصلّح الصفحات اللي معلّمة lang="en" ومحتواها عربي: يا تتعلّم كعربي، يا تتضاف
      ليها لافتة «الترجمة غير مكتملة».
   التشغيل من جذر الموقع: python3 tools/i18n/apply_site.py [--dry]"""
import json, os, re, sys, io

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
HOST = 'https://samisaleh875-ai.github.io'
BOOT = '<!-- jn-i18n:start --><script src="/i18n/boot.js?v=20270102a" defer></script><!-- jn-i18n:end -->'
MARK = ''
HL_MARK = '<!-- jn-hreflang -->'
DRY = '--dry' in sys.argv

manifest = json.load(open(os.path.join(ROOT, 'i18n/lang-manifest.json'), encoding='utf-8'))
paths = json.load(open(os.path.join(ROOT, 'i18n/paths.json'), encoding='utf-8'))
CODES = [l['code'] for l in manifest['languages']]

def absu(u):
    if u.startswith('http'):
        return u
    if not u.startswith('/'):
        u = '/' + u
    return HOST + u

def rel_of(f):
    r = os.path.relpath(f, ROOT).replace(os.sep, '/')
    if r.endswith('index.html'):
        r = r[:-len('index.html')]
    return '/' + r

stats = dict(pages=0, boot=0, canon_fixed=0, canon_added=0, hl_pages=0, hl_old_removed=0,
             lang_flipped=0, notice=0)

NOTICE_EN = ('<div class="jn-tr-note" dir="ltr" lang="en" style="max-width:900px;margin:12px auto;'
             'padding:10px 14px;border:1px solid #d9c48a;border-radius:12px;background:#fdf8ea;'
             'color:#5a4a1f;font:16px/1.7 Tahoma,Arial,sans-serif">The text of this page is in Arabic. '
             'The headings and interface are in English.</div>')

NOTICE_AR = ('<div class="jn-tr-note" dir="rtl" lang="ar" style="max-width:900px;margin:12px auto;'
             'padding:10px 14px;border:1px solid #d9c48a;border-radius:12px;background:#fdf8ea;'
             'color:#5a4a1f;font:16px/1.7 Tahoma,Arial,sans-serif">هذه الصفحة بالعربية فقط — '
             'الترجمة الإنجليزية قيد الإعداد.</div>')

SURAH_CL = {}
for _n in range(1, 115):
    _a = '/quran/%d.html' % _n
    _e = '/en/surah/%d.html' % _n
    if os.path.exists(os.path.join(ROOT, _a.lstrip('/'))) and os.path.exists(os.path.join(ROOT, _e.lstrip('/'))):
        SURAH_CL[_a] = {'ar': _a, 'en': _e}
        SURAH_CL[_e] = {'ar': _a, 'en': _e}

def cluster_for(rel):
    i = paths['map'].get(rel)
    if i is None:
        return None
    return paths['clusters'][i]

def build_hl(cl):
    out = [HL_MARK]
    for code in CODES:
        if code in cl:
            out.append('<link rel="alternate" hreflang="%s" href="%s">' % (code, absu(cl[code])))
    if 'ar' in cl:
        out.append('<link rel="alternate" hreflang="x-default" href="%s">' % absu(cl['ar']))
    return ''.join(out)

def process(f):
    s = open(f, encoding='utf-8', errors='ignore').read()
    orig = s
    rel = rel_of(f)
    stats['pages'] += 1

    # ---- ٠) شيل محرك الترجمة القديم من الصفحات (بقى محرك واحد) ----
    s2 = re.sub(r'<script[^>]*src="[^"]*i18n/lang\.js[^"]*"[^>]*>\s*</script>', '', s)
    if s2 != s:
        s = s2
        stats['old_engine_removed'] = stats.get('old_engine_removed', 0) + 1

    # ---- ١) محمّل اللغات ----
    if 'i18n/boot.js' not in s and '</head>' in s:
        s = s.replace('</head>', BOOT + '</head>', 1)
        stats['boot'] += 1
    elif '<!-- jn-i18n -->' in s:
        s = s.replace('<!-- jn-i18n -->', '<!-- jn-i18n:start -->', 1)
        s = s.replace('</script></head>', '</script><!-- jn-i18n:end --></head>', 1)

    # ---- ٢) canonical مطلق ----
    m = re.search(r'<link rel="canonical" href="([^"]*)"\s*/?>', s)
    if m:
        want = absu(m.group(1)) if not m.group(1).startswith('http') else m.group(1)
        if want != m.group(1):
            s = s[:m.start()] + '<link rel="canonical" href="%s">' % want + s[m.end():]
            stats['canon_fixed'] += 1
    else:
        cl = cluster_for(rel)
        if cl and 'ar' in cl and rel in cl.values():
            own = [c for c, u in cl.items() if u == rel]
            own = own[0] if own else 'ar'
            s = s.replace('</head>', '<link rel="canonical" href="%s"></head>' % absu(rel), 1)
            stats['canon_added'] += 1

    # ---- ٣) hreflang ----
    n_old = len(re.findall(r'<link rel="alternate" hreflang="[^"]*"[^>]*>', s))
    if n_old:
        s = re.sub(r'<link rel="alternate" hreflang="[^"]*"[^>]*>', '', s)
        stats['hl_old_removed'] += n_old
    s = s.replace(HL_MARK, '')
    cl = cluster_for(rel) or SURAH_CL.get(rel) or PAIR_CL.get(rel)
    if cl and rel in cl.values():
        s = s.replace('</head>', build_hl(cl) + '</head>', 1)
        stats['hl_pages'] += 1


    # ---- ٤) lang للصفحات العربية المعلّمة إنجليزي ----
    if rel in FLIP_TO_AR or rel in NOTICE_ONLY:
        # قاعدة سامي (٢ يناير): الصفحة في /en/ تفضل lang="en" dir="ltr"،
        # وبلوكات العربي جوّاها هي اللي تاخد lang="ar" dir="rtl".
        if rel.startswith('/en/'):
            s2 = re.sub(r'(<html[^>]*?)\slang="ar"', r'\1 lang="en"', s, count=1)
            s2 = re.sub(r'(<html[^>]*?)\sdir="rtl"', r'\1 dir="ltr"', s2, count=1)
            if s2 != s:
                stats['lang_restored'] = stats.get('lang_restored', 0) + 1
            s = s2
            s = re.sub(r'<div class="jn-tr-note"[^>]*>.*?</div>', '', s, count=1, flags=re.S)
            if '<body' in s:
                s = re.sub(r'(<body[^>]*>)', r'\1' + NOTICE_EN, s, count=1)
                stats['notice_en'] = stats.get('notice_en', 0) + 1
        else:
            if 'jn-tr-note' not in s and '<body' in s:
                s = re.sub(r'(<body[^>]*>)', r'\1' + NOTICE_AR, s, count=1)
                stats['notice'] += 1

    if s != orig and not DRY:
        with io.open(f, 'w', encoding='utf-8', newline='') as fh:
            fh.write(s)
    return s != orig

# ---- خريطة ar↔en ----
pairs = json.load(open(os.path.join(ROOT, 'lang/pairs.json'), encoding='utf-8'))['ar_to_en']
AR_EN = {}
for a, e in pairs.items():
    if e.startswith('/en/'):
        AR_EN[e] = a

# ---- تصنيف صفحات /en/ ----
def arabic_ratio(s):
    b = re.sub(r'<script.*?</script>|<style.*?</style>', '', s, flags=re.S)
    b = re.sub(r'<[^>]+>', ' ', b)
    tot = len(re.findall(r'\S', b)) or 1
    lat = len(re.findall(r'[A-Za-z\u00C0-\u024F]', b))
    return 1.0 - lat / tot, b

FLIP_TO_AR, NOTICE_ONLY, ENGLISH_OK = set(), set(), {}
for f in sorted(set(os.path.join(dp, fn) for dp, _, fs in os.walk(os.path.join(ROOT, 'en')) for fn in fs if fn.endswith('.html'))):
    rel = rel_of(f)
    if '/surah/' in rel:          # عربي + معنى إنجليزي بالتصميم
        ENGLISH_OK[rel] = True
        continue
    s = open(f, encoding='utf-8', errors='ignore').read()
    r, b = arabic_ratio(s)
    if r < 0.5:
        ENGLISH_OK[rel] = True
        continue
    marks = s.count('lang="ar"')
    if marks >= 20:
        NOTICE_ONLY.add(rel)      # الكتل العربية معلّمة صح ⇒ الصفحة تفضل إنجليزي + لافتة
        ENGLISH_OK[rel] = True    # صفحة إنجليزية فعلاً (الغلاف إنجليزي والعربي معلّم) ⇒ تتعلن
    else:
        FLIP_TO_AR.add(rel)       # محتواها عربي مش معلّم ⇒ لافتة بس، واللغة تفضل en
        ENGLISH_OK[rel] = True    # صفحة /en/ ⇒ إنجليزية في الإعلان، والعربي جوّاها يتعلّم

print('en pages: flip=%d notice=%d english_ok=%d' % (len(FLIP_TO_AR), len(NOTICE_ONLY),
      sum(1 for v in ENGLISH_OK.values() if v)))
PAIR_CL = {}
for _e, _a in AR_EN.items():
    if _a.startswith('/surah/') or _e.startswith('/en/surah/'):
        continue   # السور ليها عنقودها الخاص على /quran/N.html (الكانونيكال)
    if ENGLISH_OK.get(_e):
        PAIR_CL[_a] = {'ar': _a, 'en': _e}
        PAIR_CL[_e] = {'ar': _a, 'en': _e}

files = [os.path.join(dp, fn) for dp, _, fs in os.walk(ROOT) for fn in fs
         if fn.endswith('.html') and '/.git/' not in os.path.join(dp, fn)]
changed = 0
for f in files:
    if process(f):
        changed += 1
print(json.dumps(stats, ensure_ascii=False, indent=1))
print('files changed:', changed, 'of', len(files), '(dry=%s)' % DRY)
