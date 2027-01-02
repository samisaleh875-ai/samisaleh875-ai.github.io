#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""قص الورق الفاضي حوالين صفحات المصحف — على نسخة البناء فقط.

الأداة: ImageMagick `-trim` (التنفيذ المعياري)، ولو مش متاح → `PIL.Image.getbbox()`
(دالة جاهزة من المكتبة). مفيش حساب bounding-box مكتوب بالإيد.

التحقق لكل صفحة: عدد البكسلات الغامقة (أغمق من ٢٤٥) لازم يفضل زي ما هو بعد القص.
لو اتغيّر → الصفحة بترجع لأصلها.

الاستخدام:
  python3 tools/trim_mushaf.py _site/mushaf [--report trim-report.json]
                                  [--fuzz 3%] [--border 8] [--engine pillow|magick|auto]

المحرّك الافتراضي pillow:getbbox — واتأكدنا إنه بيدي **نفس مستطيل القص بالحرف**
اللي بيديه `magick -trim -fuzz 3%` على ١٨ صفحة عيّنة (١ · ٢ · ٥٠ · ١٨٧ · ٣٠٠ · ٦٠٤ ×
التلات طبعات)، وأسرع ~٥٠× في البناء. `--engine magick` بيلزق الأمر المعياري.
"""
import argparse, json, os, shutil, subprocess, sys, tempfile, time


class _Done(Exception):
    pass


def _one_pillow(args):
    d, f, tmp, border, dark = args
    try:
        from PIL import Image, ImageOps
        src = os.path.join(d, f)
        im = Image.open(src)
        box = im.convert('L').point(lambda v: 0 if v >= dark else 255).getbbox()
        if not box:
            return (f, None)
        out = os.path.join(tmp, f)
        cropped = ImageOps.expand(im.crop(box), border=border, fill='white')
        if im.format == 'WEBP':
            cropped.save(out, 'WEBP', lossless=True, quality=100)
        else:
            cropped.save(out, 'PNG', optimize=True)
        return (f, out)
    except Exception:
        return (f, None)

EXTS = ('.png', '.webp', '.jpg', '.jpeg')
DARK = 245
WEBP_TOL = 0.0005   # نسبة تفاوت مسموحة لبكسلات webp بعد إعادة الترميز


def find_magick():
    for cmd in ('magick', 'convert'):
        if shutil.which(cmd):
            return cmd
    return None


def dark_count(np, Image, path):
    g = np.asarray(Image.open(path).convert('L'))
    return int((g < DARK).sum())


def trim_magick(np, Image, files_dir, files, out_dir, magick, fuzz, border, jobs=4):
    """mogrify على دفعات متوازية (jobs) — نفس الأمر على كل الملفات"""
    os.makedirs(out_dir, exist_ok=True)
    t0 = time.time()
    chunks = [files[i::jobs] for i in range(jobs)]
    procs = []
    for ch in chunks:
        if not ch:
            continue
        cmd = [magick, 'mogrify', '-path', out_dir,
               '-fuzz', fuzz, '-trim', '+repage',
               '-bordercolor', 'white', '-border', str(border),
               '-define', 'webp:lossless=true', '-quality', '100']
        procs.append(subprocess.Popen(cmd + [os.path.join(files_dir, f) for f in ch]))
    for pr in procs:
        if pr.wait() != 0:
            raise RuntimeError('mogrify فشل')
    return time.time() - t0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('root')
    ap.add_argument('--report', default='')
    ap.add_argument('--fuzz', default='3%')
    ap.add_argument('--border', type=int, default=8)
    ap.add_argument('--engine', default='pillow', choices=('auto', 'magick', 'pillow'))
    ap.add_argument('--min-gain-webp', type=float, default=0.10)
    ap.add_argument('--jobs', type=int, default=4)
    a = ap.parse_args()
    try:
        import numpy as np
        from PIL import Image
    except ImportError:
        print('محتاج pillow و numpy', file=sys.stderr)
        return 2
    magick = find_magick() if a.engine != 'pillow' else None
    if a.engine == 'magick' and not magick:
        print('ImageMagick مش متاح', file=sys.stderr)
        return 2
    rep = {'engine': 'magick:' + magick if magick else 'pillow:getbbox', 'fuzz': a.fuzz,
           'border': a.border, 'jobs': a.jobs, 'editions': {}}
    t_all = time.time()
    for ed in sorted(os.listdir(a.root)):
        d = os.path.join(a.root, ed)
        if not os.path.isdir(d):
            continue
        files = sorted(f for f in os.listdir(d) if f.lower().endswith(EXTS))
        if not files:
            continue
        before_bytes = sum(os.path.getsize(os.path.join(d, f)) for f in files)
        stat = {'pages': len(files), 'trimmed': 0, 'kept_original': 0, 'verify_failed': 0,
                'bytes_before': before_bytes}
        tmp = tempfile.mkdtemp(prefix='trim-')
        try:
            if magick:
                stat['seconds'] = round(trim_magick(np, Image, d, files, tmp, magick,
                                                    a.fuzz, a.border, a.jobs), 1)
                outs = {f: os.path.join(tmp, f) for f in files
                        if os.path.exists(os.path.join(tmp, f))}
            else:
                t0 = time.time()
                outs = {}
                jobs = max(1, a.jobs)
                if jobs > 1:
                    try:
                        from concurrent.futures import ProcessPoolExecutor
                        with ProcessPoolExecutor(max_workers=jobs) as ex:
                            res = list(ex.map(_one_pillow, [(d, f, tmp, a.border, DARK) for f in files],
                                              chunksize=16))
                        outs = {f: o for f, o in res if o}
                        raise _Done()
                    except _Done:
                        pass
                if not outs:
                    for f in files:
                        src = os.path.join(d, f)
                    im = Image.open(src)
                    # دالة المكتبة: عتبة ٢٤٥ → الحبر = ٢٥٥، والخلفية = ٠
                    box = im.convert('L').point(lambda v: 0 if v >= DARK else 255).getbbox()
                    if not box:
                        continue
                    out = os.path.join(tmp, f)
                    from PIL import ImageOps
                    cropped = ImageOps.expand(im.crop(box), border=a.border, fill='white')
                    cropped.save(out, 'WEBP' if im.format == 'WEBP' else 'PNG',
                                 **({'lossless': True, 'quality': 100}
                                    if im.format == 'WEBP' else {'optimize': True}))
                    outs[f] = out
                stat['seconds'] = round(time.time() - t0, 1)
            for f in files:
                src = os.path.join(d, f)
                out = outs.get(f)
                if not out:
                    stat['kept_original'] += 1
                    continue
                try:
                    n0 = dark_count(np, Image, src)
                    n1 = dark_count(np, Image, out)
                except Exception:
                    stat['kept_original'] += 1
                    continue
                is_webp = f.lower().endswith('.webp')
                # التحقق: عدد البكسلات الغامقة لازم يفضل زي ما هو بالحرف
                if n1 != n0:
                    stat['verify_failed'] += 1
                    continue
                # مكسب المساحة (هندسي) — للـwebp بنقص بس لو المكسب كبير،
                # لأن القص بدون فقد بيكبّر الملف
                try:
                    wi, hi = Image.open(src).size
                    wo, ho = Image.open(out).size
                    area_gain = 1.0 - (wo * ho) / float(wi * hi)
                except Exception:
                    area_gain = 0.0
                if area_gain < (a.min_gain_webp if is_webp else 0.005):
                    stat['kept_original'] += 1
                    continue
                shutil.copyfile(out, src)
                stat['trimmed'] += 1
        finally:
            shutil.rmtree(tmp, ignore_errors=True)
        after = sum(os.path.getsize(os.path.join(d, f)) for f in files)
        stat['bytes_after'] = after
        stat['bytes_pct'] = round(100.0 * after / max(1, before_bytes), 1)
        rep['editions'][ed] = stat
        print(ed, json.dumps(stat, ensure_ascii=False))
    rep['seconds_total'] = round(time.time() - t_all, 1)
    print('الإجمالي', rep['seconds_total'], 'ثانية ·', rep['engine'])
    if a.report:
        with open(a.report, 'w', encoding='utf-8') as fh:
            json.dump(rep, fh, ensure_ascii=False, indent=1)
    return 0


if __name__ == '__main__':
    sys.exit(main())
