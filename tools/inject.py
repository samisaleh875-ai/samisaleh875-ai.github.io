#!/usr/bin/env python3
"""حقن طبقة jn-chrome في كل صفحات HTML — idempotent.
المرساة: إدخال مباشر قبل </head> على مستوى الحرف، فالبلوك دايمًا بيقع بعد <!-- jn-i18n:end --> لو موجود.
الاستخدام: python3 inject.py <root> [--apply] [--patch out.patch] [--limit N]
"""
import os, sys, re, json

BLOCK = ('<!-- jn-chrome:start -->'
         '<script>try{if(!localStorage.getItem("jn.theme")){document.documentElement.setAttribute("data-theme","light")}}catch(e){}</script>'
         '<link rel="stylesheet" href="/assets/css/soft-glass.css">'
         '<script src="/assets/js/jn-soft-glass.js" defer></script>'
         '<script src="/js/jn-chrome.js" defer></script>'
         '<!-- jn-chrome:end -->')
BLOCK_RE = re.compile(r'<!-- jn-chrome:start -->.*?<!-- jn-chrome:end -->', re.S)
I18N_END = '<!-- jn-i18n:end -->'

SADAQA_OLD = 'صدقة جارية عن سامي صالح ووالديه وإخوته، تقبل الله منهم.'
SADAQA_NEW = 'صدقة جارية عن سامي صالح ووالديه وإخوته وأخواته وأبنائهم'
SADAQA_EN = 'Ongoing charity on behalf of Sami Saleh, his parents, his siblings and their children.'
FOOT_AR = ('<!-- jn-foot:start --><p class="jn-sadaqa">' + SADAQA_NEW + '</p><!-- jn-foot:end -->')
FOOT_EN = ('<!-- jn-foot:start --><p class="jn-sadaqa">' + SADAQA_EN + '</p>'
           '<p class="jn-rights">© 2026 Sami Saleh — All rights reserved</p>'
           '<p class="jn-supervised">Supervised by Sami Saleh</p><!-- jn-foot:end -->')
FOOT_RE = re.compile(r'<!-- jn-foot:start -->.*?<!-- jn-foot:end -->', re.S)


def foot_block(text, rel):
    """الفوتَر المطلوب حسب نوع الصفحة، ولا حاجة لو موجود"""
    is_en = rel.startswith('en/')
    if is_en:
        if 'Supervised by Sami Saleh' in text and SADAQA_EN in text:
            return None
        return FOOT_EN
    if SADAQA_NEW in text or SADAQA_OLD in text:
        return None
    return FOOT_AR


def insert_foot(text, block):
    """قبل </footer> الأخير، وإلا قبل </body>"""
    i = text.rfind('</footer>')
    if i < 0:
        i = text.rfind('</body>')
    if i < 0:
        return text
    return text[:i] + block + text[i:]


def html_files(root):
    for dp, dn, fn in os.walk(root):
        if '/.git' in dp:
            continue
        for f in fn:
            if f.lower().endswith(('.html', '.htm')):
                yield os.path.join(dp, f)


def insert_block(text):
    """returns (newtext, ok) — يدخل البلوك قبل </head> حرفيًا"""
    i = text.find('</head>')
    if i < 0:
        return text, False
    return text[:i] + BLOCK + text[i:], True


def whole_file_hunk(rel, old, new):
    ol = old.split('\n')
    nl = new.split('\n')
    if ol and ol[-1] == '':
        ol = ol[:-1]
    if nl and nl[-1] == '':
        nl = nl[:-1]
    body = ['-' + l for l in ol] + ['+' + l for l in nl]
    h = '\n'.join(['@@ -1,%d +1,%d @@' % (len(ol), len(nl))] + body)
    return 'diff --git a/%s b/%s\n--- a/%s\n+++ b/%s\n%s\n' % (rel, rel, rel, rel, h)


def main():
    root = sys.argv[1]
    apply_ = '--apply' in sys.argv
    patch_out = None
    if '--patch' in sys.argv:
        patch_out = sys.argv[sys.argv.index('--patch') + 1]
    limit = None
    if '--limit' in sys.argv:
        limit = int(sys.argv[sys.argv.index('--limit') + 1])

    total = injected = already = skipped = 0
    anchors = {'i18n': 0, 'head': 0}
    foot_added = 0
    patch = []

    for fp in sorted(html_files(root)):
        rel = os.path.relpath(fp, root).replace(os.sep, '/')
        if rel.startswith('vendor/') or rel.startswith('search/pagefind/'):
            continue
        total += 1
        if limit and total > limit:
            break
        try:
            text = open(fp, 'rb').read().decode('utf-8')
        except UnicodeDecodeError:
            skipped += 1
            continue

        orig = text
        had = 'jn-chrome:start' in text
        if had:
            text = BLOCK_RE.sub('', text, count=1)
            orig_base = FOOT_RE.sub('', BLOCK_RE.sub('', orig, count=1), count=1)
        else:
            orig_base = orig
        if SADAQA_OLD in text:
            text = text.replace(SADAQA_OLD, SADAQA_NEW)
        text = FOOT_RE.sub('', text, count=1)
        if '</head>' not in text:
            skipped += 1
            continue
        if had and text == orig_base:
            already += 1
            continue

        anchors['i18n' if I18N_END in text else 'head'] += 1
        fb = foot_block(text, rel)
        if fb:
            text = insert_foot(text, fb)
            foot_added += 1
        newtext, ok = insert_block(text)
        if not ok:
            skipped += 1
            continue
        if patch_out:
            patch.append(whole_file_hunk(rel, orig, newtext))
        if apply_:
            open(fp, 'wb').write(newtext.encode('utf-8'))
        injected += 1

    if patch_out:
        open(patch_out, 'w', encoding='utf-8').write(''.join(patch))
    print(json.dumps({
        'html_total': total, 'injected': injected, 'already_had_it': already,
        'skipped_no_head': skipped, 'patch_files': len(patch), 'anchor': anchors, 'foot_added': foot_added,
        'anchor_rule': 'insert immediately before </head> (character level), so the block always lands after <!-- jn-i18n:end --> when that marker exists'
    }, ensure_ascii=False))


main()
