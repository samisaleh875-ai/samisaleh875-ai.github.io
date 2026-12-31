#!/usr/bin/env python3
# يرجّع عناصر الفوتر اللي ضاعت في أوفرلاي v15.6 (قرار الأب: جوه nav.flinks).
import re, sys
p = sys.argv[1] if len(sys.argv) > 1 else 'index.html'
s = open(p, encoding='utf-8').read()
if 'href="/apps/"' in s and 'href="/rawabti/"' in s:
    print('الفوتر فيه اللينكين بالفعل'); sys.exit(0)
m = re.search(r'(<p class="sadaqa">.*?</p>\n)', s, re.S)
if not m:
    print('::error::مش لاقي sadaqa في الفوتر'); sys.exit(1)
copy = re.search(r'  <p class="copy">.*?</p>\n', s, re.S)
if copy and copy.start() > m.end():
    copyline = copy.group(0)
    s = s[:copy.start()] + s[copy.end():]
    m = re.search(r'(<p class="sadaqa">.*?</p>\n)', s, re.S)
    s = s[:m.end()] + copyline + s[m.end():]
nav = re.search(r'<nav class="flinks" aria-label="روابط الموقع">\n', s)
if not nav:
    print('::error::مش لاقي nav.flinks'); sys.exit(1)
ins = ('   <a href="/apps/">تطبيقاتي</a>\n'
       '   <a href="/rawabti/">كل رروابطي</a>\n'
       '   <span class="foot-plain">حقوق الملكية</span>\n')
if 'foot-plain' not in s:
    s = s[:nav.end()] + ins + s[nav.end():]
else:
    s = s[:nav.end()] + ins.split('<span class="foot-plain">')[0] + s[nav.end():]
open(p, 'w', encoding='utf-8').write(s)
print('الفوتر: اترجّع /apps/ و /rawabti/ و foot-plain')
