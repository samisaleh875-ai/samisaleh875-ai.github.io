#!/usr/bin/env python3
"""يوحّد بطاقة الحديث ويضع الحكم واسم المحدّث في كل كتب الحديث.

المصدر: hadith/data/grades.json.gz — أحكام منقولة بنصّها من بيانات
fawazahmed0/hadith-api (The Unlicense). لا يُخترع حكم: كل حديث لا يوجد له حكم
في المصدر يظهر «غير متوفر»، والصحيحان ليس فيهما أحكام في المصدر أصلاً فيظهر
سطر على مستوى الكتاب يوضّح ذلك.

كذلك: يضيف خانة البحث في الصفحات التي لا تحتويها، ويصلح الحرف اللاتيني الشارد
داخل متن حديث.

Usage:
  apply_hadith_grades.py --site .          # يطبّق على صفحات الموقع
  apply_hadith_grades.py --site . --check  # يفحص فقط، يخرج 1 لو فيه خلل
"""
import argparse
import gzip
import html
import json
import os
import re
import sys

ARD = '٠١٢٣٤٥٦٧٨٩'
COLLS = ['bukhari', 'muslim', 'nawawi', 'qudsi', 'abudawud', 'tirmidhi', 'nasai', 'ibnmajah', 'malik']
COLL_AR = {'bukhari': 'صحيح البخاري', 'muslim': 'صحيح مسلم', 'nawawi': 'الأربعون النووية',
           'qudsi': 'الأحاديث القدسية', 'abudawud': 'سنن أبي داود', 'tirmidhi': 'جامع الترمذي',
           'nasai': 'سنن النسائي', 'ibnmajah': 'سنن ابن ماجه', 'malik': 'موطأ مالك'}
# أرقام هذه الكتب مطابقة لترقيم sunnah.com، فتُضاف صفحة التحقق
SUNNAH_SLUG = {'abudawud': 'abudawud', 'tirmidhi': 'tirmidhi', 'nasai': 'nasai',
               'ibnmajah': 'ibnmajah', 'malik': 'malik'}

CARD = re.compile(r'<article class="hx-card" id="h(\d+)" data-coll="([a-z]+)"(.*?)</article>', re.S)
DL = re.compile(r'<dl class="hx-meta">.*?</dl>', re.S)
MATN = re.compile(r'(<div class="hx-matn">)(.*?)(</div>)', re.S)
ROW = re.compile(r'<div><dt>(المصدر|الرقم|الحكم|مرجع التحقق)</dt><dd[^>]*>(.*?)</dd></div>', re.S)
META = re.compile(r'(<p class="meta">.*?</p>)', re.S)
QSTAT = re.compile(r'(<p id="qstat" class="hx-hint"></p>)')
LATIN = re.compile(r'[A-Za-z]')

NOTE_SAHIH = ('الحكم: لا توجد أحكام منقولة في المصدر لهذا الكتاب. الكتاب مشروط بالصحة عند مؤلفه، '
              'وده وصف للكتاب كله مش حكم على حديث بعينه.')
NOTE_NO_DATA = 'الحكم: لا توجد أحكام منقولة في المصدر لهذا الكتاب.'
NOTE_QUDSI = ('المصدر: النصوص مختصرة، ولم يُوثَّق مصدرها بمصدر مرخّص بعد؛ فلا تُنسب إلى كتاب. '
              'والحكم غير متوفر لهذا الكتاب.')
NOTE_GRADED = ('الأحكام منقولة بنصّها من بيانات المصدر مع اسم المحدّث '
               '(fawazahmed0/hadith-api — The Unlicense).')
SEARCH_HINT = ('<p class="hx-search-hint" data-jn-search-hint="1">البحث يشمل المتن والإسناد. '
               'أسماء الرواة تُطابَق كما وردت داخل الإسناد؛ لا تتوفر بيانات راوٍ منفصلة.</p>')


