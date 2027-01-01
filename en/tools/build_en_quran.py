#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Rebuild the English Qur'an pages from the QuranEnc.com translation.

  en/surah/N.html      the translation of the meanings, verse by verse
  en/quran/index.html  the surah index
  en/quran/reader/     the on-demand reader (fetches one surah JSON at a time)

The Arabic text is not copied into /en/: the mushaf stays in the Arabic tree
(/quran/N.html) and each English page links to it. Nothing is translated here
and no word of the translation is altered: the text comes from
en/quran/data/N.json, written by fetch_quranenc.py.

Usage: python3 build_en_quran.py [--keep-arabic]
"""
import json, os, re, sys, html

HERE = os.path.dirname(os.path.abspath(__file__))
EN_ROOT = os.path.dirname(HERE)
KEEP_AR = '--keep-arabic' in sys.argv
NAMES = json.load(open(os.path.join(HERE, 'surahs.en.json')))['names']


def _basmala():
    root = os.path.dirname(EN_ROOT)
    for line in open(os.path.join(root, 'quran-uthmani.txt'), encoding='utf-8'):
        if line.startswith('1|1|'):
            return line.strip().split('|', 2)[2]
    return ''


BASMALA = _basmala()


def data(n):
    return json.load(open(os.path.join(EN_ROOT, 'quran', 'data', '%d.json' % n), encoding='utf-8'))


def attrib(d):
    t = d['translation']
    return ('The Arabic line above each meaning is the Qur\'an itself, in the Uthmani script, never altered. '
            'Translation of the meanings: <b>%s</b> (QuranEnc.com, version %s), published by the '
            'Encyclopedia of the Noble Qur\'an, <a href="%s">quranenc.com</a>, reproduced unchanged.'
            % (html.escape(t['title']), t['version'], t['source']))


def ldjson(n, name):
    return ('<script type="application/ld+json">' + json.dumps({
        "@context": "https://schema.org", "@type": "Article",
        "headline": "Surah %s: translation of the meanings" % name,
        "inLanguage": "en",
        "isPartOf": {"@type": "WebSite", "name": "Jannat Al-Qur'an", "url": "/"},
        "mainEntityOfPage": {"@type": "WebPage", "@id": "/en/surah/%d.html" % n},
        "about": {"@type": "Thing", "name": "Surah %s" % name},
        "translationOfWork": {"@type": "Book", "name": "The Noble Qur'an"},
    }, ensure_ascii=False) + '</script>')


RESUME = """<script>/* Reading position: remembers the last surah and verse */
(function(){var S=%(n)d,NM=%(name)s;
function get(){try{return JSON.parse(localStorage.getItem('jq_read_pos')||'null')}catch(e){return null}}
function save(a){try{localStorage.setItem('jq_read_pos',JSON.stringify({s:S,n:NM,a:a||1,ts:Date.now()}))}catch(e){}}
var ay=[].slice.call(document.querySelectorAll('.tr'));
var prev=get();var startA=(prev&&Number(prev.s)===S&&Number(prev.a)>1)?Number(prev.a):1;
save(startA);
if(startA>1){var bar=document.createElement('div');bar.id='jqr';bar.setAttribute('role','region');bar.setAttribute('aria-label','Continue reading');
bar.style.display='flex';bar.style.alignItems='center';bar.style.gap='10px';bar.style.background='#0e7490';bar.style.color='#fff';bar.style.borderRadius='12px';bar.style.padding='8px 12px';bar.style.margin='0 0 14px';bar.style.boxSizing='border-box';bar.style.width='100%%';bar.style.font='700 16px/1.4 system-ui,Tahoma,sans-serif';
var jumping=false;
var go=document.createElement('button');go.type='button';go.id='jqg';go.style.cursor='pointer';go.style.background='transparent';go.style.border='0';go.style.color='inherit';go.style.font='inherit';go.style.padding='4px 2px';go.style.minHeight='32px';go.style.textAlign='start';go.textContent='Continue from verse '+startA;
var cl=document.createElement('button');cl.type='button';cl.id='jqx';cl.setAttribute('aria-label','Hide the continue reading bar');cl.style.cursor='pointer';cl.style.background='transparent';cl.style.border='0';cl.style.color='inherit';cl.style.font='inherit';cl.style.opacity='.8';cl.style.fontSize='20px';cl.style.padding='0 4px';cl.style.minWidth='32px';cl.style.minHeight='32px';cl.textContent='\u00d7';
bar.appendChild(go);bar.appendChild(cl);
var m0=document.querySelector('main');if(m0&&m0.parentNode){m0.parentNode.insertBefore(bar,m0)}else{document.body.insertBefore(bar,document.body.firstChild)}
go.onclick=function(){var el=document.getElementById('a'+startA);bar.remove();if(el){jumping=true;save(startA);el.scrollIntoView({behavior:'smooth',block:'center'});setTimeout(function(){jumping=false;save(startA)},1200)}};
cl.onclick=function(){bar.remove()};
}
if(ay.length){var t=null;window.addEventListener('scroll',function(){if(t)return;t=setTimeout(function(){t=null;if(jumping)return;var y=140,best=1;for(var i=0;i<ay.length;i++){var r=ay[i].getBoundingClientRect();if(r.bottom>y){best=i+1;break}}save(best)},500)},{passive:true})}
})();</script>"""


CSS = """<style id="en-surah-css">
html[lang="en"] body{font-family:"Segoe UI",Helvetica,Arial,sans-serif}
html[lang="en"] .wrap{max-width:900px;margin:0 auto;padding:16px}
html[lang="en"] h1{font-size:1.6rem;margin:8px 0 4px}
html[lang="en"] p.a{direction:rtl;text-align:justify;font-size:21px;line-height:2;margin:16px 0 4px;color:#1a1a1a;
 font-family:'JNaskh','Noto Naskh Arabic',"KFGQPC Hafs V30","Amiri","Traditional Arabic",serif}
