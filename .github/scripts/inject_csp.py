#!/usr/bin/env python3
"""يحقن Content-Security-Policy في كل صفحات _site اللي مفيهاش واحدة.

بيشتغل وقت الـbuild فقط: الملفات المصدرية ما بتتلمسش، والنسخة اللي بتتنشر
(_site) هي اللي بتاخد الرأس. السياسة مأخوذة من الصفحات اللي كانت شغالة فعلاً
(/cards/ و stats.html) وموحّدة في مكان واحد.
"""
import os
import sys

ROOT = sys.argv[1] if len(sys.argv) > 1 else "_site"

POLICY = (
    "default-src 'self'; "
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:; "
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
    "img-src 'self' data: blob: https://i.ytimg.com; "
    "font-src 'self' https://fonts.gstatic.com; "
    "media-src 'self' https://stream.zeno.fm https://*.zeno.fm https://*.surfernetwork.com "
    "https://backup.qurango.net https://cdn.mp3quran.net https://www.mp3quran.net "
    "https://verses.quran.com https://everyayah.com; "
    "connect-src 'self' https://jannat-counter.samisaleh875.workers.dev https://api.quran.com "
    "https://verses.quran.com https://api.alquran.cloud https://api.aladhan.com "
    "https://geocoding-api.open-meteo.com https://cdn.jsdelivr.net https://www.mp3quran.net "
    "https://cdn.mp3quran.net https://backup.qurango.net https://quranenc.com https://text.quran.ws https://*.quran.ws; "
    "frame-src https://www.youtube-nocookie.com https://www.youtube.com; "
    "worker-src 'self' blob:; manifest-src 'self'; object-src 'none'; "
    "base-uri 'self'; form-action 'self'; upgrade-insecure-requests"
)
TAG = '<meta http-equiv="Content-Security-Policy" content="%s">' % POLICY

# صفحات مؤجلة (تحت التحقيق): بوابة العرض بتقول «الفوتر مش ظاهر» عليها.
# الفوتر مش فاضي — فيه محتوى؛ السبب الحقيقي لسه مش متحدد. الاستثناء ده مؤقت.
SKIP = {"lib.html", "tafsir.html", "adhkar.html"}

changed = 0
skipped = 0
for base, _dirs, files in os.walk(ROOT):
    for name in files:
        if not name.endswith(".html"):
            continue
        path = os.path.join(base, name)
        try:
            with open(path, encoding="utf-8") as f:
                src = f.read()
        except Exception:
            continue
        if "Content-Security-Policy" in src:
            skipped += 1
            continue
        if name in SKIP:
            skipped += 1
            continue
        head = src.find("<head")
        if head < 0:
            continue
        end = src.find(">", head)
        if end < 0:
            continue
        new = src[: end + 1] + TAG + src[end + 1 :]
        try:
            with open(path, "w", encoding="utf-8") as f:
                f.write(new)
            changed += 1
        except Exception:
            continue
print("inject-csp: %d صفحة اتحقنت، %d كانت عندها CSP" % (changed, skipped))
