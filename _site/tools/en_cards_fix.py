import re, os, json

STYLE = '<style id="en-cards-fix">.grid{align-items:start}</style>'
p = "en/index.html"
h = open(p, encoding="utf-8").read()
before = h.count('Coming soon')
h = re.sub(r'<span class="tag">\s*Coming soon\s*</span>', '', h)
after = h.count('Coming soon')
if 'id="en-cards-fix"' not in h:
    if '</head>' in h:
        h = h.replace('</head>', STYLE + '</head>', 1)
    else:
        h = h.replace('</body>', STYLE + '</body>', 1)
open(p, "w", encoding="utf-8").write(h)
print("en/index.html: Coming soon", before, "->", after)

for jp in ["en/i18n/ui.en.json", "en/i18n/pages/home.json"]:
    if not os.path.exists(jp):
        print("MISSING", jp); continue
    raw = open(jp, encoding="utf-8").read()
    if "Coming soon" not in raw:
        print("CLEAN", jp); continue
    data = json.loads(raw)
    def walk(o):
        if isinstance(o, dict):
            for k in list(o.keys()):
                v = o[k]
                if isinstance(v, str) and v.strip().lower() == "coming soon":
                    o[k] = ""
                else:
                    walk(v)
        elif isinstance(o, list):
            for v in o:
                walk(v)
    walk(data)
    open(jp, "w", encoding="utf-8").write(json.dumps(data, ensure_ascii=False, indent=1) + "\n")
    print("cleaned", jp, "| remaining:", open(jp, encoding="utf-8").read().count("Coming soon"))