def note_for(coll):
    if coll in ('bukhari', 'muslim'):
        return NOTE_SAHIH
    if coll == 'qudsi':
        return NOTE_QUDSI
    if coll == 'nawawi':
        return NOTE_NO_DATA
    return NOTE_GRADED


def ar(n):
    return ''.join(ARD[int(c)] if c.isdigit() else c for c in str(n))


def search_block(coll):
    opts = ''.join('<option value="%s"%s>%s</option>'
                   % (c, ' selected' if c == coll else '', COLL_AR[c]) for c in COLLS)
    return ('<div class="hx-search" role="search"><input id="q" type="search" inputmode="search" '
            'autocomplete="off" placeholder="ابحث في المتن أو اسم الراوي…" '
            'aria-label="ابحث في المتن أو اسم الراوي"><select id="fcol" aria-label="المجموعة">'
            '<option value="">كل المجموعات</option>' + opts + '</select>'
            '<select id="fbook" aria-label="الكتاب" disabled><option value="">كل الكتب</option></select>'
            '</div><p id="qstat" class="hx-hint"></p><div id="res"></div><div id="pager"></div>')


def load_grades(site):
    p = os.path.join(site, 'hadith', 'data', 'grades.json.gz')
    with gzip.open(p, 'rt', encoding='utf-8') as f:
        return json.load(f)


def pages(site):
    out = []
    hd = os.path.join(site, 'hadith')
    for c in ('bukhari', 'muslim'):
        d = os.path.join(hd, c)
        if os.path.isdir(d):
            out += [(c, os.path.join(d, f)) for f in sorted(os.listdir(d)) if f.endswith('.html')]
    for c in ('nawawi', 'qudsi', 'abudawud', 'tirmidhi', 'nasai', 'ibnmajah', 'malik'):
        p = os.path.join(hd, c + '.html')
        if os.path.isfile(p):
            out.append((c, p))
    return out


def grade_dd(grades, coll, n):
    items = (grades['books'].get(coll) or {}).get('items') or {}
    gs = items.get(str(n)) or []
    if gs:
        return '<dd>%s</dd>' % html.escape(' · '.join('%s: %s' % (s, g) for s, g in gs), quote=False)
    return '<dd class="hx-na">غير متوفر</dd>'


def rebuild_dl(coll, n, dl_html, grades):
    """يعيد بناء <dl class="hx-meta"> بنفس ترتيب الصفوف لكل الكتب."""
    rows = {k: v for k, v in ROW.findall(dl_html)}
    src = rows.get('المصدر', '')
    if coll == 'qudsi':
        src = 'الأحاديث القدسية — المصدر غير موثّق بعد'
    num = rows.get('الرقم') or ('%s <span class="hx-ref">(ترقيم المصدر)</span>' % ar(n))
    out = ['<dl class="hx-meta">',
           '<div><dt>المصدر</dt><dd>%s</dd></div>' % src,
           '<div><dt>الرقم</dt><dd>%s</dd></div>' % num,
           '<div><dt>الحكم</dt>%s</div>' % grade_dd(grades, coll, n)]
    ref = rows.get('مرجع التحقق')
    if not ref and coll in SUNNAH_SLUG:
        ref = ('<a href="https://sunnah.com/%s:%d" rel="noopener nofollow" target="_blank">'
               'صفحة الحديث على سنّة.كوم</a>' % (SUNNAH_SLUG[coll], int(n)))
    if ref:
        out.append('<div><dt>مرجع التحقق</dt><dd>%s</dd></div>' % ref)
    out.append('</dl>')
    return ''.join(out)


