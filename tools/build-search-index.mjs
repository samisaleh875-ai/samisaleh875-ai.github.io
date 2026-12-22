#!/usr/bin/env node
/* build-search-index.mjs — يبني فهرس البحث الموحّد لجَنَّة من ملفات المحتوى نفسها.
 *
 * الاستخدام (من جذر المستودع):
 *   node tools/build-search-index.mjs
 *
 * المخرجات:
 *   search-index.json   ← الفهرس الأساسي (كل الأقسام ما عدا الحديث)
 *   search-hadith.json  ← الأحاديث وحدها (أكبر قسم، بيتحمّل في نفس وقت الصفحة)
 *
 * ليه ملفين؟ لأن الحديث لوحده أكبر من كل الموقع. الملفين بيتطلبوا مرة واحدة
 * وقت فتح الصفحة (بالتوازي)، وبعد كده البحث كله في الذاكرة — مفيش أي طلب
 * للمحتوى مع كل حرف، ومفيش أي طلب خارج الموقع.
 *
 * الفهرس مبني من ملفات المحتوى الحقيقية (صفحات HTML وملفات JSON)، مش قايمة مكتوبة بالإيد:
 *   - الحديث: كل صفحة تحت /hadith/ — الأحاديث نفسها من <div class="a">
 *   - التفسير: tafsir/s/*.json آية بآية
 *   - القرآن: quran/*.html (اسم السورة وعدد آياتها)
 *   - الأذكار: adhkar/*.html عناصر .zk
 *   - الأدعية: ad3iya/*.html عناصر .du_i
 *   - الأسماء الحسنى: asma/index.html عناصر .nm
 *   - أسباب النزول: asbab/*.html عناصر .a
 *   - أسئلة وأجوبة: qaall/index.html أقسام #qN
 *   - فتاوى: fatawa/index.html عناصر article.ft
 *   - العلماء: ulama/index.html كروت .u
 *   - المكتبة: maktaba/index.html كروت الكتب
 *   - معجم غريب القرآن: m3jam/roots.json
 *   - أعلام وأماكن: alam/data.json
 *   - باقي صفحات الموقع: العنوان + الوصف + عناوين الأقسام ونصوصها
 *
 * السكربت بيفشل بصوت عالي لو مصدر متوقع مالوش نتايج، عشان ما يطلعش فهرس ناقص في صمت.
 */

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = process.cwd();
const OUT_CORE = 'search-index.json';
const OUT_HADITH = 'search-hadith.json';
const OUT_QURAN = 'search-quran.json';

const CAP = {
  page: 240,
  section: 200,
  surah: 200,
  ayah: 95,
  hadith: 220,
  dhikr: 300,
  dua: 300,
  asma: 220,
  sabab: 170,
  qa: 280,
  fatwa: 260,
  alim: 200,
  kitab: 220,
  jidhr: 120,
  alam: 160,
};

/* ---------- أدوات نصية ---------- */

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
function arNum(n) {
  return String(n).replace(/[0-9]/g, (d) => AR_DIGITS[+d]);
}

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
function decode(s) {
  return s.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (m, e) => {
    if (e[0] === '#') {
      const code = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return isFinite(code) ? String.fromCharCode(code) : m;
    }
    return Object.prototype.hasOwnProperty.call(ENT, e) ? ENT[e] : m;
  });
}