html[lang="en"] p.a b{font-size:17px;font-weight:700;color:#0e7490;margin:0 4px;vertical-align:baseline}
html[lang="en"] p.bsm{direction:rtl;text-align:center;font-size:24px;line-height:2;margin:14px 0 18px;color:#0e7490;
 font-family:'JNaskh','Noto Naskh Arabic',"KFGQPC Hafs V30","Amiri","Traditional Arabic",serif}
html[lang="en"] p.tr{direction:ltr;text-align:left;margin:0 0 12px;padding-inline-start:12px;
 border-inline-start:3px solid rgba(14,116,144,.35);color:#26404f;font-size:1.05rem;line-height:1.75}
html[lang="en"] p.tr .vn{display:inline-block;min-width:26px;font-size:.82rem;font-weight:700;color:#0e7490;
 vertical-align:top;margin-inline-end:8px}
html[lang="en"] p.fn{margin:-6px 0 14px;padding-inline-start:38px;font-size:.86rem;line-height:1.6;color:#5a6b7b}
html[lang="en"] .tr-note{background:rgba(14,116,144,.07);border:1px solid rgba(14,116,144,.25);border-radius:12px;
 padding:10px 14px;font-size:.9rem;line-height:1.6;margin:14px 0 10px;color:#26404f}
html[lang="en"] .tr-note b{color:#0e7490}
html[lang="en"] .arlink{margin:0 0 18px;font-size:.92rem}
html[lang="en"] nav,html[lang="en"] .nav2{direction:ltr}
html[lang="en"] .nav2{display:flex;gap:14px;justify-content:space-between;margin:26px 0 10px;flex-wrap:wrap}
</style>"""


AR_RUN = re.compile(r'[\u0600-\u06FF][\u0600-\u06FF\s\u060C\u061B\u061F]*[\u0600-\u06FF]|[\u0600-\u06FF]')


def ar_span(t):
    """mark an Arabic word inside the publisher's footnote, without touching it"""
    return AR_RUN.sub(lambda m: '<span lang="ar" dir="rtl">%s</span>' % m.group(0), t)


LINK_RE = re.compile(r'<link rel="(?:canonical|alternate)"[^>]*>')


def keep_links(before, after):
    """canonical and hreflang are owned by the languages pass: keep them byte for byte"""
    want, have = LINK_RE.findall(before), LINK_RE.findall(after)
    if want == have:
        return after
    after = LINK_RE.sub('', after)
    for line in want:
        after = after.replace('</head>', line + '</head>', 1)
    return after


def build(n):
    d = data(n)
    name = d['name']
    p = os.path.join(EN_ROOT, 'surah', '%d.html' % n)
    s = open(p, encoding='utf-8').read()
    verses = dict((v[0], (v[1], v[2])) for v in d['verses'])

    # head: title / description / og
    title = "Surah %s: the Noble Qur'an, with a translation of the meanings | Jannat Al-Qur'an" % name
    desc = ("Surah %s (%d verses, %s) with a translation of the meanings by the Rowwad Translation Center "
            "(QuranEnc.com, version %s)." % (name, len(verses), d.get('place') or '', d['translation']['version']))
    s = re.sub(r'<title>.*?</title>', lambda m: '<title>' + html.escape(title, quote=False) + '</title>', s, count=1, flags=re.S)
    s = re.sub(r'<meta name="description" content="[^"]*">',
               lambda m: '<meta name="description" content="%s">' % html.escape(desc, quote=True), s, count=1)
    s = re.sub(r'<meta property="og:description" content="[^"]*">',
               lambda m: '<meta property="og:description" content="%s">' % html.escape(desc, quote=True), s, count=1)
    s = re.sub(r'<script type="application/ld\+json">[\s\S]*?</script>', ldjson(n, name), s, count=1)

    # heading: no Arabic surah name on an English page
    s = re.sub(r'<h1>Surah [^<]*<span class="arname"[^>]*>[^<]*</span></h1>',
               '<h1>Surah %s</h1>' % name, s, count=1)
    # the note under the heading (and the link to the Arabic page, once)
    s = re.sub(r'<p class="arlink">[\s\S]*?</p>\s*', '', s)
    s = re.sub(r'<div class="tr-note">[\s\S]*?</div>',
               lambda m: ('<div class="tr-note">%s</div>\n<p class="arlink"><a href="/quran/%d.html">'
                          'Read this surah in the Arabic mushaf &rarr;</a></p>' % (attrib(d), n)), s, count=1)

    # verses
    fns = d.get('footnotes') or {}

    def verse(m):
        num = int(m.group(1))
        ar, t = verses.get(num, ('', ''))
        out = ('<p class="a" id="a%d" dir="rtl">%s <b>%d</b></p>'
               '<p class="tr" id="t%d" lang="en"><span class="vn">%d</span>%s</p>') % (
            num, html.escape(ar, quote=False), num, num, num, html.escape(t, quote=False))
        if str(num) in fns:
            out += '<p class="fn" lang="en">%s</p>' % ar_span(html.escape(fns[str(num)], quote=False))
        return out
    s = re.sub(r'<p class="bsm"[^>]*>[\s\S]*?</p>', '', s)
    s = re.sub(r'<p class="fn"[^>]*>[\s\S]*?</p>', '', s)
    s = re.sub(r'<p class="a" id="a(\d+)"[^>]*>[\s\S]*?</p>\s*(?=<p class="tr"|<p class="fn")', '', s)
    s = re.sub(r'<p class="tr" id="t(\d+)"[^>]*>[\s\S]*?</p>', verse, s)
    s = re.sub(r'<p class="tr" id="a(\d+)"[^>]*>[\s\S]*?</p>', verse, s)
    # the basmala opens every surah but the Fatihah (it is its first verse) and at-Tawbah
    if n not in (1, 9) and '<p class="bsm"' not in s:
        bsm = BASMALA
        s = s.replace('<main>', '<main>\n<p class="bsm" dir="rtl">%s</p>' % html.escape(bsm, quote=False), 1)
    s = re.sub(r'<style id="en-surah-css">[\s\S]*?</style>', lambda m: CSS, s, count=1)

    # inline reading-position script, in English
    s = re.sub(r'<script>/\* متابعة القراءة[\s\S]*?</script>',
               lambda m: RESUME % {'n': n, 'name': json.dumps(name, ensure_ascii=False)}, s, count=1)
    # footer network block
    s = s.replace('<span class="jn-net-t">شبكة المعرفة</span>', '<span class="jn-net-t">Knowledge network</span>')
    s = s.replace('<nav aria-label="مواقع شبكة المعرفة">', '<nav aria-label="Knowledge network sites">')
    s = s.replace('>مِعراج<', '>Mi&#39;raj<')
    return s, name, len(verses)


def index_page():
    p = os.path.join(EN_ROOT, 'quran', 'index.html')
    first = data(1)['translation']
    if os.path.exists(p):
        old = open(p, encoding='utf-8').read()
        items = ''.join('<li><a href="/en/surah/%d.html"><span class="n">%d</span> <span class="nm">%s</span></a></li>'
                        % (n, n, NAMES[n - 1]) for n in range(1, 115))
        new = re.sub(r'<ul class="surahs">[\s\S]*?</ul>', '<ul class="surahs">' + items + '</ul>', old, count=1)
        new = re.sub(r'<p class="intro">[\s\S]*?</p>',
                     '<p class="intro">All 114 surahs, each with a translation of the meanings by the Rowwad Translation Center, '
                     'published by the Encyclopedia of the Noble Qur\'an '
                     '(<a href="https://quranenc.com/en/browse/english_rwwad">QuranEnc.com</a>, version %s), reproduced unchanged. '
                     'The Arabic text is on the Arabic page of each surah.</p>' % first['version'], new, count=1)
        new = re.sub(r'<footer>[\s\S]*?</footer>',
                     '<footer>Translation of the meanings: Rowwad Translation Center, QuranEnc.com, version %s. Jannat Al-Qur\'an.</footer>'
                     % first['version'], new, count=1)
        return keep_links(old, new)
    items = []
    for n in range(1, 115):
        items.append('<li><a href="/en/surah/%d.html"><span class="n">%d</span> <span class="nm">%s</span></a></li>'
                     % (n, n, NAMES[n - 1]))
    return """<!DOCTYPE html><html lang="en" dir="ltr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>The Noble Qur'an: all 114 surahs, with a translation of the meanings | Jannat Al-Qur'an</title>
<meta name="description" content="All 114 surahs of the Noble Qur'an with a translation of the meanings by the Rowwad Translation Center (QuranEnc.com, version %s).">
<link rel="canonical" href="https://samisaleh875-ai.github.io/en/quran/">
<link rel="alternate" hreflang="en" href="https://samisaleh875-ai.github.io/en/quran/">
<link rel="alternate" hreflang="ar" href="https://samisaleh875-ai.github.io/quran/">
<link rel="alternate" hreflang="x-default" href="https://samisaleh875-ai.github.io/quran/">
<link rel="stylesheet" href="/janna-theme.css">
<link rel="stylesheet" href="/en/assets/en.css">
<script src="/en/assets/lang.js" defer></script>
<style>
.wrap{max-width:1000px;margin:0 auto;padding:18px}
h1{font-size:1.7rem;margin:6px 0 6px}
.intro{color:#5a6b7b;line-height:1.7;margin:0 0 16px}
ul.surahs{list-style:none;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:8px}
ul.surahs a{display:flex;gap:10px;align-items:center;text-decoration:none;padding:10px 12px;border-radius:10px;
 border:1px solid rgba(14,116,144,.2);background:rgba(14,116,144,.05);color:#0b2f3f}
ul.surahs a:hover{background:rgba(14,116,144,.12)}
ul.surahs .n{min-width:30px;text-align:right;color:#0e7490;font-weight:700}
footer{margin-top:22px;font-size:.9rem;color:#5a6b7b}
</style></head><body><div class="wrap">
<nav><a href="/en/">Jannat Al-Qur'an</a> &rsaquo; The Noble Qur'an</nav>
<h1>The Noble Qur'an</h1>
<p class="intro">All 114 surahs, each with a translation of the meanings by the Rowwad Translation Center,
published by the Encyclopedia of the Noble Qur'an (<a href="https://quranenc.com/en/browse/english_rwwad">QuranEnc.com</a>,
version %s), reproduced unchanged. The Arabic text is on the Arabic page of each surah.</p>
<ul class="surahs">%s</ul>
<footer>Translation of the meanings: Rowwad Translation Center, QuranEnc.com, version %s. Jannat Al-Qur'an.</footer>
</div></body></html>""" % (first['version'], first['version'], ''.join(items), first['version'])


def reader():
    p = os.path.join(EN_ROOT, 'quran', 'reader', 'index.html')
    s = open(p, encoding='utf-8').read()
    old = """      out.push('<div class="ayah" id="a'+v[0]+'"><span class="n">'+v[0]+'</span>'+
        '<p class="ar" dir="rtl" lang="ar">'+esc(v[1])+'</p>'+
        '<p class="en">'+esc(v[2])+'</p></div>');"""
    new = """      out.push('<div class="ayah" id="a'+v[0]+'"><span class="n">'+v[0]+'</span>'+
        '<p class="ar" dir="rtl" lang="ar">'+esc(v[1])+'</p>'+
        '<p class="en">'+esc(v[2])+'</p></div>');"""
    if old in s:
        s = s.replace(old, new, 1)
    s = s.replace("'<p class=\"en\">'+esc(v[1])+'</p></div>');",
                  "'<p class=\"ar\" dir=\"rtl\" lang=\"ar\">'+esc(v[1])+'</p>'+'<p class=\"en\">'+esc(v[2])+'</p></div>');")
    s = s.replace("document.title='Surah '+d.name+' — Arabic with a translation of the meanings | Jannat Al-Qur\\'an';",
                  "document.title='Surah '+d.name+' — translation of the meanings | Jannat Al-Qur\\'an';")
    s = s.replace("META.textContent=d.verses.length+' verses · '+(d.place||'')+' · Uthmani script';",
                  "META.textContent=d.verses.length+' verses · '+(d.place||'')+' · translation of the meanings, Rowwad Translation Center (QuranEnc.com)';")
    open(p, 'w', encoding='utf-8').write(s)
    return 'patched reader' if new in s else 'reader pattern not found'


def main():
    bad = []
    for n in range(1, 115):
        p = os.path.join(EN_ROOT, 'surah', '%d.html' % n)
        before = open(p, encoding='utf-8').read() if os.path.exists(p) else ''
        s, name, count = build(n)
        s = keep_links(before, s) if before else s
        open(p, 'w', encoding='utf-8').write(s)
        got = len(re.findall(r'<p class="tr"', s))
        if got != count:
            bad.append((n, count, got))
    page = index_page()          # read the page before opening it for writing
    open(os.path.join(EN_ROOT, 'quran', 'index.html'), 'w', encoding='utf-8').write(page)
    print('built 114 surah pages + /en/quran/ ·', reader())
    if bad:
        print('MISMATCH verses vs translations:', bad[:10]); return 1
    print('every verse carries one translation block')
    return 0


if __name__ == '__main__':
    sys.exit(main())
