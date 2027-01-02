#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""بوابة العرض المانعة لجَنَّة — بوابة واحدة، على مقاس سامي الحقيقي.

المقاسات: ٩١١×٨٠٠ (ويندوز ٧ · كروم ١٠٩ · ١٥٠٪) و٣٦٠×٦٤٠ (موبايله).
الصفحات: الصفحات اللي اتغيّرت في الكوميت + الرئيسية (بسقف زمني).

خمس قواعد، وكل واحدة عتبتها مقاسة:

  1. تجاوز أفقي      documentElement.scrollWidth > innerWidth + 1
  2. نص مقطوع        عنصر نصه ظاهر، overflow-x مخفي، scrollWidth > clientWidth + 1
  3. عنصر بره الشاشة rect.right > innerWidth + 1  أو  rect.left < -1
  4. تباين ضعيف      تباين النص مع خلفيته < 4.5:1
  5. كارت مش باين    تباين خلفية الكارت مع اللي وراه < 1.2:1

كل مخالفة بتطلع بسطر فيه: الصفحة · المقاس · العنصر · القيمة المقاسة · المطلوب.

الاستخدام:
  python3 render-gate.py --site-dir _site [--changed-file /tmp/changed.txt] [--out gate-render]
  python3 render-gate.py --site-dir _site --page / --page /quran/

