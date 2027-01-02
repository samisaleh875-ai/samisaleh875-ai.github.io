#!/usr/bin/env node
/* ==========================================================================
   apply-tajweed.mjs — تلوين التجويد على كل آية نصّية في الموقع (وقت البناء)
   --------------------------------------------------------------------------
   • المصدر: data/tajweed-colors.json (بيتبني بـ tools/build-tajweed-colors.mjs)
   • الألوان: ghunna #16a34a (أخضر) · madd #b45309 (عنبري) — زي دراسة الواجهة
   • ما يلمسش النص: بيغلّف الكلمة في <span> بس. بوابة نص المصحف بتشيل الوسوم
     وتقارن حرفًا بحرف، فالتغليف ما يغيّرش حرفًا واحدًا.
   • آمن للتشغيل المتكرر: أي آية فيها tj-g/tj-m بتتخطى.

   الاستخدام:
     node tools/apply-tajweed.mjs --site _site
     node tools/apply-tajweed.mjs --site _site --dirs quran,surah --report tajweed-report.json
   ========================================================================== */
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf('--' + name); return i > -1 ? args[i + 1] : def; };

const SITE = opt('site', join(ROOT, '_site'));
const DATA = opt('data', join(ROOT, 'data/tajweed-colors.json'));
const DIRS = opt('dirs', 'quran,surah').split(',').map(s => s.trim()).filter(Boolean);
const REPORT = opt('report', null);
const CSS_HREF = '/assets/css/tajweed-color.css?v=1';

if (!existsSync(SITE)) { console.error('مفيش مجلد موقع: ' + SITE); process.exit(2); }
if (!existsSync(DATA)) { console.error('مفيش بيانات ألوان: ' + DATA); process.exit(2); }
const COLORS = JSON.parse(readFileSync(DATA, 'utf8'));

const stats = { files: 0, filesChanged: 0, verses: 0, versesColored: 0, wordsColored: 0, skippedNoData: 0, skippedWordCount: 0, skippedAlready: 0 };

function walk(dir, out = []) {
  let entries;
  try { entries = readdirSync(dir, { withFileTypes: true }); } catch { return out; }
  for (const e of entries) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (e.isFile() && e.name.endsWith('.html')) out.push(p);
  }
  return out;
}

const VERSE = /<p class="a"([^>]*?)id="a(\d+)"([^>]*)>([\s\S]*?)<\/p>/g;

for (const d of DIRS) {
  const dir = join(SITE, d);
  if (!existsSync(dir)) continue;
  for (const file of walk(dir)) {
    const surah = parseInt(file.split('/').pop(), 10);
    if (!surah) continue;
    stats.files++;
    let html = readFileSync(file, 'utf8');
    let changed = false;
    html = html.replace(VERSE, (whole, pre, ayahNum, post, inner) => {
      stats.verses++;
      const code = COLORS[`${surah}:${ayahNum}`];
      if (!code) { stats.skippedNoData++; return whole; }
      if (inner.indexOf('tj-g') > -1 || inner.indexOf('tj-m') > -1) { stats.skippedAlready++; return whole; }
      // افصل رقم الآية في الآخر <b>..</b>
      const m = /^([\s\S]*?)(\s*<b>[\s\S]*?<\/b>\s*)$/.exec(inner);
      const body = m ? m[1] : inner;
      const tail = m ? m[2] : '';
      const words = body.split(/(\s+)/).filter(s => s !== '');
      const plain = words.filter(s => !/^\s+$/.test(s));
      if (plain.length !== code.length) { stats.skippedWordCount++; return whole; }
      let k = 0, colored = 0;
      const rebuilt = words.map(seg => {
        if (/^\s+$/.test(seg)) return seg;
        const c = code[k++];
        if (c === 'g') { colored++; return `<span class="tj-g">${seg}</span>`; }
        if (c === 'm') { colored++; return `<span class="tj-m">${seg}</span>`; }
        return seg;
      }).join('');
      if (!colored) return whole;
      stats.versesColored++;
      stats.wordsColored += colored;
      changed = true;
      return `<p class="a"${pre}id="a${ayahNum}"${post}>${rebuilt}${tail}</p>`;
    });
    if (changed) {
      if (html.indexOf('tajweed-color.css') === -1 && html.indexOf('</head>') > -1) {
        html = html.replace('</head>', `<link rel="stylesheet" href="${CSS_HREF}"></head>`);
      }
      writeFileSync(file, html);
      stats.filesChanged++;
    }
  }
}

if (REPORT) writeFileSync(REPORT, JSON.stringify(stats, null, 1));
console.log('تلوين التجويد: صفحات ' + stats.files + ' · متغيّرة ' + stats.filesChanged + ' · آيات ملوّنة ' + stats.versesColored + ' · كلمات ' + stats.wordsColored +
  ' · بلا بيانات ' + stats.skippedNoData + ' · عدد كلمات مختلف ' + stats.skippedWordCount);
if (stats.versesColored === 0) { console.error('::error::التلوين ملونش ولا آية — البيانات مش متطابقة'); process.exit(1); }
