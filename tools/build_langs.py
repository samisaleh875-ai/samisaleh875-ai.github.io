#!/usr/bin/env python3
"""يبني صفحات اللغات من i18n/ui.<code>.json — نصوص من الملف حرفيًا، صفر تأليف.

المفاتيح المدعومة (كلها اختيارية — اللي مش موجود بيتخطى بهدوء):
  meta.dir                    → lang/dir
  nav.index                   → العنوان والوصف
  nav.langs-lang-<code>       → مبدّل اللغات
  sections.<slug>             → اسم القسم   · sections.<slug>.desc → وصفه
  sections.<slug>.intro       → سطر تعريفي فوق القسم (لو موجود)
  footer.*                    → التذييل
  text.rights · text.sadaqa   → أسطر الحقوق
  pages.<slug>                → صفحة كاملة: /<code>/<slug>/
                                (نص عادي، أو {"title":…,"body":…})

قاعدة الرجوع: أي رابط في التذييل بياخد نسخة اللغة لو موجودة، وإلا الصفحة العربية.
"""
import json, os, re, sys, html

REPO = sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LANGS = ['fr','es','de','ru','tr','ur','id','fa','sv','zh','pt','bn','hi','ms','it','ja','ko','nl','sw']
PAGES = ['about','privacy','terms','contact','sadaqa']

def load(code):
    return json.load(open(os.path.join(REPO, 'i18n', 'ui.%s.json' % code), encoding='utf-8'))

def esc(s):
    return html.escape(str(s), quote=True)

def paras(text):
    out = []
    for block in re.split(r'\n\s*\n', str(text).strip()):
        block = block.strip()
        if block:
            out.append('<p>%s</p>' % esc(block).replace('\n', '<br>'))
    return ''.join(out)

def page_title(d, slug, value):
    if isinstance(value, dict) and value.get('title'):
        return value['title']
    for k in ('footer.%s' % slug, 'nav.%s' % slug, 'pages.%s.title' % slug, 'nav.index'):
        if d.get(k):
            return d[k]
    first = str(value if not isinstance(value, dict) else value.get('body', '')).strip().split('\n')[0]
    return first if len(first) <= 90 else ''

def page_body(value):
    if isinstance(value, dict):
        return paras(value.get('body', ''))
    return paras(value)

def shell(code, direction, title, body, extra_head=''):
    return '''<!DOCTYPE html>
<html lang="%(code)s" dir="%(dir)s">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>%(title)s</title>
<link rel="canonical" href="/%(code)s/%(slug)s/">
<link rel="stylesheet" href="/janna-theme.css">
<link rel="stylesheet" href="/assets/css/jn-typography.css">
<style>
*{box-sizing:border-box}
body{margin:0;background:var(--t-bg1,#f3efe4);color:var(--ink,#1b2a24);font-family:JNaskh,"Segoe UI",Tahoma,sans-serif;line-height:1.95}
.wrap{max-width:820px;margin:0 auto;padding:0 16px}
header.top{background:var(--t-card,#0c7f8a);color:var(--t-ink,#fff);padding:14px 0}
header.top a{color:var(--t-ink,#fff);text-decoration:none;font-weight:700;font-size:20px}
main{padding:22px 0 44px}
h1{font-size:25px;margin:6px 0 14px;color:#174638}
p{font-size:17px;margin:0 0 12px}
.back{display:inline-block;margin:0 0 14px;font-size:15px;color:#075e66;text-decoration:none}
</style>
</head>
<body>
<header class="top"><div class="wrap"><a href="/%(code)s/">Jannat Al-Quran</a></div></header>
<main><div class="wrap">
<a class="back" href="/%(code)s/">‹</a>
<h1>%(title)s</h1>
%(body)s
</div></main>
</body>
</html>
''' % dict(code=code, dir=direction, title=esc(title), body=body, slug=extra_head)

