import glob, os
STYLE = '<style id="tq-card-pad">.card{padding:18px 16px}.card>*:first-child{margin-top:0}</style>'
files = ["taqweem/index.html"] + sorted(glob.glob("taqweem/*/index.html"))
n = 0
for p in files:
    if not os.path.exists(p):
        print("MISSING", p); continue
    h = open(p, encoding="utf-8").read()
    if "tq-card-pad" in h:
        print("SKIP", p); continue
    if "</head>" in h:
        h = h.replace("</head>", STYLE + "</head>", 1)
    else:
        h = h.replace("</body>", STYLE + "</body>", 1)
    open(p, "w", encoding="utf-8").write(h)
    n += 1
print("padded", n, "of", len(files))
