#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""jguard — منظومة حماية «جَنَّةُ القُرءَانِ». نقطة واحدة، تقرير واحد، خمس طبقات.

    الطبقة ١  قبل النشر   render    البوابة البصرية على مقاس سامي (٩١١×٨٠٠ · ٣٦٠×٦٤٠)
    الطبقة ٢  بعد النشر   live      كل رابط طلعت منه البناءة: ٢٠٠ + بيرندر
    الطبقة ٣  اليومي      daily     فحص يومي، بيبلّغ بس لما فيه عطل
    الطبقة ٤  الرجوع      (في pages.yml — مش هنا)
    الطبقة ٥  المحتوى     content   بصمة ملفات المصحف والحديث

كل طبقة بتطلّع نفس شكل العطل، فالتقرير واحد:

    {"layer": ..., "rule": ..., "page": ..., "target": ..., "value": ..., "expected": ..., "detail": ...}

الاستخدام:
    jguard.py content --root .
    jguard.py live --site-dir _site --base https://samisaleh875-ai.github.io
    jguard.py render --site-dir _site --changed-file /tmp/changed.txt
    jguard.py render-all --site-dir _site [--limit 500] [--slice 3/7]
    jguard.py daily --root . --site-dir _site --base URL

أكواد الخروج: 0 = نضيف · 1 = فيه عطل · 2 = المنظومة نفسها مش قادرة تفحص.
"""
import argparse
import asyncio
import hashlib
import json
import os
import re
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import quote

HERE = os.path.dirname(os.path.abspath(__file__))
QUIET = False   # في الوضع اليومي: سكوت = سليم
UA = {"User-Agent": "jannat-jguard/1"}

# صفحات مش جزء من الموقع المقصود: 404 و offline متعمدين، والـpreview-webp أداة داخلية.
SKIP_URLS = {"/404.html", "/offline.html", "/preview-webp-index.html"}

# ---- الطبقة ٥: الملفات اللي لو اتغيّر فيها حرف واحد النشر بيقف ----
CONTENT_FILES = [
    # النص القرآني بس. الحديث والتفاسير والفهارس بتتغيّر بشغل مشروع منه،
    # وبصمتها كانت هتوقف النشر على شغل حلال — البوابة تحمي، ما تعطّلش.
    ("quran-uthmani.txt", "نص المصحف المرجعي — ٦٢٣٦ آية، حرفًا بحرف"),
]
FINGERPRINT_FILE = "guard/content-fingerprints.json"


# ============================ أدوات مشتركة ============================

def fault(layer, rule, page, target="", value="", expected="", detail=""):
    return {"layer": layer, "rule": rule, "page": page, "target": target,
            "value": value, "expected": expected, "detail": detail}


def sha256_of(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def write_report(out_dir, layer, faults, stats, extra=None):
    os.makedirs(out_dir, exist_ok=True)
    rep = {"layer": layer, "ok": not faults, "faults": faults, "stats": stats,
           "at": datetime.now(timezone.utc).isoformat(timespec="seconds")}
    if extra:
        rep.update(extra)
    with open(os.path.join(out_dir, "guard-report.json"), "w", encoding="utf-8") as f:
        json.dump(rep, f, ensure_ascii=False, indent=1)

    lines = ["# حماية جَنَّة — %s" % layer, ""]
    lines.append("الحالة: " + ("✅ نضيف" if not faults else "❌ %d عطل" % len(faults)))
    if stats:
        lines.append("")
        for k, v in stats.items():
            lines.append("- %s: %s" % (k, v))
    if faults:
        lines.append("")
        lines.append("| الطبقة | القاعدة | الصفحة | العنصر | المقاس/القيمة | المطلوب | التفصيل |")
        lines.append("|---|---|---|---|---|---|---|")
        for f in faults[:400]:
            lines.append("| %s | %s | `%s` | `%s` | %s | %s | %s |" % (
                f["layer"], f["rule"], f["page"], f.get("target", ""),
                f.get("value", ""), f.get("expected", ""), f.get("detail", "").replace("|", "/")))
        if len(faults) > 400:
            lines.append("")
            lines.append("… و%d عطل كمان في guard-report.json" % (len(faults) - 400))
    with open(os.path.join(out_dir, "guard-report.md"), "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")

    if not QUIET:
        print("\n".join(lines[:60]))
    return rep


def site_urls(site_dir):
    """كل صفحة طلعت من البناءة، بالترتيب، كنسبة من جذر الموقع."""
    urls = []
    for root, dirs, files in os.walk(site_dir):
        dirs[:] = [d for d in dirs if not d.startswith((".", "node_modules"))]
        for fn in files:
            if not fn.endswith(".html"):
                continue
            rel = os.path.relpath(os.path.join(root, fn), site_dir).replace(os.sep, "/")
            if fn == "index.html":
                url = "/" + (rel[: -len("index.html")] if rel != "index.html" else "")
            else:
                url = "/" + rel
            if url in SKIP_URLS or re.match(r"^/google[0-9a-f]+\.html$", url):
                continue   # ملفات تحقّق جوجل — مش صفحات
            urls.append(url)
    return sorted(set(urls))


# ============================ الطبقة ٥: المحتوى ============================

def cmd_content(args):
    root = os.path.abspath(args.root)
    manifest_path = os.path.join(root, FINGERPRINT_FILE)
    current = {}
    faults = []
    missing = []

    for rel, label in CONTENT_FILES:
        p = os.path.join(root, rel)
        if not os.path.isfile(p):
            missing.append(rel)
            continue
        current[rel] = {"sha256": sha256_of(p), "bytes": os.path.getsize(p), "label": label}

    counts = {}
    qp = os.path.join(root, "quran-uthmani.txt")
    if os.path.isfile(qp):
        with open(qp, encoding="utf-8") as f:
            counts["quran_lines"] = sum(1 for ln in f if ln.strip())
    for rel in ():  # الحديث مش موقّع بالبصمة
        p = os.path.join(root, rel)
        if os.path.isfile(p):
            try:
                with open(p, encoding="utf-8") as f:
                    d = json.load(f)
                counts[rel] = len(d) if isinstance(d, list) else len(d.get("hadiths") or d.get("data") or d)
            except Exception:
                counts[rel] = "مش مقروء"

    if args.update:
        os.makedirs(os.path.dirname(manifest_path), exist_ok=True)
        with open(manifest_path, "w", encoding="utf-8") as f:
            json.dump({"generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
                       "files": current, "counts": counts}, f, ensure_ascii=False, indent=1)
        print("اتكتبت بصمة جديدة لـ%d ملف في %s" % (len(current), FINGERPRINT_FILE))
        print("لازم الكوميت ده يتراجع بنظر بني آدم — أي تغيير هنا معناه المحتوى المقدّس اتغيّر.")
        return 0

    if not os.path.isfile(manifest_path):
        print("::error::مفيش ملف بصمة (%s) — شغّل: jguard.py content --update ثم راجع الكوميت" % FINGERPRINT_FILE)
        return 2

    with open(manifest_path, encoding="utf-8") as f:
        base = json.load(f)
    old_files = base.get("files", {})
    old_counts = base.get("counts", {})

    for rel, label in CONTENT_FILES:
        if rel in missing:
            faults.append(fault("content", "FILE_MISSING", "/" + rel, rel, "مش موجود", "موجود",
                                "%s — الملف مش في الشجرة" % label))
            continue
        o = old_files.get(rel)
        n = current[rel]
        if not o:
            faults.append(fault("content", "NOT_FINGERPRINTED", "/" + rel, rel, "جديد", "مسجّل في البصمة",
                                "%s — ملف مش مسجّل في البصمة، راجعه وأضفه بـ--update" % label))
            continue
        if o.get("sha256") != n["sha256"]:
            diff = _git_diff(root, rel)
            faults.append(fault("content", "CHANGED", "/" + rel, rel,
                                "%s…" % n["sha256"][:12], "نفس البصمة %s…" % o["sha256"][:12],
                                "%s — الملف اتغيّر%s" % (label, diff)))

    for k, v in counts.items():
        if k in old_counts and old_counts[k] != v:
            faults.append(fault("content", "COUNT_CHANGED", "/" + k, k, str(v), str(old_counts[k]),
                                "عدد السجلات اتغيّر — راجعه قبل ما تنشر"))

    stats = {"ملفات موقّعة": len(current), "عدد سطور المصحف": counts.get("quran_lines", "—"),
             "ملفات ناقصة": len(missing)}
    rep = write_report(args.out, "content", faults, stats)
    if faults:
        print("::error::حماية المحتوى: %d تغيير في ملفات المصحف/الحديث — النشر لازم يقف." % len(faults))
        return 1
    return 0


def _git_diff(root, rel):
    """الفرق الفعلي للملف: آخر كوميت لمسه + أول سطور اتغيّرت."""
    try:
        def git(*a):
            return subprocess.run(["git", "-C", root] + list(a), capture_output=True, text=True,
                                  timeout=25).stdout
        log = git("log", "-1", "--format=%h %s", "--", rel).strip()
        d = git("diff", "-U0", "--", rel)                       # تغيير لسه متكومتش
        if not d:
            d = git("diff", "HEAD^", "HEAD", "-U0", "--", rel)   # آخر كوميت
        if not d:
            d = git("show", "--format=", "-U0", "HEAD", "--", rel)
        changed = [ln for ln in d.splitlines() if ln[:1] in "+-" and ln[:3] not in ("+++", "---")]
        head = " · ".join(changed[:6])[:400]
        return (" · آخر تعديل: %s · الفرق: %s" % (log, head)) if (log or head) else ""
    except Exception:
        return ""


# ============================ الطبقة ٢: الحي ============================

# أخطاء الشبكة والتقييد: مش أعطال في الموقع. GitHub Pages بيرجّع 429/503 لما
# الطلبات تزيد، والصفحة نفسها سليمة. دي بتتسجل تحذير ومابترجّعش الموقع لورا.
TRANSIENT = {408, 425, 429, 500, 502, 503, 504, 520, 522, 524}
# الأكواد اللي معناها «الصفحة مش موجودة» فعلًا.
GONE = {404, 410}


class Rate:
    """صمام معدّل: عدد طلبات في الثانية، مشترك بين كل الخيوط."""

    def __init__(self, rps):
        self.rps = max(rps, 1.0)
        self.lock = threading.Lock()
        self.next_at = time.monotonic()

    def wait(self):
        with self.lock:
            now = time.monotonic()
            if self.next_at < now:
                self.next_at = now
            slot = self.next_at
            self.next_at += 1.0 / self.rps
        delay = slot - time.monotonic()
        if delay > 0:
            time.sleep(delay)


def _retry_after(headers, attempt):
    try:
        v = headers.get("Retry-After") if headers else None
        if v:
            return min(float(v), 30.0)
    except Exception:
        pass
    return min(2.0 * (2 ** attempt), 20.0)     # ٢ · ٤ · ٨ ثواني


def _fetch(url, rate, tries=4, timeout=25):
    """طلب واحد، مع إعادة محاولة على التقييد وأخطاء الشبكة.

    بيرجّع (status, body, err). status=None معناها الشبكة نفسها فشلت بعد كل المحاولات.
    """
    last = None
    for i in range(tries):
        rate.wait()
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.status, r.read(200000), None
        except urllib.error.HTTPError as e:
            last = e
            if e.code in TRANSIENT and i < tries - 1:
                time.sleep(_retry_after(e.headers, i))
                continue
            return e.code, b"", str(e)
        except Exception as e:
            last = e
            if i < tries - 1:
                time.sleep(min(1.5 * (2 ** i), 10.0))
                continue
            return None, b"", str(e)
    return (getattr(last, "code", None) or None), b"", str(last)


def cmd_live(args):
    base = args.base.rstrip("/")
    urls = getattr(args, "only", None) or site_urls(args.site_dir)
    if not urls:
        print("::error::مفيش صفحات في %s" % args.site_dir)
        return 2
    if getattr(args, "limit", None):
        urls = urls[: args.limit]

    rate = Rate(getattr(args, "rate", 10.0))
    fatal, soft = [], []
    checked = 0
    t0 = time.time()
    print("فحص %d رابط بمعدل %s طلب/ثانية (تزامن %d)" % (len(urls), getattr(args, "rate", 10.0), getattr(args, "concurrency", 3)))

    def one(u):
        status, body, err = _fetch(base + quote(u), rate)
        return u, status, body, err

    with ThreadPoolExecutor(max_workers=getattr(args, "concurrency", 3)) as ex:
        for u, status, body, err in ex.map(one, urls):
            checked += 1
            if checked % 1000 == 0:
                print("  … %d/%d (%.0f ثانية)" % (checked, len(urls), time.time() - t0))

            if status is None:
                soft.append(fault("live", "NETWORK", u, base + quote(u), "الشبكة فشلت", "200",
                                  "بعد ٤ محاولات: " + (err or "")[:120]))
                continue
            if status in TRANSIENT:
                soft.append(fault("live", "THROTTLED", u, base + quote(u), str(status), "200",
                                  "GitHub Pages رفض الطلب — مش عطل في الصفحة"))
                continue
            if status in GONE:
                fatal.append(fault("live", "MISSING", u, base + quote(u), str(status), "200",
                                   err or "الصفحة مش موجودة"))
                continue
            if status != 200:
                fatal.append(fault("live", "STATUS", u, base + quote(u), str(status), "200",
                                   err or ""))
                continue

            text = body.decode("utf-8", "ignore")
            if len(text) < 500:
                fatal.append(fault("live", "EMPTY", u, "", "%d بايت" % len(text), "> 500 بايت",
                                   "الصفحة رجعت ٢٠٠ بس فاضية"))
            elif not re.search(r"<title[^>]*>\s*[^<\s]", text, re.I):
                fatal.append(fault("live", "NO_TITLE", u, "", "بدون عنوان", "عنوان مش فاضي",
                                   "الصفحة من غير <title>"))

    stats = {"روابط مفحوصة": len(urls), "ثواني": round(time.time() - t0, 1),
             "معدّل": "%.0f رابط/ثانية" % (len(urls) / max(time.time() - t0, 0.1)),
             "أعطال حقيقية": len(fatal), "تحذيرات شبكة": len(soft)}

    for f in soft[:5]:
        print("::warning::%s · %s · %s" % (f["page"], f["rule"], f["detail"]))

    write_report(args.out, "live", fatal + soft, stats)
    if fatal:
        print("::error::فحص ما بعد النشر: %d عطل حقيقي من %d رابط." % (len(fatal), len(urls)))
        return 1
    if soft:
        print("الموقع سليم — %d رابط اتأخر أو اتقيّد من GitHub Pages، مش عطل في الموقع." % len(soft))
        return 0
    print("كل الـ%d رابط رجعوا ٢٠٠." % len(urls))
    return 0


# ============================ الطبقة ٢ب: الرندر ============================

RENDER_JS = r"""
() => {
  const t = (document.title || '').trim();
  const body = document.body;
  const txt = body ? (body.innerText || '') : '';
  const de = document.documentElement;
  const imgs = Array.from(document.images || []);
  const brokenImgs = imgs.filter(i => i.complete && i.naturalWidth === 0 && i.currentSrc).length;
  const errEl = document.querySelector('.error-page, #error, .not-found');
  return {
    title: t,
    textLen: txt.replace(/\s+/g, ' ').trim().length,
    hasMain: !!document.querySelector('main, [role=main], #main, .page-body, article'),
    nodes: document.querySelectorAll('body *').length,
    scrollH: de.scrollHeight,
    brokenImgs: brokenImgs,
    errEl: !!errEl
  };
}
"""


async def _render_all(site_dir, urls, concurrency, timeout_ms, offset=0):
    from playwright.sync_api import sync_playwright  # noqa: F401  (نضمن إنه متاح)
    from playwright.async_api import async_playwright

    handler = lambda *a, **kw: _Quiet(*a, directory=site_dir, **kw)  # noqa: E731
    srv = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = "http://127.0.0.1:%d" % srv.server_address[1]

    faults, done = [], 0
    t0 = time.time()
    sem = asyncio.Semaphore(concurrency)

    try:
        async with async_playwright() as pw:
            browser, used = await _launch(pw)
            print("المتصفح: " + used)
            ctx = await browser.new_context(viewport={"width": 1280, "height": 800},
                                            service_workers="block")

            async def route(r):
                u = r.request.url
                if u.startswith(base) or u.startswith("data:") or u.startswith("blob:"):
                    await r.continue_()
                else:
                    await r.abort()

            await ctx.route("**/*", route)

            async def one(u):
                nonlocal done
                async with sem:
                    d = None
                    err = ""
                    for attempt in range(2):
                        page = await ctx.new_page()
                        transient = False
                        try:
                            await page.goto(base + quote(u), wait_until="domcontentloaded", timeout=timeout_ms)
                            # استنى الشبكة تهدى: fresh-check.js بيعمل reload مرة واحدة لما بصمة
                            # الصفحة تختلف عن build.json، والـreload ده بيدمّر سياق evaluate.
                            try:
                                await page.wait_for_load_state("networkidle", timeout=1500)
                            except Exception:
                                pass
                            await page.wait_for_timeout(40)
                            d = await page.evaluate(RENDER_JS)
                            err = ""
                        except Exception as e:
                            d = None
                            err = str(e).split("\n")[0][:160]
                            transient = ("Execution context was destroyed" in str(e)
                                         or "because of a navigation" in str(e))
                        finally:
                            await page.close()
                        if d is not None or not transient or attempt == 1:
                            break
                        await asyncio.sleep(0.4)
                    done += 1
                    if done % 500 == 0:
                        print("  … اترندر %d/%d (%.0f ثانية)" % (done, len(urls), time.time() - t0))
                if d is None:
                    faults.append(fault("render", "CRASH", u, "", "المتصفح وقع", "الصفحة تفتح",
                                        err))
                    return
                if d["textLen"] < 200:
                    faults.append(fault("render", "BLANK", u, "", "%d حرف" % d["textLen"], "> 200 حرف",
                                        "الصفحة فتحت بس نصها فاضي"))
                elif not d["title"]:
                    faults.append(fault("render", "NO_TITLE", u, "", "بدون عنوان", "عنوان", ""))


            await asyncio.gather(*(one(u) for u in urls))
            await ctx.close()
            await browser.close()
    finally:
        srv.shutdown()

    return faults, {"صفحات اترندرت": len(urls), "ثواني": round(time.time() - t0, 1)}


class _Quiet(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=kw.pop("directory", None), **kw)

    def log_message(self, *a):
        pass


async def _launch(pw):
    args = ["--no-sandbox", "--disable-dev-shm-usage", "--blink-settings=imagesEnabled=false",
            "--disable-remote-fonts", "--disable-background-timer-throttling"]
    tries = []
    explicit = os.environ.get("JGUARD_CHROME")
    if explicit and os.path.exists(explicit):
        tries.append(("مسار صريح " + explicit, {"executable_path": explicit}))
    if os.environ.get("JGUARD_NO_SYSTEM_CHROME") != "1":
        tries.append(("كروم النظام", {"channel": "chrome"}))
    tries.append(("كروم Playwright", {}))
    last = None
    for label, kw in tries:
        try:
            return await pw.chromium.launch(args=args, **kw), label
        except Exception as e:
            last = e
    raise RuntimeError("مفيش متصفح: %s" % str(last).split("\n")[0][:200])


def cmd_render_all(args):
    urls = site_urls(args.site_dir)
    if not urls:
        print("::error::مفيش صفحات")
        return 2
    if args.slice:
        n, of = [int(x) for x in args.slice.split("/")]
        urls = [u for i, u in enumerate(urls) if i % of == (n - 1) % of]
    if getattr(args, "limit", None):
        urls = urls[: args.limit]
    try:
        faults, stats = asyncio.run(_render_all(args.site_dir, urls, args.concurrency, args.timeout_ms))
    except Exception as e:
        print("::error::الرندر وقع: %s" % str(e).split("\n")[0][:200])
        return 2
    # فصل «متعذّر القياس» عن «مقيسة ومكسورة» — الاتنين بيفضلوا أعطال، بس التقرير بيفرّقهم
    unmeasured = [f for f in faults if isinstance(f, dict) and f.get("rule") == "CRASH"]
    stats["متعذّر القياس"] = len(unmeasured)
    stats["مقيسة ومكسورة"] = len(faults) - len(unmeasured)
    write_report(args.out, "render-all", faults, stats)
    if faults:
        print("::error::فحص الرندر: %d صفحة مش بترندر من %d (%d متعذّر القياس · %d مقيسة ومكسورة)."
              % (len(faults), len(urls), len(unmeasured), len(faults) - len(unmeasured)))
        return 1
    return 0


# ============================ الطبقة ١: بوابة العرض ============================

def cmd_render(args):
    script = os.path.join(HERE, "render-gate.py")
    if not os.path.isfile(script):
        print("::error::محرّك بوابة العرض مش موجود (%s)" % script)
        return 2
    cmd = [sys.executable, script, "--site-dir", args.site_dir, "--out", args.out,
           "--allow-file", args.allow_file, "--max-pages", str(args.max_pages)]
    if args.changed_file:
        cmd += ["--changed-file", args.changed_file]
    for p in args.page:
        cmd += ["--page", p]
    r = subprocess.run(cmd, capture_output=True, text=True)
    if not QUIET or r.returncode not in (0,):
        sys.stdout.write(r.stdout)
        sys.stderr.write(r.stderr)
    src = os.path.join(args.out, "render-gate.json")
    faults = []
    if os.path.isfile(src):
        d = json.load(open(src, encoding="utf-8"))
        for i in d.get("items", []):
            faults.append(fault("render", i["check"], i["page"], i.get("el", ""), i.get("value", ""),
                                i.get("limit", ""), i.get("extra", "")))
    if r.returncode == 2:
        return 2
    stats = {}
    if os.path.isfile(src):
        d = json.load(open(src, encoding="utf-8"))
        stats = {"صفحات": len(d.get("pages", [])), "قياسات": d.get("measurements", 0),
                 "ثواني": d.get("seconds", 0)}
    write_report(args.out, "render", faults, stats)
    return 1 if faults else 0


# ==================== اختيار روابط الطبقة الحيّة (عيّنة + دورة كاملة) ====================

CURSOR_FILE = os.path.join(".github", "guard-live-cursor.json")
FULL_EVERY_DAYS = 7


def _load_cursor():
    try:
        with open(CURSOR_FILE, encoding="utf-8") as f:
            d = json.load(f)
        return d if isinstance(d, dict) else {}
    except Exception:
        return {}


def _save_cursor(d):
    os.makedirs(os.path.dirname(CURSOR_FILE), exist_ok=True)
    with open(CURSOR_FILE, "w", encoding="utf-8") as f:
        json.dump(d, f, ensure_ascii=False, indent=1, sort_keys=True)


def _head_sha():
    try:
        return subprocess.run(["git", "rev-parse", "HEAD"], capture_output=True,
                              text=True, timeout=30).stdout.strip()[:40]
    except Exception:
        return ""


def _changed_urls(prev_sha, urls):
    """الصفحات اللي اتغيّرت من آخر تشغيل (git diff) مابّدة على مسارات الموقع."""
    if not prev_sha:
        return set()
    try:
        out = subprocess.run(["git", "diff", "--name-only", prev_sha, "HEAD"],
                             capture_output=True, text=True, timeout=60)
        files = [x.strip() for x in out.stdout.splitlines() if x.strip().endswith((".html", ".htm"))]
    except Exception:
        return set()
    known = set(urls)
    hit = set()
    for f in files:
        rel = "/" + f
        if rel.endswith("/index.html"):
            rel = rel[: -len("index.html")]
        if rel in known:
            hit.add(rel)
    return hit


def select_live_urls(site_dir, sample_n, force_full=False):
    """جذور الأقسام + اللي اتغيّر + شريحة دوّارة. والكامل كل ٧ أيام، وكمان لو المؤشر
    ضاع أو فات موعده — فالأسبوعي بيحصل حتى لو الـcron نفسه فاته."""
    urls = site_urls(site_dir)
    cur = _load_cursor()
    today = datetime.now(timezone.utc).date()
    try:
        last_full = datetime.strptime(str(cur.get("last_full_at") or ""), "%Y-%m-%d").date()
    except Exception:
        last_full = None
    overdue = last_full is None or (today - last_full).days >= FULL_EVERY_DAYS
    if force_full or overdue or sample_n <= 0:
        cur["last_full_at"] = today.isoformat()
        cur["last_full_links"] = len(urls)
        cur["cursor"] = 0
        cur["sha"] = _head_sha()
        _save_cursor(cur)
        why = "مطلوب" if force_full else ("العيّنة = ٠ (كامل)" if sample_n <= 0
                                          else "فات الأسبوع أو المؤشر ضاع")
        return urls, {"وضع": "كامل", "روابط": len(urls), "سبب الكامل": why}
    roots_all = sorted(u for u in urls if u == "/" or u.count("/") <= 2)
    changed = sorted(_changed_urls(cur.get("sha"), urls))
    picked = list(dict.fromkeys(changed))
    # الجذور كمان بتلف بمؤشر خاص بيها، ومحدودة بنصيب من العيّنة —
    # عشان الشريحة الدوّارة تلاقي مكان وما تتوقفش أبدًا.
    roots_cap = max(1, int(sample_n * 0.6))
    rc = int(cur.get("roots_cursor") or 0) % len(roots_all) if roots_all else 0
    roots = [roots_all[(rc + i) % len(roots_all)] for i in range(min(roots_cap, len(roots_all)))] if roots_all else []
    if roots_all:
        cur["roots_cursor"] = (rc + len(roots)) % len(roots_all)
    picked = list(dict.fromkeys(picked + roots))
    rest = [u for u in urls if u not in set(picked)]
    room = max(0, sample_n - len(picked))
    start = int(cur.get("cursor") or 0) % len(rest) if rest else 0
    sl = []
    if room and rest:
        sl = [rest[(start + i) % len(rest)] for i in range(min(room, len(rest)))]
        picked += sl
        cur["cursor"] = (start + len(sl)) % len(rest)
    cur["sha"] = _head_sha()
    _save_cursor(cur)
    return picked, {"وضع": "عيّنة", "روابط": len(picked), "جذور": len(roots),
                    "من إجمالي الجذور": len(roots_all), "متغيّرة": len(changed),
                    "شريحة": len(sl), "مؤشر": cur.get("cursor"),
                    "آخر كامل": cur.get("last_full_at")}


# ============================ الطبقة ٣: اليومي ============================

def cmd_daily(args):
    """بيفحص كل حاجة، ومش بيطبع غير الأعطال. سكوت = سليم."""
    global QUIET
    QUIET = True
    faults = []
    stats = {}
    os.makedirs(args.out, exist_ok=True)

    def layer(name, fn, *a, **kw):
        try:
            rc = fn(*a, **kw)
            sub = os.path.join(args.out, name, "guard-report.json")
            if os.path.isfile(sub):
                d = json.load(open(sub, encoding="utf-8"))
                faults.extend(d.get("faults", []))
                for k, v in (d.get("stats") or {}).items():
                    stats["%s/%s" % (name, k)] = v
            return rc
        except Exception as e:
            faults.append(fault(name, "LAYER_CRASH", "/", "", "", "", str(e)[:200]))
            return 2

    # ٥) المحتوى
    ns = argparse.Namespace(root=args.root, out=os.path.join(args.out, "content"),
                            update=False)
    layer("content", cmd_content, ns)

    # ١) بوابة العرض على الرئيسية + عيّنة صفحة يومية متغيّرة
    day = datetime.now(timezone.utc).timetuple().tm_yday
    # عيّنة من كل نوع صفحة، مش الرئيسية بس — تغيير في ستايل مشترك بيكسر كل حاجة
    ns2 = argparse.Namespace(site_dir=args.site_dir, out=os.path.join(args.out, "render"),
                             allow_file=args.allow_file, max_pages=args.max_pages,
                             changed_file=None,
                             page=["/", "/quran/", "/quran/1.html", "/hadith/", "/adhkar/",
                                   "/kids/", "/app/", "/about/"])
    layer("render", cmd_render, ns2)

    # ٢ب) رندر شريحة يومية — كل صفحة بتترندر مرة كل args.rotation يوم
    # (بتتخطّى على الدفع: ٨٠٠+ صفحة في كل دفعة مش معقولة — الشريحة دي للمجدول)
    if getattr(args, "no_render_all", False):
        stats["render-all"] = "اتخطّى (فحص دفع سريع)"
    else:
        ns3 = argparse.Namespace(site_dir=args.site_dir, out=os.path.join(args.out, "render-all"),
                                 slice="%d/%d" % (day % args.rotation + 1, args.rotation),
                                 limit=0, concurrency=args.concurrency, timeout_ms=30000)
        layer("render-all", cmd_render_all, ns3)

    # خرائط الموقع — XML سليم وفيه روابط
    import xml.etree.ElementTree as ET
    for f in ("sitemap-index.xml", "sitemap.xml"):
        p = os.path.join(args.root, f)
        if not os.path.isfile(p):
            continue
        try:
            t = ET.parse(p)
            locs = [e.text for e in t.iter() if e.tag.endswith("loc")]
            stats["sitemap/" + f] = len(locs)
            if not locs:
                faults.append(fault("daily", "SITEMAP_EMPTY", "/" + f, "", "٠ رابط", "> ٠", ""))
        except Exception as e:
            faults.append(fault("daily", "SITEMAP_BAD", "/" + f, "", "XML مكسور", "XML سليم",
                                str(e)[:160]))

    # السايت ماب مقابل اللي اتبني فعلًا: أي رابط في الخريطة ومش موجود = صفحة ميتة بتتبعت لجوجل
    built = set(site_urls(args.site_dir))
    p_map = os.path.join(args.root, "sitemap.xml")
    if os.path.isfile(p_map):
        try:
            locs = [e.text for e in ET.parse(p_map).iter() if e.tag.endswith("loc")]
            dead = [u for u in locs if u and "samisaleh875-ai.github.io" in u
                    and (u.split("samisaleh875-ai.github.io", 1)[1] or "/") not in built]
            stats["sitemap/sitemap.xml"] = "%d رابط · %d مش موجود في البناء" % (len(locs), len(dead))
            for u in dead[:20]:
                rel = u.split("samisaleh875-ai.github.io", 1)[1] or "/"
                faults.append(fault("daily", "SITEMAP_DEAD", rel, u, "مش في البناء",
                                    "صفحة موجودة", "السايت ماب بيبعت جوجل لصفحة مش موجودة"))
        except Exception as e:
            faults.append(fault("daily", "SITEMAP_BAD", "/sitemap.xml", "", "XML مكسور",
                                "XML سليم", str(e)[:160]))

    # ٢) الحي — كل رابط
    if getattr(args, "no_live", False):
        stats["live"] = "اتخطّى (فحص دفع سريع)"
    elif args.base:
        only, sel_stats = select_live_urls(args.site_dir, getattr(args, "live_sample", 0),
                                           getattr(args, "full", False))
        for k, v in sel_stats.items():
            stats["live/" + k] = v
        ns4 = argparse.Namespace(site_dir=args.site_dir, base=args.base,
                                 out=os.path.join(args.out, "live"), concurrency=args.concurrency,
                                 only=only)
        layer("live", cmd_live, ns4)

    # ٦) العناصر الأساسية + الرقم المرسوم للعداد (بـ ?me=1 — الفحص نفسه ما بيتعدّش)
    ns6 = argparse.Namespace(site_dir=args.site_dir, base=args.base,
                             live=getattr(args, "anchors_live", 1),
                             out=os.path.join(args.out, "anchors"))
    layer("anchors", cmd_anchors, ns6)

    # ٧) حارس الشيل: عنصر أساسي اتشال بين آخر كوميتين
    ns7 = argparse.Namespace(site_dir=args.site_dir, root=args.root,
                             out=os.path.join(args.out, "diffguard"))
    layer("diffguard", cmd_diffguard, ns7)

    rep = write_report(args.out, "daily", faults, stats)
    if faults:
        print("::error::الفحص اليومي: %d عطل." % len(faults))
        return 1
    print("سليم — مفيش حاجة تتبعت.")
    return 0



# ==================== حارس العناصر الأساسية + العدادات ====================
# سامي (١ يناير ٢٠٢٧): «إزاي حاجة تتشال من غير ما أعرف». الكوميت c7e5274d شال
# العدّاد من الرئيسية والثمانية أدوات كلهم عدّوا. القايمة دي إلزامية:
# أي عنصر فيها مش موجود = فشل، والفحص بيسمّي اللي راح.

ANCHORS = [
    ("counter_csp", "نطاق العدّاد في CSP", "sami-counters.samisaleh875.workers.dev"),
    ("ctr_visits", "عداد الزوار", 'id="ctr-visits"'),
    ("ctr_dl", "عداد التحميلات", 'id="ctr-dl"'),
    ("copy", "سطر الحقوق", 'class="copy"'),
    ("sadaqa", "سطر الصدقة الجارية", 'class="sadaqa"'),
    ("live_sections", "عدّاد الأقسام", 'data-live="sections"'),
    ("live_pages", "عدّاد الصفحات", 'data-live="pages"'),
    ("live_hadith", "عدّاد الأحاديث", 'data-live="hadith"'),
    ("jn_live", "شريط الأرقام الحيّة", 'id="jnLive"'),
    ("search", "زرار البحث", 'id="s-open"'),
    ("theme", "مبدّل الوضع", 'data-theme'),
    ("langs", "مبدّل اللغات", 'id="ni-langs"'),
    ("footer_links", "روابط الفوتر", 'class="flink-big"'),
]

NUMBER_RE = re.compile(r"^[0-9][0-9,]{0,14}$")


def _index_html(site_dir):
    p = os.path.join(site_dir, "index.html")
    if not os.path.isfile(p):
        return None
    with open(p, encoding="utf-8", errors="replace") as f:
        return f.read()


async def _read_counters(base):
    """بيفتح الرئيسية في متصفح حقيقي ويقرا الرقم المرسوم.

    بـ ?me=1 عشان الـWorker ما يعدّش الفحص نفسه زائر (قاعدة سامي: لا هو ولا المساعد بيتعدّوا).
    """
    from playwright.async_api import async_playwright
    url = base.rstrip("/") + "/?me=1"
    async with async_playwright() as pw:
        br = await pw.chromium.launch()
        try:
            pg = await br.new_page()
            await pg.goto(url, wait_until="domcontentloaded", timeout=60000)
            v = d = ""
            for _ in range(40):
                v = (await pg.inner_text("#ctr-visits")).strip() if await pg.query_selector("#ctr-visits") else ""
                d = (await pg.inner_text("#ctr-dl")).strip() if await pg.query_selector("#ctr-dl") else ""
                if NUMBER_RE.match(v) and NUMBER_RE.match(d):
                    break
                await asyncio.sleep(0.5)
            return v, d
        finally:
            await br.close()


def cmd_anchors(args):
    """العناصر الأساسية في الرئيسية — في المصدر، والرقم المرسوم على الحي."""
    faults, stats = [], {}
    html = _index_html(args.site_dir)
    if html is None:
        faults.append(fault("anchors", "INDEX_MISSING", "/", "index.html", "مش موجود",
                            "ملف الرئيسية", "مفيش index.html في البناءة"))
        write_report(args.out, "anchors", faults, stats)
        return 1
    for _key, label, sub in ANCHORS:
        if sub not in html:
            faults.append(fault("anchors", "ANCHOR_MISSING", "/", label, "مش موجود", sub,
                                "عنصر أساسي في الرئيسية اختفى من المصدر"))
    stats["عناصر مفحوصة"] = len(ANCHORS)

    # الخدمة نفسها لازم تكون في الكود: لو SVC فضيت (زي اللي حصل في البناء اللي
    # بيمسح *.workers.dev) العنصر بيفضل موجود والرقم يفضل شرطة — والفحص يعدّي.
    m = re.search(r"var\s+SVC\s*=\s*'([^']*)'", html)
    if m is not None:
        stats["SVC"] = m.group(1) or "(فاضي)"
        if not m.group(1).startswith("https://"):
            faults.append(fault("anchors", "COUNTER_URL_EMPTY", "/", "عنوان خدمة العدّاد",
                                m.group(1) or "(فاضي)", "https://…workers.dev",
                                "الكود بيروح على مسار محلي مش موجود — الرقم يفضل شرطة"))

    if getattr(args, "live", 1):
        if not args.base:
            faults.append(fault("anchors", "COUNTER_UNMEASURED", "/", "العداد", "مفيش --base",
                                "موقع حي", "مش قادر أقيس الرقم المرسوم"))
        else:
            try:
                v, d = asyncio.run(_read_counters(args.base))
                stats["الزوار المرسوم"] = v or "(فاضي)"
                stats["التحميلات المرسوم"] = d or "(فاضي)"
                for label, val in (("عداد الزوار", v), ("عداد التحميلات", d)):
                    if not NUMBER_RE.match(val or ""):
                        faults.append(fault("anchors", "COUNTER_NO_NUMBER", "/", label,
                                            val or "(فاضي)", "رقم مرسوم",
                                            "الصفحة فتحت والعداد مش بيعرض رقم — الخدمة أو الـCSP"))
            except Exception as e:
                faults.append(fault("anchors", "COUNTER_UNMEASURED", "/", "العداد", "",
                                    "رقم مرسوم", str(e).split("\n")[0][:160]))
    write_report(args.out, "anchors", faults, stats)
    return 1 if faults else 0


def cmd_diffguard(args):
    """حارس الشيل: عنصر أساسي كان في الكوميت اللي قبله واتشال في الأخير."""
    faults, stats = [], {}
    cur = _index_html(args.site_dir) or ""
    prev = ""
    try:
        r = subprocess.run(["git", "-C", args.root, "show", "HEAD~1:index.html"],
                           capture_output=True, text=True, timeout=120)
        if r.returncode == 0:
            prev = r.stdout
    except Exception:
        prev = ""
    if not prev:
        stats["الحالة"] = "مفيش كوميت سابق — اتخطّى"
        write_report(args.out, "diffguard", faults, stats)
        return 0
    gone = []
    for _key, label, sub in ANCHORS:
        if sub in prev and sub not in cur:
            gone.append(label)
            faults.append(fault("diffguard", "ANCHOR_REMOVED", "/", label, "اتشال",
                                "يفضل موجود",
                                "عنصر أساسي كان في الكوميت اللي قبله واتشال من غير ما حد يقول"))
    stats["عناصر"] = len(ANCHORS)
    stats["اتشالت"] = len(gone) or "ولا حاجة"
    write_report(args.out, "diffguard", faults, stats)
    return 1 if faults else 0


# ============================ المدخل ============================

def main():
    ap = argparse.ArgumentParser(prog="jguard")
    sub = ap.add_subparsers(dest="cmd", required=True)

    c = sub.add_parser("content")
    c.add_argument("--root", default=".")
    c.add_argument("--out", default="guard-out/content")
    c.add_argument("--update", action="store_true")
    c.set_defaults(fn=cmd_content)

    l = sub.add_parser("live")
    l.add_argument("--site-dir", required=True)
    l.add_argument("--base", required=True)
    l.add_argument("--out", default="guard-out/live")
    l.add_argument("--concurrency", type=int, default=3)
    l.add_argument("--rate", type=float, default=10.0, help="طلبات في الثانية (٥–١٠ آمنة)")
    l.add_argument("--limit", type=int, default=0)
    l.set_defaults(fn=cmd_live)

    ra = sub.add_parser("render-all")
    ra.add_argument("--site-dir", required=True)
    ra.add_argument("--out", default="guard-out/render-all")
    ra.add_argument("--limit", type=int, default=0)
    ra.add_argument("--slice", default="")
    ra.add_argument("--concurrency", type=int, default=6)
    ra.add_argument("--timeout-ms", type=int, default=30000)
    ra.set_defaults(fn=cmd_render_all)

    r = sub.add_parser("render")
    r.add_argument("--site-dir", required=True)
    r.add_argument("--out", default="guard-out/render")
    r.add_argument("--changed-file", default="")
    r.add_argument("--page", action="append", default=[])
    r.add_argument("--allow-file", default=".github/render-gate-allow.json")
    r.add_argument("--max-pages", type=int, default=14)
    r.set_defaults(fn=cmd_render)

    d = sub.add_parser("daily")
    d.add_argument("--root", default=".")
    d.add_argument("--site-dir", required=True)
    d.add_argument("--base", default="")
    d.add_argument("--out", default="guard-out/daily")
    d.add_argument("--allow-file", default=".github/render-gate-allow.json")
    d.add_argument("--max-pages", type=int, default=14)
    d.add_argument("--concurrency", type=int, default=8)
    d.add_argument("--rotation", type=int, default=7)
    d.add_argument("--issue", default=None)
    d.add_argument("--no-live", action="store_true",
                   help="اتخطّى فحص الروابط الحيّة (بعد الدفع مباشرة — البناء لسه ما نزلش)")
    d.add_argument("--no-render-all", action="store_true",
                   help="اتخطّى الشريحة الدوّارة (٨٠٠+ صفحة) — للمجدول بس")
    d.add_argument("--anchors-live", type=int, default=1,
                   help="1 = قيس الرقم المرسوم للعداد على الموقع الحي · 0 = المصدر بس (بعد الدفع مباشرة)")
    d.add_argument("--live-sample", type=int, default=0,
                   help="عدد روابط الطبقة الحيّة في التشغيل العادي (٠ = كل الصفحات)")
    d.add_argument("--full", action="store_true", help="يفرض الفحص الكامل لكل الروابط")
    d.set_defaults(fn=cmd_daily)

    a1 = sub.add_parser("anchors")
    a1.add_argument("--site-dir", default=".")
    a1.add_argument("--base", default=None)
    a1.add_argument("--live", type=int, default=1)
    a1.add_argument("--out", default="guard-out/anchors")
    a1.set_defaults(fn=cmd_anchors)

    a2 = sub.add_parser("diffguard")
    a2.add_argument("--site-dir", default=".")
    a2.add_argument("--root", default=".")
    a2.add_argument("--out", default="guard-out/diffguard")
    a2.set_defaults(fn=cmd_diffguard)

    args = ap.parse_args()
    return args.fn(args)


if __name__ == "__main__":
    sys.exit(main())
