#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""تحضير بيانات التفاسير وقت البناء.

- يفكّ ضغط ملفات tafsir-data/v2-grouped/<ed>/NNN.json.gz إلى _site.
- يولّد فهارس البحث tafsir-data/v2/search/<ed>-<1..6>.json.
- بوابة: أي فشل في الفك أو عدد الملفات ≠ ١١٤ لكل تفسير يوقف البناء (exit 1).

    python3 tools/tafsir_prepare.py _site            # فكّ الضغط + الفهرس (بدون فهارس بحث)
    python3 tools/tafsir_prepare.py _site --search   # + فهارس البحث (مش مستخدمة حاليًا)

فهارس البحث متولّدة عند الطلب بس: مفيش واجهة بحث في الموقع بتقراها دلوقتي.
"""
import json, os, re, sys, gzip

EDITIONS = ['ibnkathir', 'tabari', 'qurtubi', 'jalalayn']
NAMES = {'ibnkathir': 'تفسير ابن كثير', 'tabari': 'تفسير الطبري',
         'qurtubi': 'تفسير القرطبي', 'jalalayn': 'تفسير الجلالين'}
SURAS = 114
CHUNK_SURAS = 19


def norm(s):
    s = re.sub(r'[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]', '', s)
    for a, b in [('إ', 'ا'), ('أ', 'ا'), ('آ', 'ا'), ('ٱ', 'ا'), ('ى', 'ي'),
                 ('ة', 'ه'), ('ؤ', 'و'), ('ئ', 'ي')]:
        s = s.replace(a, b)
    s = re.sub(r'[^\u0621-\u064a0-9 ]', ' ', s)
    return re.sub(r'\s+', ' ', s).strip()


def fail(msg):
    print('::error::' + msg, flush=True)
    print(msg, file=sys.stderr, flush=True)
    sys.exit(1)


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    want_search = '--search' in sys.argv
    root = args[0] if args else '_site'
    src_base = os.path.join(root, 'tafsir-data', 'v2-grouped')
    out_base = os.path.join(root, 'tafsir-data', 'v2-grouped')
    search_dir = os.path.join(root, 'tafsir-data', 'v2', 'search')
    os.makedirs(search_dir, exist_ok=True)
    total_files = 0
    for ed in EDITIONS:
        src = os.path.join(src_base, ed)
        if not os.path.isdir(src):
            fail(f'مجلد التفسير مش موجود: {src}')
        gz = sorted(f for f in os.listdir(src) if f.endswith('.json.gz'))
        if len(gz) != SURAS:
            fail(f'{ed}: عدد الملفات المضغوطة {len(gz)} مش {SURAS}')
        flat = {}
        for f in gz:
            p = os.path.join(src, f)
            try:
                with gzip.open(p, 'rt', encoding='utf-8') as fh:
                    data = json.load(fh)
            except Exception as e:
                fail(f'{ed}/{f}: فك الضغط أو قراءة JSON فشلت ({e})')
            ayat = data.get('ayat') or {}
            if not ayat:
                fail(f'{ed}/{f}: مفيش آيات')
            if data.get('sura') != int(f[:3]):
                fail(f'{ed}/{f}: رقم السورة مش مطابق لاسم الملف')
            out = os.path.join(out_base, ed, f[:-3])
            with open(out, 'w', encoding='utf-8') as fh:
                json.dump(data, fh, ensure_ascii=False, separators=(',', ':'))
            flat.update(ayat)
            total_files += 1
        if len(flat) < 6000:
            fail(f'{ed}: مجموع الآيات {len(flat)} أقل من المتوقع')
        # فهارس البحث (اختيارية — --search)
        for part in (range(1, SURAS // CHUNK_SURAS + 1) if want_search else []):
            lo, hi = (part - 1) * CHUNK_SURAS + 1, part * CHUNK_SURAS
            blk = {}
            for k, v in flat.items():
                while isinstance(v, str):
                    v = flat[v]
                s = int(k.split(':')[0])
                if lo <= s <= hi:
                    blk[k] = norm(v['text'])
            obj = {'ed': ed, 'name': NAMES[ed], 'part': part, 'from': lo, 'to': hi, 'ayat': blk}
            with open(os.path.join(search_dir, f'{ed}-{part}.json'), 'w', encoding='utf-8') as fh:
                json.dump(obj, fh, ensure_ascii=False, separators=(',', ':'))
        print(f'{ed}: {len(gz)} ملف · {len(flat)} آية' + (' · فهارس البحث ٦ أجزاء' if want_search else ''), flush=True)
    # الفهرس المعتمد (٦ تفاسير) — بيتكتب بعد فك الضغط عشان مايتلغبطش بأرشيف الأصول
    man_src = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'tools', 'tafsir-manifest.json')
    man_dst = os.path.join(root, 'tafsir-data', 'v2', 'manifest.json')
    if os.path.exists(man_src):
        os.makedirs(os.path.dirname(man_dst), exist_ok=True)
        with open(man_src, encoding='utf-8') as fh:
            man = json.load(fh)
        ids = [e['id'] for e in man.get('editions', [])]
        if len(ids) != 6:
            fail(f'الفهرس فيه {len(ids)} تفسير مش ٦')
        with open(man_dst, 'w', encoding='utf-8') as fh:
            json.dump(man, fh, ensure_ascii=False, indent=1)
        print('الفهرس:', ', '.join(ids), flush=True)
    else:
        fail('tools/tafsir-manifest.json مش موجود')
    print(f'تم: {total_files} ملف تفسير', flush=True)
    return 0


if __name__ == '__main__':
    sys.exit(main())
