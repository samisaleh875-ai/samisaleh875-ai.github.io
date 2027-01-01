#!/usr/bin/env python3
# يدمج preview/ على الجذر ثم يمسح preview/ و system/ — بعد التحقق إن كل ملف له مقابل أو يُنشأ.
import os, shutil, sys
root = '.'
def walk(top):
    out = []
    for dp, dn, fn in os.walk(top):
        for f in fn:
            out.append(os.path.relpath(os.path.join(dp, f), top).replace(os.sep, '/'))
    return out
prev = walk('preview')
overwritten = created = 0
for rel in prev:
    src = os.path.join('preview', rel)
    dst = os.path.join(root, rel)
    os.makedirs(os.path.dirname(dst) or '.', exist_ok=True)
    if os.path.exists(dst):
        shutil.copy2(src, dst); overwritten += 1
    else:
        shutil.copy2(src, dst); created += 1
print('preview: %d ملف · اتكتب فوق %d · جديد %d' % (len(prev), overwritten, created))
sys_files = walk('system')
missing = [r for r in sys_files if not os.path.exists(os.path.join(root, r))]
print('system: %d ملف · ملهمش مقابل في الجذر: %d' % (len(sys_files), len(missing)))
if missing:
    print('::error::في ملفات system ملها مقابل — مش هنمسح'); [print(' - ' + m) for m in missing[:20]]; sys.exit(1)
shutil.rmtree('preview'); shutil.rmtree('system')
print('اتمسح: preview/ و system/')
# أي إشارة ليهم في صفحات الجذر؟
bad = []
for dp, dn, fn in os.walk('.'):
    if any(x in dp for x in ('/.git', '/node_modules', '/_shuyukh_src')): continue
    for f in fn:
        if not f.endswith(('.html', '.js', '.css', '.json', '.xml')): continue
        p = os.path.join(dp, f)
        try: s = open(p, encoding='utf-8', errors='ignore').read()
        except Exception: continue
        if '/preview/' in s or '/system/' in s:
            bad.append(p)
print('ملفات في الجذر بتشاور على /preview/ أو /system/: %d' % len(bad))
for b in bad[:20]: print('   - ' + b)
html = sum(1 for dp, dn, fn in os.walk('.') for f in fn if f.endswith('.html') and '/.git' not in dp)
print('صفحات HTML في الجذر: %d' % html)
