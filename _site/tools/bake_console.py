# -*- coding: utf-8 -*-
"""يخبز بلوك «الوقت الآن / الهجري / الميلادي / العدّاد» في رئيسية جَنَّة وقت البناء.

ليه: البلوك ده اتكتب بالإيد مرة واحدة (٥:٢٠ ص · الاثنين ١٩ رجب) وفضل ثابت في الـHTML،
فأي زائر أو فاحص من غير جافاسكريبت كان بيشوف ساعة متجمدة وتاريخ إمبارح.
السكربت بيخبز لحظة البناء بتوقيت القاهرة، والجافاسكريبت بيفضل هو اللي بيحرّكها بعد كده.

الاستخدام:  python3 tools/bake_console.py _site
"""
import io
import json
import re
import sys
import datetime

try:
    from zoneinfo import ZoneInfo
    TZ = ZoneInfo("Africa/Cairo")
except Exception:
    TZ = datetime.timezone(datetime.timedelta(hours=2))

AR = "٠١٢٣٤٥٦٧٨٩"
ORDER = [("Fajr", "الفجر"), ("Dhuhr", "الظهر"), ("Asr", "العصر"), ("Maghrib", "المغرب"), ("Isha", "العشاء")]


def ad(x):
    return "".join(AR[int(c)] if c.isdigit() else c for c in str(x))


def main(site):
    path = site.rstrip("/") + "/index.html"
    s = io.open(path, encoding="utf-8").read()
    now = datetime.datetime.now(TZ)

    m = re.search(r'<script type="application/json" id="jnBake7">(.*?)</script>', s, re.S)
    if not m:
        print("WARN: jnBake7 مش موجود — مش هخبز")
        return 0
    try:
        bake = json.loads(m.group(1))
    except Exception as e:
        print("WARN: jnBake7 مش JSON صالح:", e)
        return 0
    key = "%d-%d-%d" % (now.year, now.month, now.day)
    d0 = bake.get(key)
    if not d0:
        print("WARN: مفيش تخبيز لليوم", key)
        return 0

    h = now.hour % 12 or 12
    clock = ad(h) + ":" + ad("%02d" % now.minute) + (" م" if now.hour >= 12 else " ص")

    cur = now.hour * 3600 + now.minute * 60 + now.second
    nxt = None
    for k, nm in ORDER:
        hh, mm = [int(x) for x in d0[k].split(":")[:2]]
        if hh * 3600 + mm * 60 > cur:
            nxt = (k, nm, hh, mm)
            break
    tomorrow = nxt is None
    if tomorrow:
        hh, mm = [int(x) for x in d0["Fajr"].split(":")[:2]]
        nxt = ("Fajr", "الفجر", hh, mm)
    left = nxt[2] * 3600 + nxt[3] * 60 - cur + (86400 if tomorrow else 0)
    cd = "%s:%s:%s" % (ad("%02d" % (left // 3600)), ad("%02d" % ((left % 3600) // 60)), ad("%02d" % (left % 60)))

    hdate = "%s، %s" % (d0.get("weekday", ""), d0.get("hijri", ""))
    gdate = "%s، %s" % (d0.get("weekday", ""), d0.get("greg", ""))

    hits = 0
    for pat, val in [
        (r'(<div class="clock" id="clock">)[^<]*(</div>)', clock),
        (r'(<div class="cd" id="hdate">)[^<]*(</div>)', hdate),
        (r'(<div class="cd" id="jndNext">)[^<]*(</div>)', "باقي على " + nxt[1] + " " + cd),
        (r'(<div class="cd g" id="gdate">)[^<]*(</div>)', gdate),
    ]:
        s, n = re.subn(pat, lambda mm, v=val: mm.group(1) + v + mm.group(2), s, count=1)
        if n == 0:
            print("WARN: مش لاقي العنصر", pat[:40])
        hits += n

    io.open(path, "w", encoding="utf-8").write(s)
    print("خبزت الساعة %s · %s · %s · باقي على %s %s — عناصر: %d" % (clock, hdate, gdate, nxt[1], cd, hits))
    return hits


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "_site")
