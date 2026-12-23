#!/usr/bin/env python3
"""يولّد counters.json من قراءة طازة من sami-counters — يتشغّل جوه النشر.

قاعدة صارمة: الملف بيعكس اللي الخدمة قالته بالحرف. مفيش أي حاجز «الرقم مبيّنزلش»،
ومفيش كتابة لو القراءة فشلت (الملف القديم بيفضل زي ما هو).
"""
import json, sys, time, urllib.request

SVC = 'https://sami-counters.samisaleh875.workers.dev/api/count'
SITE = 'jannah'
UA = ('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 '
      '(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36')


def read():
    url = '%s?site=%s&internal=1&cb=%d' % (SVC, SITE, int(time.time()))
    req = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept': 'application/json'})
    with urllib.request.urlopen(req, timeout=15) as r:
        d = json.loads(r.read().decode('utf-8'))
    return d if isinstance(d, dict) else None


def main():
    out_path = sys.argv[1] if len(sys.argv) > 1 else 'counters.json'
    try:
        d = read()
    except Exception as e:
        print('gen_counters: القراءة فشلت (%s) — الملف مش هيتغيّر' % e)
        return 0
    if not d:
        print('gen_counters: رد مش مفهوم — الملف مش هيتغيّر')
        return 0
    views = d.get('views', d.get('total'))
    if views is None:
        print('gen_counters: مفيش رقم زيارة في الرد — الملف مش هيتغيّر')
        return 0
    out = {
        'total': int(views),
        'today': int(d.get('today') or 0),
        'dl': int(d.get('downloads') or d.get('installs') or 0),
        'updated': time.strftime('%Y-%m-%dT%H:%M:%S+02:00', time.localtime()),
        'note': 'أرقام حقيقية من الخدمة عند النشر — لا تعتمد على Workers للقراءة',
    }
    json.dump(out, open(out_path, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
    print('gen_counters: %s' % out)
    return 0


if __name__ == '__main__':
    sys.exit(main())
