#!/usr/bin/env node
/**
 * radio-fetch — يولّد radio/stations.json لصفحة /radio/ من مصادر حيّة.
 *
 *   node tools/radio-fetch.mjs            # يجيب ويتحقق ويكتب الملف
 *   node tools/radio-fetch.mjs --dry      # يعرض الأرقام بس، من غير كتابة
 *
 * المدخلات:
 *   ١) radio/live.json        البثات الرسمية المباشرة (مصر · السعودية · الشارقة · بث مصري بديل)
 *   ٢) واجهة mp3quran v3      https://www.mp3quran.net/api/v3/radios — كتالوج إذاعات القراء المتصلة
 *
 * الناتج: radio/stations.json — ملف واحد، كل محطة فيه متحقَّق منها وقت التوليد
 * (HTTP + نوع المحتوى + أول بايتات صوت حقيقية). مفيش بيانات مكتوبة بالإيد في الملف الناتج.
 *
 * المولّد جزء من منظومة الإذاعة؛ نواة التشغيل في radio/player.js مبنية على مشروع
 * melied/quran-radio (MIT) — انظر radio/vendor/quran-radio/PROVENANCE.md
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const RADIO = path.join(ROOT, 'radio');
const OUT = path.join(RADIO, 'stations.json');
const MP3QURAN = 'https://www.mp3quran.net/api/v3/radios?language=ar';
const DRY = process.argv.includes('--dry');

const UA = 'JannatRadioBuild/1.0 (+https://samisaleh875-ai.github.io/radio/)';

function nowISO() { return new Date().toISOString().replace(/\.\d+Z$/, 'Z'); }

async function get(url, ms = 9000) {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), ms);
  try {
    const res = await fetch(url, {
      redirect: 'follow',
      signal: ac.signal,
      headers: { 'User-Agent': UA, 'Icy-MetaData': '0', 'Accept': '*/*' }
    });
    return res;
  } finally { clearTimeout(timer); }
}

/** يقرأ أول بايتات من البث ويتأكد إنها صوت فعلًا (MP3/ADTS/AAC/OGG) */
async function sniffAudio(res, maxBytes = 16384) {
  const reader = res.body?.getReader();
  if (!reader) return { bytes: 0, magic: '', audio: false };
  let bytes = 0, buf = Buffer.alloc(0);
  const deadline = Date.now() + 5000;
  try {
    while (bytes < maxBytes && Date.now() < deadline) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) { bytes += value.length; buf = Buffer.concat([buf, Buffer.from(value)]); }
      if (buf.length >= 4096) break;
    }
  } catch (e) { /* البث المباشر ما بيقفلش — قطع القراءة طبيعي */ }
  finally { try { await reader.cancel(); } catch (e) {} }
  const hex = buf.subarray(0, 4).toString('hex');
  const ascii = buf.subarray(0, 4).toString('latin1');
  const audio =
    ascii.startsWith('ID3') ||
    (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0) ||   // MP3 frame / ADTS
    ascii === 'OggS' ||
    buf.subarray(4, 8).toString('latin1') === 'ftyp';
  return { bytes, magic: hex, audio };
}

/** HLS: يتأكد إن الماستر فيه نسخة، والنسخة فيها مقاطع، وأول مقطع فيه بايتات */
async function probeHls(src) {
  const out = { ok: false, http: 0, type: '', bytes: 0, note: 'hls' };
  try {
    const master = await get(src, 9000);
    out.http = master.status;
    out.type = master.headers.get('content-type') || '';
    if (!master.ok) { out.error = 'HTTP ' + master.status; return out; }
    const mtext = await master.text();
    if (!mtext.includes('#EXTM3U')) { out.error = 'مش قائمة HLS'; return out; }
    const base = new URL(src);
    const variantLine = mtext.split('\n').map(l => l.trim())
      .find(l => l && !l.startsWith('#'));
    if (!variantLine) { out.error = 'ماستر من غير نسخة'; return out; }
    const vurl = new URL(variantLine, base).href;
    const variant = await get(vurl, 9000);
    if (!variant.ok) { out.error = 'النسخة HTTP ' + variant.status; return out; }
    const vtext = await variant.text();
    const segs = vtext.split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#'));
    if (!segs.length) { out.error = 'نسخة من غير مقاطع'; return out; }
    const seg = await get(new URL(segs[0], vurl).href, 9000);
    out.seg_http = seg.status;
    const sniff = await sniffAudio(seg, 32768);
    out.bytes = sniff.bytes;
    out.magic = sniff.magic;
    out.ok = seg.ok && sniff.bytes > 500;
    if (!out.ok) out.error = 'المقطع ' + (seg.ok ? 'فاضي' : 'HTTP ' + seg.status);
    return out;
  } catch (e) {
    out.error = e.name === 'AbortError' ? 'مهلة' : String(e.message || e);
    return out;
  }
}

