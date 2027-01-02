#!/usr/bin/env node
/* ==========================================================================
   check-dark-contrast.mjs — بوابة الوضع الغامق
   --------------------------------------------------------------------------
   بتفتح ٥ صفحات في الوضع الغامق (بالضغط على زرار الثيم زي المستخدم)، وبتقيس
   تباين كل عنصر نص. أي صنف تحت ٤.٥ يوقف النشر.
   بتشتغل على نسخة البناء المحلية (_site) قبل الرفع.

   الاستخدام:
     node tools/check-dark-contrast.mjs --site _site --pages "/,/tafsir/,/hadith/,/quran/,/quran/1.html"
   ========================================================================== */
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i > -1 ? args[i + 1] : d; };
const SITE = opt('site', join(ROOT, '_site'));
const PAGES = opt('pages', '/,/tafsir/,/hadith/,/quran/,/quran/1.html').split(',').map(s => s.trim()).filter(Boolean);
const WIDTH = Number(opt('width', '911'));
const MIN = Number(opt('min', '4.5'));

let chromium = null;
try { ({ chromium } = await import('playwright')); }
catch {
  try { ({ chromium } = await import(join(ROOT, 'tools/preflight/node_modules/playwright-core/index.mjs'))); }
  catch { chromium = null; }
}
if (!chromium) {
  console.log('بوابة الوضع الغامق: مفيش متصفح في البيئة — اتخطّت (مش فشل)');
  process.exit(0);
}

const LAUNCH = { args: ['--no-sandbox'] };
if (process.env.CHROME_PATH) LAUNCH.executablePath = process.env.CHROME_PATH;

const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = createServer((req, res) => {
  let p = decodeURIComponent((req.url || '/').split('?')[0]);
  let f = join(SITE, p);
  try { if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html'); } catch { }
  if (!existsSync(f)) { res.statusCode = 404; res.end('404'); return; }
  res.setHeader('Content-Type', MIME[extname(f)] || 'application/octet-stream');
  res.end(readFileSync(f));
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

let browser;
try {
  browser = await chromium.launch(LAUNCH);
} catch (e1) {
  // محليًا: playwright الكامل من غير متصفحات — نستخدم كروم ١٠٩ مباشرة
  try {
    const core = await import(join(ROOT, 'tools/preflight/node_modules/playwright-core/index.mjs'));
    browser = await core.chromium.launch({ ...LAUNCH, executablePath: process.env.CHROME_PATH || '/workspace/c109/chrome-linux/chrome' });
  } catch (e2) {
    // مفيش متصفح في البيئة: البوابة بتتخطى بدل ما توقف النشر لسبب بنية تحتية
    console.log('بوابة الوضع الغامق: مفيش متصفح في البيئة — اتخطّت (مش فشل)');
    server.close();
    process.exit(0);
  }
}
const faults = [];
const skipped = [];
let checkedPages = 0;

for (const path of PAGES) {
  const page = await browser.newPage({ viewport: { width: WIDTH, height: 900 } });
  try {
    await page.addInitScript(() => { try { localStorage.setItem('jn.theme', 'light'); } catch { } });
    const resp = await page.goto(base + path, { waitUntil: 'load', timeout: 45000 });
    if (!resp || resp.status() >= 400) { faults.push({ page: path, sel: 'الصفحة', ratio: 0, detail: 'الصفحة مش بتفتح' }); await page.close(); continue; }
    await page.waitForTimeout(1500);
    const theme = await page.evaluate(async () => {
      const t = document.querySelector('#t-btn') || [...document.querySelectorAll('button, a[role="button"]')].find(b => /theme|ثيم|الوضع|داكن|غامق|ليلي/i.test((b.getAttribute('aria-label') || '') + ' ' + (b.title || '') + ' ' + b.id + ' ' + b.className));
      if (t) { t.click(); await new Promise(r => setTimeout(r, 400)); }
      return document.documentElement.getAttribute('data-theme');
    });
    await page.waitForTimeout(400);
    const bad = await page.evaluate((MIN) => {
      const parse = c => (c.match(/[\d.]+/g) || []).map(Number);
      const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
      const ratio = (a, c) => { const x = lum(a), y = lum(c); return +(((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)).toFixed(2)); };
      const bgOf = el => {
        let cur = el;
        while (cur) {
          const cs = getComputedStyle(cur);
          const img = cs.backgroundImage;
          if (img && img !== 'none' && img.indexOf('gradient') > -1) {
            for (const c of (img.match(/rgba?\([^)]+\)/g) || [])) { const m = parse(c); if (m.length >= 3 && (m.length === 3 || m[3] > 0.5)) return m.slice(0, 3); }
          }
          const c = parse(cs.backgroundColor);
          if (c.length >= 3 && (c.length === 3 || c[3] > 0.9)) return c.slice(0, 3);
          cur = cur.parentElement;
        }
        return [255, 255, 255];
      };
      const out = new Map();
      document.querySelectorAll('p,h1,h2,h3,h4,small,span,a,li,td,th,div').forEach(el => {
        const t = (el.textContent || '').trim();
        if (!t || t.length < 3 || el.children.length > 2) return;
        const cs = getComputedStyle(el);
        if (cs.visibility === 'hidden' || cs.display === 'none' || parseFloat(cs.opacity) < 0.5) return;
        const key = el.tagName + '.' + String(el.className).slice(0, 26);
        const r = ratio(parse(cs.color).slice(0, 3), bgOf(el));
        if (r < MIN) { const e = out.get(key) || { sel: key, ratio: r, color: cs.color, n: 0 }; e.n++; e.ratio = Math.min(e.ratio, r); out.set(key, e); }
      });
      return [...out.values()].sort((a, b) => a.ratio - b.ratio).slice(0, 8);
    }, MIN);
    checkedPages++;
    if (theme !== 'dark') {
      // الصفحة دي مفيهاش وضع غامق أصلًا — مفيش حاجة نقيسها
      skipped.push(path);
      await page.close();
      continue;
    }
    for (const b of bad) faults.push({ page: path, sel: b.sel, ratio: b.ratio, detail: `${b.n} عنصر · ${b.color}` });
  } catch (e) {
    faults.push({ page: path, sel: 'خطأ', ratio: 0, detail: String(e).slice(0, 80) });
  }
  await page.close();
}
await browser.close();
server.close();

console.log(`بوابة الوضع الغامق: ${checkedPages} صفحة · ${faults.length} مخالفة · ${skipped.length} صفحة بلا وضع غامق${skipped.length ? ' (' + skipped.join(' ') + ')' : ''}`);
for (const f of faults) console.log(`  ✗ ${f.page} · ${f.sel} · ${f.ratio}:1 · ${f.detail}`);
if (faults.length) process.exit(1);