def process(path, coll, grades, check, stats, fix):
    s = open(path, encoding='utf-8').read()
    orig = s
    out, pos = [], 0
    for m in CARD.finditer(s):
        out.append(s[pos:m.start()])
        body, n = m.group(3), m.group(1)
        if fix:
            def one(mm):
                t = mm.group(2)
                t2 = re.sub(r'(?<=[\u0600-\u06FF])v(?=[\u0600-\u06FF])', ' ', t)
                if t2 != t:
                    stats['latin_fixed'] += 1
                return mm.group(1) + t2 + mm.group(3)
            body = MATN.sub(one, body)
        dl = DL.search(body)
        if not dl:
            stats['no_dl'] += 1
            out.append(m.group(0))
            pos = m.end()
            continue
        new_dl = rebuild_dl(coll, n, dl.group(0), grades)
        body = body[:dl.start()] + new_dl + body[dl.end():]
        stats['cards'] += 1
        stats['na' if 'hx-na' in new_dl else 'graded'] += 1
        mt = MATN.search(body)
        if mt and LATIN.search(html.unescape(re.sub(r'<[^>]+>', '', mt.group(2)))):
            stats['latin_left'] += 1
        out.append('<article class="hx-card" id="h%s" data-coll="%s"%s</article>' % (n, coll, body))
        pos = m.end()
    out.append(s[pos:])
    s = ''.join(out)

    # سطر على مستوى الكتاب — مرة واحدة
    note = note_for(coll)
    if 'data-jn-note' in s:
        s = re.sub(r'(<p class="hx-note" data-jn-note="1">).*?(</p>)',
                   lambda m: m.group(1) + note + m.group(2), s, count=1, flags=re.S)
    else:
        m = META.search(s)
        if m:
            s = s[:m.end()] + '<p class="hx-note" data-jn-note="1">%s</p>' % note + s[m.end():]
            stats['notes'] += 1
        else:
            stats['no_meta'] += 1

    # خانة البحث في كل الصفحات
    if 'class="hx-search"' not in s:
        i = s.find('<main>')
        if i >= 0:
            s = s[:i + 6] + search_block(coll) + s[i + 6:]
            stats['search_added'] += 1
    s = s.replace('placeholder="ابحث في المتن أو الإسناد…"', 'placeholder="ابحث في المتن أو اسم الراوي…"')
    s = s.replace('aria-label="ابحث في المتن أو الإسناد"', 'aria-label="ابحث في المتن أو اسم الراوي"')
    if 'data-jn-search-hint' not in s:
        m2 = QSTAT.search(s)
        if m2:
            s = s[:m2.end()] + SEARCH_HINT + s[m2.end():]
            stats['search_hint'] += 1

    if not check and s != orig:
        open(path, 'w', encoding='utf-8').write(s)
    return s


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--site', default=os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    ap.add_argument('--check', action='store_true')
    ap.add_argument('--no-fix-matn', action='store_true')
    a = ap.parse_args()
    grades = load_grades(a.site)
    keys = ['cards', 'graded', 'na', 'no_dl', 'no_meta', 'latin_fixed', 'latin_left', 'notes',
            'search_added', 'search_hint']
    total = dict.fromkeys(keys, 0)
    per = {}
    for coll, path in pages(a.site):
        st = dict.fromkeys(keys, 0)
        process(path, coll, grades, a.check, st, (not a.no_fix_matn) and (not a.check))
        for k in keys:
            total[k] += st[k]
        agg = per.setdefault(coll, dict.fromkeys(keys, 0) | {'pages': 0})
        for k in keys:
            agg[k] += st[k]
        agg['pages'] += 1
    for c in COLLS:
        if c in per:
            x = per[c]
            print('%-9s pages=%-4d cards=%-5d graded=%-5d na=%-5d search_added=%-3d'
                  % (c, x['pages'], x['cards'], x['graded'], x['na'], x['search_added']))
    print('TOTAL ' + ' '.join('%s=%d' % (k, total[k]) for k in keys))
    if total['latin_left'] or total['no_dl']:
        print('FAIL: متن فيه حروف لاتينية أو بطاقة بلا صفوف')
        return 1
    return 0


if __name__ == '__main__':
    sys.exit(main())
