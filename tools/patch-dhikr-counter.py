#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""patch-dhikr-counter.py — عدّاد لكل ذكر في صفحات الأذكار (بند ٣)، idempotent.

لكل صفحة adhkar/dh-*.html: يضيف عدّادًا بهدف مأخوذ من حقل «يُقال: ٣» في
data/adhkar-export.json (وإلا الهدف ١). العدّاد بيحفظ على الجهاز (js/jn-dhikr.js).
ألوان: أرضية #E6F2FB · حبر #1A2438 · ذهبي الهوية — كروت فاتحة، مفيش إيموجي.
"""
import glob, io, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AR = "٠١٢٣٤٥٦٧٨٩"

CSS = """<style id="jn-dhikr-css">
.jn-dk{background:#ffffff;border:1px solid #cfe3ec;border-radius:16px;padding:16px;margin:18px 0;text-align:center}
.jn-dk-box{display:flex;align-items:center;justify-content:center;gap:14px}
.jn-dk-btn{display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:132px;min-height:132px;border-radius:50%;border:3px solid #c99a1e;background:#fdf6e3;color:#1a2438;font-family:inherit;cursor:pointer}
.jn-dk-btn:active{background:#f7e9c4}
.jn-dk-n{font-size:38px;font-weight:800;line-height:1;color:#1a2438}
.jn-dk-l{font-size:15px;font-weight:700;color:#6b4d12;margin-top:4px}
.jn-dk-m{font-size:16px;font-weight:700;color:#1a2438;margin:12px 0 8px}
.jn-dk-bar{height:4px;border-radius:99px;background:#dbeaf2;overflow:hidden;margin:0 16px 10px}
.jn-dk-fill{height:100%;background:#c99a1e;border-radius:99px;transition:width .2s}
.jn-dk-reset{min-height:48px;padding:10px 18px;border-radius:12px;border:1.5px solid #cfe3ec;background:#ffffff;color:#1a2438;font-family:inherit;font-size:16px;font-weight:700;cursor:pointer}
.jn-dk-done{border-color:#1d6b45}
.jn-dk-done .jn-dk-btn{border-color:#1d6b45;background:#eaf7f0}
.jn-dk-done .jn-dk-m{color:#1d6b45}
</style>"""

JS_TAG = '<script src="/js/jn-dhikr.js?v=20270102a" defer></script>'


def parse_target(rep):
    if not rep:
        return 1
    digits = re.findall(r"[٠-٩0-9]+", str(rep))
    if not digits:
        return 1
    d = digits[-1]
    n = int(d) if d.isdigit() else int("".join(str(AR.index(c)) for c in d))
    return max(1, min(1000, n))


def run():
    data = json.load(io.open(os.path.join(ROOT, "data", "adhkar-export.json"), encoding="utf-8"))
    targets = {x["id"]: parse_target(x.get("repeat")) for x in data}
    done = skip = miss = 0
    for f in sorted(glob.glob(os.path.join(ROOT, "adhkar", "dh-*.html"))):
        s = io.open(f, encoding="utf-8").read()
        m = re.search(r"dh-\d+", os.path.basename(f))
        if not m:
            miss += 1
            continue
        did = m.group(0)
        tgt = targets.get(did, 1)
        block = '<div data-jn-dhikr data-id="%s" data-target="%d"></div>' % (did, tgt)
        if 'data-jn-dhikr' in s:
            # نشيل البلوك القديم ونحطه في المكان الصح (بعد نص الذكر)
            s = re.sub(r'<div data-jn-dhikr[^>]*></div>\s*', '', s, count=1)
            if '<p class="lead" style="margin-top:16px">' in s:
                s = s.replace('<p class="lead" style="margin-top:16px">', block + '\n<p class="lead" style="margin-top:16px">', 1)
            elif '<p class="lead"' in s:
                idx = s.rfind('<p class="lead"')
                s = s[:idx] + block + '\n' + s[idx:]
            else:
                s = s.replace('</body>', block + '</body>', 1)
        else:
            if '<p class="lead" style="margin-top:16px">' in s:
                s = s.replace('<p class="lead" style="margin-top:16px">', block + '\n<p class="lead" style="margin-top:16px">', 1)
            elif '<p class="lead"' in s:
                idx = s.rfind('<p class="lead"')
                s = s[:idx] + block + '\n' + s[idx:]
            elif "</main>" in s:
                s = s.replace("</main>", block + "\n</main>", 1)
            else:
                miss += 1
                continue
        if "jn-dhikr-css" not in s:
            s = s.replace("</head>", CSS + "</head>", 1)
        if "jn-dhikr.js" not in s:
            s = s.replace("</body>", JS_TAG + "</body>", 1)
        io.open(f, "w", encoding="utf-8").write(s)
        done += 1
    print("عدّادات: %d صفحة اتظبطت · %d متخطّاة · %d مش لاقية main" % (done, skip, miss))
    print("أهداف: " + ", ".join("%s=%d" % (k, v) for k, v in list(targets.items())[:6]) + " …")
    return 0


if __name__ == "__main__":
    sys.exit(run())
