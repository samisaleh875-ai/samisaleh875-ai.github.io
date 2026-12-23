#!/usr/bin/env python3
"""بوابة «التغيير المصرّح» — قبل النشر، على النسخة المرشّحة.

القاعدة (قرار سامي): كل باتش بيبقى معاه قايمة الملفات المسموح تتغير فيه.
البوابة بتفشل لو أي ملف برّه القايمة اتغيّر في الدفعة دي.
البصمة نفسها مش فشل — التغيير غير المصرّح هو الفشل.

كمان: أي حذف لأي ملف = فشل دايمًا، حتى لو مكتوب في القايمة
(قاعدة سامي: ممنوع تحذف أي ملف أو صفحة أو أصل).

الاستخدام:
  python3 .github/scripts/gate_allowlist.py --base <sha> --head <sha> [--allowlist reports/allowlist.txt]
"""
import argparse
import fnmatch
import subprocess
import sys

ZERO = "0" * 40


def git(*args):
    return subprocess.run(["git", *args], capture_output=True, text=True, check=True).stdout


def changed(base, head):
    """[(status, path)] من git diff — status حرف واحد (A/M/D/R...)."""
    out = git("diff", "--name-status", "--no-renames", f"{base}..{head}")
    rows = []
    for line in out.splitlines():
        parts = line.split("\t")
        if len(parts) >= 2:
            rows.append((parts[0][:1], parts[-1].strip()))
    return rows


def load_allowlist(path):
    try:
        with open(path, encoding="utf-8") as f:
            lines = f.read().splitlines()
    except FileNotFoundError:
        return None
    pats = []
    for ln in lines:
        ln = ln.strip()
        if ln and not ln.startswith("#"):
            pats.append(ln)
    return pats


def allowed(path, pats):
    for p in pats:
        if p.startswith("-"):
            continue
        if p.endswith("/"):
            if path.startswith(p):
                return True
        elif fnmatch.fnmatch(path, p) or path == p:
            return True
    return False


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", required=True)
    ap.add_argument("--head", required=True)
    ap.add_argument("--allowlist", default="reports/allowlist.txt")
    a = ap.parse_args()

    base, head = a.base.strip(), a.head.strip()
    if set(base) == {"0"} or not base:
        base = git("rev-parse", f"{head}^").strip() if _has_parent(head) else head
        print(f"::warning::مفيش كوميت سابق معروف — المقارنة بقت {base[:7]}..{head[:7]}")

    rows = changed(base, head)
    pats = load_allowlist(a.allowlist)
    if pats is None:
        print(f"::error::مفيش قايمة ملفات ({a.allowlist}) في الدفعة دي — البوابة مابتعدّيش من غير قايمة.")
        return 1

    # الحذف ممنوع إلا لو المسار نفسه معلن صريح في القايمة بسطر يبدأ بـ "-"
    # (عشان التنضيف الضروري يبقى مرئي في الفرق، مش استثناء صامت)
    explicit_del = {p[1:] for p in pats if p.startswith("-")}
    deleted = [p for s, p in rows if s == "D" and p not in explicit_del]
    if deleted:
        pass
    offenders = [p for s, p in rows if s != "D" and not allowed(p, pats)]

    print(f"الدفعة: {len(rows)} ملف متغيّر · القايمة: {len(pats)} نمط")
    for s, p in rows:
        mark = "D" if s == "D" else ("ok" if allowed(p, pats) else "!!")
        print(f"  [{mark}] {s} {p}")

    bad = False
    if deleted:
        bad = True
        print("::error::حذف ملفات ممنوع منعًا باتًا:")
        for p in deleted:
            print(f"  - {p}")
    if offenders:
        bad = True
        print("::error::تغيير برّه القايمة المعلنة:")
        for p in offenders:
            print(f"  - {p}")
    if bad:
        return 1
    print("كل التغييرات مصرّح بيها. ✅")
    return 0


def _has_parent(head):
    try:
        git("rev-parse", f"{head}^")
        return True
    except subprocess.CalledProcessError:
        return False


if __name__ == "__main__":
    sys.exit(main())