function stripTags(html) {
  return decode(
    html
      .replace(/<script\b[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
  );
}

function clean(s) {
  return (s || '')
    .replace(/\u00ad/g, '')
    .replace(/[\u200e\u200f\u202a-\u202e]/g, '')
    .replace(/[ \t\u00a0]+/g, ' ')
    .replace(/\s*\n\s*/g, ' ')
    .replace(/ +/g, ' ')
    .trim();
}

/* حروف التفسير المطبوع فيها رموز حواشي (¬…¥) — بتتشال من المقتطف */
function cleanTafsir(s) {
  return clean(s.replace(/¬[^¥]{0,60}¥/g, ' ').replace(/[¬¥]/g, ' '));
}

function cut(s, n) {
  s = clean(s);
  if (s.length <= n) return s;
  let out = s.slice(0, n);
  const sp = out.lastIndexOf(' ');
  if (sp > n * 0.6) out = out.slice(0, sp);
  return out.replace(/[،؛:.\s]+$/, '') + '…';
}

/* بداية المتن: بعد آخر ذكر لرسول الله ﷺ في أول النص — الإسناد قبله مش محل البحث */
const MATN_MARKERS = ['قال رسول الله', 'أن رسول الله', 'عن رسول الله', 'عن النبي', 'أن النبي', 'قال النبي'];
const DIAC = /[\u064B-\u0652\u0670\u0640]/g;

/* بندوّر على بداية المتن في نسخة من غير تشكيل، وبعدين نرجّع مكانها في النص الأصلي */
function matnOf(text) {
  let bare = '';
  const map = [];
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (/[\u064B-\u0652\u0670\u0640]/.test(ch)) continue;
    bare += ch;
    map.push(i);
  }
  const limit = Math.floor(bare.length * 0.72);
  let best = -1;
  for (const mk of MATN_MARKERS) {
    const i = bare.lastIndexOf(mk, limit);
    if (i > best) best = i;
  }
  if (best > 10) {
    const at = map[Math.max(0, best - 3)];
    return text.slice(Math.max(0, at - 40));
  }
  return text;
}

function read(p) {
  return fs.readFileSync(path.join(ROOT, p), 'utf8');
}
function exists(p) {
  return fs.existsSync(path.join(ROOT, p));
}

function walk(dir, out, ext) {
  out = out || [];
  const abs = path.join(ROOT, dir);
  if (!fs.existsSync(abs)) return out;
  for (const name of fs.readdirSync(abs)) {
    if (name.startsWith('.')) continue;
    const rel = dir ? dir + '/' + name : name;
    const st = fs.statSync(path.join(ROOT, rel));
    if (st.isDirectory()) walk(rel, out, ext);
    else if (!ext || name.endsWith(ext)) out.push(rel);
  }
  return out;
}

const fail = [];
function need(n, min, what) {
  if (n < min) fail.push(what + ': لقيت ' + n + ' والمتوقع ' + min + ' على الأقل');
}

/* ---------- الفهرس ---------- */

const SECTIONS = [
  { id: 'quran', name: 'القرآن الكريم', url: '/quran/' },
  { id: 'tafsir', name: 'التفسير', url: '/tafsir/' },
  { id: 'hadith', name: 'الحديث الشريف', url: '/hadith/' },
  { id: 'adhkar', name: 'الأذكار', url: '/adhkar/' },
  { id: 'dua', name: 'الأدعية', url: '/ad3iya/' },
  { id: 'asma', name: 'أسماء الله الحسنى', url: '/asma/' },
  { id: 'asbab', name: 'أسباب النزول', url: '/asbab/' },
  { id: 'qa', name: 'أسئلة وأجوبة', url: '/qaall/' },
  { id: 'fatwa', name: 'فتاوى', url: '/fatawa/' },
  { id: 'ulama', name: 'العلماء', url: '/ulama/' },
  { id: 'kitab', name: 'المكتبة', url: '/maktaba/' },
  { id: 'm3jam', name: 'معجم غريب القرآن', url: '/m3jam/' },
  { id: 'alam', name: 'أعلام وأماكن', url: '/alam/' },
  { id: 'page', name: 'صفحات الموقع', url: '/' },
];
const SEC_IX = {};
SECTIONS.forEach((s, i) => (SEC_IX[s.id] = i));

const items = [];
function add(sec, title, url, body) {
  title = clean(title);
  body = clean(body);
  if (!title || !body) return;
  items.push([SEC_IX[sec], title, url, body]);
}

/* ---------- ١) القرآن: سور ---------- */

const surahNames = {};
const surahKinds = {};
for (const f of walk('quran', [], '.html')) {
  const n = parseInt(path.basename(f, '.html'), 10);
  if (!n) continue; // index.html
  const html = read(f);
  const h1 = (html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1] || '';
  const meta = (html.match(/<p class="meta"[^>]*>([\s\S]*?)<\/p>/i) || [])[1] || '';
  const name = clean(stripTags(h1));
  surahNames[n] = name;
  surahKinds[n] = clean(stripTags(meta));
  const firstAyah = (html.match(/<p class="a"[^>]*id="a1"[^>]*>([\s\S]*?)<\/p>/i) || [])[1] || '';
  add('quran', name + ' — ' + arNum(n), '/quran/' + n + '.html',
    name + ' · ' + surahKinds[n] + ' · ' + stripTags(firstAyah));
}
need(Object.keys(surahNames).length, 110, 'القرآن (سور)');

/* ---------- ٢) التفسير: آية بآية ---------- */

const tafsirFiles = walk('tafsir/s', [], '.json');
let tafsirCount = 0;
for (const f of tafsirFiles) {
  const n = parseInt(path.basename(f, '.json'), 10);
  if (!n) continue;
  let data;
  try {
    data = JSON.parse(read(f));
  } catch (e) {
    fail.push('التفسير: ملف مش مقروء ' + f);
    continue;
  }
  const sname = surahNames[n] || 'سورة ' + n;
  Object.keys(data).forEach((ayah) => {
    const txt = cleanTafsir(String(data[ayah] || ''));
    if (txt.length < 40) return;
    add('tafsir', 'تفسير ' + sname + ' — الآية ' + arNum(ayah), '/tafsir/' + n + '.html',
      cut(txt, CAP.ayah));
    tafsirCount++;
  });
}
need(tafsirCount, 6000, 'التفسير');

/* ---------- ٣) الحديث: كل صفحة تحت /hadith/ ---------- */

const hadithItems = [];
const hadithPages = walk('hadith', [], '.html').filter((p) => !/\/index\.html$/.test(p));
for (const f of hadithPages) {
  const html = read(f);
  const titleTag = (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '';
  const book = clean(stripTags(titleTag).split('—').pop().replace(/\|.*$/, ''));
  const chapter = clean(stripTags((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1] || ''));
  const url = '/' + f.replace(/\.html$/, '').replace(/\/index$/, '');
  const parts = html.split('<div class="a');
  let count = 0;
  for (let pi = 1; pi < parts.length; pi++) {
    let seg = parts[pi];
    if (!/^(?:"| hz")/.test(seg)) continue; // مش عنصر حديث
    seg = seg.slice(seg.indexOf('>') + 1);
    const num = (seg.match(/<b>([\s\S]*?)<\/b>/) || [])[1] || '';
    const grade = (seg.match(/<div[^>]*>\[([\s\S]*?)\]<\/div>/) || [])[1] || '';
    let text = stripTags(seg.replace(/<div[^>]*>\[[\s\S]*?\]<\/div>/, ' '));
    text = clean(text).replace(/^[\u0660-\u06690-9]+\s*/, '');
    if (text.length < 20) continue;
    let body = cut(matnOf(text), CAP.hadith);
    if (grade) body += ' — ' + clean(stripTags(grade));
    hadithItems.push([0, book + ' ' + clean(stripTags(num)), url, body]); // 0 = خانة القسم، بتتظبط في الصفحة
    count++;
  }
  need(count, 1, 'الحديث في ' + f);
}
need(hadithItems.length, 15000, 'الحديث (كل الأحاديث)');

/* ---------- ٤) الأذكار ---------- */

let dhikrCount = 0;
for (const f of walk('adhkar', [], '.html')) {
  const html = read(f);
  const url = '/' + f.replace(/\.html$/, '').replace(/\/index$/, '');
  const pageTitle = clean(stripTags((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1] || 'الأذكار'));
  const re = /<h3[^>]*class="sub"[^>]*>([\s\S]*?)<\/h3>|<div class="zk">([\s\S]*?)<\/div><\/div>|<div class="zk">([\s\S]*?)<\/div>(?=<h3|<div class="zk"|<\/main>)/g;
  let m;
  let group = pageTitle;
  while ((m = re.exec(html))) {
    if (m[1] !== undefined) {
      group = clean(stripTags(m[1]));
      continue;
    }
    const block = m[2] !== undefined ? m[2] : m[3];
    const t = (block.match(/<div class="zt">([\s\S]*?)<\/div>/) || [])[1] || '';
    const r = (block.match(/<div class="zr">([\s\S]*?)<\/div>/) || [])[1] || '';
    const text = clean(stripTags(t));
    if (text.length < 8) continue;
    const title = group + ' — ' + cut(text, 46);
    add('adhkar', title, url, text + (r ? ' — ' + clean(stripTags(r)) : ''));
    dhikrCount++;
  }
}
need(dhikrCount, 300, 'الأذكار');

/* ---------- ٥) الأدعية ---------- */

let duaCount = 0;
for (const f of ['ad3iya/index.html', 'ad3iya/quran.html']) {
  if (!exists(f)) continue;
  const html = read(f);
  const url = '/' + f.replace(/\.html$/, '').replace(/\/index$/, '');
  const re = /<div class="du_i"[^>]*>([\s\S]*?)(?=<div class="du_i"|<\/main>)/g;
  let m;
  while ((m = re.exec(html))) {
    const block = m[1];
    const q = (block.match(/<div[^>]*class="qf"[^>]*>([\s\S]*?)<\/div>/) || [])[1] || '';
    const src = (block.match(/<div[^>]*class="src"[^>]*>([\s\S]*?)<\/div>/) || [])[1] || '';
    const text = clean(stripTags(q));
    if (text.length < 15) continue;
    const srcText = clean(stripTags(src));
    add('dua', (srcText || 'دعاء') + ' — ' + cut(text, 40), url, text + (srcText ? ' — ' + srcText : ''));
    duaCount++;
  }
}
need(duaCount, 50, 'الأدعية');

/* ---------- ٦) أسماء الله الحسنى ---------- */

let asmaCount = 0;
{
  const html = read('asma/index.html');
  const re = /<span class="num">[\s\S]*?<\/span><span class="n">([\s\S]*?)<\/span><span class="m">([\s\S]*?)<\/span>/g;
  let m;
  while ((m = re.exec(html))) {
    const name = clean(stripTags(m[1]));
    const meaning = clean(stripTags(m[2]));
    if (!name || !meaning) continue;
    add('asma', name, '/asma/', name + ' — ' + cut(meaning, CAP.asma));
    asmaCount++;
  }
}
need(asmaCount, 90, 'أسماء الله الحسنى');

/* ---------- ٧) أسباب النزول ---------- */

let sababCount = 0;
for (const f of walk('asbab', [], '.html')) {
  const n = parseInt(path.basename(f, '.html'), 10);
  if (!n) continue;
  const html = read(f);
  const sname = surahNames[n] || clean(stripTags((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1] || ''));
  const url = '/asbab/' + n + '.html';
  const re = /<div class="a[^"]*"><b>([\s\S]*?)<\/b>([\s\S]*?)<\/div>(?=<div class="a|<\/main>)/g;
  let m;
  while ((m = re.exec(html))) {
    const ayah = clean(stripTags(m[1]));
    const text = clean(stripTags(m[2]));
    if (text.length < 30) continue;
    add('asbab', sname + ' — ' + ayah, url, cut(text, CAP.sabab));
    sababCount++;
  }
}
need(sababCount, 300, 'أسباب النزول');

