import re, os, subprocess

OLD_SHA = "2294dcc316d54a34ed6e07537855de428989254d"
old = os.environ.get("OLD_FILE")
if old:
    oldh = open(old, encoding="utf-8").read()
else:
    oldh = subprocess.run(["git","show",OLD_SHA+":index.html"],capture_output=True,text=True,check=True).stdout

cur = open("index.html", encoding="utf-8").read()

def strip_scripts(h):
    return re.sub(r'<script.*?</script>','',h,flags=re.S)

def group_hrefs(h):
    h2 = strip_scripts(h); res = {}
    for m in re.finditer(r'<div class="dgroup" data-g="(g\d)">(.*?)(?=<div class="dgroup" data-g="|\Z)', h2, re.S):
        res[m.group(1)] = [x.replace('https://samisaleh875-ai.github.io','')
                           for x in re.findall(r'<a\b[^>]*class="[^"]*\bcard\b[^"]*"[^>]*href="([^"]*)"', m.group(2))]
    return res

oldg = group_hrefs(oldh)
CARD_RE = re.compile(r'<a\b[^>]*class="[^"]*\bcard\b[^"]*"[^>]*>.*?</a>', re.S)

def reorder(body, g):
    order = oldg.get(g, [])
    idx = {h:i for i,h in enumerate(order)}
    blocks = [(m.group(0), m.start(), m.end()) for m in CARD_RE.finditer(body)]
    if len(blocks) < 2:
        return body, []
    # safety: cards must be separated by whitespace only
    for i in range(len(blocks)-1):
        gap = body[blocks[i][2]:blocks[i+1][1]]
        if gap.strip():
            print("SKIP group", g, "non-whitespace between cards:", repr(gap[:60])); return body, []
    hrefs = []
    for b,_,_ in blocks:
        m = re.search(r'href="([^"]*)"', b)
        hrefs.append(m.group(1).replace('https://samisaleh875-ai.github.io','') if m else '')
    keys = [idx.get(h, 10**6) for h in hrefs]
    order2 = sorted(range(len(blocks)), key=lambda i: (keys[i], i))
    new = [blocks[i][0] for i in order2]
    start, end = blocks[0][1], blocks[-1][2]
    return body[:start] + "\n".join(new) + body[end:], [hrefs[i] for i in order2]

out = []
pos = 0
changed = 0
for m in re.finditer(r'<div class="dgroup" data-g="(g\d)">(.*?)(?=<div class="dgroup" data-g="|\Z)', cur, re.S):
    g = m.group(1); body = m.group(2)
    newbody, seq = reorder(body, g)
    if seq:
        oldseq = [x.replace('https://samisaleh875-ai.github.io','') for x in oldg.get(g, [])]
        print(f"[{g}] before: {[h for h in oldseq if h in seq][:3]}...  after: {seq[:3]}...")
        if newbody != body:
            changed += 1
    out.append(cur[pos:m.start(2)]); out.append(newbody); pos = m.end(2)
out.append(cur[pos:])
newh = "".join(out)
open("index.html","w",encoding="utf-8").write(newh)
print("groups changed:", changed, "| bytes", len(cur), "->", len(newh))

# verify
nowg = group_hrefs(newh)
for g in nowg:
    exp = [h for h in [x.replace('https://samisaleh875-ai.github.io','') for x in oldg.get(g,[])] if h in nowg[g]]
    ok = nowg[g][:len(exp)] == exp
    print(f"  {g}: {len(nowg[g])} cards | order matches 28 Dec: {ok}")