أكواد الخروج: 0 = عدّت · 1 = فيه مخالفات · 2 = البوابة نفسها مش قادرة تقيس.
"""
import argparse
import json
import os
import sys
import time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import quote

VIEWPORTS = [(911, 800), (360, 640)]

# أقصى عدد مخالفات بتتطبع لكل نوع في الصفحة الواحدة (عشان الرسالة تفضل مقروءة)
MAX_PER_KIND = 200
# أقصى عدد ::error:: في اللوج (GitHub بيقصّها عند ١٠)
MAX_ANNOTATIONS = 10

CHECK_AR = {
    "overflow": "تجاوز أفقي",
    "clip": "نص مقطوع",
    "offscreen": "عنصر بره الشاشة",
    "contrast": "تباين ضعيف",
    "card": "كارت مش باين",
}
LIMIT_AR = {
    "overflow": "≤ عرض الشاشة + ١px",
    "clip": "scrollWidth ≤ clientWidth + ١px",
    "offscreen": "داخل الشاشة (٠..العرض)",
    "contrast": "≥ 4.5:1",
    "card": "≥ 1.2:1",
}

MEASURE_JS = r"""
(maxPerKind => {
  const iw = window.innerWidth;
  const de = document.documentElement;
  const out = [];
  const MAX_PER_KIND = maxPerKind;

  // ---------- أدوات ----------
  const parseColor = v => {
    if (!v) return null;
    const m = v.match(/^rgba?\(([^)]+)\)$/);
    if (!m) return null;
    const p = m[1].split(/[,\s\/]+/).filter(x => x !== '').map(Number);
    if (p.length < 3 || p.some(isNaN)) return null;
    return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
  };
  const hx = s => parseInt(s.length === 1 ? s + s : s, 16);
  const over = (f, b) => ({ r: f.r * f.a + b.r * (1 - f.a), g: f.g * f.a + b.g * (1 - f.a), b: f.b * f.a + b.b * (1 - f.a), a: 1 });
  const lum = c => {
    const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
  };
  const ratio = (a, b) => { const L1 = lum(a), L2 = lum(b); return (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05); };
  const fmtC = c => '#' + [c.r, c.g, c.b].map(x => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, '0')).join('');
  const fmtR = x => (Math.round(x * 100) / 100).toFixed(2);

  const sel = el => {
    let s = el.tagName.toLowerCase();
    if (el.id) return s + '#' + el.id;
    const cls = (typeof el.className === 'string' ? el.className : '').trim().split(/\s+/).filter(Boolean).slice(0, 2);
    if (cls.length) s += '.' + cls.join('.');
    return s;
  };
  const pathOf = el => {
    const p = [];
    let e = el, n = 0;
    while (e && e.nodeType === 1 && n < 3) { p.unshift(sel(e)); e = e.parentElement; n++; }
    return p.join(' > ');
  };

  const stops = v => {
    const res = [];
    const re = /rgba?\([^)]*\)|#[0-9a-fA-F]{3,8}/g;
    let m;
    while ((m = re.exec(v))) {
      let c = parseColor(m[0]);
      if (!c && m[0][0] === '#') {
        const h = m[0].slice(1);
        if (h.length === 3 || h.length === 6) {
          c = { r: hx(h.slice(0, 2)), g: hx(h.slice(2, 4)), b: hx(h.slice(4, 6)), a: 1 };
        }
      }
      if (c) res.push(c);
    }
    return res;
  };

  // خلفية العنصر: بيرجع أغمق/أفتح لون وراه + هل فيه صورة حقيقية (مش تدرّج)
  const backdrop = (el, includeSelf) => {
    let cols = [{ r: 255, g: 255, b: 255, a: 1 }];
    let photo = false;
    let gradient = false;   // v4.7: خلفية تدرّج = متعذّر القياس، مفيش رقم مخترع
    const chain = [];
    let e = includeSelf ? el : el.parentElement;
    while (e && e.nodeType === 1) {
      const s = getComputedStyle(e);
      const bi = s.backgroundImage || 'none';
      if (bi !== 'none') {
        if (/gradient/i.test(bi)) {
          gradient = true;
          const st = stops(bi);
          if (st.length) chain.push(st);
        } else if (/url\(/i.test(bi)) {
          photo = true;
        }
      }
      const bg = parseColor(s.backgroundColor);
      if (bg && bg.a > 0) {
        chain.push([bg]);
        if (bg.a >= 0.999) break;
      }
      e = e.parentElement;
    }
    for (let i = chain.length - 1; i >= 0; i--) {
      const st = chain[i];
      let picks = st;
      if (st.length > 2) {
        picks = [st.reduce((a, b) => (lum(a) <= lum(b) ? a : b)), st.reduce((a, b) => (lum(a) >= lum(b) ? a : b))];
      }
      const next = [];
      for (const base of cols) for (const s of picks) next.push(over(s, base));
      cols = [next.reduce((a, b) => (lum(a) <= lum(b) ? a : b)), next.reduce((a, b) => (lum(a) >= lum(b) ? a : b))];
    }
    return { cols: cols, photo: photo, gradient: gradient };
  };

  const HIDE_CLASS = /(^|\s)(sr-only|visually-hidden|screen-reader-text|sr-hidden)(\s|$)/;
  const visible = el => {
    let e = el;
    while (e && e.nodeType === 1) {
      const s = getComputedStyle(e);
      if (s.display === 'none' || s.visibility === 'hidden' || parseFloat(s.opacity) === 0) return false;
      if (e.hasAttribute('hidden')) return false;
      if (e.getAttribute('aria-hidden') === 'true') return false;
      if (typeof e.className === 'string' && HIDE_CLASS.test(e.className)) return false;
      e = e.parentElement;
    }
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };

  const ownText = el => {
    for (const n of el.childNodes) if (n.nodeType === 3 && n.nodeValue.trim()) return true;
    return false;
  };

  // ---------- ١) تجاوز أفقي ----------
  const sw = Math.max(de.scrollWidth, document.body ? document.body.scrollWidth : 0);
  if (sw > iw + 1) {
    let worst = null, wr = 0, side = '';
    document.querySelectorAll('body *').forEach(e => {
      const s = getComputedStyle(e);
      if (s.display === 'none' || s.visibility === 'hidden') return;
      const r = e.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return;
      const overRight = r.right - iw;
      const overLeft = -r.left;
      const m = Math.max(overRight, overLeft);
      if (m > wr) { wr = m; worst = e; side = overRight >= overLeft ? 'يمين' : 'شمال'; }
    });
    out.push({
      check: 'overflow',
      el: worst ? pathOf(worst) : 'html',
      value: sw + 'px (الشاشة ' + iw + 'px)',
      extra: 'العنصر اللي بيمدّ الصفحة: ' + (worst ? pathOf(worst) + ' خارج الشاشة ' + side + ' بـ' + Math.round(wr) + 'px' : '—'),
    });
  }

  // ---------- ٢) نص مقطوع ----------
  let nClip = 0;
  // ---------- ٣) عنصر بره الشاشة ----------
  let nOff = 0;
  // ---------- ٤) تباين ----------
  let nCon = 0;
  let unmeasured = 0;
  // ---------- ٥) كارت ----------
  let nCard = 0;

  const CARD_CLASS = /(^|[\s_-])(card|sh-item|tile|kart)([\s_-]|$)/i;

  document.querySelectorAll('body *').forEach(el => {
    const tag = el.tagName.toLowerCase();
    if (tag === 'script' || tag === 'style' || tag === 'link' || tag === 'meta' || tag === 'br' || tag === 'wbr' || tag === 'head') return;
    if (el.closest('svg') || tag === 'svg') return;
    if (!visible(el)) return;
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();

    // ٢) نص مقطوع — صندوق عرضه ١–٢px ده نمط «مخفي للقارئ» (a11y)، مش نص مقطوع
    if (nClip < MAX_PER_KIND && ownText(el) && s.display !== 'inline') {
      const ox = s.overflowX;
      if ((ox === 'hidden' || ox === 'clip') && el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 2) {
        nClip++;
        out.push({
          check: 'clip',
          el: pathOf(el),
          value: el.scrollWidth + 'px محتاج / ' + el.clientWidth + 'px متاح',
          extra: 'الفرق ' + (el.scrollWidth - el.clientWidth) + 'px' + (s.textOverflow === 'ellipsis' ? ' (ellipsis)' : ''),
        });
      }
    }

    // ٣) عنصر بره الشاشة
    if (nOff < MAX_PER_KIND && (r.right > iw + 1 || r.left < -1)) {
      let clippedByParent = false;
      let e = el.parentElement;
      while (e && e.nodeType === 1) {
        if (e === document.body || e === document.documentElement) { e = e.parentElement; continue; }
        const ps = getComputedStyle(e);
        if (/hidden|clip|auto|scroll/.test(ps.overflowX)) {
          const pr = e.getBoundingClientRect();
          if (r.right > pr.right + 1 || r.left < pr.left - 1) { clippedByParent = true; break; }
        }
        e = e.parentElement;
      }
      const hasStuff = (el.innerText && el.innerText.trim()) ||
        ['img', 'svg', 'video', 'canvas', 'input', 'button', 'select', 'iframe'].includes(tag);
      if (!clippedByParent && hasStuff) {
        nOff++;
        out.push({
          check: 'offscreen',
          el: pathOf(el),
          value: r.right > iw + 1 ? ('right=' + Math.round(r.right) + 'px') : ('left=' + Math.round(r.left) + 'px'),
          extra: r.right > iw + 1
            ? ('خارج الشاشة يمين بـ' + Math.round(r.right - iw) + 'px')
            : ('خارج الشاشة شمال بـ' + Math.round(-r.left) + 'px'),
        });
      }
    }

    // ٤) تباين النص
    if (nCon < MAX_PER_KIND && ownText(el)) {
      const fg = parseColor(s.color);
      const fill = (s.webkitTextFillColor || '');
      if (!fg || fg.a === 0 || /transparent/.test(fill)) {
        unmeasured++;
      } else {
        const bd = backdrop(el, true);
        if (bd.photo || bd.gradient) {
          // v4.7: صورة أو تدرّج وراء النص — النسبة مش قابلة للقياس بدقة، بنسجّلها متعذّرة بدل رقم مخترع
          unmeasured++;
        } else {
          let worst = 99, wbg = null, wfg = null;
          for (const base of bd.cols) {
            const c = over(fg, base);
            const rr = ratio(c, base);
            if (rr < worst) { worst = rr; wbg = base; wfg = c; }
          }
          if (worst < 4.45) {
            nCon++;
            out.push({
              check: 'contrast',
              el: pathOf(el),
              value: fmtR(worst) + ':1',
              extra: 'النص ' + fmtC(wfg) + ' على خلفية ' + fmtC(wbg) + ' — «' + (el.innerText || '').trim().slice(0, 40) + '»',
            });
          }
        }
      }
    }

    // ٥) كارت مش باين
    const cls = typeof el.className === 'string' ? el.className : '';
    const explicitCard = CARD_CLASS.test(cls);
    const cardish = s.borderTopLeftRadius && parseFloat(s.borderTopLeftRadius) >= 8 &&
      r.width >= 120 && r.width <= 720 && r.width <= iw * 0.9 && r.height >= 60 && r.height <= 420;
    const notCardTag = ['img', 'figure', 'picture', 'video', 'canvas', 'iframe', 'hr', 'input', 'textarea'].includes(tag);
    if (nCard < MAX_PER_KIND && !notCardTag && (explicitCard || cardish)) {
      const own = parseColor(s.backgroundColor);
      const bcol = parseColor(s.borderTopColor);
      const bw = parseFloat(s.borderTopWidth) || 0;
      const bvis = bw > 0 && s.borderTopStyle !== 'none';
      const behind = backdrop(el, false);
      // خلفية الكارت ممكن تكون gradient (backgroundImage) وbackgroundColor شفاف —
      // الكارت ساعتها متفرّز فعلًا، والقياس هنا بيقرا backgroundColor بس.
      const hasImg = !!(s.backgroundImage && s.backgroundImage !== 'none');
      const hasBg = !!(own && own.a > 0.005) || hasImg;
      const hasBorder = !!(bcol && bvis && bcol.a > 0.005);
      if (hasBg || hasBorder) {
       if (!behind.photo) {
        // (أ) تباين الخلفية
        let bgRatio = 0, wib = null, wbb = null;
        if (own && own.a >= 0.05) {
          const inside = backdrop(el, true);
          if (!inside.photo) {
            for (const ib of inside.cols) for (const bb of behind.cols) {
              const rr = ratio(ib, bb);
              if (rr > bgRatio) { bgRatio = rr; wib = ib; wbb = bb; }
            }
          }
        }
        // (ب) تباين الحدود — كارت بحدود واضحة متفرّز حتى لو خلفيته زي الصفحة
        let bdRatio = 0, wbc = null;
        if (bcol && bvis && bcol.a > 0.05) {
          for (const bb of behind.cols) {
            const bc = over(bcol, bb);
            const rr = ratio(bc, bb);
            if (rr > bdRatio) { bdRatio = rr; wbc = bc; }
          }
        }
        if (!hasImg && bgRatio < 1.2 && bdRatio < 2.0) {
          nCard++;
          out.push({
            check: 'card',
            el: pathOf(el),
            value: (bgRatio ? fmtR(bgRatio) : 'بدون خلفية') + ':1' + (bdRatio ? ' · حدود ' + fmtR(bdRatio) + ':1' : ''),
            extra: 'خلفية الكارت ' + (wib ? fmtC(wib) + ' على ' + fmtC(wbb) : 'شفافة') +
                   (wbc ? ' · الحدود ' + fmtC(wbc) : ' · بدون حدود') + ' — الكارت مش متفرّز عن الصفحة',
          });
        }
       }
      }
    }
  });

  return {
    violations: out,
    unmeasured: unmeasured,
    pageWidth: iw,
    docScrollWidth: sw,
    nodeCount: document.querySelectorAll('body *').length
  };
})"""


class QuietHandler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=kw.pop("directory", None), **kw)

    def log_message(self, *a):
        pass


def start_server(site_dir):
    handler = lambda *a, **kw: QuietHandler(*a, directory=site_dir, **kw)  # noqa: E731
    srv = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    t = __import__("threading").Thread(target=srv.serve_forever, daemon=True)
    t.start()
    return srv, "http://127.0.0.1:%d" % srv.server_address[1]


def repo_path_to_url(p):
    p = p.strip().lstrip("./")
    if not p or p.startswith((".github/", "_shuyukh_src/", "_site/", "node_modules/")):
        return None
    if p.endswith("/index.html"):
        return "/" + p[: -len("index.html")]
    if p == "index.html":
        return "/"
    if p.endswith(".html"):
        return "/" + p
    return None


def page_exists(site_dir, url):
    rel = url.lstrip("/")
    if rel == "" or rel.endswith("/"):
        return os.path.isfile(os.path.join(site_dir, rel, "index.html"))
    return os.path.isfile(os.path.join(site_dir, rel))


# لو الدفعة فيها CSS أو JS، أي صفحة ممكن تكون اتكسرت — دي عيّنة من كل نوع صفحة.
CANARY = ["/", "/quran/", "/quran/1.html", "/hadith/", "/adhkar/", "/kids/", "/app/", "/about/"]


def pick_pages(site_dir, changed, explicit, max_pages):
    urls, seen = [], set()

    def add(u):
        if not u or u in seen:
            return
        if not page_exists(site_dir, u):
            return
        seen.add(u)
        urls.append(u)

    add("/")
    for u in explicit or []:
        add(u if u.startswith("/") else "/" + u)
    for p in changed or []:
        add(repo_path_to_url(p))
    # تغيير في ملف مشترك (ستايل/سكربت/بيانات) بيأثر على كل الصفحات،
    # والرئيسية لوحدها مش هتكشفه. بنقيس عيّنة من كل نوع صفحة.
    if any(str(p).endswith((".css", ".js", ".json")) for p in (changed or [])):
        for u in CANARY:
            add(u)

    if len(urls) > max_pages:
        head = urls[:1]
        rest = sorted(urls[1:], key=lambda u: (u.count("/"), u))[: max_pages - 1]
        urls = head + rest
    return urls


def load_allow(path):
    if not path or not os.path.isfile(path):
        return []
    try:
        with open(path, encoding="utf-8") as f:
            data = json.load(f)
        return data.get("allow", []) if isinstance(data, dict) else []
    except Exception as e:
        print("::warning::ملف الاستثناءات مش مقروء (%s) — البوابة شغالة من غيره" % e)
        return []


def allowed(v, page, allow):
    for a in allow:
        if a.get("check") and a["check"] != v["check"]:
            continue
        if a.get("page") and a["page"] != page:
            continue
        if a.get("el") and a["el"] not in v["el"]:
            continue
        return a.get("reason", "مستثنى")
    return None



def launch_browser(pw):
    """يفتح كروم بأقل تحميل ممكن: مسار صريح ← كروم النظام ← كروم Playwright.

    في GitHub Actions كروم النظام موجود أصلًا، فالفتح بياخد ثانية بدل تحميل ١٥٠ ميجا.
    """
    args = ["--no-sandbox", "--disable-dev-shm-usage", "--font-render-hinting=none"]
    attempts = []
    explicit = os.environ.get("RENDER_GATE_CHROME")
    if explicit and os.path.exists(explicit):
        attempts.append(("مسار صريح " + explicit, {"executable_path": explicit}))
    if os.environ.get("RENDER_GATE_NO_SYSTEM_CHROME") != "1":
        attempts.append(("كروم النظام", {"channel": "chrome"}))
    attempts.append(("كروم Playwright", {}))

    last = None
    for label, kw in attempts:
        try:
            return pw.chromium.launch(args=args, **kw), label
        except Exception as e:
            last = e
            print("::warning::تعذّر فتح %s (%s) — بنجرّب اللي بعده" % (label, str(e).split("\n")[0][:120]))
    raise RuntimeError("مفيش متصفح اتفتح: %s" % str(last).split("\n")[0][:200])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--site-dir", required=True)
    ap.add_argument("--page", action="append", default=[], help="مسار صفحة صريح، مثل /quran/")
    ap.add_argument("--changed-file", help="ملف فيه مسارات الصفحات اللي اتغيّرت (مسار في الريبو)")
    ap.add_argument("--max-pages", type=int, default=14)
    ap.add_argument("--out", default="render-gate")
    ap.add_argument("--allow-file", default=".github/render-gate-allow.json")
    ap.add_argument("--timeout-ms", type=int, default=25000)
    ap.add_argument("--json", action="store_true")
    args = ap.parse_args()

    site_dir = os.path.abspath(args.site_dir)
    if not os.path.isdir(site_dir):
        print("::error::مجلد الموقع مش موجود: %s" % site_dir)
        return 2

    changed = []
    if args.changed_file and os.path.isfile(args.changed_file):
        with open(args.changed_file, encoding="utf-8") as f:
            changed = [ln.strip() for ln in f if ln.strip()]

    pages = pick_pages(site_dir, changed, args.page, args.max_pages)
    if not pages:
        print("::error::مفيش صفحات تتقاس (مفيش صفحة موجودة من القايمة)")
        return 2

    allow = load_allow(args.allow_file)

    try:
        from playwright.sync_api import sync_playwright
    except Exception as e:
        print("::error::Playwright مش متاح في البيئة (%s) — البوابة مابتعرفش تقيس" % e)
        return 2

    srv, base = start_server(site_dir)
    t0 = time.time()
    results = []
    violations = []
    infra_error = None

    try:
        with sync_playwright() as pw:
            browser, used = launch_browser(pw)
            print("المتصفح: " + used)
            try:
                for w, h in VIEWPORTS:
                    ctx = browser.new_context(viewport={"width": w, "height": h}, device_scale_factor=1)
                    for url in pages:
                        page = ctx.new_page()
                        page.set_default_timeout(args.timeout_ms)
                        err = None
                        try:
                            page.goto(base + quote(url), wait_until="load", timeout=args.timeout_ms)
                            try:
                                page.evaluate("() => document.fonts && document.fonts.ready ? document.fonts.ready.then(() => true) : true")
                            except Exception:
                                pass
                            page.wait_for_timeout(150)
                            data = page.evaluate(MEASURE_JS, MAX_PER_KIND)
                        except Exception as e:
                            data = None
                            err = str(e).split("\n")[0][:200]
                        page.close()

                        rec = {"page": url, "viewport": "%dx%d" % (w, h), "ok": bool(data)}
                        if data is None:
                            rec["error"] = err
                            results.append(rec)
                            continue

                        kept = []
                        for v in data["violations"]:
                            why = allowed(v, url, allow)
                            if why:
                                v["allowed"] = why
                                continue
                            kept.append(v)
                        merged = {}
                        for v in kept:
                            k = (v["check"], v["el"], v["value"], v.get("extra", ""))
                            if k in merged:
                                merged[k]["count"] += 1
                            else:
                                v2 = dict(v)
                                v2["count"] = 1
                                merged[k] = v2
                        kept = list(merged.values())
                        rec["violations"] = len(kept)
                        rec["unmeasured_text"] = data["unmeasured"]
                        rec["nodes"] = data["nodeCount"]
                        results.append(rec)
                        for v in kept:
                            v["page"] = url
                            v["viewport"] = "%dx%d" % (w, h)
                            violations.append(v)
                    ctx.close()
            finally:
                browser.close()
    except Exception as e:
        infra_error = str(e).split("\n")[0][:300]
    finally:
        srv.shutdown()

    elapsed = time.time() - t0
    measured = [r for r in results if r["ok"]]
    failed_pages = [r for r in results if not r["ok"]]

    summary = {
        "pages": pages,
        "viewports": ["%dx%d" % v for v in VIEWPORTS],
        "measurements": len(results),
        "measured_ok": len(measured),
        "seconds": round(elapsed, 1),
        "violations": len(violations),
        "by_check": {},
        "unmeasured_text_total": sum(r.get("unmeasured_text", 0) for r in measured),
        "failed_to_measure": failed_pages,
        "items": violations,
    }
    for v in violations:
        summary["by_check"][v["check"]] = summary["by_check"].get(v["check"], 0) + 1

    os.makedirs(args.out, exist_ok=True)
    with open(os.path.join(args.out, "render-gate.json"), "w", encoding="utf-8") as f:
        json.dump(summary, f, ensure_ascii=False, indent=1)

    if args.json:
        print(json.dumps(summary, ensure_ascii=False, indent=1))

    print("=" * 72)
    print("بوابة العرض: %d صفحة × %d مقاس = %d قياس · %.1f ثانية"
          % (len(pages), len(VIEWPORTS), len(results), elapsed))
    print("الصفحات: " + " · ".join(pages))
    if summary["by_check"]:
        print("المخالفات: " + " · ".join("%s=%d" % (CHECK_AR.get(k, k), n) for k, n in summary["by_check"].items()))
    if summary["unmeasured_text_total"]:
        print("نص مش مقاس (فوق صورة أو شفاف): %d عنصر" % summary["unmeasured_text_total"])
    if failed_pages:
        print("::warning::%d قياس ما اشتغلش: %s"
              % (len(failed_pages), ", ".join(r["page"] + "@" + r["viewport"] for r in failed_pages[:5])))

    ann = 0
    printed = {}
    for v in violations:
        key = (v["page"], v["check"])
        printed[key] = printed.get(key, 0) + 1
        if printed[key] > MAX_PER_KIND:
            if printed[key] == MAX_PER_KIND + 1:
                print("  … وفي %s كمان مخالفات %s كتير — شوف render-gate.json" % (v["page"], CHECK_AR.get(v["check"], v["check"])))
            continue
        line = "%s · %s · %s · %s%s · %s · المطلوب %s · %s" % (
            v["page"], v["viewport"], CHECK_AR.get(v["check"], v["check"]),
            v["el"], (" ×%d" % v["count"]) if v.get("count", 1) > 1 else "",
            v["value"], LIMIT_AR.get(v["check"], "—"), v.get("extra", ""))
        print("  ✗ " + line)
        if ann < MAX_ANNOTATIONS:
            print("::error title=بوابة العرض::" + line)
            ann += 1

    if infra_error:
        print("::error::البوابة نفسها وقعت ومش قادرة تقيس (%s) — ده عطل في البوابة مش في الموقع" % infra_error)
        return 2
    if failed_pages and not measured:
        print("::error::مفيش ولا قياس نجح — البوابة مش قادرة تقيس أي صفحة")
        return 2
    if violations:
        print("النتيجة: ❌ %d مخالفة — النشر لازم يقف." % len(violations))
        return 1
    print("النتيجة: ✅ صفر مخالفة — النشر يعدّي.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