/* ---------- ٨) أسئلة وأجوبة ---------- */

let qaCount = 0;
{
  const html = read('qaall/index.html');
  const re = /<section class="card" id="(q[0-9]+)"><h3>([\s\S]*?)<\/h3><p>([\s\S]*?)<\/p>(?:<p class="src">([\s\S]*?)<\/p>)?/g;
  let m;
  while ((m = re.exec(html))) {
    const id = m[1];
    const q = clean(stripTags(m[2]));
    const a = clean(stripTags(m[3]));
    const src = clean(stripTags(m[4] || ''));
    if (!q || !a) continue;
    add('qa', q, '/qaall/#' + id, q + ' — ' + cut(a, CAP.qa) + (src ? ' — ' + src : ''));
    qaCount++;
  }
}
need(qaCount, 150, 'أسئلة وأجوبة');

/* ---------- ٩) فتاوى ---------- */

let fatwaCount = 0;
{
  const html = read('fatawa/index.html');
  const re = /<article class="ft"[^>]*>([\s\S]*?)<\/article>/g;
  let m;
  while ((m = re.exec(html))) {
    const block = m[1];
    const t = (block.match(/<div class="ftt">([\s\S]*?)<\/div>/) || [])[1] || '';
    const q = (block.match(/<p class="q">([\s\S]*?)<\/p>/) || [])[1] || '';
    const a = (block.match(/<p class="a">([\s\S]*?)<\/p>/) || [])[1] || '';
    const meta = (block.match(/<div class="meta">([\s\S]*?)<\/div>/) || [])[1] || '';
    const title = clean(stripTags(t));
    if (!title) continue;
    add('fatwa', title, '/fatawa/',
      clean(stripTags(meta)) + ' — ' + cut(stripTags(q), 120) + ' — ' + cut(stripTags(a), CAP.fatwa));
    fatwaCount++;
  }
}
need(fatwaCount, 40, 'فتاوى');

