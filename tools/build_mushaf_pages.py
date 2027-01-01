#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
يبني صور صفحات مصحف المدينة (رواية حفص) للموقع.

المصدر: github.com/quran-ws/quran-svg — mushafs/hafs/kfqc-1441/svg/NNN.svg
        (إصدار مجمع الملك فهد لطباعة المصحف الشريف، ١٤٤١هـ)
الترخيص: qurancomplex.gov.sa/mushaf-printing — «حقوق الاستخدام»: استخدام مجاني في
        مواقع الإنترنت والبرامج الحاسوبية، داخل المملكة وخارجها. التفاصيل في mushaf/NOTICE.md.

التحويل: WebP بعرض ١٠٠٠ بكسل وجودة ٨٠ (متوسط ~١٠٠ كيلوبايت للصفحة).
الرسم ما بيتعدّلش: نفس الصفحة المطبوعة، نفس الوقف، نفس ترتيب الكلمات.

التشغيل:
  python3 tools/build_mushaf_pages.py            # كل الصفحات
  python3 tools/build_mushaf_pages.py --from 1 --to 200
"""
import argparse, json, os, subprocess, sys, tempfile, urllib.request

RAW = 'https://raw.githubusercontent.com/quran-ws/quran-svg/main/mushafs/hafs/kfqc-1441/svg/%03d.svg'
# مجلد الصفحات بقى على فرع assets (بيتخدّم من الـCDN).
# JN_ASSETS_DIR = مسار الـworktree بتاع الفرع على الجهاز.
OUT = os.path.join(os.environ.get('JN_ASSETS_DIR') or
                   os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), '..', 'jannat-assets'),
                   'mushaf', 'hafs')


def one(n):
    dst = os.path.join(OUT, '%03d.webp' % n)
    if os.path.exists(dst) and os.path.getsize(dst) > 5000:
        return 'skip'
    with urllib.request.urlopen(RAW % n, timeout=60) as r:
        svg = r.read()
    fd, tmp = tempfile.mkstemp(suffix='.svg')
    os.close(fd)
    try:
        with open(tmp, 'wb') as f:
            f.write(svg)
        subprocess.run(['magick', tmp, '-resize', '1000x', '-quality', '80', dst], check=True)
    finally:
        os.unlink(tmp)
    return os.path.getsize(dst)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--from', dest='a', type=int, default=1)
    ap.add_argument('--to', dest='b', type=int, default=604)
    args = ap.parse_args()
    os.makedirs(OUT, exist_ok=True)
    total = 0
    for n in range(args.a, args.b + 1):
        sz = one(n)
        if sz != 'skip':
            total += sz
            if n % 25 == 0:
                print('صفحة', n, '—', round(total / 1048576, 1), 'MB', flush=True)
    print('تم. الحجم الكلي المضاف:', round(total / 1048576, 1), 'MB')


if __name__ == '__main__':
    sys.exit(main())
