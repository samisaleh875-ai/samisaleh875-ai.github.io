#!/usr/bin/env node
// مولّد sitemap.xml لجَنَّة — من مخرجات البناء نفسها، مش من قايمة مكتوبة بإيد.
// القاعدة الحاكمة: X.html → /X.html (بنفس الامتداد)، و X/index.html → /X/.
// أي مسار ملوش ملف في _site = خروج بـ1 ومفيش خريطة تتكتب.
//
// node tools/gen-sitemap.mjs --site _site [--out _site/sitemap.xml] [--allow sitemap-allow-missing.txt]

import { readdirSync, statSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';

const args = process.argv.slice(2);
let site = '_site', out = null, allowFile = 'sitemap-allow-missing.txt', base = 'https://samisaleh875-ai.github.io';
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--site') site = args[++i];
  else if (args[i] === '--out') out = args[++i];
  else if (args[i] === '--allow') allowFile = args[++i];
  else if (args[i] === '--base') base = args[++i].replace(/\/$/, '');
  else { console.error('وسيط غير معروف: ' + args[i]); process.exit(2); }
}
if (!out) out = path.join(site, 'sitemap.xml');

const SKIP_DIRS = new Set(['preview', 'system', 'stats', 'node_modules', '.git', '.github', '_shuyukh_src', 'patches']);
const isPreviewDir = (name) => /preview/i.test(name);          // preview · preview83 · qibla-preview …
const isJunkName = (name) =>
  /^(404|offline)\.html$/i.test(name) ||
  /^google[0-9a-f]+\.html$/i.test(name) ||
  /\(\d+\)/.test(name);

function walk(dir, rel = '') {
  const found = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const relPath = rel ? rel + '/' + entry.name : entry.name;
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name) || isPreviewDir(entry.name)) continue;
      found.push(...walk(path.join(dir, entry.name), relPath));
    } else if (entry.isFile()) {
      if (!entry.name.endsWith('.html')) continue;
      if (isJunkName(entry.name)) continue;
      found.push(relPath);
    }
  }
  return found;
}

const htmlFiles = walk(site);
const urls = new Set();
for (const rel of htmlFiles) {
  const parts = rel.split('/');
  if (parts.some((p) => SKIP_DIRS.has(p) || isPreviewDir(p))) continue;
  let u;
  if (parts[parts.length - 1] === 'index.html') {
    const dir = '/' + parts.slice(0, -1).join('/');
    u = dir === '/' ? '/' : dir + '/';
  } else {
    u = '/' + rel;                       // .html يفضل .html
  }
  urls.add(u);
}
let list = [...urls].sort();

const allow = new Set();
if (existsSync(allowFile)) {
  for (const line of readFileSync(allowFile, 'utf8').split('\n')) {
    const v = line.trim();
    if (v && !v.startsWith('#')) allow.add(v);
  }
}

// كل مسار لازم يكون ملفه موجود — وإلا مفيش خريطة
const missing = [];
for (const p of list) {
  if (allow.has(p)) continue;
  const rel = decodeURIComponent(p.replace(/^\//, ''));
  const cands = p.endsWith('/') || rel === ''
    ? [path.join(site, rel, 'index.html')]
    : [path.join(site, rel)];
  const ok = cands.some((c) => { try { return statSync(c).isFile(); } catch { return false; } });
  if (!ok) missing.push(p);
}
if (missing.length) {
  console.error('::error::مولّد السايت ماب: ' + missing.length + ' مسار ملوش ملف في مخرجات البناء — مفيش خريطة اتكتبت.');
  for (const m of missing.slice(0, 20)) console.error(' - ' + m);
  if (missing.length > 20) console.error(' … و' + (missing.length - 20) + ' كمان');
  process.exit(1);
}

const buildDate = new Date().toISOString().slice(0, 10);
const lastmodCache = new Map();
function lastmod(p) {
  if (lastmodCache.has(p)) return lastmodCache.get(p);
  const rel = decodeURIComponent(p.replace(/^\//, ''));
  const file = p.endsWith('/') || rel === '' ? path.join(rel, 'index.html') : rel;
  let d = '';
  try {
    const r = spawnSync('git', ['log', '-1', '--format=%cs', '--', file], { encoding: 'utf8' });
    if (r.status === 0) d = (r.stdout || '').trim();
  } catch { /* لا */ }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) d = buildDate;
  lastmodCache.set(p, d);
  return d;
}

if (list.length > 50000) {
  console.error('::error::عدد اللينكات ' + list.length + ' أكبر من حد جوجل (50,000) — لازم تقسيم لخرايط فرعية.');
  process.exit(1);
}

// كل مسار بيتعمل له percent-encoding: الحروف العربية بتتحول %D9%85… — الرابط الخام بيرجع ٤٠٠.
const encSeg = (seg) => {
  try { return encodeURIComponent(decodeURIComponent(seg)); }
  catch { return encodeURIComponent(seg); }
};
const encPath = (p) => p.split('/').map(encSeg).join('/');

const lines = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'];
for (const u of list) {
  lines.push('  <url><loc>' + base + encPath(u).replace(/&/g, '&amp;') + '</loc><lastmod>' + lastmod(u) + '</lastmod></url>');
}
lines.push('</urlset>');
const xml = lines.join('\n') + '\n';
writeFileSync(out, xml, 'utf8');
console.log('مولّد السايت ماب: ' + list.length + ' لينك · ملفات HTML: ' + htmlFiles.length + ' · الحجم: ' + Buffer.byteLength(xml) + ' بايت · مكتوب في ' + out);
