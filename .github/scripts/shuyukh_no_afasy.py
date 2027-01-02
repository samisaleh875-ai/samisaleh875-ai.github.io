#!/usr/bin/env python3
"""يشيل كل أثر لمشاري العفاسي من مجلد /shuyukh/ المبني.

المصدر المولّد (_shuyukh_src) لسه فيه الصفحة والسلاسل والصورة، فبننضّف المخرج
بعد الدمج: مسارات فيها afasy/العفاسي، وسجلات id=afasy في ملفات البيانات.
الاستخدام: python3 .github/scripts/shuyukh_no_afasy.py _site/shuyukh
"""
import json
import os
import re
import shutil
import sys

ROOT = sys.argv[1] if len(sys.argv) > 1 else '_site/shuyukh'
PAT = re.compile(r'afasy|العفاسي', re.I)

removed_paths = 0
removed_rows = 0

# ١) مسارات وصور فيها الاسم
for dirpath, dirnames, filenames in os.walk(ROOT, topdown=False):
    for name in list(dirnames) + list(filenames):
        if PAT.search(name):
            p = os.path.join(dirpath, name)
            try:
                if os.path.isdir(p):
                    shutil.rmtree(p)
                else:
                    os.remove(p)
                removed_paths += 1
            except OSError:
                pass

# ٢) سجلات في ملفات البيانات
for fname in ('sheikhs-data.js', 'data.js'):
    path = os.path.join(ROOT, fname)
    if not os.path.exists(path):
        continue
    src = open(path, encoding='utf-8', errors='replace').read()
    m = re.match(r'^\s*(window\.__SHEIKHS_DATA__\s*=\s*)(.*?)(;?\s*)$', src, re.S)
    prefix, payload, suffix = m.groups() if m else ('', src, '')
    try:
        data = json.loads(payload)
    except Exception:
        continue
    if not isinstance(data, list):
        continue
    keep = []
    for row in data:
        blob = json.dumps(row, ensure_ascii=False)
        if PAT.search(blob):
            continue
        keep.append(row)
    if len(keep) != len(data):
        removed_rows += len(data) - len(keep)
        out = json.dumps(keep, ensure_ascii=False, separators=(',', ':'))
        open(path, 'w', encoding='utf-8').write((prefix or '') + out + (suffix.strip() or ';') + '\n')

print('shuyukh: مسارات اتشالت %d · سجلات اتشالت %d' % (removed_paths, removed_rows))
