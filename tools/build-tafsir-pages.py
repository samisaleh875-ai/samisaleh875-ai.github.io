#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""يعيد بناء صفحات /tafsir/<سورة>.html لتشمل ستة تفاسير.

- الميسر والسعدي يفضلوا مكتوبين في الصفحة زي ما هم (مفيش لمس لنصهم).
- الأربعة الجديدة (ابن كثير · الطبري · القرطبي · الجلالين) بيتحطّوا صناديق
  فاضية data-lazy، والجافاسكربت بيحمّلهم من /tafsir-data/v2-grouped/ عند الاختيار.
- النص القرآني (p.ay) ما بيتلمسش خالص.

    python3 tools/build-tafsir-pages.py .
"""
import json, os, re, sys

NEW = [('ibnkathir', 'تفسير ابن كثير'), ('tabari', 'تفسير الطبري'),
       ('qurtubi', 'تفسير القرطبي'), ('jalalayn', 'تفسير الجلالين')]
ALL_NAMES = 'الميسر · السعدي · ابن كثير · الطبري · القرطبي · الجلالين'


def src_cards(manifest):
    out = ['<details class="card" id="srccard"><summary>بطاقات المصادر والحقوق</summary>']
    for e in manifest['editions']:
        badge = 'موثّق' if e.get('rights_status') == 'documented' else 'ملك عام'
        cov = e.get('coverage') or {}
        out.append('<section class="edsrc">')
        out.append(f'  <h3>{e["name"]}</h3>')
        out.append('  <dl class="meta">')
        out.append(f'    <dt>الكتاب</dt><dd>{e.get("book","")}</dd>')
        out.append(f'    <dt>المؤلف / الجهة</dt><dd>{e.get("author","")}</dd>')
        out.append(f'    <dt>الطبعة</dt><dd>{e.get("publisher","") or e.get("edition","")}</dd>')
        out.append(f'    <dt>المصدر الرقمي</dt><dd>{e.get("provider","")}</dd>')
        if e.get('provider_url'):
            host = re.sub(r'^https?://([^/]+).*$', r'\1', e['provider_url'])
            out.append(f'    <dt>رابط المصدر</dt><dd style="overflow-wrap:anywhere"><a href="{e["provider_url"]}" rel="noopener">{host}</a></dd>')
        out.append(f'    <dt>تاريخ النشر على الموقع</dt><dd>{e.get("retrieved","")}</dd>')
        out.append(f'    <dt>التغطية</dt><dd>{cov.get("suras",114)} سورة — {cov.get("ayat","")} آية</dd>')
        out.append(f'    <dt>حالة الحقوق</dt><dd><span class="badge">{badge}</span> — {e.get("rights_line","")}</dd>')
        out.append('  </dl>')
        out.append('</section>')
    out.append('</details>')
    return '\n'.join(out)


def main():
    root = sys.argv[1] if len(sys.argv) > 1 else '.'
    man = json.load(open(os.path.join(root, 'tools/tafsir-manifest.json'), encoding='utf-8'))
    cards = src_cards(man)
    pages = sorted(f for f in os.listdir(os.path.join(root, 'tafsir')) if re.fullmatch(r'\d+\.html', f))
    done = 0
    for f in pages:
        p = os.path.join(root, 'tafsir', f)
        h = open(p, encoding='utf-8').read()
        orig = h
        # ١) العنوان والوصف
        h = h.replace('— الميسر والسعدي آية بآية', '— ستة تفاسير آية بآية')
        h = re.sub(r'وتحته تفسير الميسر وتفسير السعدي، كل نص منسوبًا إلى طبعته ومصدره\.',
                   'وتحته ستة تفاسير موثّقة: الميسر والسعدي وابن كثير والطبري والقرطبي والجلالين، كل نص منسوبًا إلى طبعته ومصدره.', h)
        # ٢) سطر المعلومات
        h = re.sub(r'<p class="meta">([^<]*?)· تفسيران موثّقان: الميسر والسعدي</p>',
                   lambda m: f'<p class="meta">{m.group(1)}· ستة تفاسير موثّقة: {ALL_NAMES}</p>', h)
        # ٣) شريط الأدوات
        old_tb = re.search(r'<div class="toolbar">.*?</div>', h, re.S)
        if old_tb:
            tb = ('<div class="toolbar">\n'
                  '  <label for="fq" style="margin:0">بحث في السورة</label>\n'
                  '  <input id="fq" type="search" placeholder="اكتب كلمة من التفسير" autocomplete="off">\n'
                  '  <button type="button" data-ed="all" aria-pressed="true">الميسر والسعدي</button>\n'
                  '  <button type="button" data-ed="muyassar" aria-pressed="false">الميسر</button>\n'
                  '  <button type="button" data-ed="saadi" aria-pressed="false">السعدي</button>\n'
                  '  <button type="button" data-ed="ibnkathir" aria-pressed="false">ابن كثير</button>\n'
                  '  <button type="button" data-ed="tabari" aria-pressed="false">الطبري</button>\n'
                  '  <button type="button" data-ed="qurtubi" aria-pressed="false">القرطبي</button>\n'
                  '  <button type="button" data-ed="jalalayn" aria-pressed="false">الجلالين</button>\n'
                  '  <button type="button" id="fminus" aria-label="تصغير الخط">أ−</button>\n'
                  '  <button type="button" id="fplus" aria-label="تكبير الخط">أ+</button>\n'
                  '  <a class="btn" href="/tafsir/compare#s=' + f[:-5] + '">المقارنة</a>\n'
                  '</div>')
            h = h[:old_tb.start()] + tb + h[old_tb.end():]
        # ٤) بطاقات المصادر
        h = re.sub(r'<details class="card" id="srccard">.*?</details>', cards, h, flags=re.S)
        # ٥) صناديق التفاسير الجديدة (بعد شيل أي نسخة قديمة)
        h = re.sub(r'<div class="tfbox" data-ed="(?:%s)" data-lazy="1".*?</div>\n?' % '|'.join(k for k, _ in NEW), '', h, flags=re.S)
        starts = [m.start() for m in re.finditer(r'<div class="t" id="a\d+">', h)]
        main_end = h.find('</main>')
        bounds = starts[1:] + [main_end]
        inserts = []
        for st, en in zip(starts, bounds):
            n = re.match(r'<div class="t" id="a(\d+)">', h[st:]).group(1)
            close = h.rfind('</div>', st, en)
            box = ''.join(
                f'<div class="tfbox" data-ed="{k}" data-lazy="1" hidden><p class="ed">{name}</p>'
                f'<p class="tf"></p><p class="src">{name} · '
                f'<a href="/tafsir/sources#{k}">المصدر والحقوق</a>'
                f'<a class="lnk" href="#a{n}" data-ayah="{n}">رابط الآية</a></p></div>'
                for k, name in NEW)
            inserts.append((close, box))
        for pos, box in sorted(inserts, reverse=True):
            h = h[:pos] + box + h[pos:]
        if h != orig:
            open(p, 'w', encoding='utf-8').write(h)
            done += 1
    print('صفحات محدَّثة:', done)
    return 0


if __name__ == '__main__':
    sys.exit(main())
