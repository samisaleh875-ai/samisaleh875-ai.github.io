#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""build-pages.py — يبني صفحات «أدوات الزائر» من قالب المفضلة:
    /dashboard/  لوحة الزائر
    /report/     مركز البلاغات
الفكرة زي build-wird.py: الصفحة بتتولّد من قالب الموقع نفسه (هيدر/فتات/فوتر/ثيم)،
فأي تعديل في القالب بيوصلها بإعادة التشغيل. مفيش HTML مكتوب بالإيد.

    python3 tools/build-pages.py [--check]
"""
import io
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TPL = os.path.join(ROOT, "favorites", "index.html")
SITE = "https://samisaleh875-ai.github.io"

CSS = """
<style id="jnp-css">
.dsec{background:#0c152c!important;border:1px solid rgba(251,191,36,.22)!important;border-radius:16px;padding:14px 16px;margin:0 0 14px;box-shadow:none!important}
.dsec-h{margin:0 0 10px!important;font-size:18px!important;color:#fbbf24!important;background:none!important;border:0!important;padding:0!important}
.dgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}
.dstat{display:flex;flex-direction:column;gap:4px;background:#0a1226!important;border:1px solid rgba(148,163,184,.28)!important;border-radius:12px;padding:12px;text-decoration:none!important;color:#f1f5f9!important;box-shadow:none!important}
a.dstat:hover{border-color:#fbbf24!important}
.dstat-l{font-size:14px;color:#94a3b8!important}
.dstat-v{font-size:20px;color:#f1f5f9!important;line-height:1.3}
.dstat-s{font-size:13px;color:#fbbf24!important}
.dbar{height:10px;border-radius:99px;background:rgba(148,163,184,.22);overflow:hidden;margin-top:12px}
.dbar-f{height:100%;background:#fbbf24;border-radius:99px}
.dbar-l{font-size:13px;color:#94a3b8;margin-top:6px}
.dtable{width:100%;border-collapse:collapse;font-size:15px;margin-top:4px}
.dtable th,.dtable td{text-align:start;padding:8px 10px;border-bottom:1px solid rgba(148,163,184,.22)}
.dtable th{color:#fbbf24!important;font-weight:700}
.dtable code{font-size:13px;color:#cbd5e1}
.dnote{font-size:14px;line-height:1.8;color:#94a3b8!important;margin:10px 0 0!important;background:none!important;border:0!important;padding:0!important}
.dbtns{display:flex;gap:10px;flex-wrap:wrap;margin-top:12px}
.dbtn{display:inline-flex!important;align-items:center!important;justify-content:center!important;min-height:48px;font-family:inherit!important;font-size:16px!important;font-weight:700!important;border-radius:12px!important;border:1.5px solid rgba(251,191,36,.55)!important;background:transparent!important;background-image:none!important;color:#f1f5f9!important;box-shadow:none!important;padding:10px 16px!important;cursor:pointer}
.dbtn:hover{background:rgba(251,191,36,.14)!important}
.dbtn-file{position:relative;overflow:hidden}
.dbtn-file input{position:absolute;inset:0;opacity:0;cursor:pointer}
.dbtn-danger{border-color:rgba(239,68,68,.7)!important;color:#fecaca!important}
.rform{display:grid;grid-template-columns:1fr 1fr;gap:12px;background:#0c152c!important;border:1px solid rgba(251,191,36,.22)!important;border-radius:16px;padding:16px;box-shadow:none!important}
.rrow{display:flex;flex-direction:column;gap:6px;font-size:15px;color:#cbd5e1!important}
.rrow-wide{grid-column:1/-1}
.rrow span{color:#fbbf24!important;font-weight:700;font-size:15px}
.rrow input,.rrow select,.rrow textarea{font-family:inherit!important;font-size:16px!important;padding:11px 12px!important;border-radius:10px!important;border:1px solid rgba(148,163,184,.45)!important;background:#0a1226!important;color:#f1f5f9!important;width:100%!important;box-sizing:border-box!important}
.rbtns{grid-column:1/-1;display:flex;gap:10px;flex-wrap:wrap}
.rbtn{display:inline-flex!important;align-items:center!important;justify-content:center!important;min-height:48px;font-family:inherit!important;font-size:16px!important;font-weight:700!important;border-radius:12px!important;border:1.5px solid rgba(251,191,36,.55)!important;background:transparent!important;background-image:none!important;color:#f1f5f9!important;box-shadow:none!important;padding:10px 16px!important;cursor:pointer}
.rbtn-main{background:#fbbf24!important;color:#0a1226!important;border-color:#fbbf24!important}
.rbtn-sm{min-height:38px!important;font-size:14px!important;padding:6px 12px!important}
.rmsg{grid-column:1/-1;margin:0;font-size:15px;color:#fbbf24!important;min-height:1.2em}
.rnote{font-size:14px;line-height:1.8;color:#94a3b8!important;margin:12px 0 0!important;background:none!important;border:0!important}
.ritem{background:#0c152c!important;border:1px solid rgba(148,163,184,.28)!important;border-radius:12px;padding:12px;margin:0 0 10px;box-shadow:none!important}
.ritem-h{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;font-size:15px;color:#fbbf24!important}
.ritem p{margin:8px 0;font-size:15px;color:#f1f5f9!important;line-height:1.8}
.ritem-f{display:flex;justify-content:space-between;align-items:center;font-size:13px;color:#94a3b8!important}
.mt-note{font-size:15px;line-height:1.8;color:#94a3b8!important;margin:10px 0 14px!important;background:none!important;border:0!important}
.mt-g{background:#0c152c!important;border:1px solid rgba(251,191,36,.22)!important;border-radius:16px;padding:14px 16px;margin:0 0 14px;box-shadow:none!important}
.mt-h{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;font-size:14px;color:#94a3b8!important;margin-bottom:8px}
.mt-score{color:#fbbf24!important;font-weight:700}
.mt-v{padding:10px 0;border-top:1px solid rgba(148,163,184,.18)}
.mt-v:first-of-type{border-top:0}
.mt-ref{font-size:14px;color:#fbbf24!important;text-decoration:none;display:inline-block;margin-bottom:6px}
.mt-t{margin:0;font-size:19px;line-height:2.1;color:#f1f5f9!important}
.mt-diff{background:#fbbf24;color:#0a1226;border-radius:6px;padding:0 3px;font-weight:700}
#mtSura{-webkit-appearance:none;appearance:none;background-image:none!important;background:#0a1226!important;color:#f1f5f9!important;border:1px solid rgba(148,163,184,.45)!important;border-radius:10px!important;padding:11px 12px!important;font-size:16px!important;min-height:48px;width:100%;max-width:340px;font-family:inherit!important}
.mt-more{display:block;width:100%;min-height:50px;font-family:inherit!important;font-size:16px!important;font-weight:700!important;border-radius:12px!important;border:1.5px solid rgba(251,191,36,.55)!important;background:transparent!important;color:#f1f5f9!important;padding:12px!important;cursor:pointer;margin:6px 0 0}
.mt-more:hover{background:rgba(251,191,36,.14)!important}
.mt-sel{font-family:inherit!important;font-size:16px!important;padding:11px 12px!important;border-radius:10px!important;border:1px solid rgba(148,163,184,.45)!important;background:#0a1226!important;color:#f1f5f9!important;min-height:48px;width:100%;max-width:340px}
.ts-pick{display:flex;gap:10px;flex-wrap:wrap;margin:0 0 14px}
.ts-pick label{display:flex;flex-direction:column;gap:6px;font-size:15px;color:#fbbf24!important;flex:1 1 160px}
#tsS,#tsA{font-family:inherit!important;font-size:16px!important;padding:11px 12px!important;border-radius:10px!important;border:1px solid rgba(148,163,184,.45)!important;background:#0a1226!important;color:#f1f5f9!important;min-height:48px;width:100%;-webkit-appearance:none;appearance:none}
.ts-box{background:#0c152c!important;border:1px solid rgba(251,191,36,.22)!important;border-radius:16px;padding:14px 16px;margin:0 0 14px;box-shadow:none!important}
.ts-head{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;font-size:14px;color:#fbbf24!important;margin-bottom:8px}
.ts-head a{color:#fbbf24!important}
.ts-ayah{margin:0;font-size:21px;line-height:2.2;color:#f1f5f9!important}
.ts-actions{display:flex;gap:10px;flex-wrap:wrap;margin:6px 0 0}
.ts-btn{display:inline-flex!important;align-items:center!important;justify-content:center!important;min-height:50px;font-family:inherit!important;font-size:17px!important;font-weight:700!important;border-radius:12px!important;border:1.5px solid #fbbf24!important;background:#fbbf24!important;color:#0a1226!important;padding:10px 20px!important;cursor:pointer;box-shadow:none!important}
#tsGo{background:#fbbf24!important;color:#0a1226!important;border:1.5px solid #fbbf24!important}
#tsStop{background:transparent!important;color:#f1f5f9!important;border:1.5px solid rgba(251,191,36,.55)!important}
#tsStop[hidden],#tsProg[hidden],#tsRes[hidden]{display:none!important}
#tsGo[disabled]{opacity:.55;cursor:default}
.ts-btn-quiet{background:transparent!important;color:#f1f5f9!important}
.ts-msg{font-size:15px;color:#fbbf24!important;min-height:1.2em;margin:10px 0 0!important;background:none!important;border:0!important}
.ts-score{display:flex;align-items:baseline;gap:10px;background:#0c152c!important;border:1px solid rgba(251,191,36,.35)!important;border-radius:14px;padding:12px 16px;margin:8px 0 12px}
.ts-score b{font-size:34px;color:#fbbf24!important}
.ts-score span{font-size:15px;color:#94a3b8!important}
.ts-words{font-size:21px;line-height:2.2;color:#f1f5f9!important;margin:0 0 10px!important;background:none!important;border:0!important}
.ts-miss{background:rgba(239,68,68,.28);border-radius:6px;padding:0 3px;text-decoration:line-through}
.ts-sub{background:rgba(251,191,36,.35);border-radius:6px;padding:0 3px}
.ts-note{font-size:14px;line-height:1.8;color:#94a3b8!important;margin:8px 0 0!important;background:none!important;border:0!important}
#tsProg{width:100%;height:14px;margin:6px 0 10px}
.rw-pick{display:flex;gap:10px;flex-wrap:wrap;margin:0 0 12px}
.rw-pick label{display:flex;flex-direction:column;gap:6px;font-size:15px;color:#fbbf24!important;flex:1 1 200px}
#rwSel,#rwSura{font-family:inherit!important;font-size:16px!important;padding:11px 12px!important;border-radius:10px!important;border:1px solid rgba(148,163,184,.45)!important;background:#0a1226!important;color:#f1f5f9!important;min-height:48px;width:100%;-webkit-appearance:none;appearance:none}
.rw-meta{font-size:14px;color:#94a3b8!important;margin:0 0 10px!important;background:none!important;border:0!important}
.rw-sura{font-size:20px!important;color:#fbbf24!important;margin:14px 0 10px!important;background:none!important;border:0!important;padding:0!important}
.rw-a{font-size:21px;line-height:2.3;color:#f1f5f9!important;margin:0 0 12px!important;background:none!important;border:0!important;padding:0!important}
.rw-n{color:#fbbf24!important;font-size:17px}
.rw-p{font-size:12px;color:#94a3b8!important;vertical-align:super}
.rw-note{font-size:14px;line-height:1.8;color:#94a3b8!important;margin:10px 0!important;background:none!important;border:0!important}
.rw-src{font-size:14px;color:#94a3b8!important;margin:18px 0 0!important;border-top:1px solid rgba(148,163,184,.22);padding-top:12px}
.rw-src a{color:#fbbf24!important}
.pf-wrap{background:#0c152c!important;border:1px solid rgba(251,191,36,.22)!important;border-radius:16px;padding:14px 16px;box-shadow:none!important}
:root{--pagefind-ui-primary:#fbbf24;--pagefind-ui-text:#f1f5f9;--pagefind-ui-background:#0a1226;--pagefind-ui-border:rgba(148,163,184,.45);--pagefind-ui-tag:#0c152c;--pagefind-ui-border-width:1px;--pagefind-ui-border-radius:10px;--pagefind-ui-font:inherit}
.pagefind-ui__search-input,.pagefind-ui__search-clear{font-family:inherit!important}
.pagefind-ui__result-title a,.pagefind-ui__result-link{color:#fbbf24!important}
.pagefind-ui__result-excerpt{color:#cbd5e1!important;line-height:1.9!important}
.pagefind-ui__message{color:#94a3b8!important}
.pf-note{font-size:14px;line-height:1.8;color:#94a3b8!important;margin:12px 0 0!important;background:none!important;border:0!important}
.pf-bar{display:flex;gap:8px;align-items:center;margin:0 0 10px}
#pfQ{flex:1;font-family:inherit!important;font-size:17px!important;padding:13px 14px!important;border-radius:12px!important;border:1px solid rgba(148,163,184,.45)!important;background:#0a1226!important;color:#f1f5f9!important;min-height:52px;width:100%}
.pf-clear{min-height:48px;min-width:48px;font-size:18px;border-radius:12px;border:1.5px solid rgba(251,191,36,.5);background:transparent;color:#fbbf24;cursor:pointer}
.pf-msg{font-size:15px;color:#94a3b8!important;margin:6px 0 12px!important;background:none!important;border:0!important;min-height:1.2em}
.pf-item{background:#0a1226!important;border:1px solid rgba(148,163,184,.28)!important;border-radius:12px;padding:12px 14px;margin:0 0 10px;box-shadow:none!important}
.pf-t{font-size:17px;font-weight:700;color:#fbbf24!important;text-decoration:none;display:block;margin-bottom:6px}
.pf-x{margin:0!important;font-size:15px;line-height:1.9;color:#cbd5e1!important;background:none!important;border:0!important}
.pf-x mark{background:#fbbf24;color:#0a1226;border-radius:4px;padding:0 2px}
.pf-more{display:block;width:100%;min-height:50px;font-family:inherit!important;font-size:16px!important;font-weight:700!important;border-radius:12px!important;border:1.5px solid rgba(251,191,36,.55)!important;background:transparent!important;color:#f1f5f9!important;padding:12px!important;cursor:pointer;margin:8px 0 0}
@media (max-width:560px){.rform{grid-template-columns:1fr}}
</style>
"""

QZ_CSS = """
<style id="qz-css">
.qz-note{font-size:15px;line-height:1.9;color:#94a3b8!important;margin:0 0 12px!important;background:none!important;border:0!important;padding:0!important}
.qz-note-s{font-size:14px}
.qz-err{font-size:15px;color:#fecaca!important;margin:0 0 12px!important}
.qz-h{font-size:22px!important;color:#fbbf24!important;margin:0 0 10px!important;background:none!important;border:0!important;padding:0!important}
.qz-big{font-size:34px!important;color:#fbbf24!important;margin:0 0 6px!important;font-weight:700}
.qz-tracks{display:grid;grid-template-columns:1fr;gap:10px;margin:6px 0 12px}
.qz-track{display:flex;flex-direction:column;gap:4px;align-items:flex-start;min-height:66px;padding:14px 16px;border-radius:14px;border:1.5px solid rgba(251,191,36,.45);background:#0c152c!important;color:#f1f5f9!important;font-family:inherit!important;font-size:18px;font-weight:700;cursor:pointer;text-align:start;box-shadow:none!important}
.qz-track:hover{border-color:#fbbf24!important;background:#111e3a!important}
.qz-track-n{font-size:19px;color:#f1f5f9}
.qz-track-c{font-size:14px;color:#94a3b8;font-weight:400}
.qz-track-b{font-size:13px;color:#fbbf24;font-weight:400}
.qz-bar{display:flex;justify-content:space-between;font-size:15px;color:#94a3b8;margin:4px 0 8px}
.qz-pbar{height:8px;border-radius:99px;background:rgba(148,163,184,.22);overflow:hidden;margin:0 0 16px}
.qz-pfill{height:100%;background:#fbbf24;border-radius:99px;transition:width .25s}
.qz-ask{font-size:20px;line-height:1.8;color:#f1f5f9!important;margin:0 0 10px!important;font-weight:700;background:none!important;border:0!important;padding:0!important}
.qz-quote{margin:0 0 16px;padding:14px 16px;border-inline-start:3px solid #fbbf24;background:#0a1226!important;border-radius:10px;font-size:19px;line-height:2.05;color:#f1f5f9;font-family:"Amiri","Noto Naskh Arabic",serif}
.qz-opts{display:grid;gap:10px;margin:0 0 14px}
.qz-opt{display:flex;gap:10px;align-items:flex-start;min-height:54px;padding:13px 14px;border-radius:12px;border:1.5px solid rgba(148,163,184,.4);background:#0c152c!important;color:#f1f5f9!important;font-family:inherit!important;font-size:18px;line-height:1.7;text-align:start;cursor:pointer;box-shadow:none!important}
.qz-opt:hover:not([disabled]){border-color:#fbbf24!important}
.qz-opt[disabled]{cursor:default;opacity:1}
.qz-opt-n{flex:0 0 26px;height:26px;border-radius:50%;background:rgba(251,191,36,.18);color:#fbbf24;font-size:14px;font-weight:700;display:flex;align-items:center;justify-content:center;margin-top:2px}
.qz-opt-t{flex:1}
.qz-good{border-color:#34d399!important;background:rgba(52,211,153,.12)!important}
.qz-bad{border-color:#f87171!important;background:rgba(248,113,113,.12)!important}
.qz-fb{margin:0 0 14px}
.qz-fb-h{font-size:17px;font-weight:700;margin:0 0 6px!important}
.qz-fb-ok .qz-fb-h{color:#34d399!important}
.qz-fb-no .qz-fb-h{color:#fecaca!important}
.qz-fb-e{font-size:16px;line-height:1.9;color:#cbd5e1!important;margin:0 0 6px!important}
.qz-fb-s{font-size:14px;color:#94a3b8!important;margin:0!important}
.qz-src{color:#fbbf24!important}
.qz-next,.qz-btn{min-height:50px;padding:12px 20px;border-radius:12px;border:1.5px solid rgba(251,191,36,.55);background:transparent!important;color:#f1f5f9!important;font-family:inherit!important;font-size:17px;font-weight:700;cursor:pointer;box-shadow:none!important}
.qz-next{width:100%}
.qz-btn-main{background:#fbbf24!important;color:#0a1226!important;border-color:#fbbf24!important}
.qz-row{display:flex;gap:10px;flex-wrap:wrap;margin:12px 0 0}
@media(min-width:560px){.qz-tracks{grid-template-columns:1fr 1fr}}
</style>
"""

PAGES = [
    dict(
        path="dashboard/index.html",
        title="لوحة الزائر | مفضلتك وتقدّمك وإعداداتك — جَنَّةُ القُرءَانِ",
        desc="لوحة واحدة تجمع آخر سورة قرأتها، ومفضلتك وملاحظاتك، وتقدّمك في الورد اليومي والحفظ، وإعدادات المظهر — مع بيان كل ما يُحفظ على جهازك ونسخة احتياطية.",
        body="""<main class="page-main" id="main">
 <div class="pband">
  <div class="wrap">
   <a class="pback" href="/"><svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20"><path d="M9 6l6 6-6 6"/></svg><span>رجوع</span></a>
   <nav class="pcrumb" aria-label="مسار"><a href="/">الرئيسية</a><span>›</span><b>لوحة الزائر</b></nav>
   <h1 class="ptitle">لوحة الزائر</h1>
  </div>
 </div>
 <div class="wrap page-body">
  <p class="dnote" style="font-size:17px">كل اللي عملته على الموقع في مكان واحد: آخر قراءة، والمفضلة، والورد، والحفظ، وإعدادات المظهر — وكلها محفوظة على جهازك وحده.</p>
  <div id="dashp"></div>
  <noscript><p class="dnote">اللوحة تحتاج تشغيل الجافاسكريبت في المتصفح. المحفوظ نفسه موجود على جهازك ويظهر في المفضلة والورد والحفظ كلٌّ في صفحته.</p></noscript>
 </div>
</main>""",
        scripts='<script src="/js/jn-dashboard.js?v=20270101a" defer></script>\n',
    ),
    dict(
        path="report/index.html",
        title="مركز البلاغات | أبلغ عن خطأ أو اقتراح — جَنَّةُ القُرءَانِ",
        desc="مركز بلاغات جَنَّةُ القُرءَانِ: أبلغ عن رابط لا يعمل أو خطأ في آية أو حديث أو مصدر أو مشكلة في العرض، أو أرسل اقتراحًا. البلاغ يُرسل بالبريد من جهازك أو يُحفظ عليه.",
        body="""<main class="page-main" id="main">
 <div class="pband">
  <div class="wrap">
   <a class="pback" href="/"><svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20"><path d="M9 6l6 6-6 6"/></svg><span>رجوع</span></a>
   <nav class="pcrumb" aria-label="مسار"><a href="/">الرئيسية</a><span>›</span><b>مركز البلاغات</b></nav>
   <h1 class="ptitle">مركز البلاغات</h1>
  </div>
 </div>
 <div class="wrap page-body">
  <p class="dnote" style="font-size:17px">رابط لا يعمل؟ خطأ في آية أو حديث أو مصدر؟ مشكلة في العرض على جهازك؟ اكتبها هنا — كل بلاغ بيوصل ويتراجع.</p>
  <div id="reportp"></div>
  <noscript><p class="dnote">النموذج يحتاج جافاسكريبت. تقدر تراسلنا مباشرة على <a href="mailto:samisaleh875@gmail.com">samisaleh875@gmail.com</a>.</p></noscript>
 </div>
</main>""",
        scripts='<script src="/js/jn-report.js?v=20270101a" defer></script>\n',
    ),
    dict(
        path="mutashabihat/index.html",
        title="المتشابهات | الآيات التي تتشابه فتلخبط الحافظ — جَنَّةُ القُرءَانِ",
        desc="فهرس الآيات المتشابهات في القرآن: آيات تتشابه في كلامها فتلتبس على الحافظ، معروضة جنب بعض والجزء المشترك مضوّي، من نص المصحف نفسه.",
        body="""<main class="page-main" id="main">
 <div class="pband">
  <div class="wrap">
   <a class="pback" href="/"><svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20"><path d="M9 6l6 6-6 6"/></svg><span>رجوع</span></a>
   <nav class="pcrumb" aria-label="مسار"><a href="/">الرئيسية</a><span>›</span><b>المتشابهات</b></nav>
   <h1 class="ptitle">المتشابهات</h1>
  </div>
 </div>
 <div class="wrap page-body">
  <p class="mt-note">آيات بتتشابه في كلامها فتلتبس على الحافظ. كل مجموعة معروضة جنب بعض، والكلام المشترك بينها مضوّي بالذهبي عشان الفرق يبان من نظرة. الفهرس مبني من نص المصحف اللي على الموقع نفسه.</p>
  <p><label for="mtSura" style="display:block;margin-bottom:8px;font-size:15px;color:#fbbf24">اختار سورة</label>
  <select id="mtSura" class="mt-sel" aria-label="اختار سورة"><option value="">كل السور</option></select></p>
  <div id="mutp"></div>
  <noscript><p class="mt-note">الفهرس يحتاج تشغيل الجافاسكريبت.</p></noscript>
 </div>
</main>""",
        scripts='<script src="/js/surah-names.js?v=20270101a" defer></script>\n<script src="/js/jn-mutash.js?v=20270101a" defer></script>\n',
    ),
    dict(
        path="tasmee3/index.html",
        title="التسميع الصوتي | سمّع آيتك واعرف نسبة مطابقتك — جَنَّةُ القُرءَانِ",
        desc="سمّع الآية بصوتك ويُحوَّل كلامك إلى نص على جهازك، ويُقارَن بكلمات الآية كلمة بكلمة مع نسبة المطابقة والكلمات الناقصة. الصوت لا يُرسل إلى أي خادم.",
        body="""<main class="page-main" id="main">
 <div class="pband">
  <div class="wrap">
   <a class="pback" href="/"><svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20"><path d="M9 6l6 6-6 6"/></svg><span>رجوع</span></a>
   <nav class="pcrumb" aria-label="مسار"><a href="/">الرئيسية</a><span>›</span><b>التسميع الصوتي</b></nav>
   <h1 class="ptitle">التسميع الصوتي</h1>
  </div>
 </div>
 <div class="wrap page-body">
  <p class="ts-note" style="font-size:17px">اختار الآية، دوس «ابدأ التسميع»، واتلُ بصوتك. بنحوّل كلامك لنص على جهازك ونقارنه بكلمات الآية كلمة بكلمة، ونوريك النسبة والكلمات الناقصة أو المستبدلة.</p>
  <div id="tsmRoot"></div>
  <noscript><p class="ts-note">التسميع يحتاج جافاسكريبت وميكروفون.</p></noscript>
 </div>
</main>""",
        scripts='<script src="/js/surah-names.js?v=20270101a" defer></script>\n<script src="/app/js/tasme.js?v=20261221digits1" defer></script>\n<script src="/js/jn-tasmee.js?v=20270101a" defer></script>\n',
    ),
    dict(
        path="riwayat/index.html",
        title="مصاحف الروايات | ورش · قالون · شعبة · السوسي · الدوري · البزي · قنبل — جَنَّةُ القُرءَانِ",
        desc="مصاحف القرآن بالروايات المتواترة: ورش وقالون وشعبة والسوسي والدوري والبزي وقنبل وحفص، مع تبديل الرواية والسورة من نفس الصفحة. نص حفص في المصحف الرئيسي لا يتغيّر.",
        body="""<main class="page-main" id="main">
 <div class="pband">
  <div class="wrap">
   <a class="pback" href="/"><svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20"><path d="M9 6l6 6-6 6"/></svg><span>رجوع</span></a>
   <nav class="pcrumb" aria-label="مسار"><a href="/">الرئيسية</a><span>›</span><b>مصاحف الروايات</b></nav>
   <h1 class="ptitle">مصاحف الروايات</h1>
  </div>
 </div>
 <div class="wrap page-body">
  <p class="rw-note" style="font-size:17px">نص المصحف بالروايات المتواترة: حفص · ورش · قالون · شعبة · السوسي · الدوري · البزي · قنبل — اختار الرواية والسورة وتقرأ. اختلاف عدد الآيات بين الروايات طبيعي لأن عدّ الآي يختلف بالرواية. مصحف الموقع الأساسي يبقى حفصًا كما هو.</p>
  <div id="rwRoot"></div>
  <noscript><p class="rw-note">الصفحة تحتاج جافاسكريبت.</p></noscript>
 </div>
</main>""",
        scripts='<script src="/js/jn-riwayat.js?v=20270101a" defer></script>\n',
    ),
    dict(
        path="search/tafsir/index.html",
        title="بحث في التفسير والأذكار | جَنَّةُ القُرءَانِ",
        desc="بحث فوري في تفسير القرآن الكريم وفي الأذكار: اكتب كلمة وتلاقي الآيات التي وردت في تفسيرها، والأذكار التي فيها الكلمة — يعمل بلا إنترنت بعد أول زيارة.",
        body="""<main class="page-main" id="main">
 <div class="pband">
  <div class="wrap">
   <a class="pback" href="/"><svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20"><path d="M9 6l6 6-6 6"/></svg><span>رجوع</span></a>
   <nav class="pcrumb" aria-label="مسار"><a href="/">الرئيسية</a><span>›</span><a href="/search/">البحث</a><span>›</span><b>التفسير والأذكار</b></nav>
   <h1 class="ptitle">بحث في التفسير والأذكار</h1>
  </div>
 </div>
 <div class="wrap page-body">
  <p class="pf-note" style="font-size:17px">اكتب كلمة من التفسير أو من الذكر. البحث بيشتغل على جهازك من فهرس جاهز، فنتايجه فورية وبتفضل شغالة بلا إنترنت بعد أول زيارة.</p>
  <div class="pf-wrap"><div id="pfsearch"></div></div>
  <noscript><p class="pf-note">البحث يحتاج جافاسكريبت. تقدر تستخدم البحث العام في <a href="/search/">صفحة البحث</a>.</p></noscript>
 </div>
</main>""",
        scripts='<script src="/js/jn-pf.js?v=20270101b" defer></script>\n',
    ),
    dict(
        path="quiz/index.html",
        title="الاختبارات | اختبر معرفتك بالقرآن والسنة — جَنَّةُ القُرءَانِ",
        desc="اختبارات من بيانات الموقع نفسه: من أنهي سورة الآية، أكمل الآية، معنى المفردة من معجم كلمات القرآن، أحداث السيرة، وكتاب الحديث. أكثر من ٥٠٠ سؤال في أربعة مسارات، ومع كل إجابة مصدرها.",
        body="""<main class="page-main" id="main">
 <div class="pband">
  <div class="wrap">
   <a class="pback" href="/"><svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20"><path d="M9 6l6 6-6 6"/></svg><span>رجوع</span></a>
   <nav class="pcrumb" aria-label="مسار"><a href="/">الرئيسية</a><span>›</span><b>الاختبارات</b></nav>
   <h1 class="ptitle">الاختبارات</h1>
  </div>
 </div>
 <div class="wrap page-body">
  <p class="qz-note" style="font-size:17px">أسئلة مولّدة من بيانات الموقع نفسه: الآية من نص المصحف، والحديث من كتبه، والمعنى من معجم كلمات القرآن، والحدث من تقويم السيرة. كل إجابة معاها توضيحها ومصدرها اللي تقدر تفتحه.</p>
  <div id="qzRoot"></div>
  <noscript><p class="qz-note">الاختبارات تحتاج تشغيل الجافاسكريبت في المتصفح.</p></noscript>
 </div>
</main>""",
        scripts='<script src="/js/jn-quiz.js?v=20270101a" defer></script>\n',
    ),
]


def transform(src, page):
    src = re.sub(r"<html([^>]*)>",
                 lambda m: "<html" + m.group(1) + ("" if "data-jn-theme" in m.group(1) else ' data-jn-theme="dark"') + ">",
                 src, count=1)
    src = re.sub(r"<title>.*?</title>", "<title>" + page["title"] + "</title>", src, count=1, flags=re.S)
    for pat, val in (
        (r'<meta property="og:url" content="[^"]*">', '<meta property="og:url" content="/%s">' % page["path"].rsplit("/", 1)[0] + "/"),
        (r'<link rel="canonical" href="[^"]*">', '<link rel="canonical" href="/%s">' % page["path"].rsplit("/", 1)[0] + "/"),
        (r'<meta name="description" content="[^"]*">', '<meta name="description" content="' + page["desc"] + '">'),
        (r'<meta property="og:title" content="[^"]*">', '<meta property="og:title" content="' + page["title"] + '">'),
        (r'<meta property="og:description" content="[^"]*">', '<meta property="og:description" content="' + page["desc"] + '">'),
        (r'<meta name="twitter:title" content="[^"]*">', '<meta name="twitter:title" content="' + page["title"] + '">'),
        (r'<meta name="twitter:description" content="[^"]*">', '<meta name="twitter:description" content="' + page["desc"] + '">'),
    ):
        src = re.sub(pat, val.replace("\\", "\\\\"), src, count=1)
    new, n = re.subn(r'<main class="page-main" id="main">.*?</main>', page["body"], src, count=1, flags=re.S)
    if n != 1:
        sys.exit("مش لاقي بلوك <main> في القالب: " + page["path"])
    src = new
    if "jnp-css" not in src:
        src = src.replace("</head>", CSS + "</head>", 1)
    if page["path"].startswith("quiz/") and "qz-css" not in src:
        src = src.replace("</head>", QZ_CSS + "</head>", 1)
    if page["scripts"].strip() not in src:
        src = src.replace("</body>", page["scripts"] + "</body>", 1)
    return src


def build():
    tpl = io.open(TPL, encoding="utf-8").read()
    for p in PAGES:
        out = os.path.join(ROOT, p["path"])
        os.makedirs(os.path.dirname(out), exist_ok=True)
        html = transform(tpl, p)
        io.open(out, "w", encoding="utf-8").write(html)
        print("%-24s %6d bytes" % (p["path"], len(html.encode("utf-8"))))


def check():
    bad = 0
    for p in PAGES:
        f = os.path.join(ROOT, p["path"])
        if not os.path.exists(f):
            print("MISSING", p["path"]); bad += 1; continue
        s = io.open(f, encoding="utf-8").read()
        need = ["data-jn-theme", "<header", 'href="/"', p["scripts"].split('"')[1]]
        for t in need:
            if t not in s:
                print("FAIL", p["path"], "ناقص:", t); bad += 1
        for href in set(re.findall(r'href="(/[^"#?]*)"', s)):
            q = href.lstrip("/")
            if not any(os.path.exists(os.path.join(ROOT, c)) for c in (q, os.path.join(q, "index.html"), q + ".html")):
                print("404", p["path"], href); bad += 1
        print("OK  ", p["path"], len(s), "حرف")
    return 1 if bad else 0


if __name__ == "__main__":
    if "--check" in sys.argv:
        sys.exit(check())
    build()
