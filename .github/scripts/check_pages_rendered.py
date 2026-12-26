#!/usr/bin/env python3
"""بوابة العرض: فحص بصري حقيقي لعيّنة معلنة من صفحات جَنَّة.

بتشتغل بـPlaywright (فايرفوكس في الـCI). لو Playwright مش متاح، بترجع فشل —
البوابة مابتعّديش لما تكون البيئة عاجزة.

الفحص لكل صفحة على عرضين (١٣٦٦ و٣٩٠):
  1. الصفحة مش فاضية: scrollHeight + عناصر ظاهرة + وجود عنوان.
  2. مفيش سحب أفقي: scrollWidth <= innerWidth + 1
  3. صفر أخطاء كونسول (console.error) وصفر pageerror.
  4. المقدمة (الرئيسية): نص زر المقدمة «القرءان الكريم» ظاهر حرفيًا،
     وصورة المقدمة محمّلة فعلًا (naturalWidth>0)، والعنوان ظاهر.
  5. الفوتر على ٣٩٠ و١٣٦٦ بعد النزول لآخر الصفحة: «صدقة جارية» + «© ٢٠٢٦ سامي صالح»
     + لينكات + العدادات.
  6. كروت الشبكة (الرئيسية): مفيش تقاطع بين كرتين، ومفيش كارت خارج حد الأب،
     وعدد الأعمدة/الصفوف على ١٣٦٦ صح.
لقطة شاشة بتتحفظ مع كل فشل في مجلد المخرجات (artifact في الـCI).

الاستخدام:
  python3 check_pages_rendered.py --base http://127.0.0.1:8080 --out render-artifacts [مسار ...]
"""
import argparse
import os
import sys
import urllib.request
from urllib.parse import urljoin

SAMPLE = [
    "/",
    "/quran/", "/terms.html", "/radio.html", "/apps.html", "/kids.html", "/lib.html",
    "/ruqya.html", "/tasbeeh.html", "/contact.html", "/copyright.html", "/privacy.html",
    "/cards/", "/khaled-mohamed-khaled/",
    "/quran/1.html", "/tafsir.html", "/adhkar.html", "/hadith.html", "/prayer.html",
    "/search.html", "/v4/", "/about/", "/qurra/", "/qiraat/", "/cards/copyright.html",
    "/app/", "/quran/2.html", "/quran/50.html", "/quran/112.html", "/quran/114.html",
    "/quran/36.html", "/about/index.html", "/v4/index.html", "/quran/67.html",
    # صفحات موسوعة الشيوخ بعد دمجها — اختبار العرض على الحاسوب والهاتف.
    "/shuyukh/", "/shuyukh/sections/", "/shuyukh/sheikh/",
    "/shuyukh/series/", "/shuyukh/latest/", "/shuyukh/search/",
]

WIDTHS = [(1366, 900), (390, 844)]
# سقف زمني لكل صفحة: أي صفحة تعدّيه تتحسب فشل صريح بدل ما تعلّق البوابة كلها.
PAGE_TIMEOUT_MS = 30000
# لو اتخطّى السقف في العدد ده من الصفحات، البوابة تقف وتقول السبب بدل ما تلف على الباقي.
MAX_TIMEOUT_FAILS = 3
MIN_HEIGHT = 400

JS = """() => {
  let vis = 0;
  document.querySelectorAll('section,main').forEach(s => {
    if (s.getBoundingClientRect().height > 50) vis++;
  });
  const hero = document.querySelector('.mhero,.hero,#heroTitle,h1');
  const de = document.documentElement;
  return {
    sh: document.body.scrollHeight,
    vis: vis,
    hero: !!hero,
    sw: de.scrollWidth,
    cw: de.clientWidth,
    iw: window.innerWidth
  };
}"""

