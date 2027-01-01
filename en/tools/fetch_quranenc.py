#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Fetch a QuranEnc.com translation and write one JSON file per surah.

Source : https://quranenc.com  (Encyclopedia of the Noble Qur'an)
Terms  : https://quranenc.com/en/home  -> "Terms and Policies"
         No modification, addition or deletion of the content; name the
         publisher and QuranEnc.com; state the version number; report notes;
         keep up to date; no inappropriate advertisements.

Usage:
  python3 fetch_quranenc.py english_rwwad
  python3 fetch_quranenc.py english_rwwad --csv /tmp/english_rwwad.csv
  python3 fetch_quranenc.py --list

Output: en/quran/data/<surah>.json
  {"surah":1,"name":"Al-Fatihah","place":"Meccan",
   "translation":{"key":"...","title":"...","version":"...","source":"...","terms":"..."},
   "verses":[[1,"<uthmani Arabic>","In the name of Allah, ..."], ...]}

The Arabic of each verse comes from the Uthmani text in the repository
(quran-uthmani.txt, Tanzil project, CC BY 3.0). It is stored beside the
translation so a page can show the verse and its meaning together, and so the
reader needs one file per surah.

Nothing but the translation text is stored: the Arabic mushaf lives in the
Arabic tree and is not copied here.
"""
import csv, io, json, os, re, sys, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
EN_ROOT = os.path.dirname(HERE)
OUT = os.path.join(EN_ROOT, 'quran', 'data')
META = os.path.join(EN_ROOT, 'data', 'quranenc.json')
LIST_API = 'https://quranenc.com/api/v1/translations/list'
TERMS = ('Contents of the translations can be downloaded and re-published under the '
         'terms of QuranEnc.com: no modification, addition or deletion of the content; '
         'clear reference to the publisher and to QuranEnc.com; the version number is '
         'stated when re-publishing; notes are reported to the source; the copy is '
         'updated to the latest version; no inappropriate advertisements beside the text.')

def get(url, timeout=60):
    req = urllib.request.Request(url, headers={'User-Agent': 'jannat-alquran/1.0'})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()

def translations():
    return json.loads(get(LIST_API).decode('utf-8'))['translations']

def load_arabic():
    out = {}
    for line in open(os.path.join(os.path.dirname(EN_ROOT), 'quran-uthmani.txt'), encoding='utf-8'):
        line = line.strip()
        if line and '|' in line:
            s, a, text = line.split('|', 2)
            out[(int(s), int(a))] = text
    return out


def parse_csv(text):
    lines = text.splitlines()
    start = next(i for i, l in enumerate(lines) if l.startswith('id,sura,aya'))
    return list(csv.DictReader(io.StringIO('\n'.join(lines[start:]))))

def main(argv):
    if '--list' in argv:
        for t in translations():
            print('%-22s %-3s %-55s v%s' % (t['key'], t['language_iso_code'], t['title'], t['version']))
        return 0
    key = argv[0] if argv else 'english_rwwad'
    meta = {t['key']: t for t in translations()}.get(key)
    if not meta:
        print('unknown translation key:', key); return 2
    if '--csv' in argv:
        text = open(argv[argv.index('--csv') + 1], encoding='utf-8-sig').read()
    else:
        text = get(meta['csv_url']).decode('utf-8-sig')
    rows = parse_csv(text)
    names = json.load(open(os.path.join(HERE, 'surahs.en.json')))['names']
    arabic = load_arabic()
    places = {}
    for s in range(1, 115):
        old = os.path.join(OUT, '%d.json' % s)
        if os.path.exists(old):
            try:
                places[str(s)] = json.load(open(old, encoding='utf-8')).get('place', '')
            except Exception:
                pass
    by_sura = {}
    for r in rows:
        by_sura.setdefault(int(r['sura']), []).append((int(r['aya']), r['translation'].strip(), (r.get('footnotes') or '').strip()))
    os.makedirs(OUT, exist_ok=True)
    total = 0
    for s in range(1, 115):
        verses = sorted(by_sura.get(s, []))
        if not verses:
            print('missing surah', s); return 3
        doc = {
            'surah': s,
            'name': names[s - 1],
            'place': places.get(str(s), ''),
            'translation': {
                'key': key,
                'title': meta['title'],
                'translator': meta['description'],
                'version': meta['version'],
                'last_update': meta['last_update'],
                'source': 'https://quranenc.com/en/browse/%s' % key,
                'terms': TERMS,
            },
            'verses': [[n, arabic.get((s, n), ''), t] for n, t, _f in verses],
            'footnotes': {str(n): f for n, _t, f in verses if f},
        }
        open(os.path.join(OUT, '%d.json' % s), 'w', encoding='utf-8').write(
            json.dumps(doc, ensure_ascii=False, separators=(',', ':')))
        total += len(verses)
    os.makedirs(os.path.dirname(META), exist_ok=True)
    json.dump({'key': key, 'title': meta['title'], 'translator': meta['description'],
               'version': meta['version'], 'last_update': meta['last_update'],
               'source': 'https://quranenc.com/en/browse/%s' % key,
               'csv_url': meta['csv_url'], 'terms_url': 'https://quranenc.com/en/home',
               'terms': TERMS, 'verses': total, 'surahs': 114},
              open(META, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('wrote 114 surah files, %d verses, %s v%s' % (total, key, meta['version']))
    return 0

if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
