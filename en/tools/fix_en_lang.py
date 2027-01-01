#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Every page under /en/ is an English page: <html lang="en" dir="ltr">.

Another pass sets lang="ar" on English pages whose text is Arabic. That is
right for the inner blocks, which carry their own lang="ar" dir="rtl", and
wrong for the document. This pass fixes the document attributes only, and
leaves a tag that is already right exactly as it is.

Usage: python3 fix_en_lang.py
"""
import os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
EN = os.path.dirname(HERE)
HTML = re.compile(r'<html([^>]*)>', re.I)


def fix_tag(m):
    attrs = m.group(1)
    if re.search(r'\blang="en"', attrs) and re.search(r'\bdir="ltr"', attrs) \
            and not re.search(r'\blang="(?!en)', attrs) and not re.search(r'\bdir="(?!ltr)', attrs):
        return m.group(0)
    attrs = re.sub(r'\s*\blang="[^"]*"', '', attrs, flags=re.I)
    attrs = re.sub(r'\s*\bdir="[^"]*"', '', attrs, flags=re.I)
    return '<html lang="en" dir="ltr"%s>' % attrs


def main():
    changed, wrong = 0, []
    for root, dirs, files in os.walk(EN):
        for f in files:
            if not f.endswith('.html'):
                continue
            p = os.path.join(root, f)
            t = open(p, encoding='utf-8').read()
            s = HTML.sub(fix_tag, t, count=1)
            if s != t:
                changed += 1
                open(p, 'w', encoding='utf-8').write(s)
            m = HTML.search(s)
            if not m or 'lang="en"' not in m.group(1) or 'dir="ltr"' not in m.group(1):
                wrong.append(p)
    print('pages set to lang="en" dir="ltr": %d · still wrong: %d' % (changed, len(wrong)))
    return 1 if wrong else 0


if __name__ == '__main__':
    sys.exit(main())
