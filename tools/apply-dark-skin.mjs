#!/usr/bin/env node
/* ==========================================================================
   apply-dark-skin.mjs — يحقن طبقة الوضع الغامق في كل صفحة وقت البناء
   --------------------------------------------------------------------------
   بيربط /assets/css/jn-dark-skin.css آخر حاجة في <head> عشان يغلب أي قاعدة
   ألوان قبلها. آمن للتشغيل المتكرر (بيتخطى الصفحة لو الرابط موجود).

   الاستخدام: node tools/apply-dark-skin.mjs --site _site
   ========================================================================== */
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const i = args.indexOf('--site');
const SITE = i > -1 ? args[i + 1] : join(ROOT, '_site');
const HREF = '/assets/css/jn-dark-skin.css?v=1';

if (!existsSync(SITE)) { console.error('مفيش مجلد موقع: ' + SITE); process.exit(2); }

let files = 0, changed = 0, noHead = 0;
function walk(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) {
      if (['node_modules', '.git', 'pagefind', 'preview'].includes(e.name)) continue;
      walk(p);
    } else if (e.isFile() && e.name.endsWith('.html')) {
      files++;
      let html = readFileSync(p, 'utf8');
      if (html.indexOf('jn-dark-skin.css') > -1) continue;
      if (html.indexOf('</head>') === -1) { noHead++; continue; }
      html = html.replace('</head>', `<link rel="stylesheet" href="${HREF}"></head>`);
      writeFileSync(p, html);
      changed++;
    }
  }
}
walk(SITE);
console.log(`طبقة الوضع الغامق: ${changed} صفحة من ${files} اتظبطت · ${noHead} صفحة بلا head`);
