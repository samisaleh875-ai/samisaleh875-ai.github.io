import os
p = "brand/jannat-v1/reading.css"
MARK = "/* jn-crumb-pill-fix */"
RULE = "\n" + MARK + "\n@media(max-width:760px){nav.crumb{padding-inline-end:92px}}\n"
if not os.path.exists(p):
    print("MISSING", p); raise SystemExit
css = open(p, encoding="utf-8").read()
if MARK in css:
    print("already patched")
else:
    open(p, "a", encoding="utf-8").write(RULE)
    print("appended to", p)
