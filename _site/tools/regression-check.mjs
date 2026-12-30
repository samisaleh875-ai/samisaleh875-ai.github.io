#!/usr/bin/env node
// بوابة منع الانحدار — بتقارن البنية الحيّة بالنسخة الجديدة قبل النشر.
//
// السؤال اللي بتجاوبه: «الحاجة اللي كانت موجودة على اللايف لسه موجودة في النسخة الجديدة؟»
// مش «اللينك شغال؟» — ده اللي publish-check بيعمله.
//
// البصمة بتتاخد من الـURL الحيّ بطلب no-store (مش من شجرة البناء)، وبتشمل:
//   ids · نصوص h1/h2 · aria-labels · لينكات داخلية · script src · title · classes
//
// استخدام:
//   # ١) حفظ مرجع من اللايف
//   node tools/regression-check.mjs --save reports/regression/jannah.json \
//        --ref https://samisaleh875-ai.github.io/ --ref https://samisaleh875-ai.github.io/preview/
//
//   # ٢) مقارنة النسخة المبنية بالمرجع (اللي بيحصل قبل النشر)
//   node tools/regression-check.mjs --baseline reports/regression/jannah.json \
//        --candidate _site --json regression.json
//
//   # ٣) أو مقارنة مباشرة مع اللايف دلوقتي (أدق، وبيتخطى الكاش)
//   node tools/regression-check.mjs --ref https://.../ --candidate _site
//
// الخروج: 0 = مفيش اختفاء، 1 = فيه عنصر اختفى (النشر يتوقف)، 2 = خطأ في الفحص نفسه.

import { writeFileSync, mkdirSync, statSync, readFileSync } from 'node:fs';
import { existsSync } from 'node:fs';
import path from 'node:path';

const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 JannatRegressionGate/1.0';
const TIMEOUT = 20000;

const argv = process.argv.slice(2);
const opt = { refs: [], site: null, baseline: null, candidate: null, save: null, json: null, allowRemove: [], blockClasses: false, quiet: false, maxPages: 0 };
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === '--ref') opt.refs.push(argv[++i]);
  else if (a === '--baseline') opt.baseline = argv[++i];
  else if (a === '--site') opt.site = argv[++i];
  else if (a === '--candidate') opt.candidate = argv[++i];
  else if (a === '--save') opt.save = argv[++i];
  else if (a === '--json') opt.json = argv[++i];
  else if (a === '--allow-remove') opt.allowRemove.push(...String(argv[++i]).split(',').map((s) => s.trim()).filter(Boolean));
  else if (a === '--block-classes') opt.blockClasses = true;
  else if (a === '--block-pages') opt.blockPages = true;
  else if (a === '--required-list') opt.requiredList = argv[++i];
  else if (a === '--warn-page') (opt.warnPages ||= []).push(argv[++i]);
  else if (a === '--quiet') opt.quiet = true;
  else if (a === '--max-pages') opt.maxPages = parseInt(argv[++i], 10) || 0;
  else if (a === '-h' || a === '--help') { console.log('node regression-check.mjs --save f.json --ref URL | --baseline f.json --candidate _site [--allow-remove id:x,text:y]'); process.exit(0); }
  else { console.error('وسيط غير معروف: ' + a); process.exit(2); }
}
if (!opt.save && !opt.baseline && !opt.refs.length) { console.error('لازم --save أو --baseline أو --ref'); process.exit(2); }
if (!opt.save && !opt.candidate) { console.error('لازم --candidate'); process.exit(2); }

const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const uniq = (arr) => [...new Set(arr)];

async function fetchNoStore(url) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), TIMEOUT);
  try {
    const bust = (url.includes('?') ? '&' : '?') + 'gate=' + Date.now();
    const res = await fetch(url + bust, {
      headers: {
        'User-Agent': UA,
        'Cache-Control': 'no-cache, no-store, max-age=0',
        Pragma: 'no-cache',
        Accept: 'text/html,application/xhtml+xml',
      },
      cache: 'no-store',
      redirect: 'follow',
      signal: ctrl.signal,
    });
    const body = res.ok ? await res.text() : '';
    return { status: res.status, body, final: res.url };
  } finally { clearTimeout(t); }
}

