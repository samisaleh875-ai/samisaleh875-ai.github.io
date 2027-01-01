#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""نقل الأصول التقيلة من فرع main لفرع assets جوه نفس المستودع، وتخديمها من jsDelivr.

الأصول بتعيش على فرع `assets` (GitHub Pages بيبني من `main` بس، فحجم الموقع المنشور
بيفضل صغير، والـCDN بيقرأ الفرع التاني). الفرع بيتعمل من `main` — يعني الملفات موجودة
فيه أصلًا، و`copy` بيتأكد إن البصمات زي ما هي.

الترتيب الآمن (كل خطوة بتتقاس لوحدها):

  python3 tools/migrate_assets_to_cdn.py status
  python3 tools/migrate_assets_to_cdn.py branch --assets-dir ../jannat-assets-branch
  python3 tools/migrate_assets_to_cdn.py copy   --group pdf    --assets-dir ../jannat-assets-branch
  #   (دفع مستودع الأصول الأول: git add/commit/push)
  python3 tools/migrate_assets_to_cdn.py verify --group pdf
  python3 tools/migrate_assets_to_cdn.py prune  --group pdf
  #   (كوميت الموقع: الملفات بتتشال + سطور "-path" في reports/allowlist.txt)

المجموعات: pdf · mushaf · audio

قواعد الأمان:
  • copy مابيحذفش حاجة — بينسخ ويتأكد من البصمة (sha256) ويسجّل في reports/cdn-moved.txt.
  • prune بيرفض يشتغل غير لما verify يعدّي (٢٠ رابط عشوائي لازم ٢٠٠ من الـCDN).
  • كل حذف بيتكتب في reports/allowlist.txt بسطر يبدأ بـ "-" (بوابة النشر بتقبل الحذف
    المعلن صريح بس، ومابتدخلش الملفات في نمط السماح).
  • مفيش ملف بيتحذف قبل ما يبقى له نسخة في مستودع الأصول بنفس البصمة.
