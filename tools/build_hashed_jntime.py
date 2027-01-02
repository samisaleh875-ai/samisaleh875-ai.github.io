#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""يعيد توليد jn-time.<hash>.js من المصدر jn-time.js ويحدّث كل الصفحات اللي بتشاور عليه.

ليه: الملف المتكومت جواه نسخة قديمة من الكود (كانت بتنادي api.aladhan.com)،
والصفحات (٦٥٠) بتشاور على الاسم بالهاش. البناء بيعيد التوليد من المصدر عشان
المتكومت ما يبقاش نسخة تانية من الملف.
"""
import hashlib
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "jn-time.js")


def main() -> int:
    with open(SRC, encoding="utf-8") as f:
        src = f.read()
    if "api.aladhan.com" in src:
        print("::error::jn-time.js نفسه لسه بينادي aladhan")
        return 1
    h = hashlib.sha1(src.encode("utf-8")).hexdigest()[:8]
    new_name = "jn-time.%s.js" % h
    old = [n for n in os.listdir(ROOT)
           if re.fullmatch(r"jn-time\.[0-9a-f]{8}\.js", n) and n != new_name]
    with open(os.path.join(ROOT, new_name), "w", encoding="utf-8") as f:
        f.write(src)
    pages = 0
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = [d for d in dirnames if d not in {".git", "node_modules", "_site", "guard-out"}]
        for n in filenames:
            if not n.endswith(".html"):
                continue
            p = os.path.join(dirpath, n)
            try:
                with open(p, encoding="utf-8") as f:
                    t = f.read()
            except (UnicodeDecodeError, OSError):
                continue
            u = t
            for o in old:
                u = u.replace(o, new_name)
            if u != t:
                with open(p, "w", encoding="utf-8") as f:
                    f.write(u)
                pages += 1
    for o in old:
        os.remove(os.path.join(ROOT, o))
    print("jn-time: %s (هاش %s) · صفحات اتحدّثت %d · ملفات قديمة اتشالت %d"
          % (new_name, h, pages, len(old)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