async function probeMp3(src) {
  const out = { ok: false, http: 0, type: '', bytes: 0 };
  try {
    const res = await get(src, 9000);
    out.http = res.status;
    out.type = (res.headers.get('content-type') || '').split(';')[0].trim();
    if (!res.ok) { out.error = 'HTTP ' + res.status; try { await res.body?.cancel(); } catch (e) {} return out; }
    const sniff = await sniffAudio(res);
    out.bytes = sniff.bytes;
    out.magic = sniff.magic;
    out.ok = sniff.audio && sniff.bytes > 800;
    if (!out.ok) out.error = sniff.bytes <= 800 ? 'مفيش بيانات' : 'مش صوت (' + sniff.magic + ')';
    return out;
  } catch (e) {
    out.error = e.name === 'AbortError' ? 'مهلة' : String(e.message || e);
    return out;
  }
}

async function probe(st) {
  const r = st.format === 'hls' ? await probeHls(st.src) : await probeMp3(st.src);
  return {
    ok: !!r.ok,
    http: r.http ?? 0,
    type: r.type || '',
    bytes: r.bytes || 0,
    magic: r.magic || '',
    error: r.ok ? undefined : (r.error || 'فشل'),
    checked_at: nowISO()
  };
}

async function pool(items, size, fn) {
  const out = new Array(items.length);
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, async () => {
    while (i < items.length) {
      const k = i++;
      out[k] = await fn(items[k], k);
    }
  }));
  return out;
}

