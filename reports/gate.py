#!/usr/bin/env python3
"""بوابة النشر — فحص اللايف بعد كل بناء.

الفكرة: قبل أي دفع بنحفظ «خط الأساس» في reports/baseline.json (بصمة كل صفحة حرجة).
بعد البناء بنشغّل نفس الفحص على اللايف. أي فحص كان ناجح وبقى فاشل = الدفعة مرفوضة
والرجوع للكوميت اللي قبلها فورًا.

الاستخدام:
  python3 reports/gate.py --write      # يبني baseline.json من اللايف الحالي
  python3 reports/gate.py              # يقارن اللايف بالـbaseline (exit 1 لو فيه فشل)
"""
import hashlib, json, os, sys, urllib.request, urllib.error

ROOT = os.path.dirname(os.path.abspath(__file__))
BASE = os.path.join(ROOT, "baseline.json")
SITE = "https://samisaleh875-ai.github.io"
COUNTERS = "https://sami-counters.samisaleh875.workers.dev/?site=quran"

# الصفحات الحرجة: لازم تفضل بنفس البصمة إلا لو الباتش بيخصها (وقتها بتتحدّث في الـbaseline)
PAGES = ["/", "/quran/", "/hadith/", "/prayer-times/", "/maktaba/", "/kids/",
         "/radio.html", "/offline.html", "/js/jn-bar.js", "/sw.js", "/js/palette.js"]


def get(url, timeout=25):
    req = urllib.request.Request(url, headers={"Cache-Control": "no-cache", "User-Agent": "jannah-gate/1"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.status, r.read()


def fingerprint(path):
    code, body = get(SITE + path + ("&" if "?" in path else "?") + "cb=gate")
    return {"url": path, "status": code,
            "bytes": len(body), "sha256": hashlib.sha256(body).hexdigest()[:8]}


def counters():
    code, body = get(COUNTERS)
    d = json.loads(body.decode("utf-8", "replace"))
    return {"status": code,
            "visits": d.get("visits"), "today": d.get("today"),
            "downloads": d.get("downloads", d.get("dl"))}


def sitemap_sample(n=15):
    code, body = get(SITE + "/sitemap.xml")
    locs = []
    txt = body.decode("utf-8", "replace")
    import re
    for m in re.finditer(r"<loc>([^<]+)</loc>", txt):
        locs.append(m.group(1).strip())
    step = max(1, len(locs) // n)
    bad = []
    for u in locs[::step][:n]:
        try:
            c, _ = get(u)
            if c != 200:
                bad.append([u, c])
        except Exception as e:
            bad.append([u, str(e)])
    return {"sitemap_urls": len(locs), "checked": min(n, len(locs)), "bad": bad}


def snapshot():
    snap = {"pages": {p: fingerprint(p) for p in PAGES},
            "counters": counters(),
            "sitemap": sitemap_sample()}
    return snap


def compare(base, now):
    fails = []
    for p, b in base["pages"].items():
        n = now["pages"].get(p)
        if not n:
            fails.append([p, "مش موجود في الفحص الجديد"]); continue
        if n["status"] != 200:
            fails.append([p, "الحالة %s مش 200" % n["status"]])
        elif n["sha256"] != b["sha256"] and not b.get("may_change"):
            fails.append([p, "البصمة اتغيرت %s → %s (%d→%d بايت)" % (b["sha256"], n["sha256"], b["bytes"], n["bytes"])])
    bc, nc = base["counters"], now["counters"]
    for k in ("visits", "today"):
        if isinstance(bc.get(k), int) and isinstance(nc.get(k), int) and nc[k] < bc[k]:
            fails.append(["counters:" + k, "نزل من %s لـ%s" % (bc[k], nc[k])])
    if not isinstance(nc.get("visits"), int):
        fails.append(["counters", "العداد مش بيرجّع رقم"])
    if now["sitemap"]["bad"]:
        fails.append(["sitemap", "روابط راجعة غير 200: %s" % now["sitemap"]["bad"][:5]])
    return fails


def main():
    if "--write" in sys.argv:
        snap = snapshot()
        json.dump(snap, open(BASE, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        print("baseline كتب %d صفحة · عدادات %s" % (len(snap["pages"]), snap["counters"]))
        return 0
    base = json.load(open(BASE, encoding="utf-8"))
    now = snapshot()
    fails = compare(base, now)
    total = len(base["pages"]) + 3
    print("بوابة اللايف: %d ناجح / %d — %d فشل" % (total - len(fails), total, len(fails)))
    for f in fails:
        print("FAIL", f[0], "—", f[1])
    json.dump({"ok": not fails, "fails": fails, "now": now},
              open(os.path.join(ROOT, "last-run.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    return 1 if fails else 0


if __name__ == "__main__":
    sys.exit(main())
