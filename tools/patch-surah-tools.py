#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""patch-surah-tools.py — شريط أدوات في صفحات السور: تفسير · نسخ · طباعة (بندا ٢٧ و٥).

الصفحات: surah/1.html … surah/114.html (مولّدة). السكربت idempotent: بيتخطّى
أي صفحة فيها الشريط، فإعادة تشغيله بعد توليد الصفحات تصلّح كل حاجة من غير تكرار.
الشريط: رابط /tafsir/N.html (صفحة التفسير لنفس السورة) + نسخ نص السورة كاملًا
+ طباعة الصفحة. مفيش إيموجي، ومفيش :has ولا oklch ولا color-mix (كروم ١٠٩).
"""
import io, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MARK = "data-jn-sura-tools"

CSS = """<style id="jn-sura-tools-css">
.jn-sura-tools{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0 18px}
.jn-sura-tools .jn-tool{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:10px 16px;border-radius:12px;border:1.5px solid #cfe3ec;background:#ffffff;color:#12243a;font-family:inherit;font-size:17px;font-weight:700;text-decoration:none;cursor:pointer}
.jn-sura-tools .jn-tool:hover{border-color:#8a5f10;background:#f5fbfe}
.jn-sura-tools .jn-fs{min-width:52px;font-size:19px}
.jn-sura-tools .jn-tool-main{background:#fbbf24;color:#0a1226;border-color:#fbbf24}
.jn-sura-tools .jn-tool-note{font-size:14px;font-weight:400;color:#4a6572;align-self:center}
@media (max-width:480px){main p.a{font-size:20px!important;line-height:1.9!important}}
</style>"""

JS = """<script id="jn-sura-tools-js">
(function(){
  var box=document.querySelector('[data-jn-sura-tools]'); if(!box) return;
  var note=box.querySelector('.jn-tool-note');
  function say(t){ if(note){ note.textContent=t; } }
  function text(){
    var name=(document.querySelector('h1')||{}).textContent||'';
    var out=[name];
    var ps=document.querySelectorAll('main p.a');
    for(var i=0;i<ps.length;i++){ out.push(ps[i].textContent.replace(/\\s+/g,' ').trim()); }
    return out.join('\\n');
  }
  var copy=box.querySelector('[data-jn-copy]');
  if(copy) copy.addEventListener('click',function(){
    var t=text();
    function ok(){ say('اتنسخ نص السورة ('+t.length+' حرف).'); }
    function fallback(){
      var ta=document.createElement('textarea'); ta.value=t; ta.setAttribute('readonly','');
      ta.style.position='fixed'; ta.style.top='-1000px'; document.body.appendChild(ta);
      ta.select(); var done=false;
      try{ done=document.execCommand('copy'); }catch(e){ done=false; }
      document.body.removeChild(ta);
      say(done?'اتنسخ نص السورة.':'مش قادر أنسخ — اختار النص بيدك.');
    }
    if(navigator.clipboard&&navigator.clipboard.writeText){
      navigator.clipboard.writeText(t).then(ok,fallback);
    } else { fallback(); }
  });
  var pr=box.querySelector('[data-jn-print]');
  if(pr) pr.addEventListener('click',function(){ window.print(); });

  /* حجم خط المصحف — تحكّم محلي (المقاس الأساسي ٢٣px زي /quran/) */
  var FS=1, STEP=0.1, MIN=0.7, MAX=1.6, KEY='jn.surafs';
  try{ var v=parseFloat(localStorage.getItem(KEY)); if(v>=MIN&&v<=MAX) FS=v; }catch(e){}
  function applyFs(){
    var ps=document.querySelectorAll('main p.a');
    for(var i=0;i<ps.length;i++){
      ps[i].style.setProperty('font-size',(23*FS).toFixed(1)+'px','important');
      ps[i].style.setProperty('line-height','2.1','important');
    }
  }
  function setFs(d){
    FS=Math.min(MAX,Math.max(MIN,Math.round((FS+d*STEP)*100)/100));
    try{ localStorage.setItem(KEY,String(FS)); }catch(e){}
    applyFs();
    say('حجم الخط '+Math.round(FS*100)+'٪ من المقاس الأساسي.');
  }
  Array.prototype.forEach.call(box.querySelectorAll('[data-jn-fs]'),function(b2){
    b2.addEventListener('click',function(){ setFs(parseInt(b2.getAttribute('data-jn-fs'),10)); });
  });
  applyFs();
  window.addEventListener('load',applyFs);
  setTimeout(applyFs,350);
})();
</script>"""


def bar(n):
    return ('<div class="jn-sura-tools" %s>'
            '<a class="jn-tool jn-tool-main" href="/tafsir/%d.html">تفسير السورة</a>'
            '<button type="button" class="jn-tool" data-jn-copy>نسخ السورة</button>'
            '<button type="button" class="jn-tool" data-jn-print>طباعة</button>'
            '<button type="button" class="jn-tool jn-fs" data-jn-fs="-1" aria-label="تصغير خط المصحف">أ−</button>'
            '<button type="button" class="jn-tool jn-fs" data-jn-fs="1" aria-label="تكبير خط المصحف">أ+</button>'
            '<span class="jn-tool-note" role="status" aria-live="polite"></span>'
            '</div>') % (MARK, n)


def run():
    done = skip = miss = 0
    for n in range(1, 115):
        p = os.path.join(ROOT, "surah", "%d.html" % n)
        if not os.path.exists(p):
            miss += 1
            continue
        s = io.open(p, encoding="utf-8").read()
        orig = s
        # سكربتات نافيجيشن قديمة بتضيف هيدر تاني فوق هيدر الموقع → تتداخل على ٣٩٠
        for legacy in ('/js/site-nav.js', '/js/jn-bar.js', '/sami-header.js'):
            s = re.sub(r'<script src="' + re.escape(legacy) + r'[^"]*"[^>]*></script>\s*', '', s)
        # حدّث بلوك الستايل دايمًا (لو اتغيّر في السكربت) — idempotent
        if 'id="jn-sura-tools-css"' in s:
            s = re.sub(r'<style id="jn-sura-tools-css">.*?</style>', CSS, s, count=1, flags=re.S)
        if MARK in s:
            # حدّث الشريط والسكربت للنسخة الحالية (idempotent)
            s = re.sub(r'<div class="jn-sura-tools" data-jn-sura-tools>.*?</div>', lambda m: bar(n), s, count=1, flags=re.S)
            if 'id="jn-sura-tools-js"' in s:
                s = re.sub(r'<script id="jn-sura-tools-js">.*?</script>', lambda m: JS, s, count=1, flags=re.S)
            else:
                s = s.replace("</body>", JS + "</body>", 1)
            if s != orig:
                io.open(p, "w", encoding="utf-8").write(s)
                done += 1
            else:
                skip += 1
            continue
        if '<p class="a"' not in s:
            print("تخطّي: مفيش آيات في surah/%d.html" % n)
            miss += 1
            continue
        s = s.replace('<main>', '<main>\n' + bar(n), 1)
        if "jn-sura-tools-css" not in s:
            s = s.replace("</head>", CSS + "</head>", 1)
        s = s.replace("</body>", JS + "</body>", 1)
        io.open(p, "w", encoding="utf-8").write(s)
        done += 1
    print("اتظبط: %d · متخطّى (فيه الشريط): %d · مش موجود/مش سورة: %d" % (done, skip, miss))
    return 0 if not miss else 1


# ── صفحات المصحف /quran/N.html: تحكّم حجم الخط (لوحة الموقع مش بتتبني هناك) ──
QMARK = "data-jn-qfont"
QCSS = """<style id="jn-qfont-css">
.jn-qf{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:12px 0 16px}
.jn-qf button{min-width:52px;min-height:48px;padding:10px 14px;border-radius:12px;border:1.5px solid #cfe3ec;background:#ffffff;color:#12243a;font-family:inherit;font-size:19px;font-weight:800;cursor:pointer}
.jn-qf button:hover{border-color:#8a5f10}
.jn-qf span{font-size:15px;color:#4a5568}
</style>"""
QJS = """<script id="jn-qfont-js">
(function(){
  var box=document.querySelector('[data-jn-qfont]'); if(!box) return;
  /* لو الموقع نفسه عنده تحكّم خط على الصفحة، نطفي تحكّمنا — زرار واحد بس */
  function offIfSiteHas() {
    if (document.getElementById('jn-fontbtn') || document.getElementById('jn-fontpanel')) {
      box.style.display = 'none';
      return true;
    }
    return false;
  }
  if (offIfSiteHas()) return;
  var FS=1, MIN=0.7, MAX=1.6, KEY='jn.quranfs', note=box.querySelector('span');
  try{ var v=parseFloat(localStorage.getItem(KEY)); if(v>=MIN&&v<=MAX) FS=v; }catch(e){}
  function base(){ var b=parseFloat(getComputedStyle(document.body).fontSize)||20; return b; }
  function apply(){
    var ps=document.querySelectorAll('p.a'), b=base();
    for(var i=0;i<ps.length;i++){ ps[i].style.setProperty('font-size',(b*FS).toFixed(1)+'px','important'); }
    if(note) note.textContent='حجم الخط '+Math.round(FS*100)+'٪';
  }
  function set(d){ FS=Math.min(MAX,Math.max(MIN,Math.round((FS+d*0.1)*100)/100)); try{localStorage.setItem(KEY,String(FS));}catch(e){} apply(); }
  [].forEach.call(box.querySelectorAll('[data-qfs]'),function(b){
    b.addEventListener('click',function(){ set(parseInt(b.getAttribute('data-qfs'),10)); });
  });
  if (!offIfSiteHas()) { apply(); window.addEventListener('load',apply); setTimeout(apply,350); setTimeout(offIfSiteHas,900); }
})();
</script>"""


def run_quran():
    done = skip = 0
    for n in range(1, 115):
        p = os.path.join(ROOT, "quran", "%d.html" % n)
        if not os.path.exists(p):
            continue
        s = io.open(p, encoding="utf-8").read()
        if QMARK in s:
            s = re.sub(r'<div class="jn-qf" data-jn-qfont>.*?</div>', lambda m: QBAR, s, count=1, flags=re.S)
            if 'id="jn-qfont-js"' in s:
                s = re.sub(r'<script id="jn-qfont-js">.*?</script>', lambda m: QJS, s, count=1, flags=re.S)
            skip += 1
        else:
            if '<p class="a"' not in s:
                continue
            s = s.replace('<p class="a"', QBAR + '\n<p class="a"', 1)
            s = s.replace("</head>", QCSS + "</head>", 1)
            s = s.replace("</body>", QJS + "</body>", 1)
            done += 1
        io.open(p, "w", encoding="utf-8").write(s)
    print("تحكّم خط المصحف: %d صفحة اتظبطت · %d محدّثة" % (done, skip))


QBAR = ('<div class="jn-qf" data-jn-qfont>'
        '<button type="button" data-qfs="-1" aria-label="تصغير خط المصحف">أ−</button>'
        '<button type="button" data-qfs="1" aria-label="تكبير خط المصحف">أ+</button>'
        '<span>حجم الخط ١٠٠٪</span></div>')


if __name__ == "__main__":
    rc = run()
    run_quran()
    sys.exit(rc)
