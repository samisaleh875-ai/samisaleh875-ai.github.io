#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Put the published English translation (QuranEnc.com, Rowwad Translation
Center) on the tafsir pages, in place of the earlier public-domain rendering,
and keep the Arabic tafsir marked as the original.

The tafsir itself stays in Arabic: no English translation of al-Muyassar or
al-Sa'di is published under a licence this site can use, so the Arabic is shown
and labelled rather than invented.

Usage: python3 build_en_tafsir.py
"""
import html
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
EN = os.path.dirname(HERE)
DATA = os.path.join(EN, 'quran', 'data')


def translation(n):
    d = json.load(open(os.path.join(DATA, '%d.json' % n), encoding='utf-8'))
    return dict((v[0], v[2]) for v in d['verses']), d['translation']


def credit(t):
    return ('Translation of the meanings: %s, published by the Encyclopedia of the Noble Qur\'an '
            '(<a href="%s">QuranEnc.com</a>), version %s. Reproduced unchanged.'
            % (html.escape(t['title']), t['source'], t['version']))


LINK_RE = re.compile(r'<link rel="(?:canonical|alternate)"[^>]*>')


def build(n):
    p = os.path.join(EN, 'tafsir', '%d.html' % n)
    s = open(p, encoding='utf-8').read()
    original = s
    verses, meta = translation(n)
    done = [0]

    def block(m):
        seg = m.group(0)
        num = int(m.group(1))
        t = verses.get(num, '')
        seg = re.sub(r'(<div class="tr"[^>]*>)[\s\S]*?(</div>)',
                     lambda mm: mm.group(1) + html.escape(t, quote=False) + mm.group(2), seg, count=1)
        seg = re.sub(r'(<div class="tr-credit"[^>]*>)[\s\S]*?(</div>)',
                     lambda mm: mm.group(1) + credit(meta) + mm.group(2), seg, count=1)
        done[0] += 1
        return seg
    s = re.sub(r'<div class="t" id="a(\d+)">[\s\S]*?(?=<div class="t" id="a\d+">|</main>)', block, s)
    # the description and the note under the heading
    s = s.replace('Pickthall', 'the Rowwad Translation Center (QuranEnc.com)')
    s = s.replace('Mohammed Marmaduke Pickthall, <i>The Meaning of the Glorious Koran</i> (1930) — public domain.',
                  'the Rowwad Translation Center, published by QuranEnc.com')
    # canonical and hreflang are owned by the languages pass: put them back unchanged
    want, have = LINK_RE.findall(original), LINK_RE.findall(s)
    if want != have:
        s = LINK_RE.sub('', s)
        for line in want:
            s = s.replace('</head>', line + '</head>', 1)
    open(p, 'w', encoding='utf-8').write(s)
    return done[0], len(verses)


def main():
    bad = []
    for n in range(1, 115):
        got, want = build(n)
        if got != want:
            bad.append((n, want, got))
    print('tafsir pages rebuilt: 114')
    if bad:
        print('verse count mismatch:', bad[:8])
        return 1
    print('every verse on every tafsir page carries the published translation')
    return 0


if __name__ == '__main__':
    sys.exit(main())
