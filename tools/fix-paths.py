#!/usr/bin/env python3
# يحوّل أي مسار /preview/... إلى /... في ملفات الموقع النصية.
import os, sys
TEXT = ('.html', '.js', '.css', '.json', '.xml', '.txt', '.svg', '.webmanifest', '.mjs')
SKIP_DIRS = {'.git', 'node_modules', '_shuyukh_src', 'patches', 'tools', '.github'}
def fix(b):
    return b.replace(b'/preview/', b'/').replace(b'"/preview"', b'"/"').replace(b"'/preview'", b"'/'")
changed = []
left = []
for dp, dn, fn in os.walk('.'):
    dn[:] = [d for d in dn if d not in SKIP_DIRS]
    for f in fn:
        if not f.endswith(TEXT): continue
        p = os.path.join(dp, f)
        try: b = open(p, 'rb').read()
        except Exception: continue
        if b'/preview/' in b:
            open(p, 'wb').write(fix(b)); changed.append(p)
print('اتصلح: %d ملف' % len(changed))
for c in changed[:10]: print('   - ' + c)
for dp, dn, fn in os.walk('.'):
    dn[:] = [d for d in dn if d not in SKIP_DIRS]
    for f in fn:
        if not f.endswith(TEXT): continue
        p = os.path.join(dp, f)
        try: b = open(p, 'rb').read()
        except Exception: continue
        if b'/preview/' in b or b'/system/' in b: left.append(p)
print('باقي إشارات: %d' % len(left))
for x in left[:10]: print('   - ' + x)
