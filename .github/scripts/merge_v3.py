import os, re, sys
ROOT = '.'
TEXT = {'.html','.htm','.css','.js','.mjs','.json','.webmanifest','.xml','.txt','.svg','.tsv','.csv','.md','.webmanifest'}
SKIP_DIRS = {'.git','.github','node_modules'}
changed = 0
scanned = 0
noindex_removed = 0
for dp, dn, fn in os.walk(ROOT):
    parts = set(dp.split(os.sep))
    if parts & SKIP_DIRS:
        dn[:] = []
        continue
    dn[:] = [d for d in dn if d not in SKIP_DIRS]
    for f in fn:
        ext = os.path.splitext(f)[1].lower()
        if ext not in TEXT:
            continue
        p = os.path.join(dp, f)
        try:
            s = open(p, encoding='utf-8').read()
        except Exception:
            continue
        scanned += 1
        o = s
        s = s.replace('/jannat-v3/', '/')
        s = s.replace('jannat-v3/', '')  # relative leftovers
        s2, n = re.subn(r'\s*<meta\s+name="robots"\s+content="noindex[^"]*"\s*/?>', '', s)
        noindex_removed += n
        s = s2
        s = s.replace('href="../sira/"', 'href="/sira/"')
        s = s.replace("'../sira/'", "'/sira/'").replace('"../sira/"', '"/sira/"')
        s = s.replace('url=../sira/', 'url=/sira/')
        if s != o:
            open(p, 'w', encoding='utf-8').write(s)
            changed += 1
# service worker cache bump
sw = 'sw.js'
if os.path.exists(sw):
    s = open(sw, encoding='utf-8').read()
    s2 = re.sub(r"const BOOT = '[^']*';", "const BOOT = 'jn-boot-20270101a';", s, count=1)
    if s2 != s:
        open(sw, 'w', encoding='utf-8').write(s2)
        print('SW boot bumped')
print('files scanned', scanned, 'changed', changed, 'noindex removed', noindex_removed)
# leftover check
bad = []
for dp, dn, fn in os.walk(ROOT):
    if set(dp.split(os.sep)) & SKIP_DIRS:
        dn[:] = []
        continue
    dn[:] = [d for d in dn if d not in SKIP_DIRS]
    for f in fn:
        ext = os.path.splitext(f)[1].lower()
        if ext not in TEXT: continue
        p = os.path.join(dp, f)
        try: s = open(p, encoding='utf-8').read()
        except Exception: continue
        if 'jannat-v3' in s:
            bad.append(p)
print('files still containing jannat-v3:', len(bad), bad[:10])
