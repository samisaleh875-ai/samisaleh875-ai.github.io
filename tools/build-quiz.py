#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""build-quiz.py — يولّد data/quiz.json من بيانات الموقع نفسه.

مفيش مصدر خارجي هنا: كل سؤال بيتولّد من ملف جوّه المستودع، فالإجابة مضمونة
ومصدرها مذكور مع السؤال (سورة/آية، كتاب/حديث، مدخل معجم، حدث سيرة).

المصادر:
  quran/{1..114}.html        نص الآيات وأسماء السور (٦٢٣٦ آية)
  data/tafsir-maysir.json    تفسير الآية — الميسر
  mujam/index.html           معاني مفردات القرآن (١٨٠ مدخلًا)
  sira.js                    أحداث السيرة وأدلتها من القرآن
  hadith/index.json          فهرس الأحاديث (١٥٨٤٦)
  hadith/data/books.json     أسماء كتب كل صحيح
  hadith/<c>/<book>.html     نص الحديث كاملًا

الاستخدام:
    python3 tools/build-quiz.py            # يكتب data/quiz.json
    python3 tools/build-quiz.py --check    # يعيد التحقق من الملف الموجود مقابل المصادر
"""
import html
import io
import json
import os
import random
import re
import sys
from collections import Counter, defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "data", "quiz.json")
SEED = 20270101
CHUNK = 30
AR = "٠١٢٣٤٥٦٧٨٩"
DIAC = re.compile("[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640\u06df\u08f0-\u08ff]")
TAILNUM = re.compile(r"\s*[٠-٩]+\s*$")

TRACKS = ["المبتدئ", "التدبر", "السيرة", "الفقه المبسط"]
SLUG = {"المبتدئ": "mubtadi", "التدبر": "tadabbur", "السيرة": "sira", "الفقه المبسط": "fiqh"}
TARGET = {"المبتدئ": 175, "التدبر": 165, "السيرة": 33, "الفقه المبسط": 160}


# أسماء سور فيها خطأ مطبعي في عنوان الصفحة نفسها — تُصحَّح في الاختيارات فقط
NAME_FIX = {"ال عمران": "آل عمران", "سبإ": "سبأ", "النبإ": "النبا"}


def ar(n):
    return "".join(AR[int(c)] for c in str(n))


def strip_diac(s):
    return DIAC.sub("", s)


def norm(s):
    return re.sub(r"\s+", " ", s).strip()


def clean(s):
    """نص ظاهر بلا وسوم ولا مسافات زايدة."""
    return norm(re.sub(r"<[^>]+>", " ", s))


# ─────────────────────────── المصادر ───────────────────────────

def load_quran():
    """[{n, name, ayahs:[(i, text)]}] — النص من صفحات المصحف نفسها."""
    out = []
    for n in range(1, 115):
        p = os.path.join(ROOT, "quran", "%d.html" % n)
        h = io.open(p, encoding="utf-8").read()
        m = re.search(r"<title>سورة ([^<—]+?)\s*—", h)
        if not m:
            sys.exit("اسم السورة مش موجود في %s" % p)
        ayahs = []
        for mm in re.finditer(r'<p class="a"[^>]*id="a(\d+)"[^>]*>(.*?)</p>', h, re.S):
            txt = TAILNUM.sub("", clean(mm.group(2)))
            ayahs.append((int(mm.group(1)), txt))
        out.append({"n": n, "name": m.group(1).strip(), "ayahs": ayahs})
    return out


def load_tafsir():
    d = json.load(io.open(os.path.join(ROOT, "data", "tafsir-maysir.json"), encoding="utf-8"))
    return {(s, a): norm(t) for s, a, t in d["items"]}


def load_mujam():
    h = io.open(os.path.join(ROOT, "mujam", "index.html"), encoding="utf-8").read()
    entries = []
    for m in re.finditer(r"<h2>[٠-٩]+\.\s*(.*?)</h2>(.*?)(?=<h2>|</body>)", h, re.S):
        word = clean(m.group(1))
        block = m.group(2)

        def field(label):
            mm = re.search(r"<li>" + label + r":\s*(.*?)</li>", block, re.S)
            return norm(re.sub(r"<[^>]+>", "", mm.group(1))) if mm else None

        meaning = field("المعنى")
        place = field("الموضع")
        if word and meaning:
            entries.append({"word": word, "meaning": meaning, "place": place})
    return entries


def load_sira():
    s = io.open(os.path.join(ROOT, "sira.js"), encoding="utf-8").read()
    ev = []
    for m in re.finditer(
        r"\{h:'([^']*)',\s*hy:([-\d]+),\s*hm:([-\d]+),\s*hd:([-\d]+),\s*g:'([^']*)',\s*sort:([-\d]+),"
        r"\s*place:'([^']*)',\s*t:'([^']*)',\s*d:'([^']*)',\s*s:(\d+),\s*a:(\d+)\}",
        s, re.S):
        ev.append({"h": m.group(1), "g": m.group(5), "place": m.group(7), "t": m.group(8),
                   "d": m.group(9), "s": int(m.group(10)), "a": int(m.group(11))})
    return ev


def load_hadith():
    """(كتب كل صحيح، أسماء المجموعات، نص كل حديث مع كتابه) من صفحات الأحاديث نفسها."""
    books = json.load(io.open(os.path.join(ROOT, "hadith", "data", "books.json"), encoding="utf-8"))
    colls = {c["key"]: c["name"] for c in
             json.load(io.open(os.path.join(ROOT, "hadith", "data", "collections.json"), encoding="utf-8"))}
    texts = defaultdict(list)  # (مجموعة، رقم الكتاب) -> [(اسم الكتاب، نص الحديث)]
    for coll in ("bukhari", "muslim"):
        d = os.path.join(ROOT, "hadith", coll)
        if not os.path.isdir(d):
            continue
        for f in sorted(os.listdir(d)):
            m = re.match(r"^(\d+)\.html$", f)
            if not m:
                continue
            h = io.open(os.path.join(d, f), encoding="utf-8").read()
            for a in re.finditer(r'<article class="hx-card"[^>]*?data-book="([^"]*)"[^>]*>(.*?)</article>',
                                 h, re.S):
                bname = html.unescape(a.group(1))
                mm = re.search(r'<div class="hx-matn">(.*?)</div>', a.group(2), re.S)
                if not mm:
                    continue
                t = norm(html.unescape(re.sub(r"<[^>]+>", " ", mm.group(1))))
                if len(t) > 60:
                    texts[(coll, m.group(1))].append((bname, t))
    return books, colls, texts


# ─────────────────────────── أدوات التوليد ───────────────────────────

def pick_distinct(rng, pool, correct, k=3):
    """k عناصر مختلفة عن بعضها وعن الصحيح."""
    seen = {correct}
    out = []
    tries = 0
    pool = list(pool)
    while len(out) < k and tries < 4000 and pool:
        tries += 1
        c = rng.choice(pool)
        if c in seen:
            continue
        if any(c in s or s in c for s in seen):
            continue
        seen.add(c)
        out.append(c)
    return out


def mk(rng, track, kind, q, correct, distractors, expl, src, link):
    """يبني سؤالًا ويخلط الاختيارات ببذرة ثابتة."""
    if len(distractors) != 3:
        return None
    opts = distractors + [correct]
    rng.shuffle(opts)
    return {"t": track, "k": kind, "q": q, "o": opts, "a": opts.index(correct),
            "e": expl, "s": src, "l": link}


def build():
    rng = random.Random(SEED)
    quran = load_quran()
    tafsir = load_tafsir()
    mujam = load_mujam()
    sira = load_sira()
    hbooks, hcolls, htexts = load_hadith()

    names = {s["n"]: NAME_FIX.get(s["name"], s["name"]) for s in quran}
    counts = {s["n"]: len(s["ayahs"]) for s in quran}
    ayah_of = {(s["n"], i): t for s in quran for i, t in s["ayahs"]}

    # الآيات اللي نصها فريد (عشان سؤال «من أنهي سورة» ميكونش ملتبس)
    seen = Counter(strip_diac(t) for s in quran for _, t in s["ayahs"])
    uniq = {(s["n"], i) for s in quran for i, t in s["ayahs"] if seen[strip_diac(t)] == 1}

    qs = []

    # ── ١) الآية دي من أنهي سورة؟ (المبتدئ) ──
    cand = [(n, i) for (n, i) in uniq
            if 3 <= len(ayah_of[(n, i)].split()) and 25 <= len(ayah_of[(n, i)]) <= 130]
    rng.shuffle(cand)
    made = 0
    for n, i in cand:
        if made >= TARGET["المبتدئ"] // 2:
            break
        txt = ayah_of[(n, i)]
        ds = pick_distinct(rng, [names[k] for k in names if k != n], names[n])
        q = mk(rng, "المبتدئ", "surah-ayah",
               "الآية دي من أنهي سورة؟\n«%s»" % txt, names[n], ds,
               "الآية %s من سورة %s." % (ar(i), names[n]),
               "سورة %s — الآية %s" % (names[n], ar(i)),
               "/quran/%d.html#a%d" % (n, i))
        if q:
            qs.append(q)
            made += 1

    # ── ٢) كم عدد آيات سورة كذا؟ (المبتدئ) ──
    made = 0
    for n in rng.sample([k for k in names if counts[k] > 2], 60):
        if made >= 40:
            break
        vals = [c for c in counts.values() if c != counts[n]]
        ds = pick_distinct(rng, [ar(c) for c in vals], ar(counts[n]))
        q = mk(rng, "المبتدئ", "ayah-count",
               "كم عدد آيات سورة %s؟" % names[n], ar(counts[n]), ds,
               "سورة %s عدد آياتها %s." % (names[n], ar(counts[n])),
               "سورة %s" % names[n], "/quran/%d.html" % n)
        if q:
            qs.append(q)
            made += 1

    # ── ٣) أكمل الآية (المبتدئ: كلمتان / التدبر: أربع كلمات) ──
    def complete_ayah(track, k, need, lo=0, hi=999):
        made = 0
        pool = [(n, i) for (n, i) in uniq
                if len(ayah_of[(n, i)].split()) >= k + 3 and lo <= len(ayah_of[(n, i)]) <= hi]
        rng.shuffle(pool)
        for n, i in pool:
            if made >= need:
                break
            words = ayah_of[(n, i)].split()
            stem, tail = " ".join(words[:-k]), " ".join(words[-k:])
            dsrc = []
            for _ in range(300):
                m2, j2 = pool[rng.randrange(len(pool))]
                w2 = ayah_of[(m2, j2)].split()
                if len(w2) >= k:
                    dsrc.append(" ".join(w2[-k:]))
            ds = pick_distinct(rng, dsrc, tail)
            q = mk(rng, track, "complete-ayah",
                   "أكمل الآية: «%s …»" % stem, tail, ds,
                   "الآية كاملة: «%s»" % ayah_of[(n, i)],
                   "سورة %s — الآية %s" % (names[n], ar(i)),
                   "/quran/%d.html#a%d" % (n, i))
            if q and " ".join(q["o"][q["a"]].split()) == tail:
                qs.append(q)
                made += 1
        return made

    complete_ayah("المبتدئ", 2, 50, 30, 160)
    complete_ayah("التدبر", 4, 40, 120, 400)

    # ── ٤) معنى الآية إجمالًا — من تفسير الميسر (التدبر) ──
    made = 0
    pool = [(n, i) for (n, i) in uniq
            if (n, i) in tafsir and 40 <= len(tafsir[(n, i)]) <= 150 and len(ayah_of[(n, i)]) <= 200]
    rng.shuffle(pool)
    tpool = [t for t in tafsir.values() if 40 <= len(t) <= 150]
    for n, i in pool:
        if made >= 75:
            break
        corr = tafsir[(n, i)]
        ds = pick_distinct(rng, tpool, corr)
        q = mk(rng, "التدبر", "tafsir",
               "إيه معنى الآية دي إجمالًا؟\n«%s»" % ayah_of[(n, i)], corr, ds,
               "تفسير الميسر: %s" % corr,
               "سورة %s — الآية %s · تفسير الميسر" % (names[n], ar(i)),
               "/quran/%d.html#a%d" % (n, i))
        if q:
            qs.append(q)
            made += 1

    # ── ٥) معنى المفردة — من معجم كلمات القرآن (التدبر) ──
    made = 0
    # المدخل اللي متكرر بكلمتين بمعنيين مختلفين يبقى ملتبس — نستبعده
    wdup = Counter(e["word"] for e in mujam)
    mpool = [e for e in mujam if 20 <= len(e["meaning"]) <= 150 and wdup[e["word"]] == 1]
    mpick = mpool[:]
    rng.shuffle(mpick)
    for e in mpick:
        if made >= 50:
            break
        ds = pick_distinct(rng, [x["meaning"] for x in mpool], e["meaning"])
        q = mk(rng, "التدبر", "word-meaning",
               "إيه معنى «%s» في القرآن؟" % e["word"], e["meaning"], ds,
               "المعنى: %s%s" % (e["meaning"], (" · الموضع: " + e["place"]) if e["place"] else ""),
               "معجم كلمات القرآن — مدخل «%s»" % e["word"], "/mujam/")
        if q:
            qs.append(q)
            made += 1

    # ── ٦) أحداث السيرة (السيرة) ──
    titles = [e["t"] for e in sira]
    for e in sira:
        # أ) الوصف → الحدث
        ds = pick_distinct(rng, [t for t in titles if t != e["t"]], e["t"])
        q = mk(rng, "السيرة", "event-desc",
               "الوصف ده لأي حدث من أحداث السيرة؟\n«%s»" % e["d"], e["t"], ds,
               "%s — %s (%s)." % (e["t"], e["place"], e["h"]),
               "تقويم السيرة · %s" % e["t"], "/seera/timeline.html")
        if q:
            qs.append(q)
        # ب) الحدث → السورة
        sn = names.get(e["s"])
        if sn:
            ds = pick_distinct(rng, [names[k] for k in names if k != e["s"]], sn)
            q = mk(rng, "السيرة", "event-surah",
                   "الحدث ده مرتبط بدليل من أنهي سورة؟\n«%s»" % e["t"], sn, ds,
                   "الدليل: سورة %s — الآية %s." % (sn, ar(e["a"])),
                   "سورة %s — الآية %s" % (sn, ar(e["a"])),
                   "/quran/%d.html#a%d" % (e["s"], e["a"]))
            if q:
                qs.append(q)
        # ج) الآية → الحدث
        at = ayah_of.get((e["s"], e["a"]))
        if at:
            ds = pick_distinct(rng, [t for t in titles if t != e["t"]], e["t"])
            q = mk(rng, "السيرة", "event-ayah",
                   "الآية دي مرتبطة بأنهي حدث من أحداث السيرة؟\n«%s»" % at, e["t"], ds,
                   "%s — %s." % (e["t"], e["place"]),
                   "سورة %s — الآية %s" % (names[e["s"]], ar(e["a"])),
                   "/quran/%d.html#a%d" % (e["s"], e["a"]))
            if q:
                qs.append(q)

    # ── ٧) الحديث ده في أنهي كتاب؟ (الفقه المبسط) ──
    # شرط العدالة: كلمة الكتاب موجودة في المتن، ومفيش كلمة كتاب تاني من نفس
    # الاختيارات موجودة فيه — يعني القارئ يقدر يوصّل للإجابة من نص الحديث.
    def book_kw(name):
        return strip_diac(re.sub(r"^كتاب\s+", "", name or ""))

    def strip_map(t):
        out, pos = [], []
        for i, ch in enumerate(t):
            if not DIAC.match(ch):
                out.append(ch)
                pos.append(i)
        return "".join(out), pos

    def window_with(t, kw, n=300):
        """نافذة من نص الحديث فيها كلمة الكتاب — عشان السؤال يبقى قابل للإجابة."""
        st, pos = strip_map(t)
        idx = st.find(kw)
        if len(t) <= n and idx >= 0:
            return t
        if idx < 0:
            return ("…" + t[-n:]) if len(t) > n else t
        start = max(0, pos[idx] - 110)
        out = t[start:start + n]
        return ("…" if start > 0 else "") + out + ("…" if start + n < len(t) else "")

    made = 0
    keys = sorted(htexts.keys(), key=lambda k: (k[0], int(k[1])))
    rng.shuffle(keys)
    for coll, bnum in keys:
        if made >= TARGET["الفقه المبسط"]:
            break
        entries = htexts[(coll, bnum)]
        bname = entries[0][0]
        kw = book_kw(bname)
        if not kw:
            continue
        sibs = {k2: v["name"] for k2, v in hbooks.get(coll, {}).items()
                if k2 != bnum and v.get("name")}
        fair = []
        for bn, t in entries:
            shown = window_with(t, kw)
            st = strip_diac(shown)
            if kw in st and not any(book_kw(n) and book_kw(n) in st for n in sibs.values()):
                fair.append((bn, shown, st))
        if not fair:
            continue
        rng.shuffle(fair)
        for bn, shown, st in fair[:4]:
            if made >= TARGET["الفقه المبسط"]:
                break
            ds = pick_distinct(rng, [n for n in sibs.values()
                                     if not (book_kw(n) and book_kw(n) in st)], bname)
            q = mk(rng, "الفقه المبسط", "hadith-book",
                   "الحديث ده في أنهي كتاب من %s؟\n«%s»" % (hcolls.get(coll, coll), shown),
                   bname, ds,
                   "الحديث في %s من %s." % (bname, hcolls.get(coll, coll)),
                   "%s — %s" % (hcolls.get(coll, coll), bname),
                   "/hadith/%s/%s" % (coll, bnum))
            if q:
                qs.append(q)
                made += 1

    # ── خلط وترقيم ──
    rng.shuffle(qs)
    seenq = set()
    out = []
    for q in qs:
        if q["q"] in seenq:
            continue
        seenq.add(q["q"])
        q["id"] = "q%04d" % (len(out) + 1)
        out.append(q)

    tracks = []
    for name in TRACKS:
        items = [q for q in out if q["t"] == name]
        if not items:
            continue
        slug = SLUG[name]
        for j, q in enumerate(items):
            q["id"] = "%s-%04d" % (slug, j + 1)
        chunks = []
        for ci in range(0, len(items), CHUNK):
            part = items[ci:ci + CHUNK]
            f = "/data/quiz-%s-%d.json" % (slug, len(chunks) + 1)
            chunks.append({"file": f, "count": len(part), "questions": part})
        tracks.append({"id": slug, "name": name, "count": len(items), "chunks": chunks})

    manifest = {"v": 1, "seed": SEED, "generated": "2027-01-01", "count": len(out),
                "chunk": CHUNK,
                "byTrack": dict(Counter(q["t"] for q in out)),
                "byKind": dict(Counter(q["k"] for q in out)),
                "tracks": [{"id": t["id"], "name": t["name"], "count": t["count"],
                            "files": [c["file"] for c in t["chunks"]],
                            "sizes": [c["count"] for c in t["chunks"]]}
                           for t in tracks]}
    return manifest, tracks


def check(path=OUT):
    """إعادة التحقق: كل إجابة تتطابق مع المصدر، و٤ اختيارات مختلفة، وإجابة واحدة."""
    man = json.load(io.open(path, encoding="utf-8"))
    qs = []
    for t in man["tracks"]:
        got = 0
        for f in t["files"]:
            fp = os.path.join(ROOT, f.lstrip("/"))
            d = json.load(io.open(fp, encoding="utf-8"))
            if d["count"] != len(d["questions"]):
                print("FAIL", f, "count mismatch")
            got += len(d["questions"])
            qs.extend(d["questions"])
        if got != t["count"]:
            print("FAIL", t["id"], "manifest count mismatch", got, t["count"])
    data = {"questions": qs}
    quran = load_quran()
    tafsir = load_tafsir()
    mujam = load_mujam()
    sira = load_sira()
    hbooks, hcolls, htexts = load_hadith()
    names = {s["n"]: NAME_FIX.get(s["name"], s["name"]) for s in quran}
    counts = {s["n"]: len(s["ayahs"]) for s in quran}
    ayah_of = {(s["n"], i): t for s in quran for i, t in s["ayahs"]}
    rev_ayah = {}
    for (n, i), t in ayah_of.items():
        rev_ayah.setdefault(strip_diac(t), set()).add(n)
    bad = 0
    byk = Counter()
    for q in data["questions"]:
        byk[q["k"]] += 1
        o, a = q["o"], q["a"]
        errs = []
        if len(o) != 4:
            errs.append("عدد الاختيارات %d" % len(o))
        if len(set(o)) != 4:
            errs.append("اختيارات مكرّرة")
        if not (0 <= a < len(o)):
            errs.append("مؤشر الإجابة غلط")
        corr = o[a] if 0 <= a < len(o) else None
        if q["k"] == "surah-ayah":
            m = re.search(r"«(.*)»", q["q"], re.S)
            if not m:
                errs.append("مش لاقي نص الآية في السؤال")
            else:
                surahs = rev_ayah.get(strip_diac(norm(m.group(1))), set())
                exp = [k for k, v in names.items() if v == corr]
                if len(surahs) != 1 or not exp or exp[0] not in surahs:
                    errs.append("السورة مش صاحبة الآية")
        elif q["k"] == "ayah-count":
            m = re.search(r"سورة (.*؟)", q["q"])
            nm = m.group(1).rstrip("؟").strip() if m else None
            n = [k for k, v in names.items() if v == nm]
            if not n:
                errs.append("اسم السورة مش معروف")
            elif ar(counts[n[0]]) != corr:
                errs.append("عدد الآيات غلط")
        elif q["k"] == "complete-ayah":
            m = re.search(r"«(.*) …»", q["q"], re.S)
            if not m:
                errs.append("مش لاقي نص السؤال")
            else:
                full = m.group(1) + " " + corr
                if strip_diac(norm(full)) not in rev_ayah:
                    errs.append("الآية المركّبة مش في المصحف")
        elif q["k"] == "tafsir":
            m = re.search(r"«(.*)»", q["q"], re.S)
            key = None
            if m:
                for (n, i), t in ayah_of.items():
                    if norm(t) == norm(m.group(1)):
                        key = (n, i)
                        break
            if not key:
                errs.append("الآية مش موجودة")
            elif tafsir.get(key) != corr:
                errs.append("التفسير مش تفسير الآية دي")
        elif q["k"] == "word-meaning":
            m = re.search(r"«(.*)»", q["q"])
            e = [x for x in mujam if x["word"] == (m.group(1) if m else None)]
            if not e:
                errs.append("المدخل مش موجود")
            elif len(e) > 1:
                errs.append("المدخل متكرر في المعجم (سؤال ملتبس)")
            elif e[0]["meaning"] != corr:
                errs.append("المعنى غلط")
        elif q["k"] in ("event-desc", "event-surah", "event-ayah"):
            if q["k"] == "event-surah":
                if corr not in names.values():
                    errs.append("اسم سورة غلط")
            else:
                if corr not in [e["t"] for e in sira]:
                    errs.append("حدث مش معروف")
        elif q["k"] == "hadith-book":
            coll = [k for k, v in hcolls.items() if v in q["q"]]
            if not coll:
                errs.append("الصحيح مش معروف")
            else:
                ok = any(v.get("name") == corr for v in hbooks.get(coll[0], {}).values())
                if not ok:
                    errs.append("اسم الكتاب مش في الصحيح")
                else:
                    # العدالة: كلمة الكتاب الصح في المتن، وكلمات كتب الاختيارات التانية مش فيه
                    body = strip_diac(q["q"])
                    kw = strip_diac(re.sub(r"^كتاب\s+", "", corr))
                    if kw not in body:
                        errs.append("كلمة الكتاب الصح مش في المتن")
                    for other in o:
                        if other == corr:
                            continue
                        k2 = strip_diac(re.sub(r"^كتاب\s+", "", other))
                        if k2 and k2 in body:
                            errs.append("اختيار غلط كلمته موجودة في المتن: " + other)
        if errs:
            bad += 1
            if bad <= 10:
                print("FAIL", q["id"], q["k"], "؛ ".join(errs))
    print("أسئلة: %d · سيئة: %d" % (len(data["questions"]), bad))
    print("بالمسار:", man.get("byTrack"))
    print("بالنوع:", dict(byk))
    return 1 if bad else 0


if __name__ == "__main__":
    if "--check" in sys.argv:
        i = sys.argv.index("--check")
        sys.exit(check(sys.argv[i + 1] if len(sys.argv) > i + 1 else OUT))
    man, tracks = build()
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    io.open(OUT, "w", encoding="utf-8").write(
        json.dumps(man, ensure_ascii=False, separators=(",", ":")))
    total = 0
    for t in tracks:
        tsz = 0
        for c in t["chunks"]:
            f = os.path.join(ROOT, c["file"].lstrip("/"))
            io.open(f, "w", encoding="utf-8").write(json.dumps(
                {"v": 1, "track": t["name"], "count": c["count"], "questions": c["questions"]},
                ensure_ascii=False, separators=(",", ":")))
            tsz += os.path.getsize(f)
        total += tsz
        print("  %-10s %4d سؤال في %d ملف · %6d بايت (أكبر ملف %d)" % (
            t["id"], t["count"], len(t["chunks"]), tsz,
            max(os.path.getsize(os.path.join(ROOT, c["file"].lstrip("/"))) for c in t["chunks"])))
    print("كتبت %s (%d بايت) + %d ملف (%d بايت)" % (OUT, os.path.getsize(OUT),
          sum(len(t["chunks"]) for t in tracks), total))
    print("بالمسار:", man["byTrack"])
    print("بالنوع:", man["byKind"])
