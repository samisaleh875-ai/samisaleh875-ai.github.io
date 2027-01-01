import re, sys, os

FILES = ["quran/index.html","hadith/index.html","adhkar/index.html","kids/index.html",
         "apps/index.html","en/taqweem/index.html","tafsir/index.html"]

added = 0
for p in FILES:
    if not os.path.exists(p):
        print("MISSING", p); continue
    h = open(p, encoding="utf-8").read()
    m = re.search(r'<section class="flinks-wrap".*?</section>', h, re.S)
    if not m:
        print("NOBLOCK", p); continue
    sec = m.group(0)
    if 'href="/maktaba/"' in sec:
        print("HASMAKTABA", p); continue
    anchor = '<a href="/masader/">\u0627\u0644\u0645\u0635\u0627\u062f\u0631</a>'
    if anchor not in sec:
        print("NOANCHOR", p); continue
    sec2 = sec.replace(anchor, anchor + '<a href="/maktaba/">\u0627\u0644\u0645\u0643\u062a\u0628\u0629</a>', 1)
    open(p, "w", encoding="utf-8").write(h.replace(sec, sec2, 1))
    added += 1
    print("MAKTABA", p)
print("added", added)

jp = "js/site-nav.js"
j = open(jp, encoding="utf-8").read()
if "flinks-wrap" in j:
    print("SITENAV already patched")
else:
    old = ("    f.appendChild(inst);\n"
           "    f.appendChild(ul);\n"
           "    f.appendChild(rights);\n"
           "    f.appendChild(net);\n"
           "    document.body.appendChild(f);\n")
    new = ("    var fl = document.querySelector('.flinks-wrap');\n"
           "    f.appendChild(inst);\n"
           "    if (!fl) f.appendChild(ul);\n"
           "    f.appendChild(rights);\n"
           "    f.appendChild(net);\n"
           "    if (fl && fl.parentNode) { fl.parentNode.insertBefore(f, fl); } else { document.body.appendChild(f); }\n")
    if old not in j:
        print("SITENAV PATTERN NOT FOUND"); sys.exit(1)
    open(jp, "w", encoding="utf-8").write(j.replace(old, new, 1))
    print("SITENAV patched")
