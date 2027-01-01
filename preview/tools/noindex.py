#!/usr/bin/env python3
# بيحط noindex على كل صفحات HTML تحت /preview/ و /system/ في مخرجات البناء.
# استخدام: python3 tools/noindex.py _site
import os, re, sys

site = sys.argv[1] if len(sys.argv) > 1 else '_site'
TARGETS = ('preview', 'system')
META = '<meta name="robots" content="noindex,nofollow">'
changed = skipped = 0
for top in TARGETS:
    root = os.path.join(site, top)
    if not os.path.isdir(root):
        print('مفيش مجلد: ' + root); continue
    for dp, dn, fn in os.walk(root):
        for f in fn:
            if not f.endswith('.html'):
                continue
            p = os.path.join(dp, f)
            try:
                s = open(p, encoding='utf-8').read()
            except Exception:
                skipped += 1; continue
            if re.search(r'<meta[^>]+name=["\']robots["\'][^>]*noindex', s, re.I):
                continue
            if '</head>' in s:
                s = s.replace('</head>', META + '\n</head>', 1)
            elif '<html' in s:
                s = re.sub(r'(<html[^>]*>)', lambda m: m.group(1) + '\n<head>' + META + '</head>', s, count=1)
            else:
                skipped += 1; continue
            open(p, 'w', encoding='utf-8').write(s)
            changed += 1
print('noindex: اتحط على %d صفحة · اتخطى %d' % (changed, skipped))
