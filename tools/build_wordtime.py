#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
يبني بيانات توقيت الكلمات لكل آية من صفحات /quran/، لقارئ واحد أو أكثر.

المصدر: توقيتات كلمة بكلمة من
  github.com/muslimappuz/quran-word-timings  (CC BY 4.0)
وتلاواته هي نفس ملفات everyayah.com اللي مشغّل السور بيستخدمها.

الفكرة: المصدر بيرقّم الكلمات على نص تنزيل المبسّط، وصفحاتنا بالرسم العثماني،
فبنحاذي كلمات الآية عندنا بكلمات المصدر حرفًا بحرف (SequenceMatcher على نص
مُنزَّع التشكيل) وبنطلع لكل كلمة عندنا ميعادها. النص نفسه ما بيلمسش خالص.

الخرج: data/wordtime/<reciter>/<surah>.json
  {"r": "...", "s": 2, "v": 1, "a": {"1": [[word, start_ms, end_ms], ...]}}

التشغيل:
  python3 tools/build_wordtime.py --reciters Husary_128kbps Minshawy_Murattal_128kbps
  python3 tools/build_wordtime.py --all   # كل الـ١٦
  python3 tools/build_wordtime.py          # الأربعة الافتراضيين
"""
import argparse
import difflib
import gzip
import json
import os
import re
import sys
import tempfile
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = 'https://raw.githubusercontent.com/muslimappuz/quran-word-timings/main/'
CACHE = os.path.join(tempfile.gettempdir(), 'wordtime-cache')

# علامات الوقف المستقلة: مش كلمات، وبتتشال من الترقيم على الجانبين
PAUSE = set('ۣۛۚۖۗۘۙ۠ۢۤۥۦ۪ۭۧۨ۫۬۞۩ٰ۟')
DROP = re.compile(r'[\u064B-\u0652\u0640\u06D6-\u06ED\u0653-\u0655]')


def norm(s):
    s = s.replace('\u0670', 'ا')
    s = DROP.sub('', s)
    for a, b in (('ٱ', 'ا'), ('أ', 'ا'), ('إ', 'ا'), ('آ', 'ا'), ('ى', 'ي'),
                 ('ة', 'ه'), ('ؤ', 'و'), ('ئ', 'ي')):
        s = s.replace(a, b)
    return s


def is_pause(tok):
    return all(c in PAUSE for c in tok)


def ayah_tokens(html, n):
    m = re.search(r'<p class="a" id="a%d">(.*?)</p>' % n, html, re.S)
    if not m:
        return None
    body = re.sub(r'<b>.*?</b>', '', m.group(1))
    return [t for t in body.split() if not is_pause(t)]


def spans(words):
    out, pos = [], 0
    for w in words:
        out.append((pos, pos + len(w)))
        pos += len(w) + 1
    return out


def map_tokens(a_words, b_words):
    """لكل كلمة عندنا: مدى كلمات المصدر [j0, j1) أو None."""
    a = [norm(x) for x in a_words]
    b = [norm(x) for x in b_words]
    so, sb = spans(a), spans(b)
    sm = difflib.SequenceMatcher(None, ' '.join(a), ' '.join(b), autojunk=False)
    cmap = {}
    for blk in sm.get_matching_blocks():
        for k in range(blk.size):
            cmap[blk.a + k] = blk.b + k
    out = []
    for (s0, e0) in so:
        js = [cmap[c] for c in range(s0, e0) if c in cmap]
        if not js:
            out.append(None)
            continue
        j0, j1 = min(js), max(js)
        idx = [i for i, (s1, e1) in enumerate(sb) if not (e1 <= j0 or s1 > j1)]
        out.append((idx[0], idx[-1] + 1) if idx else None)
    return out


def fetch(name, binary=True):
    os.makedirs(CACHE, exist_ok=True)
    path = os.path.join(CACHE, os.path.basename(name))
    if not os.path.exists(path):
        with urllib.request.urlopen(RAW + name, timeout=120) as r:
            data = r.read()
        with open(path, 'wb') as f:
            f.write(data)
    return open(path, 'rb').read()


def load_text():
    return json.loads(fetch('text/quran-simple-tanzil.json').decode('utf-8'))


def build_reciter(rec, text, surahs, verbose=True):
    raw = gzip.decompress(fetch('data/%s.json.gz' % rec))
    timings = json.loads(raw)
    out_dir = os.path.join(ROOT, 'data', 'wordtime', rec)
    os.makedirs(out_dir, exist_ok=True)
    total_words = 0
    total_events = 0
    gaps = 0
    for s in surahs:
        html = open(os.path.join(ROOT, 'quran', '%d.html' % s), encoding='utf-8').read()
        ayahs = {}
        for n in range(1, 400):
            A = ayah_tokens(html, n)
            if A is None:
                continue
            seg = timings.get('%d:%d' % (s, n))
            if not seg:
                continue
            B = [x for x in text[s - 1][n - 1].split() if not is_pause(x)]
            mp = map_tokens(A, B)
            events = []
            for i, rng in enumerate(mp):
                if rng is None:
                    gaps += 1
                    continue
                j0, j1 = rng
                for k in range(0, len(seg), 4):
                    w0, w1, st, en = seg[k:k + 4]
                    if w0 < j1 and w1 > j0:
                        events.append([i, st, en])
            if events:
                events.sort(key=lambda e: (e[1], e[0]))
                ayahs[str(n)] = events
                total_words += len(A)
                total_events += len(events)
        payload = {'r': rec, 's': s, 'v': 1, 'a': ayahs}
        with open(os.path.join(out_dir, '%d.json' % s), 'w', encoding='utf-8') as f:
            json.dump(payload, f, ensure_ascii=False, separators=(',', ':'))
    if verbose:
        print('%-45s surahs=%d words=%d events=%d gaps=%d' % (rec, len(surahs), total_words, total_events, gaps))
    return total_words, total_events, gaps


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--reciters', nargs='*', default=[])
    ap.add_argument('--all', action='store_true')
    ap.add_argument('--surahs', nargs='*', type=int, default=None)
    args = ap.parse_args()

    ours = ['Minshawy_Murattal_128kbps', 'Minshawy_Mujawwad_192kbps',
            'Abdul_Basit_Murattal_192kbps', 'Abdul_Basit_Mujawwad_128kbps',
            'Husary_128kbps', 'Husary_128kbps_Mujawwad', 'MaherAlMuaiqly128kbps',
            'Abdurrahmaan_As-Sudais_192kbps', 'Abu_Bakr_Ash-Shaatree_128kbps',
            'Muhammad_Ayyoub_128kbps', 'Hudhaify_128kbps',
            'Ahmed_ibn_Ali_al-Ajamy_128kbps_ketaballah.net',
            'Muhammad_Jibreel_128kbps', 'Mohammad_al_Tablaway_128kbps',
            'Abdullah_Basfar_192kbps', 'Ghamadi_40kbps']
    recs = ours if args.all else (args.reciters or ours[:4])
    surahs = args.surahs or list(range(1, 115))
    text = load_text()
    for rec in recs:
        build_reciter(rec, text, surahs)


if __name__ == '__main__':
    sys.exit(main())
