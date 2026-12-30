#!/usr/bin/env node
// بوابة جَنَّة — الحاجز اللي أي نشر على جَنَّة لازم يعدّي منه.
//
// بتعمل تلات فحوص:
//   ١) انحدار بنيوي: أي id/href/aria/h2/script كان موجود واختفى = فشل (الجذر).
//      و/  بيفضل مانع، /preview/ تحذير بس (منطقة تجربة).
//   ٢) وجود الصفحات: أي صفحة كانت في شجرة الكوميت السابق واختفى ملفها = فشل.
//   ٣) الخريطة: كل <loc> في sitemap.xml لازم يقابل ملف في مخرجات البناء = فشل.
//
// المرجع: gate/jannat-baseline.json (من اللايف بطلب no-store)
// العناصر الحرجة والإزالات المصرّح بها: gate/jannat-critical.json
//
// استخدام:
//   node gate/jannat-gate.mjs --candidate _site
//   node gate/jannat-gate.mjs --candidate _site --required-list /tmp/required-pages.txt --block-pages
//
// الخروج: 0 = سليم، 1 = عطل (النشر يتوقف)، 2 = خطأ في البوابة نفسها.

import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const checker = path.join(root, 'tools', 'regression-check.mjs');
const baseline = path.join(here, 'jannat-baseline.json');
const criticalFile = path.join(here, 'jannat-critical.json');

if (!existsSync(checker) || !existsSync(baseline)) {
  console.error('بوابة جَنَّة: مش لاقي tools/regression-check.mjs أو gate/jannat-baseline.json');
  process.exit(2);
}

const args = process.argv.slice(2);
const candIdx = args.indexOf('--candidate');
const candidate = candIdx >= 0 ? args[candIdx + 1] : null;
const isDir = candidate && existsSync(candidate) && statSync(candidate).isDirectory();

let failed = false;

// ---------- ١) الانحدار البنيوي ----------
let runBaseline = baseline;
const allow = [];
try {
  const crit = JSON.parse(readFileSync(criticalFile, 'utf8'));
  const doc = JSON.parse(readFileSync(baseline, 'utf8'));
  const page0 = (doc.pages || []).find((p) => p.page === '/') || (doc.pages || [])[0];
  if (page0) {
    page0.ids = [...new Set([...(page0.ids || []), ...(crit.required_ids || [])])];
    page0.scripts = [...new Set([...(page0.scripts || []), ...(crit.required_scripts || [])])];
    page0.hrefs = [...new Set([...(page0.hrefs || []), ...(crit.required_hrefs || [])])];
  }
  for (const r of crit.allowed_removals || []) if (r && r.item) allow.push(r.item);
  const tmp = path.join(os.tmpdir(), 'jannat-baseline-run.json');
  writeFileSync(tmp, JSON.stringify(doc));
  runBaseline = tmp;
  console.error('عناصر حرجة: ids=' + (crit.required_ids || []).length + ' · scripts=' + (crit.required_scripts || []).length + ' · hrefs=' + (crit.required_hrefs || []).length + ' · إزالات مصرّح بها=' + allow.length);
} catch (e) {
  console.error('بوابة جَنَّة: تعذّر قراءة jannat-critical.json: ' + e.message);
  process.exit(2);
}

if (!args.includes('--save')) {
  const pass = ['--baseline', runBaseline, '--site', 'jannah', ...args,
    '--warn-page', '/preview/',
    ...(allow.length ? ['--allow-remove', allow.join(',')] : [])];
  const res = spawnSync(process.execPath, [checker, ...pass], { stdio: 'inherit', cwd: root });
  if (res.status !== 0) failed = true;
  if (res.status === 2) process.exit(2);
} else {
  const res = spawnSync(process.execPath, [checker, ...args], { stdio: 'inherit', cwd: root });
  process.exit(res.status === null ? 2 : res.status);
}

// ---------- ٣) الخريطة: كل <loc> لازم يقابل ملف في المخرجات ----------
if (isDir) {
  const smCandidates = [path.join(candidate, 'sitemap.xml'), path.join(root, 'sitemap.xml')];
  const smPath = smCandidates.find((p) => existsSync(p));
  if (!smPath) {
    console.error('::warning::بوابة جَنَّة: مفيش sitemap.xml — فحص الخريطة اتخطّى.');
  } else {
    const xml = readFileSync(smPath, 'utf8');
    const locs = [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)].map((m) => m[1]);
    let missing = [];
    for (const u of locs) {
      let p;
      try { p = new URL(u).pathname; } catch { continue; }
      const rel = decodeURIComponent(p.replace(/^\//, ''));
      const cands = (p.endsWith('/') || rel === '')
        ? [path.join(candidate, rel, 'index.html')]
        : [path.join(candidate, rel), path.join(candidate, rel, 'index.html'), path.join(candidate, rel + '.html')];
      const ok = cands.some((c) => { try { return statSync(c).isFile(); } catch { return false; } });
      if (!ok) missing.push(p);
    }
    const pct = locs.length ? Math.round((missing.length / locs.length) * 100) : 0;
    console.error('فحص الخريطة: ' + locs.length + ' لينك · مش موجود في المخرجات: ' + missing.length + ' (' + pct + '%)');
    const enforce = process.env.SITEMAP_ENFORCE !== '0';
    if (missing.length && !enforce) {
      console.error('::warning::بوابة جَنَّة: ' + missing.length + ' لينك في sitemap.xml ملهمش ملف — تحذير بس (SITEMAP_ENFORCE=0).');
    } else if (missing.length) {
      console.error('::error::بوابة جَنَّة: ' + missing.length + ' لينك في sitemap.xml ملهمش ملف في مخرجات البناء — النشر اتوقف.');
      for (const m of missing.slice(0, 20)) console.error('  - ' + m);
      if (missing.length > 20) console.error('  … و' + (missing.length - 20) + ' كمان');
      failed = true;
    } else {
      console.error('فحص الخريطة: كل لينك له ملف. ✓');
    }
  }
}

process.exit(failed ? 1 : 0);
