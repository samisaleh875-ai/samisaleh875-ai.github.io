#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Take the Arabic out of the English pages (/en/).

What this does, page by page:
  * marks every block that holds Arabic source text with lang="ar" dir="rtl"
    (so the audit can tell source text from leftovers);
  * turns the Arabic interface, navigation, brand, button labels, aria-labels
    and the dedication line into English;
  * turns Arabic honorifics that sit inside English prose into English
    ("ﷺ" -> "peace be upon him", and so on);
  * turns Arabic-Indic digits into Latin digits outside the Arabic blocks;
  * leaves the Arabic of the Qur'an, the hadith, the adhkar, the tafsir and
    the fatwas untouched and marked: no text is translated or altered here.

Usage: python3 fix_en_arabic.py [--check]
"""
import html as H
import os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
EN = os.path.dirname(HERE)
AR = re.compile(r'[\u0600-\u06FF]')
DIGITS = dict((0x660 + i, 0x30 + i) for i in range(10))
DIGITS.update(dict((0x6F0 + i, 0x30 + i) for i in range(10)))
DIGITS[0x066B] = 0x2E          # Arabic decimal separator -> full stop

VOID = {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link',
        'meta', 'param', 'source', 'track', 'wbr'}

# blocks that carry Arabic source text and must be marked, not translated
MARK = [
    (r'<p class="ay">', '<p class="ay" lang="ar" dir="rtl">'),
    (r'<p class="tf">', '<p class="tf" lang="ar" dir="rtl">'),
    (r'<div class="hx-matn">', '<div class="hx-matn" lang="ar" dir="rtl">'),
    (r'<p class="dh">', '<p class="dh" lang="ar" dir="rtl">'),
    (r'<div class="zt">', '<div class="zt" lang="ar" dir="rtl">'),
    (r'<div class="zr">', '<div class="zr" lang="ar" dir="rtl">'),
    (r'<p class="ar">', '<p class="ar" lang="ar" dir="rtl">'),
]

# interface strings: Arabic -> English
CHROME = [
    # the dedication line, injected on every page
    ('صدقة جارية عن سامي صالح ووالديه وإخوته وأخواته وأبنائهم',
     'An ongoing charity on behalf of Sami Saleh, his parents, his brothers and sisters and their children.'),
    # brand
    ('جَنَّةُ القُرآنِ', "Jannat Al-Qur&#39;an"),
    ('جَنَّةُ القُرْآن', "Jannat Al-Qur&#39;an"),
    ('جنة القرآن', "Jannat Al-Qur&#39;an"),
    ('موسوعةٌ إسلاميةٌ شاملة', 'A comprehensive Islamic encyclopedia'),
    # navigation
    ('شبكة المعرفة', 'Knowledge network'),
    ('مواقع شبكة المعرفة', 'Knowledge network sites'),
    ('مواقع Knowledge network', 'Knowledge network sites'),
    ('مِعراج', 'Mi&#39;raj'),
    ('الرئيسية', 'Home'),
    ('الأقسام', 'Sections'),
    ('المكتبة', 'Library'),
    # toolbar
    ('ثبّت تطبيق جَنَّةُ القُرآن', "Install the Jannat Al-Qur&#39;an app"),
    ('الوضع الليلي والنهاري', 'Night and day mode'),
    ('الخطوط وحجمها', 'Fonts and size'),
    ('اختيار الألوان', 'Choose colours'),
    ('الإذاعة', 'Radio'),
    ('الأدوات', 'Tools'),
    ('القائمة', 'Menu'),
    ('اللغة', 'Language'),
    ('بحث', 'Search'),
    ('صفحة التطبيق', 'App page'),
    ('روابط الموقع', 'Site links'),
    ('اختر العمر', 'Choose age'),
    ('شكل العدّاد', 'Counter shape'),
    ('اكتب الاسم', 'Enter the name'),
    ('إحصاءات الموقع', 'Site statistics'),
    ('اسم الشخص', 'Person name'),
    ('بطاقة آية الأسبوع', 'Verse of the week card'),
    ('كل روابطي', 'All my links'),
    ('ع/A', 'EN/AR'),
    # data labels shared by the adhkar and hadith cards
    ('حصن المسلم — القحطاني (الطبعة والمحقق غير مذكورين)',
     'Hisn al-Muslim, by al-Qahtani (edition and editor not stated)'),
    ('غير مذكور', 'Not stated'),
    ('الألباني', 'al-Albani'),
    ('صحيح', 'Sahih'),
    ('حسن', 'Hasan'),
    ('مأثور', 'From the Sunnah'),
    ('أثر موقوف', 'Companion report'),
    ('دعاء مطلق', 'Free supplication'),
    ('غير مصنّف', 'Unclassified'),
    ('قرآن', "Qur'anic"),
    ('منقول', 'Transcribed from the printed source'),
    ('الرابط', 'Link'),
    # font panel and other small labels drawn by the shared scripts
    ('>الخطوط<', '>Fonts<'),
    ('>حجم الخط<', '>Font size<'),
    ('>شكل الخط<', '>Font family<'),
    ('>الخط الأساسي<', '>Default font<'),
    ('>حفظ هذا القسم<', '>Save this section<'),
    ('>التبديل إلى العربية<', '>Switch to Arabic<'),
    ('>عربي<', '>Arabic<'),
    ('>أ<', '>A<'),
    ('>ض<', '>a<'),
]

HONORIFIC = [
    ('صلى الله عليه وسلم', 'peace be upon him'),
    ('عليه الصلاة والسلام', 'peace be upon him'),
    ('عليه السلام', 'peace be upon him'),
    ('رضي الله عنهما', 'may Allah be pleased with them both'),
    ('رضي الله عنهم', 'may Allah be pleased with them'),
    ('رضي الله عنها', 'may Allah be pleased with her'),
    ('رضي الله عنه', 'may Allah be pleased with him'),
    ('رحمه الله', 'may Allah have mercy on him'),
    ('رحمهم الله', 'may Allah have mercy on them'),
    ('ﷺ', 'peace be upon him'),
]

# the language button shows the language of the page; a link labelled with the
# other language names that language
LANG_BTN = ('<span class="lang-t">العربية</span>', '<span class="lang-t">English</span>')


def protected(html):
    """spans that hold Arabic source text, script or style"""
    spans = []
    i, n = 0, len(html)
    stack = []          # list of (tag, protected?)
    while i < n:
        j = html.find('<', i)
        if j < 0:
            break
        if html.startswith('<!--', j):
            k = html.find('-->', j)
            i = n if k < 0 else k + 3
            continue
        k, q = j + 1, None
        while k < n:
            c = html[k]
            if q:
                if c == q:
                    q = None
            elif c in '"\'':
                q = c
            elif c == '>':
                break
            k += 1
        raw = html[j:k + 1]
        m = re.match(r'<\s*(/?)\s*([a-zA-Z][^\s/>]*)', raw)
        i = k + 1
        if not m:
            continue
        closing, name = m.group(1) == '/', m.group(2).lower()
        if name in ('script', 'style'):
            if not closing:
                end = html.find('</%s' % name, k)
                end = n if end < 0 else end
                spans.append((j, end))
                i = end
            continue
        if closing:
            if stack:
                tag, start, prot = stack.pop()
                if prot:
                    spans.append((start, k + 1))
            continue
        prot = bool(re.search(r'\b(lang="ar"|dir="rtl")', raw)) or \
            bool(re.search(r'class="(ar|ay|tf|dh|zt|zr|hx-matn)\b', raw))
        if name in VOID or raw.rstrip().endswith('/>'):
            continue
        stack.append((name, j, prot))
    return spans


def outside(html, fn):
    """apply fn to the text that is not inside a protected span"""
    spans = protected(html)
    out, last = [], 0
    for a, b in spans:
        if a < last:
            continue
        out.append(fn(html[last:a]))
        out.append(html[a:b])
        last = b
    out.append(fn(html[last:]))
    return ''.join(out)


def repair(html):
    """put back any Arabic word this pass replaced inside an Arabic sentence"""
    risky = ['Qur\'anic', 'Sahih', 'Hasan', 'al-Albani', 'Not stated', 'From the Sunnah',
             'Companion report', 'Free supplication', 'Unclassified', 'Link',
             'Knowledge network', 'Sites', 'Transcribed from the printed source']
    back = {b: a for a, b in CHROME}
    for en in risky:
        ar = back.get(en)
        if not ar:
            continue
        html = re.sub(r'(?<=[\u0600-\u06FF])' + re.escape(en) + r'|' +
                      re.escape(en) + r'(?=[\u0600-\u06FF])', ar, html)
    return html


def fix(html):
    html = repair(html)
    for a, b in MARK:
        html = html.replace(a, b)
    # two strings that live inside scripts or markup and are always chrome
    html = html.replace('صدقة جارية عن سامي صالح ووالديه وإخوته وأخواته وأبنائهم',
                        'An ongoing charity on behalf of Sami Saleh, his parents, his brothers and sisters and their children.')
    html = html.replace('ع/A', 'EN/AR')

    def prose(seg):
        for a, b in CHROME:
            if AR.search(a):
                # never touch an Arabic word that is part of an Arabic sentence
                seg = re.sub(r'(?<![\u0600-\u06FF])' + re.escape(a) + r'(?![\u0600-\u06FF])',
                             lambda m, b=b: b, seg)
            else:
                seg = seg.replace(a, b)
        seg = seg.replace(*LANG_BTN)
        for a, b in HONORIFIC:
            seg = seg.replace(a, b)
        seg = seg.translate(DIGITS)
        return seg

    html = outside(html, prose)
    # the dedication line loses its right-to-left styling
    html = html.replace(';direction:rtl;color:inherit', ';color:inherit')
    return html


def main():
    check = '--check' in sys.argv
    changed = []
    for root, dirs, files in os.walk(EN):
        for f in files:
            if not f.endswith('.html'):
                continue
            p = os.path.join(root, f)
            t = open(p, encoding='utf-8').read()
            s = fix(t)
            if s != t:
                changed.append(p)
                if not check:
                    open(p, 'w', encoding='utf-8').write(s)
    print('%d pages changed' % len(changed))
    return 0


if __name__ == '__main__':
    sys.exit(main())
