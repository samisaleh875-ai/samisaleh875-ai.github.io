#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Replace Qur'anic quotations on the English pages with the published English
translation of the same verse, and drop Arabic developer comments.

The Arabic of a quotation is matched against the Uthmani text of the mushaf
(quran-uthmani.txt) and the match is answered with the verse's text from the
QuranEnc.com translation in en/quran/data/. Nothing is machine-translated: a
quotation is either matched to a verse and replaced by its published
translation, or left alone and reported.

Usage: python3 fix_en_quotes.py [--check] [--report FILE]
"""
import json, os, re, sys, unicodedata

HERE = os.path.dirname(os.path.abspath(__file__))
EN = os.path.dirname(HERE)
ROOT = os.path.dirname(EN)
AR = re.compile(r'[\u0600-\u06FF]')
RUN = re.compile(r'[\u0600-\u06FF][\u0600-\u06FF\s\u064B-\u0652\u0670\u06D6-\u06ED\u0640\u061B\u061F\u060C«»()\[\]{}ۚۖۗۘۙۛۜـ]*')
MARKS = re.compile(r'[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]')
TRANS = {0x0623: 0x0627, 0x0625: 0x0627, 0x0622: 0x0627, 0x0671: 0x0627,
         0x0649: 0x064A, 0x0629: 0x0647, 0x0624: 0x0648, 0x0626: 0x064A}


def norm(t):
    t = t.translate(TRANS)
    t = MARKS.sub('', t)
    t = ''.join(c for c in t if '\u0600' <= c <= '\u06FF')
    return t


def load_quran():
    idx = {}
    for line in open(os.path.join(ROOT, 'quran-uthmani.txt'), encoding='utf-8'):
        line = line.strip()
        if not line or '|' not in line:
            continue
        s, a, text = line.split('|', 2)
        k = norm(text)
        if k:
            idx.setdefault(k, (int(s), int(a)))
    return idx


def load_translation():
    out = {}
    d = os.path.join(EN, 'quran', 'data')
    for n in range(1, 115):
        doc = json.load(open(os.path.join(d, '%d.json' % n), encoding='utf-8'))
        fns = doc.get('footnotes') or {}
        for v in doc['verses']:
            out[(n, v[0])] = (v[2], fns.get(str(v[0]), ''))
    return out


VOID = {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link',
        'meta', 'param', 'source', 'track', 'wbr'}


def protected(html):
    spans = []
    i, n = 0, len(html)
    stack = []
    while i < n:
        j = html.find('<', i)
        if j < 0:
            break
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
                spans.append((k + 1, end))
                i = end
            continue
        if closing:
            if stack:
                t, start, prot = stack.pop()
                if prot:
                    spans.append((start, k + 1))
            continue
        prot = bool(re.search(r'\b(lang="ar"|dir="rtl")', raw)) or \
            bool(re.search(r'class="(ar|ay|tf|dh|zt|zr|hx-matn|arname)\b', raw))
        if name in VOID or raw.rstrip().endswith('/>'):
            continue
        stack.append((name, j, prot))
    return spans


def strip_comments(html):
    """Arabic-only developer comments in CSS and JS"""
    def css(m):
        body = re.sub(r'/\*[\s\S]*?\*/', lambda c: '' if AR.search(c.group(0)) else c.group(0), m.group(2))
        return m.group(1) + body + m.group(3)
    html = re.sub(r'(<style[^>]*>)([\s\S]*?)(</style>)', css, html)
    def js(m):
        body = re.sub(r'/\*[\s\S]*?\*/', lambda c: '' if AR.search(c.group(0)) else c.group(0), m.group(2))
        body = re.sub(r'//[^\n]*', lambda c: '' if AR.search(c.group(0)) else c.group(0), body)
        return m.group(1) + body + m.group(3)
    html = re.sub(r'(<script(?![^>]*\bsrc=)[^>]*>)([\s\S]*?)(</script>)', js, html)
    return html


def match_run(run, idx):
    """split a run into (verse, text) pieces, longest verse first"""
    out = []
    rest = run
    while True:
        words = rest.split()
        best = None
        for take in range(min(len(words), 60), 2, -1):
            cand = ' '.join(words[:take])
            k = norm(cand)
            if k in idx:
                best = (take, idx[k])
                break
        if not best:
            break
        take, key = best
        out.append((key, ' '.join(words[:take])))
        rest = ' '.join(words[take:])
        if len(norm(rest)) < 12:
            break
    return out


def main():
    idx = load_quran()
    tr = load_translation()
    rep = {'pages': 0, 'replaced': 0, 'unmatched': []}
    for root, dirs, files in os.walk(EN):
        for f in sorted(files):
            if not f.endswith('.html'):
                continue
            p = os.path.join(root, f)
            t = open(p, encoding='utf-8').read()
            s = strip_comments(t)
            spans = protected(s)
            out, last = [], 0
            for a, b in spans:
                if a < last:
                    continue
                out.append(replace_segment(s[last:a], idx, tr, rep, p))
                out.append(s[a:b])
                last = b
            out.append(replace_segment(s[last:], idx, tr, rep, p))
            s = ''.join(out)
            if s != t:
                rep['pages'] += 1
                if '--check' not in sys.argv:
                    open(p, 'w', encoding='utf-8').write(s)
    print('pages changed: %d · verses replaced: %d · unmatched runs: %d'
          % (rep['pages'], rep['replaced'], len(rep['unmatched'])))
    for u in rep['unmatched'][:25]:
        print('   ', u[0], '|', u[1][:80])
    if '--report' in sys.argv:
        json.dump(rep, open(sys.argv[sys.argv.index('--report') + 1], 'w', encoding='utf-8'),
                  ensure_ascii=False, indent=1)
    return 0


def replace_segment(seg, idx, tr, rep, page):
    def one(m):
        run = m.group(0)
        if len(norm(run)) < 14:
            return run
        pieces = match_run(run, idx)
        if not pieces:
            rep['unmatched'].append((page, run.strip()))
            return run
        out = []
        for key, _txt in pieces:
            t, fn = tr.get(key, ('', ''))
            if not t:
                rep['unmatched'].append((page, run.strip()))
                return run
            out.append(t + ((' ' + fn) if fn else ''))
            rep['replaced'] += 1
        return ' '.join(out)
    return RUN.sub(one, seg)


if __name__ == '__main__':
    sys.exit(main())
