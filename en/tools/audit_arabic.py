#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Audit /en/: where does Arabic still appear, and is it labelled?

Two numbers matter:
  * leftovers   Arabic outside a block marked lang="ar" dir="rtl" — interface,
                prose or a stray label that should be English. Target: 0.
  * source      Arabic inside a marked block: the Qur'an, a hadith, a du'a, a
                tafsir or a fatwa shown as the original, with its label.

Usage: python3 audit_arabic.py [--json out.json] [--list]
"""
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
EN = os.path.dirname(HERE)
AR = re.compile(r'[\u0600-\u06FF]')
VOID = {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link',
        'meta', 'param', 'source', 'track', 'wbr'}


def scan(html):
    """return (leftovers, source_runs, script_runs)"""
    left, src, script = [], [], []
    i, n = 0, len(html)
    stack = []
    while i < n:
        j = html.find('<', i)
        if j < 0:
            seg = html[i:]
            (src if any(stack) else left).extend(m.group(0) for m in AR.finditer(seg))
            break
        if j > i:
            seg = html[i:j]
            (src if any(stack) else left).extend(m.group(0) for m in AR.finditer(seg))
        if html.startswith('<!--', j):
            k = html.find('-->', j)
            i = n if k < 0 else k + 3
            continue
        k, q = j + 1, None
        while k < n:
            c = html[k]
            if q:
                if c == q:
                    q = None
            elif c in '"\'':
                q = c
            elif c == '>':
                break
            k += 1
        raw = html[j:k + 1]
        m = re.match(r'<\s*(/?)\s*([a-zA-Z][^\s/>]*)', raw)
        i = k + 1
        if not m:
            continue
        closing, name = m.group(1) == '/', m.group(2).lower()
        if name in ('script', 'style'):
            if not closing:
                end = html.find('</%s' % name, k)
                end = n if end < 0 else end
                body = html[k + 1:end]
                script.extend(m2.group(0) for m2 in AR.finditer(body))
                i = end
            continue
        if closing:
            if stack:
                stack.pop()
            continue
        prot = bool(re.search(r'\b(lang="ar"|dir="rtl")', raw)) or \
            bool(re.search(r'class="(ar|ay|tf|dh|zt|zr|hx-matn|arname)\b', raw))
        if name in VOID or raw.rstrip().endswith('/>'):
            for a in re.finditer(r'(aria-label|title|alt|placeholder|content)="([^"]*)"', raw):
                if AR.search(a.group(2)):
                    (src if any(stack) or prot else left).append(a.group(2))
            continue
        for a in re.finditer(r'(aria-label|title|alt|placeholder|content)="([^"]*)"', raw):
            if AR.search(a.group(2)):
                (src if any(stack) or prot else left).append(a.group(2))
        stack.append(prot)
    return left, src, script


def main():
    rows, tot_left, tot_src, tot_script = [], 0, 0, 0
    for root, dirs, files in os.walk(EN):
        for f in sorted(files):
            if not f.endswith('.html'):
                continue
            p = os.path.join(root, f)
            t = open(p, encoding='utf-8', errors='replace').read()
            left, src, script = scan(t)
            if left or src or script:
                rows.append({'page': p, 'leftover_chars': len(left),
                             'source_chars': len(src), 'script_chars': len(script),
                             'leftover_sample': left[:6]})
            tot_left += len(left)
            tot_src += len(src)
            tot_script += len(script)
    pages = sum(1 for r in rows)
    bad = [r for r in rows if r['leftover_chars']]
    print('pages scanned            : %d' % sum(1 for root, d, fs in os.walk(EN)
                                                for f in fs if f.endswith('.html')))
    print('pages with any Arabic    : %d' % pages)
    print('pages with Arabic leftovers (unmarked): %d  (%d chars)' % (len(bad), tot_left))
    print('pages with marked Arabic source text  : %d  (%d chars)' % (
        sum(1 for r in rows if r['source_chars']), tot_src))
    print('pages with Arabic inside script/style : %d  (%d chars, functional data)' % (
        sum(1 for r in rows if r['script_chars']), tot_script))
    if '--list' in sys.argv:
        for r in sorted(bad, key=lambda x: -x['leftover_chars'])[:40]:
            print('  %-46s %5d  %s' % (r['page'], r['leftover_chars'],
                                       ' | '.join(x[:28] for x in r['leftover_sample'][:4])))
    if '--json' in sys.argv:
        out = sys.argv[sys.argv.index('--json') + 1]
        json.dump({'pages_with_any_arabic': pages, 'pages_with_leftovers': len(bad),
                   'leftover_chars': tot_left, 'source_chars': tot_src,
                   'script_chars': tot_script, 'rows': rows},
                  open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        print('wrote', out)
    return 0


if __name__ == '__main__':
    sys.exit(main())
