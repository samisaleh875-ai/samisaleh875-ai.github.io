#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""The last small passes over /en/, in one reproducible script.

  * labels drawn by the shared footer and the font panel become English;
  * a link that points at the Arabic page is labelled "Arabic";
  * Arabic quotations and citations that no verse-matching pass reached are
    marked lang="ar" dir="rtl" and left in their original words;
  * the 267 adhkar entry pages take an English title and description from the
    site's own English chapter and section names;
  * /en/ayah/ routes to the English tafsir section, not the Arabic one;
  * every English page loads /en/assets/en-ui.js, which relabels at run time
    the few labels the shared scripts still draw in Arabic.

Usage: python3 fix_en_labels.py
"""
import html, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
EN = os.path.dirname(HERE)

# labels of the shared footer, the font panel and the language selects
LABELS = [
    ('>المفضلة<', '>Favourites<'), ('>المصادر<', '>Sources<'), ('>الموقع<', '>The site<'),
    ('>حول المشروع<', '>About the project<'), ('>سياسة الخصوصية<', '>Privacy policy<'),
    ('>حقوق الملكية<', '>Copyright<'), ('>اتصل بنا<', '>Contact us<'), ('>روابطي<', '>My links<'),
    ('>الحديث الشريف<', '>Hadith<'), ('>إذاعة القرآن الكريم مباشر<', '>Live Qur\'an radio<'),
    ('>القرآن الكريم كامل بالرسم العثماني<', '>The complete Qur\'an in the Uthmani script<'),
    ('>تفسير القرآن الكريم<', '>Tafsir of the Qur\'an<'),
    ('>أذكار الصباح والمساء<', '>Morning and evening adhkar<'),
    ('>مواقيت الصلاة واتجاه القبلة<', '>Prayer times and the Qibla<'),
    ('>الشروط والأحكام<', '>Terms and conditions<'), ('>تطبيق الأندرويد<', '>The Android app<'),
    ('>أقسام الموقع<', '>Site sections<'), ('>القاهرة<', '>Cairo<'),
    ('>أ−<', '>A−<'), ('>أ+<', '>A+<'),
    ('>أميري<', '>Amiri<'), ('>تجوال<', '>Tajawal<'), ('>ريم كوفي<', '>Reem Kufi<'),
    ('>نوتو كوفي<', '>Noto Kufi<'), ('>عارف رقعة<', '>Aref Ruqaa<'), ('>المراعي<', '>Almarai<'),
    ('>لطيف<', '>Lateef<'), ('>شهرزاد<', '>Scheherazade<'), ('>نسخ<', '>Naskh<'),
    ('>العربية</option>', '>Arabic</option>'),
    ('lang="ar">العربية</a>', 'lang="ar" title="Arabic">Arabic</a>'),
    ('lang="ar" dir="rtl">العربية</a>', 'lang="ar" dir="rtl" title="Arabic">Arabic</a>'),
]

MARK = [
    ('en/salahayat/index.html',
     [('<div class="src" style="font-size:16px;line-height:1.9;margin-top:8px">',
       '<div class="src" lang="ar" dir="rtl" style="font-size:16px;line-height:1.9;margin-top:8px">')]),
    ('en/ayah-week/2026-12-18.html', [('<div class="taf">', '<div class="taf" lang="ar" dir="rtl">')]),
    ('en/ruqya.html', [('<p class="src">رواه', '<p class="src" lang="ar" dir="rtl">رواه')]),
    ('en/muhtadi/index.html', [('</a>، و<a ', '</a>, and <a ')]),
    ('en/sira/index.html', [('<span class="t">', '<span class="t" lang="ar" dir="rtl">')]),
    ('en/seera/index.html', [('<blockquote class="ayah">', '<blockquote class="ayah" lang="ar" dir="rtl">')]),
    ('en/ayah-week/2026-12-18.html', [('<div class="tad">', '<div class="tad" lang="ar" dir="rtl">')]),
    ('en/qibla/index.html', [(
        'content="اعرف مواقيت الصلوات Todayية حسب مدينتك، وتابع الصلاة القادمة، وحدد اتجاه القبلة باستخدام موقعك أو المدينة المختارة."',
        'content="See the prayer times for your city, the next prayer, and the direction of the Qibla from your location or a city you choose."'),
        ('content="مواقيت الصلاة — المواقيت والآذان بدقة"', 'content="Prayer times: times and adhan, accurately"'),
        ('content="مواقيت الصلاة والآذان حسب موقعك، بتقويم دقيق وبدون إعلانات."',
         'content="Prayer times and the adhan for your location, with an accurate calendar and no advertising."')]),
]

TAJWEED = [
    ('Noon Sakinah is the letter ن with no vowel', 'Noon Sakinah is the letter <span lang="ar">ن</span> with no vowel'),
    ('the letters ع, ح, خ, ص and ض require',
     'the letters <span lang="ar">ع</span>, <span lang="ar">ح</span>, <span lang="ar">خ</span>, '
     '<span lang="ar">ص</span> and <span lang="ar">ض</span> require'),
    ('<p>ء، ه، ع، ح، غ، خ</p>', '<p lang="ar" dir="rtl">ء، ه، ع، ح، غ، خ</p>'),
    ('<p>ي، ر، م، ل، و، ن</p>', '<p lang="ar" dir="rtl">ي، ر، م، ل، و، ن</p>'),
    ('<p>ق، ط، ب، ج، د</p>', '<p lang="ar" dir="rtl">ق، ط، ب، ج، د</p>'),
    ('the Arabic word يَرْمَلُونَ.', 'the Arabic word <span lang="ar" dir="rtl">يَرْمَلُونَ</span>.'),
    ('in the phrase قُطْبُ جَدٍّ.', 'in the phrase <span lang="ar" dir="rtl">قُطْبُ جَدٍّ</span>.'),
    ('With Ghunnah: ي، ن، م، و', 'With Ghunnah: <span lang="ar" dir="rtl">ي، ن، م، و</span>'),
    ('Without Ghunnah: ل، ر', 'Without Ghunnah: <span lang="ar" dir="rtl">ل، ر</span>'),
    ('followed by the letter ب.', 'followed by the letter <span lang="ar">ب</span>.'),
    ('Meem Sakinah is the letter م without', 'Meem Sakinah is the letter <span lang="ar">م</span> without'),
    ('followed by ب, the Meem', 'followed by <span lang="ar">ب</span>, the Meem'),
]

AYAH_REDIRECT = [
    ("var t=(s>0&&s<115)?('/tafsir/#/'+s+'/'+((a>0)?a:1)):'/tafsir/';",
     "var t=(s>0&&s<115)?('/en/tafsir/#/'+s+'/'+((a>0)?a:1)):'/en/tafsir/';"),
    ('<a class="go" id="go"  href="/tafsir/">Open the tafsir ←</a>',
     '<a class="go" id="go" href="/en/tafsir/">Open the tafsir &larr;</a>'),
]

UI_TAG = '<script src="/en/assets/en-ui.js?v=20270102a" defer></script>'


def edit(path, pairs):
    if not os.path.exists(path):
        return False
    t = open(path, encoding='utf-8').read()
    o = t
    for a, b in pairs:
        t = t.replace(a, b)
    if t != o:
        open(path, 'w', encoding='utf-8').write(t)
        return True
    return False


def adhkar_titles():
    """English title and description for every dh-* page, from the index page"""
    idx = open(os.path.join(EN, 'adhkar', 'index.html'), encoding='utf-8').read()
    mapping, chap, sec = {}, '', ''
    for m in re.finditer(r'<h2[^>]*>(.*?)</h2>|<h3[^>]*>(.*?)</h3>|<article class="entry"[^>]*id="(dh-\d+)"', idx, re.S):
        if m.group(1):
            chap = re.sub(r'<[^>]+>', '', m.group(1)).strip()
        elif m.group(2):
            sec = re.sub(r'<[^>]+>', '', m.group(2)).strip()
        else:
            mapping[m.group(3)] = (chap, sec)
    n = 0
    for did, (chap, sec) in mapping.items():
        p = os.path.join(EN, 'adhkar', '%s.html' % did)
        if not os.path.exists(p):
            continue
        t = open(p, encoding='utf-8').read()
        o = t
        title = ('%s — %s | Jannat Al-Qur&#39;an' % (sec, chap)) if sec else ('%s | Jannat Al-Qur&#39;an' % chap)
        desc = ('%s: %s. The supplication is given in the Arabic original, with its reference and grading.'
                % (chap, sec))
        t = re.sub(r'<title>.*?</title>', lambda m: '<title>' + title + '</title>', t, count=1, flags=re.S)
        t = re.sub(r'<meta name="description" content="[^"]*">',
                   lambda m: '<meta name="description" content="%s">' % html.escape(desc, quote=True), t, count=1)
        t = re.sub(r'<meta property="og:title" content="[^"]*">',
                   lambda m: '<meta property="og:title" content="%s">' % html.escape(title.replace('&#39;', "'"), quote=True),
                   t, count=1)
        if t != o:
            open(p, 'w', encoding='utf-8').write(t)
            n += 1
    return n, len(mapping)


def main():
    changed = 0
    for root, dirs, files in os.walk(EN):
        for f in files:
            if f.endswith('.html') and edit(os.path.join(root, f), LABELS):
                changed += 1
    for p, pairs in MARK:
        edit(os.path.join(EN, os.path.relpath(p, 'en')), pairs)
    edit(os.path.join(EN, 'maqalat', 'tajweed-rules-for-beginners', 'index.html'), TAJWEED)
    # any Arabic run still loose in that article is an example of an Arabic letter
    tp = os.path.join(EN, 'maqalat', 'tajweed-rules-for-beginners', 'index.html')
    if os.path.exists(tp):
        t = open(tp, encoding='utf-8').read()
        t = re.sub(r'(?<![>\w])([\u0600-\u06FF][\u0600-\u06FF\s،ًٌٍَُِّْ]*[\u0600-\u06FF])(?![\w<])',
                   lambda m: '<span lang="ar" dir="rtl">' + m.group(1) + '</span>', t)
        open(tp, 'w', encoding='utf-8').write(t)
    n, total = adhkar_titles()
    for p in ('ruqya/sec-01.html', 'ruqya/sec-02.html'):
        edit(os.path.join(EN, p), [
            ('<title>', '<title>'),  # placeholder, real rewrite below
        ])
        q = os.path.join(EN, p)
        if os.path.exists(q):
            t = open(q, encoding='utf-8').read()
            t = re.sub(r'<title>.*?</title>',
                       '<title>Ruqya from the Qur\'an and the Sunnah | Jannat Al-Qur\'an</title>', t, count=1, flags=re.S)
            t = re.sub(r'<meta name="description" content="[^"]*">',
                       '<meta name="description" content="Ruqya from the Qur\'an and the Sunnah: the verses and the supplications, '
                       'in the Arabic original, with the reference of each one.">', t, count=1)
            open(q, 'w', encoding='utf-8').write(t)
    edit(os.path.join(EN, 'ayah', 'index.html'), AYAH_REDIRECT)
    injected = 0
    for root, dirs, files in os.walk(EN):
        for f in files:
            if not f.endswith('.html'):
                continue
            p = os.path.join(root, f)
            t = open(p, encoding='utf-8').read()
            if 'en-ui.js' in t or '</head>' not in t:
                continue
            open(p, 'w', encoding='utf-8').write(t.replace('</head>', UI_TAG + '</head>', 1))
            injected += 1
    print('pages relabelled: %d · adhkar titles: %d/%d · en-ui.js added: %d' % (changed, n, total, injected))
    return 0


if __name__ == '__main__':
    sys.exit(main())
