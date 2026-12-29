#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""إصلاح الـcanonical اللي بيشاور على عنوان مش موجود.

بعض الصفحات بتعلن canonical على مسار اتحوّل أو اتشال (مثال: books/b-001.html
بيشاور على /maktaba/catalog/b-001.html وهو 404). الصفحة كده مستحيل تتفحر.
السكربت بيخلّي كل صفحة من دول تشاور على نفسها، وما بيلمسش أي حاجة تانية:
لا نص، لا شكل، لا صفحات noindex، ولا أي canonical شغال.

التشغيل: python3 fix-canonicals.py [--dry-run]
"""
import os
import re
import sys

BASE = "https://samisaleh875-ai.github.io"
SKIP_PREFIX = (".git" + os.sep, ".github" + os.sep, "_site" + os.sep, "node_modules" + os.sep)


def self_url(path):
    p = path.replace(os.sep, "/")
    if p == "index.html":
        return BASE + "/"
    if p.endswith("/index.html"):
        return BASE + "/" + p[: -len("index.html")]
    return BASE + "/" + p


def candidates(url):
    if not url.startswith(BASE):
        return []
    p = url[len(BASE):].split("#")[0].split("?")[0]
    if p in ("", "/"):
        return ["index.html"]
    p = p.lstrip("/")
    if p.endswith("/"):
        return [p + "index.html"]
    return [p, p + ".html", p + "/index.html"]


def main():
    dry = "--dry-run" in sys.argv
    files = []
    for root, dirs, names in os.walk("."):
        if any(root.startswith("." + os.sep + d) for d in ("git", "github")):
            continue
        for n in names:
            if n.endswith(".html"):
                files.append(os.path.join(root, n).replace("./", "", 1))
    files = [f for f in files if not f.startswith(SKIP_PREFIX)]
    existing = set(f.replace(os.sep, "/") for f in files)

    fixed = []
    for f in files:
        try:
            s = open(f, encoding="utf-8").read()
        except Exception:
            continue
        head = s[:20000]
        if re.search(r'<meta[^>]*name=["\']robots["\'][^>]*content=["\'][^"\']*noindex', head, re.I):
            continue
        m = re.search(r'<link[^>]*rel=["\']canonical["\'][^>]*>', head, re.I)
        if not m:
            continue
        h = re.search(r'href=["\']([^"\']+)', m.group(0), re.I)
        if not h:
            continue
        cur = h.group(1).strip()
        if any(c in existing for c in candidates(cur)):
            continue
        new = self_url(f)
        if new == cur:
            continue
        tag = m.group(0)
        newtag = re.sub(r'href=["\'][^"\']+["\']', 'href="%s"' % new, tag, count=1)
        s = s.replace(tag, newtag, 1)
        fixed.append((f, cur, new))
        if not dry:
            open(f, "w", encoding="utf-8").write(s)

    print("صفحات اتصلح فيها canonical: %d" % len(fixed))
    for f, cur, new in fixed[:10]:
        print("  %s\n    كان: %s\n    بقى: %s" % (f, cur, new))
    return 0


if __name__ == "__main__":
    sys.exit(main())