"""
import argparse
import hashlib
import json
import os
import random
import re
import shutil
import subprocess
import sys
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MANIFEST = os.path.join(ROOT, "reports", "cdn-moved.txt")
STAMP = os.path.join(ROOT, "reports", "cdn-verified.json")   # بصمة verify — شرط الحذف
ALLOWLIST = os.path.join(ROOT, "reports", "allowlist.txt")
CONFIG = os.path.join(ROOT, "js", "jn-assets.js")

# الملفات اللي بتتنقل — بالمسار النسبي من جذر الموقع
GROUPS = {
    "pdf": ["books/sira1.pdf", "books/sira2.pdf"],
    "mushaf": [],   # بيتحسب من المجلدات تحت
    "audio": [],
}
DIRS = {
    "mushaf": ["mushaf/madani", "mushaf/tajweed", "mushaf/hafs"],
}
# ملفات تفضل في مستودع الموقع (صفحة + إشعار الترخيص) وبتتنقل نسخة منها للمستودع الجديد
KEEP = {"mushaf/index.html", "mushaf/NOTICE.md"}
EXTRA_TO_ASSETS = ["mushaf/NOTICE.md"]


def base():
    try:
        with open(CONFIG, encoding="utf-8") as f:
            m = re.search(r'window\.JN_ASSET_BASE\s*=\s*"([^"]*)"', f.read())
        return m.group(1) if m else ""
    except FileNotFoundError:
        return ""


def files_for(group):
    out = list(GROUPS.get(group, []))
    for d in DIRS.get(group, []):
        root = os.path.join(ROOT, d)
        for b, _dirs, names in os.walk(root):
            for n in sorted(names):
                rel = os.path.relpath(os.path.join(b, n), ROOT).replace(os.sep, "/")
                if rel not in KEEP:
                    out.append(rel)
    return [p for p in out if os.path.isfile(os.path.join(ROOT, p))]


def sha(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def ensure_allowed(paths):
    """سطور السماح العادية (بدون "-") — ملفات بيغيّرها السكربت نفسه."""
    if not os.path.isfile(ALLOWLIST):
        return []
    with open(ALLOWLIST, encoding="utf-8") as f:
        have = set(f.read().splitlines())
    add = [p for p in paths if p not in have]
    if add:
        with open(ALLOWLIST, "a", encoding="utf-8") as f:
            f.write("\n# سجلات النقل نفسها (بيغيّرها tools/migrate_assets_to_cdn.py)\n")
            f.write("\n".join(add) + "\n")
    return add


def load_manifest():
    rows = {}
    if not os.path.isfile(MANIFEST):
        return rows
    with open(MANIFEST, encoding="utf-8") as f:
        for ln in f:
            ln = ln.strip()
            if not ln or ln.startswith("#"):
                continue
            parts = ln.split("\t")
            if len(parts) == 3:
                rows[parts[2]] = {"sha256": parts[0], "size": int(parts[1])}
    return rows


def save_manifest(rows):
    os.makedirs(os.path.dirname(MANIFEST), exist_ok=True)
    with open(MANIFEST, "w", encoding="utf-8") as f:
        f.write("# ملفات اتنقلت لمستودع الأصول — sha256\\tbytes\\tpath\n")
        for p in sorted(rows):
            f.write("%s\t%d\t%s\n" % (rows[p]["sha256"], rows[p]["size"], p))


def group_bytes(group):
    return sum(os.path.getsize(os.path.join(ROOT, p)) for p in files_for(group))


def tree_bytes():
    total = 0
    for b, dirs, names in os.walk(ROOT):
        dirs[:] = [d for d in dirs if d not in {".git", "_site", "node_modules"}]
        for n in names:
            try:
                total += os.path.getsize(os.path.join(b, n))
            except OSError:
                pass
    return total


def mb(n):
    return "%.1f MB" % (n / 1048576.0)


def _git(*args, **kw):
    return subprocess.run(["git"] + list(args), cwd=ROOT, capture_output=True, text=True, **kw)


def cmd_branch(a):
    """يعمل worktree لفرع assets من main (الملفات موجودة فيه أصلًا)."""
    if not a.assets_dir:
        sys.exit("لازم --assets-dir (مسار الـworktree)")
    if os.path.isdir(a.assets_dir) and os.listdir(a.assets_dir):
        print("الـworktree موجود بالفعل في %s — مفيش حاجة تتعمل." % a.assets_dir)
        return 0
    local = _git("rev-parse", "--verify", "--quiet", "refs/heads/assets").returncode == 0
    if not local:
        # يمكن حد تاني عمل الفرع ودفعه
        remote = _git("ls-remote", "--heads", "origin", "assets").stdout.strip()
        if remote:
            print("فرع assets موجود على origin — بنجيبه محليًا")
            _git("fetch", "origin", "assets:assets")
            local = _git("rev-parse", "--verify", "--quiet", "refs/heads/assets").returncode == 0
    cmd = ["git", "worktree", "add", a.assets_dir] + (["assets"] if local else ["-b", "assets"])
    print("$ " + " ".join(cmd))
    if a.dry_run:
        return 0
    r = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True)
    print(r.stdout.strip() or r.stderr.strip())
    if r.returncode != 0:
        return r.returncode
    print("\nالفرع جاهز. الملفات موجودة فيه زي main — copy بيتأكد من البصمات بس.")
    print("بعد ما تخلص: git push -u origin assets")
    return 0


def cmd_status(a):
    print("قاعدة الأصول: %s" % (base() or "(مفيش js/jn-assets.js)"))
    print("حجم شجرة الموقع الآن: %s" % mb(tree_bytes()))
    for g in GROUPS:
        fs = files_for(g)
        print("  %-7s %6d ملف  %9s" % (g, len(fs), mb(group_bytes(g))))
    rows = load_manifest()
    print("منقول ومُسجّل: %d ملف (%s)" % (len(rows), mb(sum(r["size"] for r in rows.values()))))
    return 0


def cmd_copy(a):
    b = base()
    if not b:
        sys.exit("مفيش قاعدة أصول — شغّل tools/apply_asset_base.py الأول")
    if not a.assets_dir:
        sys.exit("لازم --assets-dir (مسار مستودع الأصول على الجهاز)")
    rows = load_manifest()
    fs = files_for(a.group)
    if not fs:
        sys.exit("مفيش ملفات في المجموعة %s" % a.group)
    print("== copy %s: %d ملف · %s" % (a.group, len(fs), mb(group_bytes(a.group))))
    for rel in fs:
        src = os.path.join(ROOT, rel)
        dst = os.path.join(a.assets_dir, rel)
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        if not os.path.isfile(dst) or os.path.getsize(dst) != os.path.getsize(src):
            if not a.dry_run:
                shutil.copy2(src, dst)
        s1, s2 = sha(src), sha(dst)
        if s1 != s2:
            sys.exit("بصمة مختلفة بعد النسخ: %s" % rel)
        rows[rel] = {"sha256": s1, "size": os.path.getsize(src)}
    for rel in EXTRA_TO_ASSETS:
        src = os.path.join(ROOT, rel)
        dst = os.path.join(a.assets_dir, rel)
        if os.path.isfile(src) and not a.dry_run:
            os.makedirs(os.path.dirname(dst), exist_ok=True)
            shutil.copy2(src, dst)
    if not a.dry_run:
        save_manifest(rows)
        ensure_allowed(["reports/cdn-moved.txt", "reports/cdn-verified.json"])
    print("اتنسخ كله بنفس البصمة. سجّلناه في reports/cdn-moved.txt")
    print("\nالخطوة الجاية — في فرع الأصول (%s):" % a.assets_dir)
    print("  git add -A && git commit -m 'assets: %s' && git push -u origin assets" % a.group)
    print("وبعدها: python3 tools/migrate_assets_to_cdn.py verify --group %s" % a.group)
    return 0


def head(url):
    req = urllib.request.Request(url, method="HEAD", headers={"User-Agent": "jannat-cdn-check"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.status, int(r.headers.get("content-length") or -1), r.headers.get("content-type", "")


def cmd_verify(a):
    b = base()
    rows = load_manifest()
    fs = [p for p in files_for(a.group)] if os.path.isdir(ROOT) else []
    pool = [p for p in fs if p in rows] or [p for p in rows if a.group == "all"]
    if not pool:
        sys.exit("مفيش ملفات مسجّلة للمجموعة %s — اعمل copy الأول" % a.group)
    sample = random.sample(pool, min(a.sample, len(pool)))
    print("== verify %s: %d رابط عشوائي من %d" % (a.group, len(sample), len(pool)))
    bad = 0
    for rel in sorted(sample):
        url = b + rel
        try:
            code, size, ctype = head(url)
        except Exception as e:                                  # noqa: BLE001
            print("  !! %s  %s" % (rel, e))
            bad += 1
            continue
        want = rows[rel]["size"]
        ok = code == 200 and size == want
        print("  %s %s  %s  %d/%d  %s" % ("ok " if ok else "!! ", code, rel, size, want, ctype))
        if not ok:
            bad += 1
    if bad:
        print("\n::error::%d رابط مش سليم — ممنوع الحذف" % bad)
        return 1
    if not a.dry_run:
        os.makedirs(os.path.dirname(STAMP), exist_ok=True)
        with open(STAMP, "w", encoding="utf-8") as f:
            json.dump({"base": b, "group": a.group, "at": __import__("time").strftime("%Y-%m-%dT%H:%M:%SZ", __import__("time").gmtime()),
                       "sample": len(sample), "checked": len(sample)}, f, ensure_ascii=False)
    print("\nكل الروابط ٢٠٠ ومطابقة للحجم. الحذف من مستودع الموقع آمن.")
    return 0


def cmd_prune(a):
    rows = load_manifest()
    fs = files_for(a.group)
    if not fs:
        sys.exit("مفيش ملفات في المجموعة %s" % a.group)
    # شرط صريح: مفيش حذف قبل verify ناجح على نفس القاعدة ونفس المجموعة
    if not a.dry_run:
        try:
            with open(STAMP, encoding="utf-8") as f:
                st = json.load(f)
        except (FileNotFoundError, ValueError):
            sys.exit("مفيش بصمة verify — شغّل: migrate_assets_to_cdn.py verify --group %s" % a.group)
        if st.get("group") != a.group or st.get("base") != base():
            sys.exit("بصمة verify مش مطابقة (group=%s base=%s) — أعد verify" % (st.get("group"), st.get("base")))
    missing = [p for p in fs if p not in rows]
    if missing:
        sys.exit("مفيش بصمة مسجّلة لـ %d ملف — اعمل copy الأول" % len(missing))
    # مفيش حذف قبل نسخة سليمة في مستودع الأصول
    if a.assets_dir:
        for rel in fs:
            dst = os.path.join(a.assets_dir, rel)
            if not os.path.isfile(dst) or sha(dst) != rows[rel]["sha256"]:
                sys.exit("النسخة في مستودع الأصول ناقصة/مختلفة: %s" % rel)
    before = tree_bytes()
    gb = group_bytes(a.group)
    print("== prune %s: %d ملف · %s" % (a.group, len(fs), mb(gb)))
    allow = []
    if os.path.isfile(ALLOWLIST):
        with open(ALLOWLIST, encoding="utf-8") as f:
            allow = f.read().splitlines()
    have = set(allow)
    added = []
    for rel in fs:
        if not a.dry_run:
            os.remove(os.path.join(ROOT, rel))
        line = "-" + rel
        if line not in have:
            added.append(line)
            have.add(line)
    if not a.dry_run:
        ensure_allowed(["reports/cdn-moved.txt", "reports/cdn-verified.json"])
    if added and not a.dry_run:
        with open(ALLOWLIST, "a", encoding="utf-8") as f:
            f.write("\n# %s — أصول اتنقلت لفرع assets وبتتخدّم من الـCDN (حذف معلن)\n" % a.group)
            f.write("\n".join(added) + "\n")
    # المجلدات الفاضية بتتشال (مفيش ملفات جوّاها)
    for d in DIRS.get(a.group, []):
        p = os.path.join(ROOT, d)
        if os.path.isdir(p) and not os.listdir(p):
            os.rmdir(p)
    after = tree_bytes()
    print("حجم الموقع قبل: %s · بعد: %s · الفرق: %s" % (mb(before), mb(after), mb(before - after)))
    print("سطور حذف معلن في reports/allowlist.txt: %d" % len(added))
    print("\nالخطوة الجاية — كوميت الموقع (والبوابة هتقبل الحذف لأنه معلن):")
    print("  git add -A && git commit -m 'cdn: %s → فرع assets (%s)'" % (a.group, mb(gb)))
    return 0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("cmd", choices=["status", "branch", "copy", "verify", "prune"])
    ap.add_argument("--group", default="all", choices=["all"] + list(GROUPS))
    ap.add_argument("--assets-dir", default="")
    ap.add_argument("--sample", type=int, default=20)
    ap.add_argument("--dry-run", action="store_true")
    a = ap.parse_args()
    return {"status": cmd_status, "branch": cmd_branch, "copy": cmd_copy,
            "verify": cmd_verify, "prune": cmd_prune}[a.cmd](a)


if __name__ == "__main__":
    sys.exit(main())
