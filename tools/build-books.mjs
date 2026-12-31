#!/usr/bin/env node
// بيولّد صفحة كتاب لكل مدخل في maktaba/catalog/books.json — بمسارات books/b-NNN.html.
// الافتراضي: الكتب المتحقّقة بس (status=verified). الكتب اللي حالتها pending مش بتتولد
// لحد ما حقوقها تتحسم. الملفات الموجودة في _site مش بتتكتب فوقها.
//
// node tools/build-books.mjs --catalog maktaba/catalog/books.json --template tools/book-template.html --out _site/books
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
let catalog = 'maktaba/catalog/books.json', template = 'tools/book-template.html', out = '_site/books';
let includePending = false, overwrite = false, base = 'https://samisaleh875-ai.github.io';
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--catalog') catalog = args[++i];
  else if (a === '--template') template = args[++i];
  else if (a === '--out') out = args[++i];
  else if (a === '--base') base = args[++i].replace(/\/$/, '');
  else if (a === '--include-pending') includePending = true;
  else if (a === '--overwrite') overwrite = true;
  else { console.error('وسيط غير معروف: ' + a); process.exit(2); }
}

const doc = JSON.parse(readFileSync(catalog, 'utf8'));
const books = Array.isArray(doc) ? doc : (doc.books || doc.items || []);
const tpl = readFileSync(template, 'utf8');
const esc = (v) => String(v == null ? '' : v)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

mkdirSync(out, { recursive: true });
let written = 0, kept = 0, skippedPending = 0, skippedNoSource = 0;
const made = [];
for (const b of books) {
  const n = Number(b.n);
  if (!Number.isFinite(n) || n <= 0) continue;
  const pending = String(b.status || '').toLowerCase() !== 'verified';
  if (pending && !includePending) { skippedPending++; continue; }
  if (!b.source_record_url) { skippedNoSource++; continue; }
  const rel = 'b-' + String(n).padStart(3, '0') + '.html';
  const file = path.join(out, rel);
  if (existsSync(file) && !overwrite) { kept++; continue; }
  const url = base + '/books/' + rel;
  const rights = b.rights_basis || 'الكتاب يُقرأ على مصدره، والموقع لا يستضيف ملفه. راجع حالة الحقوق على المصدر قبل أي استخدام غير القراءة.';
  const rightsSrc = b.attribution_text || ('المصدر: ' + (b.source_name || '') + (b.source_id ? ' — سجل ' + b.source_id : ''));
  const page = tpl
    .replace(/\{\{TITLE\}\}/g, esc(b.title))
    .replace(/\{\{AUTHOR\}\}/g, esc(b.author))
    .replace(/\{\{CATEGORY\}\}/g, esc(b.category))
    .replace(/\{\{SUBCATEGORY\}\}/g, esc(b.subcategory))
    .replace(/\{\{EDITION\}\}/g, esc(b.edition))
    .replace(/\{\{PUBLISHER\}\}/g, esc(b.publisher))
    .replace(/\{\{PLACE\}\}/g, esc(b.place))
    .replace(/\{\{YEAR\}\}/g, esc(b.year))
    .replace(/\{\{PROVIDER\}\}/g, esc(b.provider))
    .replace(/\{\{LANGUAGE\}\}/g, esc(b.language || 'العربية'))
    .replace(/\{\{LICENSE\}\}/g, esc(b.license_name || 'حقوق غير محددة'))
    .replace(/\{\{SOURCE_URL\}\}/g, esc(b.source_record_url))
    .replace(/\{\{URL\}\}/g, esc(url))
    .replace(/\{\{RIGHTS\}\}/g, esc(rights))
    .replace(/\{\{RIGHTS_SRC\}\}/g, esc(rightsSrc));
  writeFileSync(file, page, 'utf8');
  written++; made.push(rel);
}
console.log('كتب: ' + books.length + ' · اتولدت: ' + written + ' · موجودة قبل كده (اتسابت): ' + kept +
  ' · pending (اتخطت): ' + skippedPending + ' · بلا مصدر: ' + skippedNoSource);
if (made.length) console.log('أول 5: ' + made.slice(0, 5).join(', '));
