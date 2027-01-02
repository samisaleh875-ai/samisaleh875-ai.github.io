#!/usr/bin/env python3
"""بصمة نسخة على كل ملف CSS/JS محلي في الموقع المبني + شيل الوسوم المكررة.

بيتقرا رقم البناء من build.json اللي بيتولد في نفس البناء، فالبصمة بتتغير مع كل نشر
والمتصفح ما يقدرش يخدم نسخة قديمة من الكاش (لا كاش المتصفح ولا كاش الـservice worker).

الاستخدام: python3 .github/scripts/version_assets.py _site
"""
import glob
import json
import os
import re
import sys

ROOT = sys.argv[1] if len(sys.argv) > 1 else '_site'
SKIP = ('preview/', 'shuyukh/', 'jannat-identity/', 'node_modules/')

BID = 'dev'
try:
    with open(os.path.join(ROOT, 'build.json'), encoding='utf-8') as fh:
        BID = json.load(fh).get('build') or 'dev'
except Exception:
    pass

TAG_RE = re.compile(r'<(?:link|script)\b[^>]*>', re.I)
URL_RE = re.compile(r'(href|src)\s*=\s*"([^"]*)"', re.I)
ASSET_RE = re.compile(r'\.(?:css|js|mjs)$', re.I)
EXTERNAL_RE = re.compile(r'^(?:[a-z]+:)?//', re.I)


def asset_url(tag):
    m = URL_RE.search(tag)
    if not m:
        return None
    u = m.group(2)
    if not u or EXTERNAL_RE.match(u) or u.startswith(('data:', 'mailto:', '#', 'javascript:')):
        return None
    if not ASSET_RE.search(u.split('?')[0]):
        return None
    return u


def with_version(u):
    base, _, q = u.partition('?')
    parts = [p for p in q.split('&') if p and not p.startswith('v=')]
    parts.append('v=' + BID)
    return base + '?' + '&'.join(parts)


def normalise(tag):
    """نفس الوسم بلا بصمة نسخة — للمقارنة عشان نعرف المكرر."""
    return re.sub(r'\?[^"]*', '', tag)


files = 0
tags = 0
dupes = 0
for path in glob.glob(os.path.join(ROOT, '**', '*.html'), recursive=True):
    rel = os.path.relpath(path, ROOT).replace(os.sep, '/')
    if rel.startswith(SKIP):
        continue
    try:
        src = open(path, encoding='utf-8', errors='replace').read()
    except Exception:
        continue
    seen = set()
    out = []
    pos = 0
    changed = False
    for m in TAG_RE.finditer(src):
        tag = m.group(0)
        u = asset_url(tag)
        if u is None:
            continue
        key = normalise(tag)
        if key in seen:
            # وسم مكرر: بنشيله من الملف (ومعاه قفلة </script> لو سكربت)
            end = m.end()
            if tag[:7].lower() == '<script':
                close = re.match(r'\s*</script\s*>', src[end:end + 16], re.I)
                if close:
                    end += close.end()
            out.append(src[pos:m.start()])
            pos = end
            dupes += 1
            changed = True
            continue
        seen.add(key)
        new_tag = tag.replace('"' + u + '"', '"' + with_version(u) + '"', 1)
        if new_tag != tag:
            out.append(src[pos:m.start()])
            out.append(new_tag)
            pos = m.end()
            tags += 1
            changed = True
    if changed:
        out.append(src[pos:])
        open(path, 'w', encoding='utf-8').write(''.join(out))
        files += 1

print('build: %s · صفحات اتعدلت: %d · وسوم اتظبطت: %d · وسوم مكررة اتشالت: %d' % (BID, files, tags, dupes))
