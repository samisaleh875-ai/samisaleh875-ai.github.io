#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Rebuild every English-side change in one command, from the tree as it is.

    python3 en/tools/build_en_all.py            # full rebuild
    python3 en/tools/build_en_all.py --csv F    # reuse a downloaded CSV
    python3 en/tools/build_en_all.py --check    # rebuild, then audit only

The order matters:

  1 fetch_quranenc   the translation, one JSON per surah (+ the Arabic of the
                     Uthmani text from quran-uthmani.txt, and the footnotes)
  2 build_en_quran   /en/surah/*, /en/quran/, the reader
  3 build_en_tafsir  the translation line on /en/tafsir/*
  4 fix_en_credits   verse quotations in articles, and every credit sentence
  5 fix_en_quotes    loose Qur'anic quotations -> their published translation;
                     Arabic-only developer comments dropped
  6 fix_en_arabic    the interface: nav, brand, buttons, aria, digits, the
                     dedication line; marks every Arabic block lang="ar"
  7 fix_en_labels    the labels drawn by shared scripts, adhkar titles, the
                     /en/ayah/ route, and the en-ui.js tag
  8 fix_en_lang      <html lang="en" dir="ltr"> on every English page, whatever
                     language the text inside it is
  9 audit_arabic     the proof: 0 pages with Arabic in the interface

Every stage is idempotent: running the whole file twice changes nothing.
Nothing outside /en/ is written.
"""
import os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
STAGES = ['fetch_quranenc.py', 'build_en_quran.py', 'build_en_tafsir.py',
          'fix_en_credits.py', 'fix_en_quotes.py', 'fix_en_arabic.py',
          'build_en_adhkar.py', 'build_en_ruqya.py', 'fix_en_labels.py', 'fix_en_script_text.py', 'fix_en_lang.py', 'audit_arabic.py']
GUARD = ['en/quran/index.html', 'en/surah/1.html', 'en/surah/2.html']


def run(script, args=()):
    cmd = [sys.executable, os.path.join(HERE, script)] + list(args)
    p = subprocess.run(cmd, capture_output=True, text=True)
    out = (p.stdout or '').strip().splitlines()
    err = (p.stderr or '').strip().splitlines()
    print('== %-22s %s' % (script, out[-1] if out else ''))
    if p.returncode:
        print('\n'.join(out[-8:]))
        print('\n'.join(err[-12:]))
        raise SystemExit('%s failed' % script)
    return p.returncode


def main():
    args = sys.argv[1:]
    csv = args[args.index('--csv') + 1] if '--csv' in args else None
    run('fetch_quranenc.py', ['english_rwwad'] + (['--csv', csv] if csv else []))
    for s in STAGES[1:]:
        run(s)
    # a page this build writes must never come out empty
    bad = [g for g in GUARD if os.path.getsize(os.path.join(HERE, '..', '..', g)) < 1000]
    if bad:
        raise SystemExit('page came out empty: %s' % bad)
    print('\nrebuilt. run: git add -A en && git diff --cached --binary > patch')
    return 0


if __name__ == '__main__':
    sys.exit(main())
