#!/usr/bin/env node
// بوابة جَنَّة — الحاجز اللي أي نشر على جَنَّة لازم يعدّي منه.
//
// بتقارن النسخة الجديدة (شجرة أو URL) بالمرجع المحفوظ في gate/jannat-baseline.json
// (ماخود من اللايف بطلب no-store). أي عنصر كان موجود واختفى = فشل = النشر يتوقف.
// وبتضيف فوقه العناصر الحرجة والإزالات المصرّح بها من gate/jannat-critical.json.
//
// استخدام:
//   node gate/jannat-gate.mjs --candidate _site
//   node gate/jannat-gate.mjs --candidate _site --required-list /tmp/required-pages.txt --block-pages
//   node gate/jannat-gate.mjs --candidate https://example/preview/
//
// الخروج: 0 = سليم، 1 = عنصر اختفى (النشر يتوقف)، 2 = خطأ في البوابة نفسها.

import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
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

// ١) نبني مرجع تشغيل مؤقت = المرجع المحفوظ + العناصر الحرجة + الإزالات المصرّح بها
let runBaseline = baseline;
const allow = [];
try {
  const crit = JSON.parse(readFileSync(criticalFile, 'utf8'));
  const doc = JSON.parse(readFileSync(baseline, 'utf8'));
  const page0 = (doc.pages || [])[0];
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

// ٢) نمرّر كل حاجة للمحرّك المشترك
const isSave = args.includes('--save');
const pass = isSave
  ? args
  : ['--baseline', runBaseline, '--site', 'jannah', ...args, ...(allow.length ? ['--allow-remove', allow.join(',')] : [])];

const res = spawnSync(process.execPath, [checker, ...pass], { stdio: 'inherit', cwd: root });
process.exit(res.status === null ? 2 : res.status);
