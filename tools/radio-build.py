#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""radio-build — يبني صفحة /radio/ من ملف بيانات واحد.

    python3 tools/radio-build.py radio            # يبني ويختبر
    python3 tools/radio-build.py radio --no-net   # يبني من غير فحص الروابط

الملف: radio/stations.json — الاسم · الدولة · النوع · رابط البث · الترتيب · البوابة الرسمية.
الصفحة (radio/index.html) فيها علامتين: RADIO:GRID وRADIO:CONTROLS. السكربت بيمسح اللي
بينهم ويكتب من الملف. مفيش تعديل بالإيد على الشبكة ولا على أزرار المشغّل.

قواعد مفروضة (بيفشل البناء لو اتكسرت):
  • الترتيب: القاهرة ١ · السعودية ٢ · بعدهم قرآن كريم ومصر قبل غيرهم.
  • صفر أزرار مفضلة (مفيش .rd-fav ولا data-fav).
  • كل محطة ليها رابط بث بترجع ٢٠٠ (اتجاهل البوابات اللي ليها رابط رسمي بس).
"""
import json
import os
import re
import sys
import urllib.request

BEGIN_GRID = "<!-- RADIO:GRID:BEGIN -->"
END_GRID = "<!-- RADIO:GRID:END -->"
BEGIN_CTL = "<!-- RADIO:CONTROLS:BEGIN -->"
END_CTL = "<!-- RADIO:CONTROLS:END -->"

AR = "٠١٢٣٤٥٦٧٨٩"


def ar(n):
    return "".join(AR[int(c)] if c.isdigit() else c for c in str(n))


# ============ الترتيب: القاعدة هنا، مش في الـHTML ============
TYPE_RANK = {"live": 0, "mushaf": 1, "tartil": 2, "tafsir": 3, "adhkar": 4,
             "sira": 5, "langs": 6, "other": 7, "gate": 8}
COUNTRY_RANK = {"مصر": 0, "السعودية": 1}


def sort_key(s):
    if s["id"] == "station-cairo":
        return (0, 0)
    if s["id"] == "station-saudi":
        return (0, 1)
    return (1, TYPE_RANK.get(s.get("type", ""), 9), COUNTRY_RANK.get(s.get("country", ""), 9),
            s.get("order", 999))


def load(path):
    d = json.load(open(path, encoding="utf-8"))
    st = sorted(d["stations"], key=sort_key)
    for i, s in enumerate(st):
        s["order"] = i + 1
    return st


# ============ توليد الشبكة ============
def station_html(s):
    badge = ""
    if s.get("gate"):
        badge = '<a class="rd-st-ext" href="%s" target="_blank" rel="noopener" aria-label="الموقع الرسمي">↗</a>' % s["gate"]
    if s.get("src"):
        inner = ('<button type="button" class="rd-station-main" data-id="%s" data-src="%s" data-fmt="%s">'
                 '<span class="rd-st-play" aria-hidden="true">▶</span>'
                 '<span class="rd-st-tx"><span class="rd-st-name">%s</span>'
                 '<span class="rd-st-sub">%s</span></span></button>') % (
            s["id"], s["src"], s.get("format", "mp3"), s["name"], s.get("entity", ""))
    else:
        inner = ('<a class="rd-station-main" href="%s" target="_blank" rel="noopener" style="text-decoration:none">'
                 '<span class="rd-st-play rd-st-ext" aria-hidden="true">↗</span>'
                 '<span class="rd-st-tx"><span class="rd-st-name">%s</span>'
                 '<span class="rd-st-sub">%s</span></span></a>') % (
            s.get("gate", "#"), s["name"], s.get("entity", ""))
    return ('<div class="rd-station" data-kind="%s" data-cat="%s" data-id="%s" data-name="%s">\n'
            '        %s%s\n      </div>') % (
        "live" if s.get("src") else "gate", s.get("type", "live"), s["id"], s["name"], inner, badge)


CONTROLS = """<div class="rd-ctl rd-ctl-big" role="group" aria-label="تحكم المشغّل">
        <button type="button" class="rd-bigbtn" id="rdBtnPlay">▶ تشغيل</button>
        <button type="button" class="rd-bigbtn rd-bigbtn2" id="rdBtnPause">⏸ إيقاف مؤقت</button>
        <button type="button" class="rd-bigbtn rd-bigbtn2" id="rdBtnVolUp" aria-label="صوت أعلى">🔊 صوت +</button>
        <button type="button" class="rd-bigbtn rd-bigbtn2" id="rdBtnVolDown" aria-label="صوت أقل">🔉 صوت −</button>
      </div>
      <label class="rd-volrow" for="rdVol"><span>الصوت</span>
        <input id="rdVol" type="range" min="0" max="1" step="0.01" value="0.9" aria-label="مستوى الصوت">
      </label>
      <script>
      (function(){
        var play=document.getElementById('rdPlay'), vol=document.getElementById('rdVol');
        function click(el){ if(el) el.click(); }
        document.getElementById('rdBtnPlay').addEventListener('click',function(){ click(play); });
        document.getElementById('rdBtnPause').addEventListener('click',function(){ if(play && play.getAttribute('aria-pressed')==='true') click(play); });
        document.getElementById('rdBtnVolUp').addEventListener('click',function(){ if(vol){ vol.value=Math.min(1,(parseFloat(vol.value)||0)+0.1); vol.dispatchEvent(new Event('input',{bubbles:true})); } });
        document.getElementById('rdBtnVolDown').addEventListener('click',function(){ if(vol){ vol.value=Math.max(0,(parseFloat(vol.value)||0)-0.1); vol.dispatchEvent(new Event('input',{bubbles:true})); } });
      })();
      </script>"""

BIGBTN_CSS = """/* أزرار المشغّل الكبيرة — ١ يناير ٢٠٢٧ (طلب سامي: أزرار كبيرة مقروءة) */
.rd-ctl-big{display:flex;flex-wrap:wrap;gap:10px;margin-top:14px}
.rd-bigbtn{flex:1 1 150px;min-height:56px;font:inherit;font-size:19px;font-weight:800;border-radius:14px;
  border:2px solid #0b2035;background:#0b2035;color:#fff;cursor:pointer;padding:12px 16px}
.rd-bigbtn2{background:#fff;color:#0b2035}
.rd-bigbtn:active{transform:translateY(1px)}
.rd-volrow{display:flex;align-items:center;gap:12px;margin-top:12px;font-size:17px;font-weight:700;color:#0b2035}
.rd-volrow input[type=range]{flex:1 1 auto;height:28px}
"""


def build(site):
    path = os.path.join(site, "index.html")
    s = open(path, encoding="utf-8").read()
    stations = load(os.path.join(site, "stations.json"))

    grid = "\n      ".join(station_html(x) for x in stations)

    # العلامات: أول مرة بندخلها حوالين الـgrid الموجود
    if BEGIN_GRID not in s:
        # الجريد الحقيقي = rdLiveGrid (فيه كمان ذكر لـrd-grid في الستايل والسكربت)
        anchor = s.find('id="rdLiveGrid"')
        if anchor >= 0:
            i = s.rfind('<div', 0, anchor)
        else:
            i = s.find('<div class="rd-grid">')
        if i < 0:
            print("FAIL: مفيش rd-grid في الصفحة")
            return 1
        # نطابق div الجريد بالمعدود — مش بأول </div> ولا بآخر واحد
        depth = 0
        k = -1
        for m in re.finditer(r"<div\b|</div>", s[i:]):
            depth += 1 if m.group(0).startswith("<div") else -1
            if depth == 0:
                k = i + m.end()
                break
        if k < 0:
            print("FAIL: مش لاقي آخر الجريد")
            return 1
        s = s[:i] + BEGIN_GRID + '\n      <div class="rd-grid">\n      ' + END_GRID + s[k:]
    if BEGIN_CTL not in s:
        # نحط أزرار المشغّل الكبيرة محل صف التحكم القديم
        m = re.search(r'<div class="rd-ctl"[^>]*>.*?</div>', s, re.S)
        if m:
            s = s[:m.start()] + BEGIN_CTL + '\n      ' + END_CTL + s[m.end():]
        else:
            print("WARN: مفيش rd-ctl — الأزرار الكبيرة ما اتحطتش")
    if 'rd-ctl-big' not in s.split('</style>')[0]:
        s = s.replace('</style>', BIGBTN_CSS + '</style>', 1)

    s = re.sub(re.escape(BEGIN_GRID) + r'.*?' + re.escape(END_GRID),
               BEGIN_GRID + '\n      <div class="rd-grid">\n      ' + grid + '\n      </div>\n      ' + END_GRID,
               s, flags=re.S)
    s = re.sub(re.escape(BEGIN_CTL) + r'.*?' + re.escape(END_CTL),
               BEGIN_CTL + '\n      ' + CONTROLS + '\n      ' + END_CTL, s, flags=re.S)

    # صفر مفضلة: أي زر مفضلة في القالب بيتشال
    s = re.sub(r'<button[^>]*class="[^"]*rd-fav[^"]*"[^>]*>.*?</button>\s*', '', s, flags=re.S)
    s = re.sub(r'<(\w+)[^>]*data-fav="[^"]*"[^>]*>.*?</\1>\s*', '', s, flags=re.S)
    # قواعد .rd-fav في الستايل بقت كود ميت — تتشال مع الزرار
    s = re.sub(r'(?m)^[^\n{}]*\.rd-fav[^{}]*\{[^{}]*\}\s*', '', s)
    s = re.sub(r'[^{}\n]*\.rd-fav[^{}]*\{[^{}]*\}', '', s)

    open(path, "w", encoding="utf-8").write(s)
    print("بنيت %d محطة في %s" % (len(stations), path))
    return 0


def test(site, net=True):
    path = os.path.join(site, "index.html")
    s = open(path, encoding="utf-8").read()
    stations = load(os.path.join(site, "stations.json"))
    fails = []

    # ١) أول محطة = القاهرة
    m = re.search(re.escape(BEGIN_GRID) + r'.*?data-id="([^"]+)"', s, re.S)
    first = m.group(1) if m else "?"
    ok = first == "station-cairo"
    print("%s أول محطة = %s" % ("PASS" if ok else "FAIL", first))
    if not ok:
        fails.append("first-station")

    # ٢) صفر مفضلة
    favs = s.count('class="rd-fav"') + s.count("data-fav")
    print("%s أزرار المفضلة = %s (لازم ٠)" % ("PASS" if favs == 0 else "FAIL", ar(favs)))
    if favs:
        fails.append("fav")

    # ٣) أزرار المشغّل الأربعة + شريط الصوت
    for el, label in (("rdBtnPlay", "تشغيل"), ("rdBtnPause", "إيقاف مؤقت"),
                      ("rdBtnVolUp", "صوت +"), ("rdBtnVolDown", "صوت −")):
        ok = ('id="%s"' % el) in s
        print("%s زرار %s" % ("PASS" if ok else "FAIL", label))
        if not ok:
            fails.append(el)
    ok = 'id="rdVol" type="range"' in s
    print("%s شريط الصوت ظاهر" % ("PASS" if ok else "FAIL"))
    if not ok:
        fails.append("volume")

    # ٤) كل رابط بث بيرجع ٢٠٠
    if net:
        for st in stations:
            src = st.get("src")
            if not src:
                print("SKIP %s — بوابة رسمية بس" % st["name"][:30])
                continue
            try:
                req = urllib.request.Request(src, headers={"User-Agent": "jannat-radio-check/1",
                                                           "Range": "bytes=0-2047"})
                r = urllib.request.urlopen(req, timeout=20)
                ct = r.headers.get("Content-Type", "")
                ok = r.status in (200, 206) and ("audio" in ct or "mpegurl" in ct or "video" in ct)
                print("%s %s · %s · %s" % ("PASS" if ok else "FAIL", st["name"][:30], r.status, ct[:24]))
                if not ok:
                    fails.append("stream:" + st["id"])
            except Exception as e:
                print("FAIL %s · %s" % (st["name"][:30], str(e)[:60]))
                fails.append("stream:" + st["id"])

    print("\nالنتيجة: %s" % ("كل الفحوص نجحت ✓" if not fails else "فشل: " + ", ".join(fails)))
    return 0 if not fails else 1


if __name__ == "__main__":
    site = sys.argv[1] if len(sys.argv) > 1 else "radio"
    net = "--no-net" not in sys.argv
    rc = build(site)
    if rc == 0:
        rc = test(site, net)
    sys.exit(rc)
