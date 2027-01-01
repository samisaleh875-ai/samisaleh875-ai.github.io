#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Finish the move to the published translation on the English side.

* verse quotations in <figure class="v"> are re-pointed at the QuranEnc.com
  translation of the same surah and ayah;
* every sentence that named the earlier public-domain rendering as the source
  now names the published one, with its version and the licence terms.

Usage: python3 fix_en_credits.py
"""
import html, json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
EN = os.path.dirname(HERE)
DATA = os.path.join(EN, 'quran', 'data')
TR = {}
META = None
for n in range(1, 115):
    d = json.load(open(os.path.join(DATA, '%d.json' % n), encoding='utf-8'))
    META = d['translation']
    for v in d['verses']:
        TR[(n, v[0])] = v[2]

CREDIT = ('Translation of the meanings: %s, published by the Encyclopedia of the Noble Qur\'an '
          '(<a href="%s">QuranEnc.com</a>), version %s, reproduced unchanged.'
          % (META['title'], META['source'], META['version']))
PLAIN = ('the Rowwad Translation Center (QuranEnc.com, version %s, reproduced unchanged)'
         % META['version'])

SUBS = [
    (r'Mohammed Marmaduke Pickthall,\s*<i>The Meaning of the Glorious Koran</i>\s*\(1930\)[^.<]*\.', CREDIT),
    (r'Mohammed Marmaduke Pickthall,?\s*The Meaning of the Glorious Koran\s*\(1930\)[^.<]*\.', CREDIT),
    (r'Pickthall’s\s*translation', 'the Rowwad Translation Center’s translation (QuranEnc.com)'),
    (r"Pickthall's\s*translation", 'the Rowwad Translation Center translation (QuranEnc.com)'),
    (r'in Pickthall’s translation', 'in the Rowwad Translation Center translation (QuranEnc.com)'),
    (r'in Pickthall\'s translation', 'in the Rowwad Translation Center translation (QuranEnc.com)'),
    (r'credited to Pickthall \(1930, public domain\)', 'credited to the Rowwad Translation Center (QuranEnc.com)'),
    (r'Pickthall’s \(1930\), which is in the public domain', PLAIN),
    (r"Pickthall's \(1930\), which is in the public domain", PLAIN),
    (r'translation: Pickthall', 'translation: Rowwad Translation Center (QuranEnc.com)'),
    (r'translation: Mohammed Marmaduke Pickthall', 'translation: Rowwad Translation Center (QuranEnc.com)'),
    (r'the Rowwad Translation Center \(QuranEnc\.com\)’s translation', 'the Rowwad Translation Center translation (QuranEnc.com)'),
    (r'Translation of the meanings: Mohammed Marmaduke Pickthall',
     'Translation of the meanings: the Rowwad Translation Center, published by QuranEnc.com, version %s' % META['version']),
    (r'from the translation of Mohammed Marmaduke Pickthall as published on this site’s English surah pages',
     'from the Rowwad Translation Center translation published by QuranEnc.com, as shown on this site’s English surah pages'),
    (r'The English translation is Mohammed Marmaduke Pickthall\'s The Meaning of the Glorious Koran \(1930\), which is in the public domain\.[^<]*',
     'The English translation of the meanings is the Rowwad Translation Center translation, published by the Encyclopedia of the Noble Qur\'an (QuranEnc.com), version %s. It is reproduced unchanged, and its publisher, source and version are named beside every verse.' % META['version']),
]


def figures(s):
    def one(m):
        seg = m.group(0)
        href = re.search(r'/en/surah/(\d+)\.html', seg)
        num = re.search(r'ayah\s*(\d+)', seg) or re.search(r'verse\s*(\d+)', seg)
        if not (href and num):
            return seg
        key = (int(href.group(1)), int(num.group(1)))
        t = TR.get(key)
        if not t:
            return seg
        return re.sub(r'(<div class="vt"[^>]*>)[\s\S]*?(</div>)',
                      lambda mm: mm.group(1) + html.escape(t, quote=False) + mm.group(2), seg, count=1)
    return re.sub(r'<figure class="v">[\s\S]*?</figure>', one, s)


def main():
    changed = 0
    left = []
    for root, dirs, files in os.walk(EN):
        for f in sorted(files):
            if not f.endswith('.html'):
                continue
            p = os.path.join(root, f)
            t = open(p, encoding='utf-8').read()
            s = figures(t)
            for pat, rep in SUBS:
                s = re.sub(pat, rep, s)
            if s != t:
                open(p, 'w', encoding='utf-8').write(s)
                changed += 1
            if 'Pickthall' in s:
                left.append((p, len(re.findall('Pickthall', s))))
    print('pages changed:', changed)
    print('pages still naming the old rendering:', len(left))
    for p, c in left[:15]:
        print('   ', p.replace('/tmp/repo/', ''), c)
    return 0


if __name__ == '__main__':
    sys.exit(main())
