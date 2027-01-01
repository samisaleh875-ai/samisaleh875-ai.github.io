# -*- coding: utf-8 -*-
"""بناء ملفات الواجهة: /i18n/lang-manifest.json و/i18n/ui.<lang>.json
   المدخل: i18n/ui.ar.json (المفاتيح + النص العربي) + i18n/ui.<lang>.json (ترجمة المفاتيح)
           + tools/i18n/missing_keys.py (المفاتيح الـ19 اللي كانت ناقصة في كل اللغات).
   المخرج: ملف لكل لغة، قائم بذاته: strings = { مفتاح: [النص العربي, الترجمة] }
           يعني المحرك بيحمّل ملف واحد بس للغة النشطة، من غير ما يطلب ui.ar.json.
   التشغيل: python3 tools/i18n/build_ui.py   (من جذر الموقع)"""
import json, os, sys, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import missing_keys

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
I18N = os.path.join(ROOT, 'i18n')
VERSION = '2027-01-02'

# code, native, arabic name, english name, dir, هل لها صفحات ثابتة مترجمة (بادئة المسار)؟
LANGS = [
    ('ar', 'العربية',        'العربية',      'Arabic',              'rtl', '/'),
    ('en', 'English',        'الإنجليزية',   'English',             'ltr', '/en/'),
    ('fr', 'Français',       'الفرنسية',     'French',              'ltr', '/fr/'),
    ('de', 'Deutsch',        'الألمانية',    'German',              'ltr', '/de/'),
    ('es', 'Español',        'الإسبانية',    'Spanish',             'ltr', '/es/'),
    ('ru', 'Русский',        'الروسية',      'Russian',             'ltr', '/ru/'),
    ('tr', 'Türkçe',         'التركية',      'Turkish',             'ltr', '/tr/'),
    ('ur', 'اردو',           'الأردية',      'Urdu',                'rtl', '/ur/'),
    ('id', 'Bahasa Indonesia','الإندونيسية', 'Indonesian',          'ltr', '/id/'),
    ('fa', 'فارسی',          'الفارسية',     'Persian',             'rtl', '/fa/'),
    ('zh', '中文',           'الصينية',      'Chinese',             'ltr', '/zh/'),
    ('pt', 'Português',      'البرتغالية',   'Portuguese',          'ltr', '/pt/'),
    ('bn', 'বাংলা',          'البنغالية',    'Bengali',             'ltr', '/bn/'),
    ('hi', 'हिन्दी',           'الهندية',      'Hindi',               'ltr', '/hi/'),
    ('it', 'Italiano',       'الإيطالية',    'Italian',             'ltr', '/it/'),
    ('ja', '日本語',          'اليابانية',    'Japanese',            'ltr', '/ja/'),
    ('ko', '한국어',          'الكورية',      'Korean',              'ltr', '/ko/'),
    ('nl', 'Nederlands',     'الهولندية',    'Dutch',               'ltr', '/nl/'),
    ('sv', 'Svenska',        'السويدية',     'Swedish',             'ltr', '/sv/'),
    ('sw', 'Kiswahili',      'السواحيلية',   'Swahili',             'ltr', '/sw/'),
    ('ms', 'Bahasa Melayu',  'الملايوية',    'Malay',               'ltr', '/ms/'),
]
# لغات RTL — أي لغة جديدة تتضاف هنا بس، والمحرك بيقرا الاتجاه من المانيفست
RTL = ['ar', 'fa', 'ur', 'he', 'ps', 'ug', 'ku', 'sd', 'ckb', 'dv', 'yi']

def main():
    ar = json.load(open(os.path.join(I18N, 'ui.ar.json'), encoding='utf-8'))
    for k, byLang in missing_keys.EXTRA.items():
        if k not in ar and 'ar' in byLang:
            ar[k] = byLang['ar']
    out = {'version': VERSION, 'default': 'ar', 'rtl': RTL, 'languages': []}
    for code, native, arname, en, d, pages in LANGS:
        if code == 'ar':
            out['languages'].append({'code': 'ar', 'native': native, 'ar': arname, 'en': en,
                                     'dir': d, 'file': None, 'keys': len(ar),
                                     'coverage': 100, 'pages': pages})
            continue
        f = os.path.join(I18N, 'ui.%s.json' % code)
        src = json.load(open(f, encoding='utf-8'))
        if 'strings' in src:   # الملف اتولّد قبل كده: رجّع الشكل القديم (مفتاح: نص)
            src = dict((k, v[1]) for k, v in src['strings'].items())
        if code in missing_keys.T:
            for k, v in zip(missing_keys.KEYS, missing_keys.T[code]):
                src.setdefault(k, v)
        # مفاتيح لوحة اللغات: تتضاف للكل بما فيها en وfr
        for k, byLang in missing_keys.EXTRA.items():
            if code in byLang:
                src.setdefault(k, byLang[code])
        strings = collections.OrderedDict()
        missing = 0
        for k, a in ar.items():
            t = src.get(k)
            if t is None:
                missing += 1
                continue
            strings[k] = [a, t]
        cov = int(round(100.0 * len(strings) / len(ar)))
        doc = {'code': code, 'dir': d, 'name': native, 'version': VERSION,
               'source': 'i18n/ui.ar.json', 'keys': len(strings), 'coverage': cov,
               'strings': strings}
        with open(os.path.join(I18N, 'ui.%s.json' % code), 'w', encoding='utf-8') as fh:
            json.dump(doc, fh, ensure_ascii=False, separators=(',', ':'))
        out['languages'].append({'code': code, 'native': native, 'ar': arname, 'en': en,
                                 'dir': d, 'file': 'ui.%s.json' % code, 'keys': len(strings),
                                 'coverage': cov, 'pages': pages})
        print('%-3s keys=%d coverage=%d%% missing=%d' % (code, len(strings), cov, missing))
    with open(os.path.join(I18N, 'lang-manifest.json'), 'w', encoding='utf-8') as fh:
        json.dump(out, fh, ensure_ascii=False, indent=1)
    print('manifest: %d languages' % len(out['languages']))

if __name__ == '__main__':
    main()
