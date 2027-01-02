#!/usr/bin/env node
/* ==========================================================================
   patch-shuyukh-css.mjs — ترقيع CSS موسوعة الشيوخ وقت البناء
   --------------------------------------------------------------------------
   صفحات السلاسل (٢٩١٦ صفحة) بتتولّد من مستودع تاني (samisaleh875-ai/shuyukh)،
   وزر «شاهد السلسلة على يوتيوب» فيه نص أبيض على --teal، وفي الوضع الغامق
   --teal بقى أزرق فاتح (#50c4ff) فالنص الأبيض عليه ١.٩٧:١.
   الترقيعة هنا — في البناء — عشان تفضل مع كل نشر من غير ما نلمس المستودع التاني.

   الاستخدام: node tools/patch-shuyukh-css.mjs --site _site
   ========================================================================== */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const i = args.indexOf('--site');
const SITE = i > -1 ? args[i + 1] : join(ROOT, '_site');

const MARK = '/* jn-patch:btn-primary-dark */';
const RULE = `\n${MARK}\nhtml[data-theme="dark"] .btn.primary{color:#0b1220 !important}\n`;

let patched = 0, skipped = 0;
for (const rel of ['shuyukh/site.css', 'shuyukh/prototype.css']) {
  const file = join(SITE, rel);
  if (!existsSync(file)) { skipped++; continue; }
  let css = readFileSync(file, 'utf8');
  if (css.indexOf(MARK) > -1) { skipped++; continue; }
  css += RULE;
  writeFileSync(file, css);
  patched++;
}
console.log(`ترقيعة الشيوخ: ${patched} ملف اتظبط · ${skipped} متخطّى`);