def build_hub(code, d):
    direction = d.get('meta.dir', 'ltr')
    if direction not in ('rtl', 'ltr'): direction = 'ltr'
    tagline = d.get('nav.index', 'Jannat Al-Quran')
    secs = []
    for k in sorted(d):
        if not k.startswith('sections.') or k.endswith('.desc') or k.endswith('.intro'):
            continue
        sid = k.split('.', 1)[1]
        if not os.path.isdir(os.path.join(REPO, sid)):
            continue
        secs.append((sid, d[k], d.get('sections.%s.desc' % sid, ''), d.get('sections.%s.intro' % sid, '')))
    footer_keys = [
        ('/', 'footer.home'), ('/quran/', 'footer.quran'), ('/tafsir/', 'footer.tafsir'),
        ('/hadith/', 'footer.hadith'), ('/adhkar/', 'footer.adhkar'), ('/prayer-times/', 'footer.prayer'),
        ('/maktaba/', 'footer.maktaba'), ('/masader/', 'footer.masader'), ('/apps/', 'footer.apps'),
        ('https://github.com/samisaleh875-ai/samisaleh875-ai.github.io/releases/latest/download/jannat-alquran.apk', 'footer.app-jannat-alquranapk'), ('/rawabti/', 'footer.rawabti'),
        ('/contact/', 'footer.contact'), ('/about/', 'footer.about'),
        ('/privacy/', 'footer.privacy'), ('/terms/', 'footer.terms'), ('/copyright/', 'footer.copyright'),
        ('/favorites/', 'footer.favorites'),
    ]
    # رابط التذييل: نسخة اللغة لو الصفحة موجودة، وإلا العربية
    def target(href):
        slug = href.strip('/')
        if slug in PAGES and ('pages.%s' % slug) in d:
            return '/%s/%s/' % (code, slug)
        return href
    alt = ''.join('<link rel="alternate" hreflang="%s" href="/%s/">' % (c, c) for c in LANGS)
    def lhref(c):
        return '/' if c == 'ar' else '/%s/' % c
    switcher = ' · '.join('<a href="%s"%s>%s</a>' % (lhref(c), ' aria-current="page"' if c == code else '', esc(d.get('nav.langs-lang-%s' % c, 'العربية' if c == 'ar' else ('English' if c == 'en' else c)))) for c in ['ar', 'en'] + LANGS)
    cards = ''.join(
        '<li><a class="sc" href="/%s/"><b>%s</b>%s%s</a></li>' % (
            sid, esc(name),
            ('<span class="d">%s</span>' % esc(desc)) if desc else '',
            ('<span class="i">%s</span>' % esc(intro)) if intro else '')
        for sid, name, desc, intro in secs)
    foot = ''.join('<li><a href="%s">%s</a></li>' % (target(href), esc(d.get(k, k))) for href, k in footer_keys if k in d)
    note = 'The section pages and the religious texts on this site are in Arabic.'
    title = 'Jannat Al-Quran — %s' % tagline
    return '''<!DOCTYPE html>
<html lang="%(code)s" dir="%(dir)s">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>%(title)s</title>
<meta name="description" content="%(tagline)s">
<link rel="canonical" href="/%(code)s/">
%(alt)s
<link rel="alternate" hreflang="x-default" href="/">
<link rel="stylesheet" href="/janna-theme.css">
<link rel="stylesheet" href="/assets/css/jn-typography.css">
<style>
*{box-sizing:border-box}
body{margin:0;background:var(--t-bg1,#f3efe4);color:var(--ink,#1b2a24);font-family:JNaskh,"Segoe UI",Tahoma,sans-serif;line-height:1.85}
.wrap{max-width:980px;margin:0 auto;padding:0 16px}
header.top{background:var(--t-card,#0c7f8a);color:var(--t-ink,#fff);padding:14px 0}
header.top a{color:var(--t-ink,#fff);text-decoration:none;font-weight:700}
.brand{font-size:22px;font-weight:800}
.tag{font-size:16px;opacity:.92;margin:2px 0 0}
main{padding:20px 0 40px}
h1{font-size:24px;margin:8px 0 4px}
.note{background:#fff;border:1px solid #e0d7c0;border-radius:12px;padding:10px 14px;font-size:15px;margin:14px 0}
ul.grid{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:10px}
li a.sc{display:block;background:#fff;border:1px solid #e3dac4;border-radius:14px;padding:11px 13px;text-decoration:none;color:inherit;min-height:60px}
li a.sc b{display:block;font-size:17px;color:#174638;margin-bottom:3px}
li a.sc span{display:block;font-size:14px;color:#5a5548;line-height:1.6}
li a.sc .i{font-size:14px;color:#3d6152;margin-top:4px}
.langsw{font-size:14px;margin:16px 0 0;line-height:2}
.langsw a{color:#075e66}
footer{background:#0f2b24;color:#e8f0ec;padding:18px 0;font-size:15px}
footer ul{list-style:none;padding:0;margin:0 0 10px;display:flex;flex-wrap:wrap;gap:8px 18px}
footer a{color:#e8f0ec;text-decoration:none}
footer .fine{font-size:13px;opacity:.8;margin:6px 0 0}
</style>
</head>
<body>
<header class="top"><div class="wrap"><div class="brand">Jannat Al-Quran</div><p class="tag">%(tagline)s</p></div></header>
<main><div class="wrap">
<h1>%(tagline)s</h1>
<p class="note">%(note)s</p>
<ul class="grid">%(cards)s</ul>
<p class="langsw">%(switcher)s</p>
</div></main>
<footer><div class="wrap">
<ul>%(foot)s</ul>
<p class="fine">%(rights)s</p>
<p class="fine">%(sadaqa)s</p>
</div></footer>
</body>
</html>
''' % dict(code=code, dir=direction, title=esc(title), tagline=esc(tagline), alt=alt,
           cards=cards, switcher=switcher, foot=foot, note=esc(note),
           rights=esc(d.get('text.rights', '')), sadaqa=esc(d.get('text.sadaqa', '')))

