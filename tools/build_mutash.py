#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""يستخرج المتشابهات اللفظية من نص المصحف نفسه: مجموعات آيات تشترك في كلمات متتابعة.

الطريقة: تُطبَّع كل آية (تُسقَط الحركات وعلامات الوقف وتوحَّد الألف والياء والتاء المربوطة)،
ثم تُقطَّع مقاطع من N كلمات، ويُبنى فهرس مقلوب. كل مقطع يظهر في آيتين إلى ست آيات
يجمع الآيات في مجموعة واحدة. النص المعروض يبقى كما هو في qtext بلا أي تغيير.

المصادر: qtext/s1.txt … qtext/s114.txt (نص المصحف المستخدم في القارئ نفسه).
التشغيل: python3 tools/build_mutash.py [--n 7] [--json-only]
"""
import argparse
import collections
import glob
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MAX_DF = 6          # مقطع في أكثر من ست آيات يصير شائعًا فلا يدل على تشابه
MAX_GROUP = 6       # أوسع مجموعة مقبولة


def norm(s):
    s = re.sub(r'[\u064B-\u0652\u0670\u06D6-\u06ED\u0640\u06DF-\u06E8]', '', s)
    s = re.sub(r'[ٱأإآ]', 'ا', s).replace('ى', 'ي').replace('ة', 'ه')
    s = re.sub(r'[^\u0621-\u064A0-9 ]', '', s)
    return re.sub(r'\s+', ' ', s).strip()


def load():
    ayahs = []
    files = glob.glob(os.path.join(ROOT, 'qtext', 's*.txt'))
    files.sort(key=lambda f: int(re.search(r's(\d+)\.txt$', f).group(1)))
    for f in files:
        s = int(re.search(r's(\d+)\.txt$', f).group(1))
        for line in open(f, encoding='utf-8'):
            p = line.rstrip('\n').split('|')
            if len(p) >= 3 and p[2].strip():
                ayahs.append((s, int(p[1]), p[2].strip()))
    return ayahs


def build(ayahs, n):
    idx = collections.defaultdict(list)
    for g, (_s, _a, t) in enumerate(ayahs):
        w = norm(t).split()
        for i in range(len(w) - n + 1):
            idx[' '.join(w[i:i + n])].append(g)
    groups, seen = [], {}
    for phrase, gs in idx.items():
        if not (2 <= len(gs) <= MAX_DF):
            continue
        key = tuple(sorted(set(gs)))
        if len(key) > MAX_GROUP:
            continue
        # مجموعة الآيات نفسها قد تتكرر تحت مقاطع مختلفة: نحتفظ بالأطول مقطعًا
        if key in seen:
            if len(phrase) > len(seen[key][0]):
                seen[key] = (phrase, gs)
            continue
        seen[key] = (phrase, gs)
    for key, (phrase, gs) in seen.items():
        groups.append({'ayahs': [list(ayahs[g][:2]) for g in key], 'words': n})
    groups.sort(key=lambda x: (x['ayahs'][0][0], x['ayahs'][0][1]))
    return groups


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--n', type=int, default=7)
    ap.add_argument('--json-only', action='store_true')
    a = ap.parse_args()
    ayahs = load()
    assert len(ayahs) == 6236, 'عدد الآيات %d' % len(ayahs)
    groups = build(ayahs, a.n)
    out = {'n': a.n, 'method': 'كلمات متتابعة مشتركة في النص المطبَّع', 'groups': groups}
    p = os.path.join(ROOT, 'data', 'mutash.json')
    os.makedirs(os.path.dirname(p), exist_ok=True)
    json.dump(out, open(p, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    size = os.path.getsize(p)
    counts = collections.Counter(len(g['ayahs']) for g in groups)
    print('مجموعات: %d · الحجم: %.0f كيلوبايت · توزيع الأحجام: %s' % (len(groups), size / 1024, dict(sorted(counts.items()))))
    for g in groups[:3]:
        print('  ', g['ayahs'])


if __name__ == '__main__':
    main()