/* ---------- ١٠) العلماء ---------- */

let alimCount = 0;
{
  const html = read('ulama/index.html');
  const re = /<div class="u"[\s\S]*?<div class="nm">([\s\S]*?)<\/div>([\s\S]*?)<a class="btn[^"]*" href="([^"]+)"/g;
  let m;
  while ((m = re.exec(html))) {
    const name = clean(stripTags(m[1]));
    const rest = clean(stripTags(m[2]));
    const href = m[3];
    if (!name || !href) continue;
    add('ulama', name, '/ulama/' + href.replace(/^\.?\//, ''), name + ' — ' + cut(rest, CAP.alim));
    alimCount++;
  }
}
need(alimCount, 40, 'العلماء');

/* ---------- ١١) المكتبة ---------- */

let kitabCount = 0;
{
  const html = read('maktaba/index.html');
  const re = /<section class="card"><h3>([\s\S]*?)<\/h3><p class="src">([\s\S]*?)<\/p>([\s\S]*?)<\/section>/g;
  let m;
  while ((m = re.exec(html))) {
    const t = clean(stripTags(m[1]));
    const src = clean(stripTags(m[2]));
    const desc = clean(stripTags(m[3]));
    if (!t) continue;
    add('kitab', t, '/maktaba/', t + ' — ' + src + ' — ' + cut(desc, CAP.kitab));
    kitabCount++;
  }
}
need(kitabCount, 20, 'المكتبة');

/* ---------- ١٢) معجم غريب القرآن ---------- */

let jidhrCount = 0;
{
  const roots = JSON.parse(read('m3jam/roots.json'));
  Object.keys(roots).forEach((root) => {
    const r = roots[root];
    const forms = (r.f || []).join(' ').replace(/[`^]/g, '');
    add('m3jam', 'جذر: ' + root, '/m3jam/',
      'جذر ' + root + ' — ' + (r.n ? arNum(r.n) + ' موضعًا في القرآن — ' : '') + cut(forms, CAP.jidhr));
    jidhrCount++;
  });
}
need(jidhrCount, 1000, 'معجم غريب القرآن');

/* ---------- ١٣) أعلام وأماكن ---------- */

let alamCount = 0;
{
  const data = JSON.parse(read('alam/data.json'));
  data.forEach((x) => {
    const kind = x.kind === 'place' ? 'مكان' : 'علم';
    add('alam', x.name + ' — ' + kind, '/alam/',
      x.name + ' — ' + kind + ' — ورد ' + arNum(x.n || (x.a || []).length) + ' مرة في القرآن');
    alamCount++;
  });
}
need(alamCount, 40, 'أعلام وأماكن');

/* ---------- ١٤) صفحات الموقع ---------- */

const SKIP_PAGES = new Set(['search.html', 'search/index.html', '404.html']);
const DEDICATED = /^(quran|tafsir|hadith|adhkar|ad3iya|asma|asbab|qaall|fatawa|ulama|maktaba|m3jam|alam)\//;
const pageFiles = walk('', [], '.html').filter((f) => {
  if (f.split('/').length > 2) return false; // جذر + مجلد واحد
  if (SKIP_PAGES.has(f)) return false;
  if (/^(app|m2|m3|brand|fonts|trans)\//.test(f)) return false;
  return true;
});

function pageUrl(f) {
  let u = '/' + f.replace(/\.html$/, '');
  if (/\/index$/.test(u)) u = u.replace(/index$/, '');
  return u === '/' ? '/' : u;
}

function isRedirect(html) {
  return /http-equiv=["']refresh["']/i.test(html) || /location\.(replace|href)\s*=/.test(html);
}

let pageCount = 0;
for (const f of pageFiles) {
  const html = read(f);
  if (isRedirect(html)) continue;
  if (DEDICATED.test(f) && !/index\.html$/.test(f)) continue; // صفحات الأقسام المخصصة بتتفهرس في مكانها
  const rawTitle = clean(stripTags((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || ''));
  const title = rawTitle.replace(/\s*\|\s*جنة القرءان\s*$/, '').trim();
  const h1 = clean(stripTags((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1] || ''));
  const desc = clean(stripTags((html.match(/<meta name="description" content="([^"]*)"/i) || [])[1] || ''));
  const body = stripTags(
    html
      .replace(/<nav\b[\s\S]*?<\/nav>/gi, ' ')
      .replace(/<footer\b[\s\S]*?<\/footer>/gi, ' ')
      .replace(/<header\b[\s\S]*?<\/header>/gi, ' ')
  );
  const text = clean((h1 + ' ' + desc + ' ' + body).slice(0, 4000));
  if (!title && !h1) continue;
  add('page', (h1 || title) + ' — ' + (title || ''), pageUrl(f), cut(text, CAP.page));
  pageCount++;

  /* عناوين الأقسام جوّه الصفحة: كل عنوان h2/h3 بيدخل لوحده لو عنده نص كفاية */
  const secRe = /<h([23])([^>]*)>([\s\S]*?)<\/h\1>([\s\S]*?)(?=<h[23][^>]*>|<footer|<\/main>|$)/g;
  let sm;
  let secN = 0;
  while ((sm = secRe.exec(html)) && secN < 40) {
    const head = clean(stripTags(sm[3]));
    if (!head || head.length < 3) continue;
    const chunk = clean(stripTags(sm[4]));
    if (chunk.length < 60) continue;
    const idm = sm[2].match(/id=["']([^"']+)["']/);
    add('page', head + ' — ' + (title || h1), pageUrl(f) + (idm ? '#' + idm[1] : ''), cut(head + ' — ' + chunk, CAP.section));
    secN++;
    pageCount++;
  }
}
need(pageCount, 40, 'صفحات الموقع');

/* ---------- آيات القرآن: نص المصحف كامل للبحث المحلي ---------- */

const ayahRows = [];
for (const f of walk('qtext', [], '.txt')) {
  const lines = read(f).split('\n');
  for (const line of lines) {
    if (!line.trim()) continue;
    const parts = line.split('|');
    if (parts.length < 3) continue;
    const s = parseInt(parts[0], 10), a = parseInt(parts[1], 10);
    const text = clean(parts.slice(2).join('|'));
    if (!s || !a || !text) continue;
    ayahRows.push([s, a, text]);
  }
}
need(ayahRows.length, 6200, 'آيات القرآن (qtext)');

/* ---------- الكتابة ---------- */

function gz(str) {
  return zlib.gzipSync(Buffer.from(str, 'utf8'), { level: 9 }).length;
}

const hadithJson = JSON.stringify({
  v: 1,
  built: new Date().toISOString().slice(0, 10),
  section: { id: 'hadith', name: 'الحديث الشريف', url: '/hadith/' },
  items: hadithItems,
});
const surahList = [];
for (let i = 1; i <= 114; i++) surahList.push(surahNames[i] || '');
const coreJson = JSON.stringify({
  v: 1,
  built: new Date().toISOString().slice(0, 10),
  sections: SECTIONS,
  surahs: surahList,
  items: items,
});

fs.writeFileSync(path.join(ROOT, OUT_CORE), coreJson);
fs.writeFileSync(path.join(ROOT, OUT_HADITH), hadithJson);
const quranJson = JSON.stringify({ v: 1, built: new Date().toISOString().slice(0, 10), ayat: ayahRows });
fs.writeFileSync(path.join(ROOT, OUT_QURAN), quranJson);

const perSec = {};
items.forEach((it) => {
  const s = SECTIONS[it[0]].id;
  perSec[s] = (perSec[s] || 0) + 1;
});
console.log('فهرس البحث — ' + new Date().toISOString().slice(0, 10));
SECTIONS.forEach((s) => {
  if (perSec[s.id]) console.log('  ' + s.name.padEnd(18) + ' ' + String(perSec[s.id]).padStart(6) + ' نتيجة');
});
console.log('  الحديث (ملف تاني) ' + String(hadithItems.length).padStart(6) + ' حديث');
console.log('  ' + OUT_CORE + ': ' + (coreJson.length / 1048576).toFixed(2) + ' م.ب — ' + Math.round(gz(coreJson) / 1024) + ' ك.ب مضغوط');
console.log('  ' + OUT_QURAN + ': ' + (quranJson.length / 1048576).toFixed(2) + ' م.ب — ' + Math.round(gz(quranJson) / 1024) + ' ك.ب مضغوط');
console.log('  ' + OUT_HADITH + ': ' + (hadithJson.length / 1048576).toFixed(2) + ' م.ب — ' + Math.round(gz(hadithJson) / 1024) + ' ك.ب مضغوط');

if (fail.length) {
  console.error('\nمشاكل في البناء:');
  fail.forEach((f) => console.error('  ✗ ' + f));
  process.exit(1);
}