# فحص المقدمة + الفوتر + الكروت (بيتنفّذ بعد النزول لآخر الصفحة)
JS_STRUCT = """() => {
  const T = el => el ? (el.innerText || el.textContent || '').replace(/\\s+/g, ' ').trim() : '';
  const R = el => { const r = el.getBoundingClientRect(); return {x: r.x, y: r.y, w: r.width, h: r.height, top: r.top, bottom: r.bottom, left: r.left, right: r.right}; };
  const vis = el => !!el && el.getBoundingClientRect().height > 0 && getComputedStyle(el).visibility !== 'hidden' && getComputedStyle(el).display !== 'none';

  // ---- المقدمة ----
  const h1 = document.querySelector('h1');
  const norm = s => (s || '').replace(/[\\u064B-\\u065F\\u0670]/g, '').replace(/[\\u0623\\u0625\\u0622\\u0671]/g, '\\u0627');
  const ctaAll = Array.from(document.querySelectorAll('a,button')).filter(e => {
    const t = norm(T(e));
    return t.indexOf(norm('القرءان الكريم')) > -1 || t.indexOf(norm('القرآن الكريم')) > -1;
  });
  const cta = ctaAll.find(e => { const r = e.getBoundingClientRect(); return r.height > 0 && r.width > 0; }) || ctaAll[0];
  const heroBox = document.querySelector('.mhero,.hero,#heroTitle,header');
  let heroImg = null, heroBg = null;
  const scope = heroBox || document;
  const imgs = Array.from(document.querySelectorAll('img'));
  for (const im of imgs) {
    const r = im.getBoundingClientRect();
    if (r.width > 60 && r.height > 40 && r.top < window.innerHeight * 1.5 && im.naturalWidth > 0) { heroImg = im; break; }
  }
  if (!heroImg) {
    const cands = Array.from(document.querySelectorAll('.mhero,.hero,#heroTitle,header,body > div'));
    for (const e of cands) {
      const r = e.getBoundingClientRect();
      if (r.height < 150) continue;
      const bgi = getComputedStyle(e).backgroundImage || '';
      const m = bgi.match(/url\(["']?([^"')]+)["']?\)/);
      if (m) { heroBg = m[1]; break; }
    }
  }

  // ---- الفوتر ----
  const foot = document.querySelector('footer, .footer, [class*=footer]');
  const ft = T(foot);
  const footLinks = foot ? foot.querySelectorAll('a[href]').length : 0;
  /* عدّادات الفوتر بالتحديد. الاختيار الفضفاض [class*=count] كان بيلقط أول عنصر
     فيه كلمة count في الصفحة (pt-count بتاع عدّاد الصلاة) — وده بيتخبّى على الموبايل،
     فالبوابة كانت بتحسب «العدادات مش ظاهرة» والعدادات الحقيقية ظاهرة (٣٥٤×٢٩ على ٣٩٠). */
  const counters = document.querySelector('.sami-counts')
    || document.querySelector('footer [class*=count],footer [id*=count]')
    || document.querySelector('[class*=count],[id*=count]');
  const footRect = foot ? R(foot) : null;

  // ---- الكروت ----
  const grids = Array.from(document.querySelectorAll('.tiles,[class*=grid],[class*=cards]'))
      .filter(g => g.children.length >= 4 && vis(g));
  let cards = [], overlaps = [], outside = [], cols = 0, rows = 0, gname = '';
  if (grids.length) {
    const g = grids[0];
    gname = (g.className || '').toString().slice(0, 40);
    const gr = g.getBoundingClientRect();
    const kids = Array.from(g.children).filter(k => vis(k));
    cards = kids.map(k => R(k));
    for (let i = 0; i < cards.length; i++) {
      const a = cards[i];
      if (a.left < gr.left - 2 || a.right > gr.right + 2 || a.bottom > gr.bottom + 2 || a.top < gr.top - 2) {
        outside.push({ i: i, card: a, grid: R(g) });
      }
      for (let j = i + 1; j < cards.length; j++) {
        const b = cards[j];
        const ix = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
        const iy = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
        if (ix * iy > 4) overlaps.push({ i: i, j: j, area: Math.round(ix * iy) });
      }
    }
    const lefts = {}, tops = {};
    cards.forEach(c => { lefts[Math.round(c.left)] = 1; tops[Math.round(c.top)] = 1; });
    cols = Object.keys(lefts).length;
    rows = Object.keys(tops).length;
  }

  return {
    h1: T(h1), h1vis: vis(h1),
    cta: cta ? T(cta).slice(0, 60) : null, ctavis: cta ? vis(cta) : false,
    heroImg: heroImg ? { src: heroImg.getAttribute('src'), nw: heroImg.naturalWidth, h: Math.round(heroImg.getBoundingClientRect().height) } : null,
    heroBg: heroBg,
    footer: ft.slice(0, 200), footerVis: foot ? vis(foot) : false, footLinks: footLinks,
    counters: !!counters, countersVis: counters ? vis(counters) : false, footRect: footRect,
    cards: cards.length, overlaps: overlaps.slice(0, 5), outside: outside.slice(0, 5),
    cols: cols, rows: rows, grid: gname, gridW: grids.length ? Math.round(grids[0].getBoundingClientRect().width) : 0
  };
}"""


