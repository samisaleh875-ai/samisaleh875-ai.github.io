#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""build-videos.py — يبني قائمة فيديوهات القناة من RSS يوتيوب (بلا مفتاح ولا توكن).

    python3 tools/build-videos.py [--check]

١) يجيب https://www.youtube.com/feeds/videos.xml?channel_id=... وقت البناء.
٢) يكتب data/videos.json (المعرّف · العنوان · التاريخ · الصورة · الوصف · المشاهدات).
٣) يعيد بناء <ul class="vid-grid"> في videos/index.html من الملف — مش مكتوبة بالإيد.
٤) لو الـRSS فشل: يحتفظ بآخر نسخة ناجحة ويكتب تاريخها على الصفحة.
٥) أي فيديو مش موجود في الـRSS بيتشال تلقائيًا (بيمسك المحذوف).
ملاحظة: RSS بيرجّع آخر ١٥ فيديو — حد يوتيوب، مش عيب عندنا.
"""
import io, json, os, re, sys, urllib.request
import xml.etree.ElementTree as ET

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CHANNEL = 'UCI44uZH_-zTTy1pncdu45iQ'
FEED = 'https://www.youtube.com/feeds/videos.xml?channel_id=' + CHANNEL
DATA = os.path.join(ROOT, 'data', 'videos.json')
PAGE = os.path.join(ROOT, 'videos', 'index.html')
NS = {'a': 'http://www.w3.org/2005/Atom',
      'yt': 'http://www.youtube.com/xml/schemas/2015',
      'media': 'http://search.yahoo.com/mrss/'}
AR = '٠١٢٣٤٥٦٧٨٩'


def ar_num(n):
    return ''.join(AR[int(c)] if c.isdigit() else c for c in str(n))


def ar_date(iso):
    """2027-01-01 → ١ يناير ٢٠٢٧"""
    months = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
              'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر']
    y, m, d = iso[:10].split('-')
    return '%s %s %s' % (ar_num(int(d)), months[int(m) - 1], ar_num(y))


def fetch():
    req = urllib.request.Request(FEED, headers={'User-Agent': 'Mozilla/5.0 (compatible; jannat-build/1.0)'})
    return urllib.request.urlopen(req, timeout=30).read()


def parse(raw):
    root = ET.fromstring(raw)
    out = []
    for e in root.findall('a:entry', NS):
        vid = e.find('yt:videoId', NS).text
        title = (e.find('a:title', NS).text or '').strip()
        pub = (e.find('a:published', NS).text or '')[:10]
        grp = e.find('media:group', NS)
        desc = ''
        views = None
        if grp is not None:
            d = grp.find('media:description', NS)
            desc = (d.text or '').strip() if d is not None else ''
            st = grp.find('media:community/media:statistics', NS)
            views = int(st.get('views')) if st is not None and st.get('views') else None
        out.append({'id': vid, 'title': title, 'published': pub, 'date_ar': ar_date(pub),
                    'thumb': 'https://i.ytimg.com/vi/%s/hqdefault.jpg' % vid,
                    'url': 'https://www.youtube.com/watch?v=%s' % vid,
                    'description': desc, 'views': views})
    return out


def esc(s):
    return (s or '').replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;').replace('"', '&quot;')


def card(v):
    return ('<li class="vid-card"><button class="vid" type="button" data-id="%s" data-title="%s" '
            'aria-label="تشغيل: %s"><span class="vid-thumb"><img src="%s" alt="" width="480" height="360" '
            'loading="lazy" decoding="async"><span class="vid-play" aria-hidden="true"><svg viewBox="0 0 24 24" '
            'width="22" height="22" fill="currentColor" focusable="false"><path d="M8 5l11 7-11 7z"/></svg></span>'
            '</span><span class="vid-t">%s</span></button></li>') % (
        v['id'], esc(v['title']), esc(v['title']), v['thumb'], esc(v['title']))


def main():
    check = '--check' in sys.argv
    os.makedirs(os.path.dirname(DATA), exist_ok=True)
    prev = {}
    if os.path.exists(DATA):
        try:
            prev = json.load(io.open(DATA, encoding='utf-8'))
        except Exception:
            prev = {}
    try:
        vids = parse(fetch())
        stamp = ar_date(__import__('datetime').date.today().isoformat())
        ok = True
    except Exception as e:
        print('WARN تعذّر جلب RSS: %s — هستخدم آخر نسخة محفوظة' % e)
        vids = prev.get('videos', [])
        stamp = prev.get('fetched_ar', '')
        ok = False
    if not vids:
        print('FAIL مفيش فيديوهات ولا نسخة محفوظة'); return 1
    if ok and not check:
        json.dump({'channel': CHANNEL, 'fetched_ar': stamp,
                   'fetched_at': __import__('datetime').datetime.utcnow().isoformat() + 'Z',
                   'count': len(vids), 'videos': vids},
                  io.open(DATA, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    if check:
        print('OK  %d فيديو · آخر تحديث %s' % (len(vids), stamp)); return 0
    h = io.open(PAGE, encoding='utf-8').read()
    grid = '<ul class="vid-grid">%s</ul>' % ''.join(card(v) for v in vids)
    h2 = re.sub(r'<ul class="vid-grid">.*?</ul>', lambda m: grid, h, flags=re.S)
    h2 = re.sub(r'(<span class="num">)[^<]*(</span>)', lambda m: m.group(1) + ar_num(len(vids)) + m.group(2), h2, count=1)
    note = ('<p class="vid-note">آخر تحديث للقائمة: %s — القائمة بتتحدّث وقت البناء من RSS القناة، '
            'وبتاخد آخر ١٥ فيديو (ده حد يوتيوب). أي فيديو مش موجود في الـRSS بيتشال من الصفحة تلقائيًا.</p>') % stamp
    if not ok:
        note = ('<p class="vid-note">آخر تحديث ناجح للقائمة: %s — القناة ما ردّتش وقت البناء ده، '
                'والقائمة دي آخر نسخة محفوظة.</p>') % stamp
    h2 = re.sub(r'<p class="vid-note">.*?</p>', lambda m: note, h2, flags=re.S)
    io.open(PAGE, 'w', encoding='utf-8').write(h2)
    print('OK  %d فيديو · آخر تحديث %s · اتكتب data/videos.json' % (len(vids), stamp))
    return 0


if __name__ == '__main__':
    sys.exit(main())
