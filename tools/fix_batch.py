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
        s2, n = ANCHOR.subn('', s)
        links += n
        t = s2.count('روابطي')
        if t:
            s2 = s2.replace('روابطي', 'رروابطي')
            typo += t
        if s2 != o:
            open(p, 'w', encoding='utf-8').write(s2)
            files += 1
print('files_changed=%d links_removed=%d typos=%d' % (files, links, typo))