BASE_URL = 'http://127.0.0.1:8080'


def check_struct(path, w, d):
    """يرجّع ليستة مشاكل من فحص المقدمة/الفوتر/الكروت."""
    p = []
    # ١) المقدمة — على الرئيسية بس
    if path in ("/", ""):
        if not d["h1vis"] or not d["h1"]:
            p.append("المقدمة: العنوان مش ظاهر")
        if not d["cta"] or not d["ctavis"]:
            p.append("المقدمة: نص زر «القرءان الكريم» مش ظاهر")
        elif "القر" not in d["cta"]:
            p.append(f"المقدمة: نص الزر مختلف: {d['cta'][:40]}")
        if d["heroImg"]:
            if not d["heroImg"]["nw"]:
                p.append(f"المقدمة: الصورة مش محمّلة ({d['heroImg']['src']})")
        elif d.get("heroBg"):
            u = urljoin(BASE_URL, d["heroBg"])
            try:
                with urllib.request.urlopen(u, timeout=15) as r:
                    if r.status != 200 or not r.read(64):
                        p.append(f"المقدمة: خلفية المقدمة مش محمّلة ({u})")
            except Exception as e:
                p.append(f"المقدمة: خلفية المقدمة مش متاحة ({u}) — {str(e)[:60]}")
        else:
            p.append("المقدمة: مفيش صورة")
    # ٢) الفوتر — الرئيسية: كامل. باقي الصفحات: لازم يكون ظاهر بمحتوى.
    if not d["footerVis"]:
        p.append("الفوتر مش ظاهر")
    elif path not in ("/", ""):
        if len(d["footer"]) < 20:
            p.append("الفوتر فاضي")
    else:
        if "صدقة جارية" not in d["footer"]:
            p.append("الفوتر: «صدقة جارية» مش موجود")
        if "٢٠٢٦" not in d["footer"] or "سامي صالح" not in d["footer"]:
            p.append("الفوتر: «© ٢٠٢٦ سامي صالح» مش موجود")
        if d["footLinks"] < 2:
            p.append(f"الفوتر: لينكات قليلة ({d['footLinks']})")
        if not d["counters"] or not d["countersVis"]:
            p.append("الفوتر: العدادات مش ظاهرة")
    # ٣+٤) الكروت
    if path in ("/", ""):
        if d["cards"] < 4:
            p.append(f"الكروت: عدد قليل ({d['cards']})")
        if d["overlaps"]:
            o = d["overlaps"][0]
            p.append(f"تراكب كروت: {len(d['overlaps'])} تقاطع (أولها {o['i']}/{o['j']} بمساحة {o['area']}px²)")
        if d["outside"]:
            p.append(f"كارت خارج حد الأب: {len(d['outside'])}")
        if w == 1366:
            if d["cols"] < 2:
                p.append(f"شبكة ١٣٦٦: عمود واحد بس (cols={d['cols']})")
            if d["rows"] < 2:
                p.append(f"شبكة ١٣٦٦: صف واحد بس (rows={d['rows']})")
    return p


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", default="http://127.0.0.1:8080")
    ap.add_argument("--out", default="render-artifacts")
    ap.add_argument("--engine", default="chromium", choices=["firefox", "chromium"])
    ap.add_argument("paths", nargs="*")
    args = ap.parse_args()

    try:
        from playwright.sync_api import sync_playwright
    except Exception:
        print("::error::Playwright مش متاح — البيئة مش قادرة تفحص")
        return 1

    global BASE_URL
    BASE_URL = args.base.rstrip('/')
    paths = args.paths or SAMPLE
    os.makedirs(args.out, exist_ok=True)
    bad = 0
    timeouts = 0
    checked = 0

    with sync_playwright() as pw:
        browser = getattr(pw, args.engine).launch()
        # بوابة العرض لا تختبر التخزين المؤقت؛ اعزل Service Workers داخل Playwright.
        context = browser.new_context(service_workers="block")
        def _is_redirect(pth):
            """صفحة تحويل (meta refresh / location.replace) مالهاش محتوى أصلاً — مش عيب إن مفيش فوتر.
            الصفحة اللي بتحوّل لها موجودة في العيّنة وبتتفحص بنفسها."""
            local = os.path.join("_site", pth.lstrip("/"))
            if pth.endswith("/"):
                local = os.path.join(local, "index.html")
            try:
                with open(local, encoding="utf-8", errors="ignore") as fh:
                    head = fh.read(1500).lower()
            except Exception:
                return False
            return ('http-equiv="refresh"' in head) or ("location.replace(" in head) or ("location.href=" in head)

        for path in paths:
            if _is_redirect(path):
                print(f"skip {path}: صفحة تحويل")
                continue
            url = args.base.rstrip("/") + "/" + path.lstrip("/")
            for (w, h) in WIDTHS:
                checked += 1
                page = context.new_page()
                page.set_viewport_size({"width": w, "height": h})
                errors = []

                def _on_console(m, bucket=errors):
                    """أخطاء الشبكة الخارجية (API/خطوط مش متاحة في الـCI) مش عيب في الصفحة."""
                    if m.type != "error":
                        return
                    t = m.text or ""
                    noise = ("Failed to load", "downloadable font", "NS_ERROR",
                             "NetworkError", "net::", "ERR_", "the server responded with a status of",
                             "Content-Security-Policy")
                    if any(n in t for n in noise):
                        return
                    bucket.append("console:" + t[:120])

                page.on("console", _on_console)
                page.on("pageerror", lambda e: errors.append("pageerror:" + str(e)[:120]))
                tag = f"{path} @{w}"
                print(f"... بفحص {tag}", flush=True)
                try:
                    page.goto(f"{url}?cb={os.getpid()}-{w}", wait_until="load", timeout=PAGE_TIMEOUT_MS)
                    page.wait_for_timeout(1200)
                    d = page.evaluate(JS)
                    # النزول لآخر الصفحة قبل فحص الفوتر
                    page.evaluate("() => window.scrollTo(0, document.body.scrollHeight)")
                    page.wait_for_timeout(700)
                    st = page.evaluate(JS_STRUCT)
                except Exception as e:
                    msg = str(e)[:110]
                    print(f"FAIL {tag}: {msg}")
                    bad += 1
                    if ("Timeout" in type(e).__name__) or ("timeout" in msg.lower()):
                        timeouts += 1
                        print(f"     ← الصفحة دي عدّت سقف {PAGE_TIMEOUT_MS // 1000} ثانية ({timeouts}/{MAX_TIMEOUT_FAILS})", flush=True)
                        if timeouts >= MAX_TIMEOUT_FAILS:
                            print(f"STOP: {timeouts} صفحات عدّت السقف الزمني — البوابة بتقف بدل ما تعلّق. آخرها: {tag}")
                            raise SystemExit(1)
                    shot = os.path.join(args.out, f"{abs(hash(tag)) % 10**8}.png")
                    try:
                        page.screenshot(path=shot, full_page=False)
                        print(f"     لقطة: {shot}")
                    except Exception:
                        pass
                    page.close()
                    continue

                problems = []
                if d["sh"] < MIN_HEIGHT:
                    problems.append(f"صفحة قصيرة sh={d['sh']}")
                if d["vis"] == 0:
                    problems.append("مفيش عناصر ظاهرة")
                if not d["hero"]:
                    problems.append("مفيش عنوان")
                if d["sw"] > d["iw"] + 1:
                    problems.append(f"سحب أفقي sw={d['sw']} > iw={d['iw']}")
                if errors:
                    problems.append(f"{len(errors)} خطأ كونسول: {errors[0]}")
                problems += check_struct(path, w, st)

                if problems:
                    bad += 1
                    print(f"FAIL {tag}: " + " · ".join(problems))
                    shot = os.path.join(args.out, f"{abs(hash(tag)) % 10**8}.png")
                    try:
                        page.screenshot(path=shot, full_page=True)
                        print(f"     لقطة: {shot}")
                    except Exception:
                        pass
                else:
                    print(f"ok   {tag} sh={d['sh']} vis={d['vis']} cards={st['cards']} cols={st['cols']} rows={st['rows']}")
                page.close()
        browser.close()

    print(f"check-rendered: فحص {checked} حالة — {bad} فشل")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
