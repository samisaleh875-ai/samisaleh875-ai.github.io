import glob, os

STYLE = ('<style id="mj-ma3alim-contrast">'
         '.card p,.card .sum,.card .row,.card .src{color:#0b2035}'
         '.card .row b,.card .src b{color:#7A5A18}'
         '.card .row a,.card .src a{color:#0b2035;text-decoration:underline}'
         '.card .place{color:#7A5A18}'
         '</style>')

files = ["ma3alim/index.html"] + sorted(glob.glob("ma3alim/*/index.html"))
done = 0
for p in files:
    if not os.path.exists(p):
        print("MISSING", p); continue
    h = open(p, encoding="utf-8").read()
    if "mj-ma3alim-contrast" in h:
        print("SKIP", p); continue
    if "</head>" in h:
        h = h.replace("</head>", STYLE + "</head>", 1)
    else:
        h = h.replace("</body>", STYLE + "</body>", 1)
    open(p, "w", encoding="utf-8").write(h)
    done += 1
print("patched", done, "of", len(files))
