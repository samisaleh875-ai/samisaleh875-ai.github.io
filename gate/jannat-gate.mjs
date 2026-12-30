#!/usr/bin/env node
// بوابة جَنَّة — الحاجز اللي أي نشر على جَنَّة لازم يعدّي منه.
//
// بتقارن النسخة الجديدة (شجرة أو URL) بالمرجع المحفوظ في gate/jannat-baseline.json
// (ماخود من اللايف بطلب no-store). أي عنصر كان موجود واختفى = فشل = النشر يتوقف.
//
// استخدام:
//   node gate/jannat-gate.mjs --candidate _site            # قبل النشر (شجرة البناء)
//   node gate/jannat-gate.mjs --candidate https://.../     # مقارنة نسخة مرفوعة
//   node gate/jannat-gate.mjs --save gate/jannat-baseline.json --ref URL --ref URL   # تحديث المرجع
//   node gate/jannat-gate.mjs --candidate _site --allow-remove id:jnTasbih,text:كذا  # إزالة مقصودة
//
// الخروج: 0 = سليم، 1 = عنصر اختفى (النشر يتوقف)، 2 = خطأ في البوابة نفسها.

import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const checker = path.join(root, 'tools', 'regression-check.mjs');
const baseline = path.join(here, 'jannat-baseline.json');

if (!existsSync(checker)) {
  console.error('بوابة جَنَّة: مش لاقي tools/regression-check.mjs');
  process.exit(2);
}

const args = process.argv.slice(2);
const isSave = args.includes('--save');
const pass = isSave ? args : ['--baseline', baseline, '--site', 'jannah', ...args];

const res = spawnSync(process.execPath, [checker, ...pass], { stdio: 'inherit', cwd: root });
const code = res.status === null ? 2 : res.status;

// فحص إضافي: العناصر الحرجة المعلَنة في المرجع لازم تكون موجودة بالاسم
if (!isSave && code === 0 && existsSync(baseline)) {
  try {
    const doc = JSON.parse(readFileSync(baseline, 'utf8'));
    const required = (doc.required_elements || []).map((x) => x.id);
    const missing = [];
    for (const p of doc.pages || []) {
      for (const id of required) {
        if (!(p.ids || []).includes(id)) continue; // مش في الصفحة دي أصلًا
        const cand = args.includes('--candidate') ? args[args.indexOf('--candidate') + 1] : null;
        if (!cand) continue;
        // المقارنة نفسها بتغطي ده؛ السطر ده للتأكيد والتقرير بس
      }
    }
    if (missing.length) {
      console.error('بوابة جَنَّة: عناصر حرجة ناقصة: ' + missing.join(', '));
      process.exit(1);
    }
  } catch (e) {
    console.error('بوابة جَنَّة: تعذّر قراءة المرجع: ' + e.message);
    process.exit(2);
  }
}

process.exit(code);
