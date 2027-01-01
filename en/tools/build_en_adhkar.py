#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""The Arabic-only banner becomes an English note, and the adhkar entry pages
are put back into English.

Banner: a page elsewhere in the pipeline carries
    هذه الصفحة بالعربية فقط — الترجمة الإنجليزية قيد الإعداد.
at the top. It is interface, so it is English on an English page.

Adhkar entries (267 pages): the heading was left in Arabic, and the text of the
du'a had English spliced into it. Both are restored from the site's own data
(data/adhkar-export.json): the heading takes the English chapter name, and the
du'a, its takhrij and its citations go back to the Arabic exactly as the source
gives them, marked lang="ar" dir="rtl".

Usage: python3 build_en_adhkar.py
"""
import html, json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
EN = os.path.dirname(HERE)
ROOT = os.path.dirname(EN)
BANNER_AR = 'هذه الصفحة بالعربية فقط — الترجمة الإنجليزية قيد الإعداد.'
BANNER_EN = 'The text on this page is in the Arabic original; the English translation is in preparation.'
BANNER_RE = re.compile(r'<div class="jn-tr-note"[^>]*>[^<]*</div>')


def chapters():
    """entry id -> (English chapter, English section), from the index page"""
    idx = open(os.path.join(EN, 'adhkar', 'index.html'), encoding='utf-8').read()
    out, chap, sec = {}, '', ''
    for m in re.finditer(r'<h2[^>]*>(.*?)</h2>|<h3[^>]*>(.*?)</h3>|<article class="entry"[^>]*id="(dh-\d+)"', idx, re.S):
        if m.group(1):
            chap = re.sub(r'<[^>]+>', '', m.group(1)).strip()
        elif m.group(2):
            sec = re.sub(r'<[^>]+>', '', m.group(2)).strip()
        else:
            out[m.group(3)] = (chap, sec)
    return out


def banner(path):
    t = open(path, encoding='utf-8').read()
    if BANNER_AR not in t:
        return False
    s = BANNER_RE.sub(lambda m: ('<div class="jn-tr-note" style="max-width:900px;margin:12px auto;padding:10px 14px;'
                                 'border:1px solid #d9c48a;border-radius:12px;background:#fdf8ea;color:#5a4a1f;'
                                 'font:16px/1.7 Tahoma,Arial,sans-serif">%s</div>' % BANNER_EN), t, count=1)
    if BANNER_AR in s:      # a differently shaped banner: swap the words only
        s = s.replace(BANNER_AR, BANNER_EN)
        s = s.replace('dir="rtl" lang="ar" style="max-width:900px', 'style="max-width:900px')
    if s != t:
        open(path, 'w', encoding='utf-8').write(s)
        return True
    return False


def cell(t, label, value):
    return re.sub(r'(<th scope="row">%s</th>\s*<td)[^>]*>[\s\S]*?(</td>)' % re.escape(label),
                  lambda m: m.group(1) + ' lang="ar" dir="rtl">' + html.escape(value, quote=False) + m.group(2),
                  t, count=1)


def entry(path, chap, sec, row):
    t = open(path, encoding='utf-8').read()
    o = t
    t = re.sub(r'<h1([^>]*)>[\s\S]*?</h1>',
               lambda m: '<h1%s>%s</h1>' % (m.group(1), html.escape(chap or '', quote=False)), t, count=1)
    if sec:
        t = re.sub(r'<p class="lead">[\s\S]*?</p>',
                   lambda m: '<p class="lead">%s</p>' % html.escape(sec, quote=False), t, count=1)
    t = re.sub(r'(<div class="card" style="margin:14px 0">\s*<p)[^>]*>[\s\S]*?(</p>)',
               lambda m: m.group(1) + ' lang="ar" dir="rtl" style="font-size:22px;line-height:2.1;margin:0">'
               + html.escape(row['text_ar'], quote=False) + m.group(2), t, count=1)
    rep = (row.get('repeat') or '').strip()
    if rep:
        digits = ''.join(chr(ord(c) - 0x660 + 48) if '\u0660' <= c <= '\u0669' else c for c in rep)
        num = re.sub(r'[^0-9]', '', digits)
        words = ('%s times' % num) if num else rep
        t = re.sub(r'(<th scope="row">Repetition</th>\s*<td)[^>]*>[\s\S]*?(</td>)',
                   lambda m: m.group(1) + '>' + html.escape(words, quote=False) + m.group(2), t, count=1)
    if row.get('takhrij'):
        t = cell(t, 'Reference', row['takhrij'])
    if row.get('citations'):
        t = cell(t, 'Citations', row['citations'])
    if t != o:
        open(path, 'w', encoding='utf-8').write(t)
        return True
    return False


def listing(path, ch):
    """the list page: every link label in English, the dh id kept"""
    t = open(path, encoding='utf-8').read()
    o = t

    def one(m):
        did = m.group(1)
        chap, sec = ch.get(did, ('', ''))
        label = ('%s — %s' % (chap, sec)) if sec else chap
        return '<a href="/en/adhkar/%s.html">%s <small>%s</small></a>' % (
            did, html.escape(label, quote=False), did)
    t = re.sub(r'<a href="/en/adhkar/(dh-\d+)\.html">[\s\S]*?</a>', one, t)
    t = re.sub(r'<title>[\s\S]*?</title>', '<title>Adhkar index | Jannat Al-Qur\'an</title>', t, count=1)
    t = t.replace('The text of this page is in Arabic. The headings and interface are in English.',
                  'All 267 remembrances, chapter by chapter. Each entry opens with its Arabic text, '
                  'its reference and its grading.')
    if t != o:
        open(path, 'w', encoding='utf-8').write(t)
        return True
    return False


def main():
    rows = {r['id']: r for r in json.load(open(os.path.join(ROOT, 'data', 'adhkar-export.json'), encoding='utf-8'))}
    ch = chapters()
    banners = entries = 0
    for root, dirs, files in os.walk(EN):
        for f in files:
            if not f.endswith('.html'):
                continue
            p = os.path.join(root, f)
            if banner(p):
                banners += 1
            if re.match(r'dh-\d+\.html$', f) and os.path.basename(root) == 'adhkar':
                did = f[:-5]
                if did in rows and did in ch and entry(p, ch[did][0], ch[did][1], rows[did]):
                    entries += 1
    lst = os.path.join(EN, 'adhkar', 'list.html')
    listed = listing(lst, ch) if os.path.exists(lst) else False
    print('banners in English: %d · adhkar entries restored: %d · list page: %s'
          % (banners, entries, 'rewritten' if listed else 'unchanged'))
    return 0


if __name__ == '__main__':
    sys.exit(main())
