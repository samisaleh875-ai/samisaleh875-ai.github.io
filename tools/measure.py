#!/usr/bin/env python3
# يقيس التسليم كله على مخرجات البناء. قراءة فقط.
import os, re, sys, urllib.parse
site = sys.argv[1] if len(sys.argv) > 1 else '_site'
html = []
for dp, dn, fn in os.walk(site):
    dn[:] = [d for d in dn if d != '.git']
    for f in fn:
        if f.endswith('.html'):
            html.append(os.path.join(dp, f))
print('١) صفحات HTML في _site: %d' % len(html))
sm = os.path.join(site, 'sitemap.xml')
locs = re.findall(r'<loc>\s*([^<\s]+)\s*</loc>', open(sm, encoding='utf-8').read()) if os.path.exists(sm) else []
print('٢) لينكات sitemap.xml: %d' % len(locs))
missing = []
for u in locs:
    p = urllib.parse.urlparse(u).path
    rel = urllib.parse.unquote(p.lstrip('/'))
    cands = [os.path.join(site, rel, 'index.html')] if (p.endswith('/') or rel == '') else [os.path.join(site, rel)]
    if not any(os.path.isfile(c) for c in cands):
        missing.append(p)
print('٣) لينكات ملهمش ملف في _site: %d' % len(missing))
for m in missing[:10]:
    print('   - ' + m)
pv = re.findall(r'<loc>[^<]*/(preview|system)[^<]*</loc>', open(sm, encoding='utf-8').read()) if os.path.exists(sm) else []
print('٤) لينكات preview/system في الخريطة: %d' % len(pv))
def count_noindex(top):
    n = t = 0
    root = os.path.join(site, top)
    for dp, dn, fn in os.walk(root):
        for f in fn:
            if f.endswith('.html'):
                t += 1
                s = open(os.path.join(dp, f), encoding='utf-8', errors='replace').read()
                if re.search(r'<meta[^>]+name=["\']robots["\'][^>]*noindex', s, re.I):
                    n += 1
    return n, t
for top in ('preview', 'system'):
    n, t = count_noindex(top)
    print('٥) noindex في /%s/: %d من %d صفحة' % (top, n, t))
idx = os.path.join(site, 'index.html')
s = open(idx, encoding='utf-8').read() if os.path.exists(idx) else ''
checks = {
    'a: href="/apps/"': 'href="/apps/"' in s,
    'b: href="/rawabti/"': 'href="/rawabti/"' in s,
    'c: foot-plain': 'foot-plain' in s,
    'd: copy بعد sadaqa': bool(re.search(r'<p class="sadaqa">[\s\S]{0,400}?<p class="copy">', s)),
    'e: ctr-visits': 'id="ctr-visits"' in s,
    'f: ctr-dl': 'id="ctr-dl"' in s,
    'g: jnTasbih': 'jnTasbih' in s,
}
print('٦) الفوتر والعدادات:')
for k, v in checks.items():
    print('   %s = %s' % (k, 'موجود' if v else 'ناقص'))
books = len([p for p in html if '/books/b-' in p.replace(os.sep, '/')])
print('٧) صفحات كتب في _site: %d' % books)
print('٨) robots.txt: %s' % ('موجود' if os.path.exists(os.path.join(site, 'robots.txt')) else 'ناقص'))