function dedupeKey(url) {
  return String(url).replace(/^https?:\/\//, '').replace(/[?#].*$/, '').replace(/\/+$/, '').toLowerCase();
}

async function main() {
  const live = JSON.parse(fs.readFileSync(path.join(RADIO, 'live.json'), 'utf8')).stations;

  let catalog = [];
  let apiOk = false, apiErr = '';
  try {
    const res = await get(MP3QURAN, 15000);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    catalog = (data.radios || []).map(r => ({
      id: 'mp3q-' + r.id,
      name: r.name,
      country: '',
      type: 'mushaf',
      src: r.url,
      format: 'mp3',
      gate: 'https://www.mp3quran.net/ar/radios',
      entity: 'بث متواصل — كتالوج mp3quran',
      note: ''
    }));
    apiOk = true;
  } catch (e) {
    apiErr = String(e.message || e);
    console.error('تعذّر جلب كتالوج mp3quran: ' + apiErr);
    const prev = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : null;
    catalog = (prev?.stations || []).filter(s => s.id.startsWith('mp3q-'));
    if (!catalog.length) { console.error('ومفيش نسخة سابقة — وقفت.'); process.exit(1); }
    console.error('استخدمت ' + catalog.length + ' محطة من النسخة السابقة.');
  }

  // البثات الرسمية أولًا وبترتيبها، وبعدها الكتالوج من غير تكرار
  const seen = new Set();
  const all = [];
  for (const s of live) { seen.add(dedupeKey(s.src)); all.push(s); }
  for (const s of catalog) {
    const k = dedupeKey(s.src);
    if (seen.has(k)) continue;
    seen.add(k);
    all.push(s);
  }

  console.log('بفحص ' + all.length + ' محطة…');
  let done = 0;
  const results = await pool(all, 24, async (s) => {
    const v = await probe(s);
    done++;
    if (done % 25 === 0) console.log('  … ' + done + '/' + all.length);
    return v;
  });

  const stations = all.map((s, i) => ({
    order: i + 1,
    id: s.id,
    name: s.name,
    country: s.country || '',
    type: s.type || 'mushaf',
    src: s.src,
    format: s.format || 'mp3',
    gate: s.gate || '',
    entity: s.entity || '',
    note: s.note || '',
    verified: results[i]
  }));

  // تمييز الأسماء المكررة بنوع التلاوة/الرواية من مسار الرابط (الاسم الأصلي ما بيتغيّرش)
  const VAR_MAP = {
    mojawwad: 'مجود', mujawwad: 'مجود', mojwad: 'مجود',
    murattal: 'مرتل', mrtl: 'مرتل', muratal: 'مرتل',
    warsh: 'ورش', qaloon: 'قالون', shouba: 'شعبة', hafs: 'حفص',
    khalaf: 'خلف', assosi: 'السوسي', aldorai: 'الدوري', aldori: 'الدوري',
    alasbahani: 'الأصفهاني', albizi: 'البزي',
    ibn_thakwan_an_ibn_amr: 'ابن ذكوان', an_abi_amr: 'عن أبي عمرو',
    almuallim: 'معلم', muallim: 'معلم', learn: 'تعليم', tarateel: 'ترتيل',
    sds_shur: 'شورى', minsh: 'المنشاوي', basit: 'عبدالباسط', bsfr: 'بصفر'
  };
  const groups = new Map();
  for (const st of stations) {
    if (!groups.has(st.name)) groups.set(st.name, []);
    groups.get(st.name).push(st);
  }
  for (const [name, group] of groups) {
    if (group.length < 2) continue;
    const tokenSets = group.map(g => new Set(g.src.split('/').pop().split('_').filter(Boolean)));
    const common = new Set([...tokenSets[0]].filter(t => tokenSets.every(s => s.has(t))));
    for (let i = 0; i < group.length; i++) {
      const toks = [...tokenSets[i]].filter(t => !common.has(t));
      const pick = toks.length ? toks : [...tokenSets[i]].slice(-1);
      let label = pick.map(t => VAR_MAP[t] || t).join(' ').trim();
      if (label && !/[\u0600-\u06FF]/.test(label)) label = 'النسخة الأساسية';
      if (label) group[i].name = name + ' — ' + label;
    }
  }

  const okCount = stations.filter(s => s.verified.ok).length;
  const out = {
    _readme: 'ملف مولّد — متعدّلش فيه بالإيد. المصدر: tools/radio-fetch.mjs (radio/live.json + واجهة mp3quran v3). أعِد التوليد بدل التعديل.',
    generator: 'tools/radio-fetch.mjs',
    generated_at: nowISO(),
    sources: [
      { name: 'radio/live.json', kind: 'local', note: 'البثات الرسمية المباشرة' },
      { name: MP3QURAN, kind: 'api', ok: apiOk, error: apiErr || undefined, count: catalog.length }
    ],
    totals: { stations: stations.length, verified_ok: okCount, verified_failed: stations.length - okCount },
    stations
  };

  console.log('المحصلة: ' + stations.length + ' محطة · سليمة ' + okCount + ' · فاشلة ' + (stations.length - okCount));
  const bad = stations.filter(s => !s.verified.ok);
  if (bad.length) console.log('الفاشلة: ' + bad.map(b => b.name + ' (' + b.verified.error + ')').join(' · '));

  if (DRY) { console.log('--dry: مش هكتب الملف.'); return; }
  fs.writeFileSync(OUT, JSON.stringify(out, null, 1) + '\n', 'utf8');
  console.log('اتكتب ' + path.relative(ROOT, OUT) + ' (' + (fs.statSync(OUT).size / 1024).toFixed(1) + ' ك.ب)');
}

main().catch(e => { console.error(e); process.exit(1); });
