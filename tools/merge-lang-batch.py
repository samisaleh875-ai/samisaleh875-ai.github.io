#!/usr/bin/env python3
"""دمج ملف ترجمة واحد في i18n/ui.<code>.json وإعادة بناء صفحات اللغة.

الاستخدام:  python3 tools/merge-lang-batch.py <code> <file.json> [<code> <file.json> ...]
الفحوص: JSON صحيح · صفر حرف عربي في أي قيمة · المفاتيح المعروفة بس (pages.* · sections.*)
بعد الدمج يشغّل tools/build_langs.py ويطبع رقم كل صفحة + عدد مسارات الـsitemap.
"""
import json, os, re, subprocess, sys, unicodedata

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AR = re.compile(r'[\u0600-\u06FF]')
OK = re.compile(r'^(pages\.(about|privacy|terms|contact|sadaqa)|sections\.[a-z0-9-]+(\.intro)?)$')

# نطاق الحروف المتوقع لكل لغة — ملف بلغة تانية يتوقف
SCRIPTS = {
    'ar': ('عربي', r'[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]'),
    'fa': ('عربي', r'[\u0600-\u06FF\uFB50-\uFDFF\uFE70-\uFEFF]'),
    'ur': ('عربي', r'[\u0600-\u06FF\uFB50-\uFDFF\uFE70-\uFEFF]'),
    'bn': ('بنغالي', r'[\u0980-\u09FF]'),
    'hi': ('ديفاناغري', r'[\u0900-\u097F]'),
    'zh': ('هان', r'[\u4E00-\u9FFF\u3400-\u4DBF]'),
    'ja': ('كانا/كانجي', r'[\u3040-\u30FF\u4E00-\u9FFF]'),
    'ko': ('هانغول', r'[\uAC00-\uD7AF\u1100-\u11FF]'),
    'ru': ('كيريلي', r'[\u0400-\u04FF]'),
}
LATIN = ('لاتيني', r'[A-Za-z\u00C0-\u024F]')

def script_check(code, new):
    """يرجع (ok, رسالة) — الحروف المتوقعة لازم تكون أغلب الحروف الأبجدية في الملف كله."""
    name, pat = SCRIPTS.get(code, LATIN)
    rx = re.compile(pat)
    want = got = 0
    for v in new.values():
        if not isinstance(v, str):
            continue
        for ch in v:
            if ch.isalpha():
                got += 1
                if rx.match(ch):
                    want += 1
    if got == 0:
        return False, 'مفيش حروف خالص'
    share = want / got
    other = ''
    if share < 0.5:
        other = ' — أغلب الحروف مش %s (نسبة %s %.0f%%)' % (name, name, share * 100)
    return share >= 0.5, ('الحروف %s %.0f%%' % (name, share * 100)) + other

def main(argv):
    pairs = list(zip(argv[0::2], argv[1::2]))
    if not pairs:
        print('usage: merge-lang-batch.py <code> <file.json> ...'); return 2
    for code, path in pairs:
        d = json.load(open(os.path.join(REPO, 'i18n', 'ui.%s.json' % code), encoding='utf-8'))
        before = len(d)
        new = json.load(open(path, encoding='utf-8'))
        bad_ar = [k for k, v in new.items() if isinstance(v, str) and AR.search(v)]
        unknown = [k for k in new if not OK.match(k)]
        ok, msg = script_check(code, new)
        if not ok:
            print('%s: REJECT — فحص اتجاه الكتابة: %s' % (code, msg)); return 1
        print('%s: فحص الكتابة — %s' % (code, msg))
        if bad_ar and code not in ('ar', 'fa', 'ur'):
            print('%s: تنبيه — %d قيمة فيها حروف عربية (اسم علم مثلًا): %s' % (code, len(bad_ar), bad_ar[:3]))
        if unknown:
            print('%s: REJECT — مفاتيح غير معروفة: %s' % (code, unknown[:5])); return 1
        d.update(new)
        json.dump(d, open(os.path.join(REPO, 'i18n', 'ui.%s.json' % code), 'w', encoding='utf-8'),
                  ensure_ascii=False, indent=1)
        print('%s: %d مفتاح وارد · %d -> %d مفتاح' % (code, len(new), before, len(d)))
    out = subprocess.run([sys.executable, os.path.join(REPO, 'tools', 'build_langs.py'), REPO],
                         capture_output=True, text=True)
    for line in out.stdout.splitlines():
        if re.match(r'^(pages built|%s )' % '|'.join(c for c, _ in pairs), line):
            print(' ', line)
    if out.returncode: print(out.stderr[-800:]); return out.returncode
    for code, _ in pairs:
        for slug in ('about', 'privacy', 'terms', 'contact', 'sadaqa'):
            f = os.path.join(REPO, code, slug, 'index.html')
            if os.path.exists(f):
                t = re.search(r'<title>([^<]*)', open(f, encoding='utf-8').read())
                print('  /%s/%s/  %d bytes  ·  %s' % (code, slug, os.path.getsize(f), t.group(1) if t else ''))
    print('  sitemap:', open(os.path.join(REPO, 'sitemap.xml'), encoding='utf-8').read().count('<loc>'))
    return 0

if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
