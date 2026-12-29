#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""توليد خرائط الموقع من مخرجات البناء نفسها.

كل صفحة HTML في شجرة النشر بتتحوّل لرابط واحد، والروابط بتتقسم على خرائط
حسب القسم. القواعد (كلها آلية، مفيش قايمة مكتوبة بإيد):

  * الصفحة اللي فيها <meta name="robots" content="noindex"> ما بتدخلش.
  * الرابط اللي بتعلنه الصفحة نفسها في canonical هو اللي بيتكتب، بشرط إن
    الهدف بتاعه موجود فعلًا في الشجرة (وإلا نرجع لرابط الصفحة).
  * صفحة المجلد بتتكتب بشرطة أخيرة (/dir/) عشان مايحصلش تحويل 301.
  * صفحات مش للفهرسة (404، offline، ملفات تحقّق جوجل، /app/) ما بتدخلش.
  * مفيش روابط مكررة بين الخرائط.

التشغيل: python3 gen-sitemaps.py  (من جذر المستودع)
"""
import os
import re
import subprocess
import sys

BASE = "https://samisaleh875-ai.github.io"

SKIP_PREFIX = (
    ".git/", ".github/", "_site/", "node_modules/", "patches/", "reports/",
    "tools/", "app/", "assets/", "brand/", "cards-img/", "data/", "downloads/",
    "fonts/", "hero/", "img/", "js/",
)
SKIP_FILES = {"404.html", "offline.html"}
SKIP_URL_PREFIX = ("/search", "/status", "/preview", "/quran-stage/", "/v4/", "/cards/")

EXTERNAL_MAPS = [
    BASE + "/shuyukh/sitemap.xml",
    BASE + "/rawafed/sitemap.xml",
    BASE + "/shatranj/sitemap.xml",
    BASE + "/sanad/sitemap.xml",
    BASE + "/rawabti/sitemap.xml",
    BASE + "/withaq/sitemap.xml",
    BASE + "/bawsala-tools/sitemap.xml",
    BASE + "/sami-apps/sitemap.xml",
]


def tracked_html():
    out = subprocess.run(["git", "ls-tree", "-r", "HEAD"], capture_output=True, check=True).stdout.decode()
    rows = []
    for line in out.splitlines():
        meta, _, path = line.partition("\t")
        parts = meta.split()
        if len(parts) < 3 or parts[1] != "blob":
            continue
        if not path.endswith(".html"):
            continue
        if path.startswith(SKIP_PREFIX) or os.path.basename(path) in SKIP_FILES:
            continue
        if re.match(r"^google[0-9a-f]+\.html$", path):
            continue
        rows.append((parts[2], path))
    return rows


def read_heads(rows):
    """يقرأ أول ٢٠ كيلوبايت من كل صفحة عبر cat-file --batch (عملية واحدة)."""
    proc = subprocess.Popen(["git", "cat-file", "--batch"], stdin=subprocess.PIPE, stdout=subprocess.PIPE)
    out, _ = proc.communicate("".join(sha + "\n" for sha, _ in rows).encode())
    heads = {}
    pos = 0
    for sha, path in rows:
        nl = out.index(b"\n", pos)
        header = out[pos:nl].decode()
        parts = header.split()
        if len(parts) < 3:
            pos = nl + 1
            continue
        size = int(parts[2])
        heads[path] = out[nl + 1: nl + 1 + size][:20000].decode("utf-8", "replace")
        pos = nl + 1 + size + 1
    return heads


def url_of(path):
    if path == "index.html":
        return BASE + "/"
    if path.endswith("/index.html"):
        return BASE + "/" + path[: -len("index.html")]
    return BASE + "/" + path


def path_of_url(url):
    """مسار الرابط → المسار المتوقع للملف في الشجرة (أو None)."""
    if not url.startswith(BASE):
        return None
    p = url[len(BASE):].split("#")[0].split("?")[0]
    if p in ("", "/"):
        return "index.html"
    p = p.lstrip("/")
    if p.endswith("/"):
        return p + "index.html"
    if p.endswith(".html"):
        return p
    return p + "/index.html"


def section(url):
    p = url[len(BASE):]
    if re.match(r"^/quran/\d+(\.html)?/?$", p):
        return "surahs"
    if p.startswith("/en/"):
        return "en"
    if p.startswith("/hadith/"):
        return "hadith"
    return "main"


def lastmod_map():
    """آخر تاريخ كوميت لكل مسار — دفعة واحدة."""
    try:
        out = subprocess.run(
            ["git", "log", "--name-only", "--format=@%cs", "-n", "4000"],
            capture_output=True, check=True,
        ).stdout.decode("utf-8", "replace")
    except Exception:
        return {}
    dates = {}
    cur = None
    for line in out.splitlines():
        if line.startswith("@"):
            cur = line[1:].strip()
        elif line.strip() and cur and line not in dates:
            dates[line] = cur
    return dates


def main():
    rows = tracked_html()
    heads = read_heads(rows)
    files = {p for _, p in rows}
    dates = lastmod_map()

    chosen = {}
    skipped_noindex = 0
    for _, path in rows:
        head = heads.get(path, "")
        if re.search(r'<meta[^>]*name=["\']robots["\'][^>]*content=["\'][^"\']*noindex', head, re.I):
            skipped_noindex += 1
            continue
        url = url_of(path)
        m = re.search(r'<link[^>]*rel=["\']canonical["\'][^>]*>', head, re.I)
        if m:
            h = re.search(r'href=["\']([^"\']+)', m.group(0), re.I)
            if h:
                cand = h.group(1).strip()
                target = path_of_url(cand)
                if target and target in files and cand.startswith(BASE):
                    url = cand
        p = url[len(BASE):]
        if any(p.startswith(s) or p == s.rstrip("/") for s in SKIP_URL_PREFIX):
            continue
        chosen.setdefault(url, path)

    parts = {"main": [], "surahs": [], "en": [], "hadith": []}
    for url, path in chosen.items():
        parts[section(url)].append((url, dates.get(path, "")))

    names = {"main": "sitemap.xml", "surahs": "sitemap-surahs.xml", "en": "sitemap-en.xml", "hadith": "sitemap-hadith.xml"}
    written = []
    for key, items in parts.items():
        if not items:
            continue
        items.sort()
        lines = ['<?xml version="1.0" encoding="UTF-8"?>',
                 '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
        for url, lm in items:
            esc = url.replace("&", "&amp;")
            if lm:
                lines.append("  <url><loc>%s</loc><lastmod>%s</lastmod></url>" % (esc, lm))
            else:
                lines.append("  <url><loc>%s</loc></url>" % esc)
        lines.append("</urlset>")
        open(names[key], "w", encoding="utf-8").write("\n".join(lines) + "\n")
        written.append((names[key], len(items)))

    idx = ['<?xml version="1.0" encoding="UTF-8"?>',
           '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for name, _ in written:
        idx.append("  <sitemap><loc>%s/%s</loc></sitemap>" % (BASE, name))
    for ext in EXTERNAL_MAPS:
        idx.append("  <sitemap><loc>%s</loc></sitemap>" % ext)
    idx.append("</sitemapindex>")
    open("sitemap-index.xml", "w", encoding="utf-8").write("\n".join(idx) + "\n")

    total = sum(n for _, n in written)
    print("صفحات HTML في الشجرة: %d — مستبعدة بـnoindex: %d" % (len(rows), skipped_noindex))
    for name, n in written:
        print("  %-22s %5d رابط" % (name, n))
    print("إجمالي الروابط في الخرائط: %d (+%d خرائط مواقع تانية في الفهرس)" % (total, len(EXTERNAL_MAPS)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