def update_sitemap(codes, extra):
    p = os.path.join(REPO, 'sitemap.xml')
    if not os.path.exists(p): return 0
    s = open(p, encoding='utf-8').read()
    have = set(re.findall(r'<loc>https://samisaleh875-ai\.github\.io(/[^<]*)</loc>', s))
    add = []
    for c in codes:
        for path in ['/%s/' % c] + ['/%s/%s/' % (c, slug) for slug in extra.get(c, [])]:
            if path in have: continue
            add.append('  <url><loc>https://samisaleh875-ai.github.io%s</loc><lastmod>2027-01-01</lastmod></url>' % path)
    if add:
        s = s.replace('</urlset>', '\n'.join(add) + '\n</urlset>', 1)
        open(p, 'w', encoding='utf-8').write(s)
    return len(add)

def main():
    extra = {}
    built_pages = 0
    for code in LANGS:
        d = load(code)
        direction = d.get('meta.dir', 'ltr')
        if direction not in ('rtl', 'ltr'): direction = 'ltr'
        hub = os.path.join(REPO, code, 'index.html')
        os.makedirs(os.path.dirname(hub), exist_ok=True)
        open(hub, 'w', encoding='utf-8').write(build_hub(code, d))
        made = []
        for slug in PAGES:
            key = 'pages.%s' % slug
            if key not in d or not str(d[key]).strip():
                continue
            title = page_title(d, slug, d[key])
            body = page_body(d[key])
            out = os.path.join(REPO, code, slug, 'index.html')
            os.makedirs(os.path.dirname(out), exist_ok=True)
            open(out, 'w', encoding='utf-8').write(
                shell(code, direction, title or slug, body, extra_head=slug))
            made.append(slug)
            built_pages += 1
        extra[code] = made
        print('%-3s hub + %d pages %s' % (code, len(made), made))
    n = update_sitemap(LANGS, extra)
    print('pages built:', built_pages, '| sitemap urls added:', n)

if __name__ == '__main__':
    main()