// استخراج البصمة البنيوية من صفحة
function fingerprint(html, pageUrl) {
  const origin = new URL(pageUrl).origin;
  const ids = uniq([...html.matchAll(/\sid\s*=\s*["']([^"']+)["']/gi)].map((m) => norm(m[1]))).filter(Boolean);
  const ariaLabels = uniq([...html.matchAll(/aria-label\s*=\s*["']([^"']+)["']/gi)].map((m) => norm(m[1]))).filter(Boolean);
  const headings = uniq([...html.matchAll(/<(h1|h2)\b[^>]*>([\s\S]*?)<\/\1>/gi)]
    .map((m) => norm(m[2].replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ')))
    .filter((t) => t.length > 0));
  const title = norm((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '');
  const scriptSrc = uniq([...html.matchAll(/<script\b[^>]*\bsrc\s*=\s*["']([^"']+)["']/gi)].map((m) => {
    try { const u = new URL(m[1], pageUrl); return u.origin === origin ? u.pathname : u.href; } catch { return null; }
  }).filter(Boolean));
  const hrefs = uniq([...html.matchAll(/<a\b[^>]*\bhref\s*=\s*["']([^"']+)["']/gi)].map((m) => {
    const v = m[1].trim();
    if (!v || v.startsWith('#') || /^(mailto:|tel:|javascript:|data:)/i.test(v)) return null;
    try { const u = new URL(v, pageUrl); return u.origin === origin ? u.pathname : u.href; } catch { return null; }
  }).filter(Boolean));
  const classes = uniq([...html.matchAll(/\sclass\s*=\s*["']([^"']+)["']/gi)]
    .flatMap((m) => m[1].split(/\s+/))
    .map(norm).filter((c) => c && c.length > 1));
  return { page: new URL(pageUrl).pathname, ids, aria_labels: ariaLabels, headings, title, scripts: scriptSrc, hrefs, classes };
}

// الصفحة المقابلة في النسخة الجديدة
function candidateFileFor(dir, refPath) {
  const rel = decodeURIComponent(refPath.replace(/^\//, ''));
  const cands = rel === '' || refPath.endsWith('/')
    ? [path.join(dir, rel, 'index.html')]
    : [path.join(dir, rel), path.join(dir, rel, 'index.html'), path.join(dir, rel + '.html')];
  for (const c of cands) { try { if (statSync(c).isFile()) return c; } catch { /* لا */ } }
  return null;
}

const allow = new Set(opt.allowRemove.map((s) => s.toLowerCase()));
const isAllowed = (kind, value) => allow.has(value.toLowerCase()) || allow.has((kind + ':' + value).toLowerCase());

// ---------- وضع الحفظ ----------
if (opt.save) {
  if (!opt.refs.length) { console.error('--save محتاج --ref واحد على الأقل'); process.exit(2); }
  const pages = [];
  for (const url of opt.refs) {
    const r = await fetchNoStore(url);
    if (r.status !== 200 || !r.body) { console.error('المرجع مش راجع 200: ' + url + ' (' + r.status + ')'); process.exit(2); }
    const fp = fingerprint(r.body, url);
    fp.source_url = url;
    fp.fetched_at = new Date().toISOString();
    fp.bytes = Buffer.byteLength(r.body);
    pages.push(fp);
    if (!opt.quiet) console.log('مرجع: ' + fp.page + ' → ids ' + fp.ids.length + ' · h1/h2 ' + fp.headings.length + ' · aria ' + fp.aria_labels.length + ' · لينكات ' + fp.hrefs.length + ' · scripts ' + fp.scripts.length + ' · classes ' + fp.classes.length);
  }
  const doc = { site: opt.save, saved_at: new Date().toISOString(), pages };
  mkdirSync(path.dirname(opt.save), { recursive: true });
  writeFileSync(opt.save, JSON.stringify(doc, null, 1));
  if (!opt.quiet) console.log('اتحفظ: ' + opt.save + ' (' + pages.length + ' صفحة)');
  process.exit(0);
}

// ---------- وضع المقارنة ----------
let refPages = [];
if (opt.baseline) {
  const doc = JSON.parse(readFileSync(opt.baseline, 'utf8'));
  if (doc.required_pages) opt._requiredPages = doc.required_pages;
  if (doc.sites) {
    const name = opt.site || Object.keys(doc.sites)[0];
    if (!doc.sites[name]) { console.error('الموقع مش في ملف المراجع: ' + name + ' (الموجود: ' + Object.keys(doc.sites).join(', ') + ')'); process.exit(2); }
    refPages = doc.sites[name].pages || [];
    console.error('المرجع: ' + name + ' (' + refPages.length + ' صفحة)');
  } else refPages = doc.pages || [];
} else {
  for (const url of opt.refs) {
    const r = await fetchNoStore(url);
    if (r.status !== 200) { console.error('المرجع مش راجع 200: ' + url); process.exit(2); }
    const fp = fingerprint(r.body, url);
    fp.source_url = url;
    refPages.push(fp);
  }
}
if (opt.maxPages) refPages = refPages.slice(0, opt.maxPages);

let requiredPages = opt._requiredPages || [];
if (opt.requiredList) {
  try {
    requiredPages = readFileSync(opt.requiredList, 'utf8').split('\n').map((x) => x.trim()).filter(Boolean);
  } catch (e) {
    console.error('تعذّر قراءة قائمة الصفحات المطلوبة: ' + e.message);
    process.exit(2);
  }
}
const isDir = existsSync(opt.candidate) && statSync(opt.candidate).isDirectory();
const faults = [];
const intentional = [];
const warnings = [];

for (const ref of refPages) {
  const refUrl = ref.source_url || ('https://samisaleh875-ai.github.io' + ref.page);
  let cand = null;
  if (isDir) {
    const f = candidateFileFor(opt.candidate, ref.page);
    if (!f) { faults.push({ rule: 'PAGE_MISSING', page: ref.page, item: ref.page, detail: 'الصفحة نفسها مش موجودة في النسخة الجديدة' }); continue; }
    cand = fingerprint(readFileSync(f, 'utf8'), refUrl);
  } else {
    const r = await fetchNoStore(opt.candidate.replace(/\/$/, '') + ref.page);
    if (r.status !== 200 || !r.body) { faults.push({ rule: 'PAGE_MISSING', page: ref.page, item: ref.page, detail: 'الصفحة بترجع ' + r.status + ' في النسخة الجديدة' }); continue; }
    cand = fingerprint(r.body, refUrl);
  }

  const check = (rule, refList, candList, kind) => {
    const have = new Set(candList.map((x) => String(x).toLowerCase()));
    for (const item of refList) {
      if (have.has(String(item).toLowerCase())) continue;
      if (isAllowed(kind, item)) { intentional.push({ rule, page: ref.page, item }); continue; }
      faults.push({ rule, page: ref.page, item, detail: 'كان موجود في المرجع واختفى' });
    }
  };

  check('ID_MISSING', ref.ids, cand.ids, 'id');
  check('HEADING_MISSING', ref.headings, cand.headings, 'text');
  check('ARIA_MISSING', ref.aria_labels, cand.aria_labels, 'aria');
  check('HREF_MISSING', ref.hrefs, cand.hrefs, 'href');
  check('SCRIPT_MISSING', ref.scripts, cand.scripts, 'script');
  if (ref.title && !cand.title) faults.push({ rule: 'TITLE_MISSING', page: ref.page, item: ref.title, detail: 'title اختفى' });
  else if (ref.title && cand.title && ref.title !== cand.title) warnings.push({ rule: 'TITLE_CHANGED', page: ref.page, item: cand.title, detail: 'كان: ' + ref.title });
  if (opt.blockClasses) check('CLASS_MISSING', ref.classes, cand.classes, 'class');
  else {
    const have = new Set(cand.classes);
    const gone = ref.classes.filter((c) => !have.has(c));
    if (gone.length) warnings.push({ rule: 'CLASS_CHANGED', page: ref.page, item: gone.slice(0, 12).join(' '), detail: 'عدد الكلاسات اللي اختفت: ' + gone.length });
  }
  // عدّ العناصر — انهيار كبير في عدد الـids مؤشر خطر
  if (ref.ids.length >= 20 && cand.ids.length < ref.ids.length * 0.7) {
    warnings.push({ rule: 'ID_COUNT_DROP', page: ref.page, item: cand.ids.length + '/' + ref.ids.length, detail: 'عدد الـids قلّ أكتر من ٣٠٪' });
  }
}

// كل صفحة كانت موجودة لازم تفضل موجودة (ده اللي بيمنع اختفاء صفحات كاملة)
let pagesChecked = 0;
for (const p of requiredPages) {
  pagesChecked++;
  if (isDir) {
    if (!candidateFileFor(opt.candidate, p)) {
      const f = { rule: 'PAGE_GONE', page: p, item: p, detail: 'الصفحة كانت موجودة ومش موجودة في النسخة الجديدة' };
      if (opt.blockPages) faults.push(f); else warnings.push(f);
    }
  } else {
    const r = await fetchNoStore(opt.candidate.replace(/\/$/, '') + p);
    if (r.status !== 200) {
      const f = { rule: 'PAGE_GONE', page: p, item: p, detail: 'الصفحة بترجع ' + r.status + ' في النسخة الجديدة' };
      if (opt.blockPages) faults.push(f); else warnings.push(f);
    }
  }
}

// صفحات المعاينة: أعطالها تحذير مش منع
if (opt.warnPages && opt.warnPages.length) {
  const keep = [];
  for (const f of faults) {
    if (opt.warnPages.some((w) => String(f.page || '').startsWith(w))) warnings.push({ ...f, rule: f.rule + '_WARN' });
    else keep.push(f);
  }
  faults.length = 0;
  faults.push(...keep);
}

const byRule = {};
for (const f of faults) byRule[f.rule] = (byRule[f.rule] || 0) + 1;
const report = {
  checked_at: new Date().toISOString(),
  mode: 'regression',
  candidate: opt.candidate,
  reference: opt.baseline || opt.refs.join(','),
  pages: refPages.length,
  pages_required: pagesChecked,
  faults_total: faults.length,
  intentional_total: intentional.length,
  by_rule: byRule,
  faults,
  intentional,
  warnings,
};
if (opt.json) writeFileSync(opt.json, JSON.stringify(report, null, 2));

if (!opt.quiet) {
  console.log('مقارنة انحدار: ' + refPages.length + ' صفحة مرجعية → النسخة الجديدة');
  console.log('عناصر اختفت: ' + faults.length + (intentional.length ? ' · إزالة مقصودة: ' + intentional.length : ''));
  if (faults.length) {
    console.log('التوزيع: ' + Object.entries(byRule).map(([k, v]) => k + '=' + v).join(' · '));
    for (const f of faults.slice(0, 25)) console.log(' - [' + f.rule + '] ' + f.page + ' → ' + f.item);
  }
  for (const i of intentional.slice(0, 10)) console.log(' - (مقصود) [' + i.rule + '] ' + i.page + ' → ' + i.item);
}
process.exit(faults.length ? 1 : 0);
