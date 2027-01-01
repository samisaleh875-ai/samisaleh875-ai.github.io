#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""strip-emoji.py — بند ٣٣: صفر إيموجي في واجهة الموقع (idempotent).

الطريقة:
  • الرموز الوظيفية (نجمة المفضلة · علامة التحديد · الصوت · الأسهم · سلة الحذف ·
    تشغيل · إغلاق) بتتحوّل SVG بنفس ستايل أيقونات الموقع (currentColor، 1em).
  • أي إيموجي تاني (زينة في العناوين والنصوص) بيتشال مع تنظيف المسافات.
  • مفيش لمس لبلوكات <script> و <style> ولا للمحتوى اللي جوّه <svg> الموجود أصلًا.
الاستخدام: python3 tools/strip-emoji.py [--check]
"""
import glob, io, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

SVG = ('<svg class="jn-ic" viewBox="0 0 24 24" width="1em" height="1em" fill="none" '
       'stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" '
       'aria-hidden="true" focusable="false">%s</svg>')

ICON = {
    "☆": SVG % '<path d="M12 3.6l2.6 5.4 5.9.8-4.3 4.1 1.1 5.9L12 17l-5.3 2.8 1.1-5.9L3.5 9.8l5.9-.8z"/>',
    "★": SVG % '<path d="M12 3.6l2.6 5.4 5.9.8-4.3 4.1 1.1 5.9L12 17l-5.3 2.8 1.1-5.9L3.5 9.8l5.9-.8z" fill="currentColor"/>',
    "✓": SVG % '<path d="M4.5 12.5l5 5 10-11"/>',
    "✔": SVG % '<path d="M4.5 12.5l5 5 10-11"/>',
    "✔️": SVG % '<path d="M4.5 12.5l5 5 10-11"/>',
    "✅": SVG % '<path d="M4.5 12.5l5 5 10-11"/>',
    "🔊": SVG % '<path d="M4 9.5h3l5-4v13l-5-4H4z"/><path d="M16 8.5a5 5 0 010 7"/>',
    "🔉": SVG % '<path d="M4 9.5h3l5-4v13l-5-4H4z"/><path d="M16 9.5a4 4 0 010 5"/>',
    "🔈": SVG % '<path d="M4 9.5h3l5-4v13l-5-4H4z"/>',
    "🔇": SVG % '<path d="M4 9.5h3l5-4v13l-5-4H4z"/><path d="M16 9.5l4 5M20 9.5l-4 5"/>',
    "⬆": SVG % '<path d="M12 19V5M6 11l6-6 6 6"/>',
    "⬇": SVG % '<path d="M12 5v14M6 13l6 6 6-6"/>',
    "⬅": SVG % '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    "➡": SVG % '<path d="M5 12h14M13 6l6 6-6 6"/>',
    "🗑": SVG % '<path d="M4 7h16M9 7V4.8h6V7M6.5 7l1 13h9l1-13"/>',
    "▶": SVG % '<path d="M8 5.5l11 6.5-11 6.5z" fill="currentColor"/>',
    "❚❚": SVG % '<path d="M9 5v14M15 5v14"/>',
    "✕": SVG % '<path d="M6 6l12 12M18 6L6 18"/>',
    "×": SVG % '<path d="M6 6l12 12M18 6L6 18"/>',
}

# نطاق ضيّق: الإيموجي التصويري + الرموز الوظيفية اللي بنحوّلها SVG.
# مفيش لمس لرموز الواجهة زي ☰ (القائمة) و ✦ (الزينة النصية) وأسهم التنقّل.
EMOJI = re.compile("[\U0001F000-\U0001FAFF\uFE0F\u2705\u2714\u2716]")
FUNC = re.compile("[\u2605\u2606\u2713\u2714\U0001F50A\U0001F509\U0001F508\U0001F507\u2B06\u2B07\U0001F5D1\u25B6\u275A\u2715\u00D7]")

# النطاق المطلوب (بند ٣٣): صفحات الأطفال + صفحاتي المولّدة. مش الموقع كله.
# الموقع كله (قرار المالك: صفر إيموجي في الموقع كله)
SCOPES = ["**/*.html"]


def split_blocks(s):
    """يرجّع قطع (نص، is_code) — الكود جوّه script/style/pre/svg متلمسش."""
    out, i = [], 0
    pat = re.compile(r"<(script|style|pre|svg)\b.*?</\1>", re.S | re.I)
    for m in pat.finditer(s):
        out.append((s[i:m.start()], False))
        out.append((m.group(0), True))
        i = m.end()
    out.append((s[i:], False))
    return out


def fix_text(t):
    n_icon = 0
    for k, v in ICON.items():
        if k in t:
            n_icon += t.count(k)
            t = t.replace(k, v)
    removed = len(EMOJI.findall(t)) + len(FUNC.findall(t))
    t = EMOJI.sub("", t)
    t = FUNC.sub("", t)
    t = re.sub(r"[ \t]{2,}", " ", t)
    t = re.sub(r">\s+<", "><", t) if "jn-ic" in t else t
    return t, n_icon, removed


def run(check=False):
    files = []
    for sc in SCOPES:
        files.extend(sorted(glob.glob(os.path.join(ROOT, sc), recursive=True)))
    tot_icon = tot_rm = 0
    changed = []
    for f in files:
        s = io.open(f, encoding="utf-8").read()
        parts = split_blocks(s)
        out, ic, rm = [], 0, 0
        for txt, is_code in parts:
            if is_code:
                out.append(txt)
            else:
                t2, a, b = fix_text(txt)
                out.append(t2); ic += a; rm += b
        new = "".join(out)
        # اكتب بس لو فيه إيموجي/أيقونة فعلًا اتعالجت — ممنوع نلمس صفحات ملهاش علاقة
        if (ic or rm) and new != s and not check:
            io.open(f, "w", encoding="utf-8").write(new)
        if ic or rm:
            tot_icon += ic; tot_rm += rm
            changed.append((os.path.relpath(f, ROOT), ic, rm))
    changed.sort(key=lambda x: -(x[1] + x[2]))
    print("%s: %d ملف · %d أيقونة اتحوّلت SVG · %d إيموجي اتشال" %
          ("فحص" if check else "تنفيذ", len(changed), tot_icon, tot_rm))
    for f, a, b in changed[:12]:
        print("  %-42s SVG %2d · محذوف %2d" % (f, a, b))
    # فحص نهائي: إيموجي متبقّي بره الكود
    left = 0
    for f in files:
        s = io.open(f, encoding="utf-8").read()
        for txt, is_code in split_blocks(s):
            if not is_code:
                left += len(EMOJI.findall(txt))
    print("إيموجي متبقّي في الواجهة:", left)
    return 1 if left else 0


if __name__ == "__main__":
    sys.exit(run("--check" in sys.argv))
