import os, re
ANCHOR = re.compile(r'<a\b[^>]*href="/apps/"[^>]*>\s*تطبيق القرءان والقبلة\s*</a>')
EXT = ('.html', '.htm', '.js', '.json', '.py', '.css')
links = typo = files = 0
for root, dirs, names in os.walk('.'):
    if '/.git' in root or root.startswith('./.git'):
        continue
    for fn in names:
        if not fn.endswith(EXT):
            continue
        p = os.path.join(root, fn)
        try:
            s = open(p, encoding='utf-8').read()
        except Exception:
            continue
        o = s
        s, n = ANCHOR.subn('', s)
        links += n
        t = s.count('رروابطي')
        if t:
            s = s.replace('رروابطي', 'روابطي')
            typo += t
        if s != o:
            open(p, 'w', encoding='utf-8').write(s)
            files += 1
print('files_changed=%d links_removed=%d double_ra=%d' % (files, links, typo))
