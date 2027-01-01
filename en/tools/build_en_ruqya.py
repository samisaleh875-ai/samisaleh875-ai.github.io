#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Rebuild the two ruqya tables as English pages.

Each row: the surah in English with the verse number, the verse itself in the
Uthmani Arabic (marked lang="ar" dir="rtl"), the published English translation
of its meaning beneath it, and the reference. The three supplications keep
their Arabic text and their takhrij, marked the same way.

Everything comes from data/ruqya-export.json (1,232 rows) and the translation in
en/quran/data/, so nothing is typed by hand and nothing is machine-translated.

Usage: python3 build_en_ruqya.py
"""
import html, json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
EN = os.path.dirname(HERE)
ROOT = os.path.dirname(EN)
NAMES = json.load(open(os.path.join(HERE, 'surahs.en.json')))['names']
TR = {}
for n in range(1, 115):
    d = json.load(open(os.path.join(EN, 'quran', 'data', '%d.json' % n), encoding='utf-8'))
    for v in d['verses']:
        TR[(n, v[0])] = v[2]

CSS = ('<style id="en-ruqya-css">'
       '.tbl td{vertical-align:top}'
       '.tbl td .ar{display:block;font-size:20px;line-height:2;text-align:right;margin:0 0 6px}'
       '.tbl td .tr{display:block;color:#26404f;font-size:.97rem;line-height:1.7}'
       '.tbl td .ref{display:block;color:#5a6b7b;font-size:.9rem}'
       '</style>')


def rows_quran(data):
    out = []
    for r in data:
        s, a = int(r['surah_number']), int(r['ayah_number'])
        name = NAMES[s - 1]
        tr = TR.get((s, a), '')
        out.append(
            '<tr><td>%s %d</td><td><span class="ar" lang="ar" dir="rtl">%s</span>'
            '<span class="tr" lang="en">%s</span></td><td>%d:%d</td></tr>'
            % (html.escape(name), a, html.escape(r['text_ar'], quote=False),
               html.escape(tr, quote=False), s, a))
    return ''.join(out)


def rows_dua(data):
    out = []
    for r in data:
        takhrij = r.get('takhrij') or ''
        ref = r.get('ref') or ''
        out.append(
            '<tr><td>Supplication</td><td><span class="ar" lang="ar" dir="rtl">%s</span></td>'
            '<td lang="ar" dir="rtl">%s</td></tr>'
            % (html.escape(r['text_ar'], quote=False),
               html.escape(takhrij or ref, quote=False)))
    return ''.join(out)


def write(path, title, intro, body_rows):
    t = open(path, encoding='utf-8').read()
    o = t
    t = re.sub(r'<h1([^>]*)>[\s\S]*?</h1>', lambda m: '<h1%s>%s</h1>' % (m.group(1), html.escape(title)), t, count=1)
    if intro:
        t = re.sub(r'(<h1[^>]*>[\s\S]*?</h1>)',
                   lambda m: m.group(1) + '<p class="lead">%s</p>' % html.escape(intro), t, count=1)
    t = re.sub(r'<tbody>[\s\S]*?</tbody>', '<tbody>' + body_rows + '</tbody>', t, count=1)
    if 'en-ruqya-css' not in t:
        t = t.replace('</head>', CSS + '</head>', 1)
    if t != o:
        open(path, 'w', encoding='utf-8').write(t)
    return t != o


def main():
    data = json.load(open(os.path.join(ROOT, 'data', 'ruqya-export.json'), encoding='utf-8'))
    quran = [r for r in data if r.get('section') == 'quran' or r.get('kind') == 'قرآن']
    duas = [r for r in data if r not in quran]
    a = write(os.path.join(EN, 'ruqya', 'sec-01.html'), 'Qur\u2019anic verses',
              'The verses of the Qur\u2019an recited as ruqya, each with its translation of the meaning '
              'and its place in the mushaf.', rows_quran(quran))
    b = write(os.path.join(EN, 'ruqya', 'sec-02.html'), 'Supplications',
              'The supplications of the ruqya, in the Arabic original, with their takhrij.', rows_dua(duas))
    print('sec-01 rows: %d (%s) · sec-02 rows: %d (%s)' % (len(quran), 'rewritten' if a else 'unchanged',
                                                           len(duas), 'rewritten' if b else 'unchanged'))
    return 0


if __name__ == '__main__':
    sys.exit(main())
