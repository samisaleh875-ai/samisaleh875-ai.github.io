import re, os, glob

FILES = ["quran/index.html","hadith/index.html","adhkar/index.html","kids/index.html",
         "apps/index.html","en/taqweem/index.html","tafsir/index.html"]

RULE = ".flinks-wrap .flinks a{color:#e0b552!important}\n.flinks-wrap .fl-h{color:#a9bdd2!important}\n"

for p in FILES:
    if not os.path.exists(p):
        print("MISSING", p); continue
    h = open(p, encoding="utf-8").read()
    m = re.search(r'<section class="flinks-wrap".*?</section>', h, re.S)
    if not m:
        print("NOBLOCK", p); continue
    sec = m.group(0)
    # 1) make sure the contrast rule exists
    if ".flinks-wrap .flinks a{color:#e0b552!important}" not in h:
        st = re.search(r'<style id="flinks-css">', h)
        if st:
            h = h[:st.end()] + RULE + h[st.end():]
        else:
            h = h.replace("</head>", '<style id="flinks-css">' + RULE + '</style></head>', 1)
    # 2) move the block to body level, just before </body>
    h = h.replace(sec, "", 1)
    idx = h.rfind("</body>")
    if idx == -1:
        print("NOBODY", p); continue
    h = h[:idx] + sec + "\n" + h[idx:]
    open(p, "w", encoding="utf-8").write(h)
    print("FIXED", p)
