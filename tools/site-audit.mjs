#!/usr/bin/env node
// فحص شامل لجَنَّة على الحيّ — بيقيس التسعة المطلوبة وبيطلع جدول.
// قراءة فقط: مفيش أي كتابة على الموقع.
// node site-audit.mjs --base https://samisaleh875-ai.github.io/ --out /downloads/gate-audit.json
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const args = process.argv.slice(2);
let base = 'https://samisaleh875-ai.github.io/';
let out = '/downloads/gate-audit.json';
let concurrency = 8;
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--base') base = args[++i];
  else if (args[i] === '--out') out = args[++i];
  else if (args[i] === '--concurrency') concurrency = parseInt(args[++i], 10) || 8;
}
if (!base.endsWith('/')) base += '/';
const origin = new URL(base).origin;
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36 JannatAudit/1.0';

async function get(u, body = true) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 20000);
  try {
    const r = await fetch(u, { headers: { 'User-Agent': UA, 'Cache-Control': 'no-cache, no-store' }, cache: 'no-store', redirect: 'follow', signal: ctrl.signal });
    const txt = body && r.ok ? await r.text() : '';
    if (!body && r.body) { try { await r.body.cancel(); } catch {} }
    return { status: r.status, body: txt, url: r.url, len: txt.length };
  } catch (e) {
    return { status: 0, body: '', error: String(e.message || e) };
  } finally { clearTimeout(t); }
}
async function pool(items, n, fn) {
  const res = new Array(items.length); let i = 0;
  await Promise.all(new Array(Math.min(n, items.length || 1)).fill(0).map(async () => {
    while (i < items.length) { const k = i++; res[k] = await fn(items[k], k); }
  }));
  return res;
}
const text = (h) => h.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

const report = { base, checked_at: new Date().toISOString(), checks: {} };

// ---------- جلب الخريطة والصفحات ----------
const sm = await get(base + 'sitemap.xml');
const locs = [...sm.body.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)].map((m) => m[1]);
const paths = [...new Set(locs.map((u) => { try { return new URL(u).pathname; } catch { return null; } }).filter(Boolean))];
console.log('sitemap locs:', locs.length, '· unique paths:', paths.length);

const pages = await pool(paths, concurrency, async (p) => {
  const r = await get(origin + p);
  return { path: p, ...r };
});
const okPages = pages.filter((p) => p.status === 200);
console.log('pages 200:', okPages.length, '/', pages.length);

// ---------- ١) اللينكات الداخلية ----------
const internal = new Map();
for (const pg of okPages) {
  for (const m of pg.body.matchAll(/<a\b[^>]*\bhref\s*=\s*["']([^"']+)["']/gi)) {
    const v = m[1].trim();
    if (!v || v.startsWith('#') || /^(mailto:|tel:|javascript:|data:)/i.test(v)) continue;
    let u; try { u = new URL(v, origin + pg.path); } catch { continue; }
    if (u.origin !== origin) continue;
    const key = u.pathname;
    if (!internal.has(key)) internal.set(key, pg.path);
  }
}
const linkList = [...internal.keys()];
const linkRes = await pool(linkList, concurrency, async (p) => ({ p, ...(await get(origin + p, false)) }));
const badLinks = linkRes.filter((r) => r.status !== 200);
report.checks[1] = {
  name: 'كل لينك داخلي يرد ٢٠٠',
  links_checked: linkList.length,
  broken: badLinks.length,
  samples: badLinks.slice(0, 12).map((b) => ({ link: b.p, from: internal.get(b.p), status: b.status })),
};

// ---------- ٢) السايت ماب ----------
const smNon200 = pages.filter((p) => p.status !== 200);
report.checks[2] = {
  name: 'السايت ماب ما فيهوش لينك مش ٢٠٠ ولا preview ولا system',
  locs: locs.length,
  non_200: smNon200.length,
  preview: locs.filter((u) => /\/preview\b/i.test(u)).length,
  system: locs.filter((u) => /system/i.test(u)).length,
  samples_non200: smNon200.slice(0, 12).map((p) => ({ path: p.path, status: p.status })),
};

// ---------- ٣) html lang ----------
const langBad = [];
for (const pg of okPages) {
  const m = pg.body.match(/<html[^>]*\blang\s*=\s*["']([^"']*)["']/i);
  const lang = m ? m[1].trim().toLowerCase() : '';
  const expect = /^\/en(\/|$)/.test(pg.path) ? 'en' : 'ar';
  if (!lang) langBad.push({ path: pg.path, lang: '(مفيش)', expect });
  else if (!lang.startsWith(expect)) langBad.push({ path: pg.path, lang, expect });
}
report.checks[3] = { name: 'html lang مطابق للغة المحتوى', pages: okPages.length, mismatched: langBad.length, samples: langBad.slice(0, 12) };

// ---------- ٤) title + meta description ----------
const noTitle = [], noDesc = [];
const titleMap = new Map(), descMap = new Map();
for (const pg of okPages) {
  const t = (pg.body.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1];
  const d = (pg.body.match(/<meta[^>]+name\s*=\s*["']description["'][^>]*content\s*=\s*["']([^"']*)["']/i) || [])[1];
  if (!t || !text(t)) noTitle.push(pg.path); else titleMap.set(text(t), (titleMap.get(text(t)) || []).concat(pg.path));
  if (!d || !text(d)) noDesc.push(pg.path); else descMap.set(text(d), (descMap.get(text(d)) || []).concat(pg.path));
}
const dupTitles = [...titleMap.entries()].filter(([, v]) => v.length > 1);
const dupDescs = [...descMap.entries()].filter(([, v]) => v.length > 1);
report.checks[4] = {
  name: 'title و description موجودين ومش مكررين',
  pages: okPages.length,
  missing_title: noTitle.length,
  missing_desc: noDesc.length,
  duplicate_titles: dupTitles.length,
  duplicate_descs: dupDescs.length,
  samples_missing_title: noTitle.slice(0, 8),
  samples_dup_title: dupTitles.slice(0, 5).map(([t, v]) => ({ title: t.slice(0, 60), count: v.length, example: v[0] })),
};

// ---------- ٥) مسارات قديمة (.html جنب مجلد بنفس الاسم) ----------
const legacy = [];
const pathSet = new Set(okPages.map((p) => p.path));
for (const p of pathSet) {
  if (!p.endsWith('.html')) continue;
  const dir = p.slice(0, -5); // /x.html -> /x
  if (pathSet.has(dir + '/') || pathSet.has(dir)) legacy.push({ html: p, dir: dir + '/' });
}
report.checks[5] = { name: 'صفر مسار قديم (.html جنب مجلد بنفس الاسم)', found: legacy.length, samples: legacy.slice(0, 10) };

// ---------- ٦) alt + خطوط ----------
let imgTotal = 0, imgNoAlt = 0;
const noAltSamples = [];
for (const pg of okPages) {
  for (const m of pg.body.matchAll(/<img\b([^>]*)>/gi)) {
    imgTotal++;
    if (!/\balt\s*=/i.test(m[1])) { imgNoAlt++; if (noAltSamples.length < 10) noAltSamples.push(pg.path); }
  }
}
const cssLinks = new Set();
for (const pg of okPages) for (const m of pg.body.matchAll(/<link\b[^>]*rel\s*=\s*["']stylesheet["'][^>]*href\s*=\s*["']([^"']+)["']/gi)) {
  try { const u = new URL(m[1], origin + pg.path); if (u.origin === origin) cssLinks.add(u.pathname); } catch {}
}
const cssRes = await pool([...cssLinks], concurrency, async (p) => ({ p, ...(await get(origin + p)) }));
let fontFace = 0, fontExternal = 0;
const extFontSamples = [];
for (const c of cssRes) {
  if (!c.body) continue;
  for (const m of c.body.matchAll(/@font-face\s*\{[^}]*\}/gi)) {
    fontFace++;
    const src = m[0].match(/url\(\s*['"]?([^)'"]+)/i);
    if (src && /^https?:\/\//i.test(src[1]) && !src[1].startsWith(origin)) {
      fontExternal++; if (extFontSamples.length < 5) extFontSamples.push({ css: c.p, url: src[1].slice(0, 90) });
    }
  }
}
const fontHrefs = [...new Set(okPages.flatMap((pg) => [...pg.body.matchAll(/<link\b[^>]*href\s*=\s*["']([^"']*fonts\.googleapis[^"']*)["']/gi)].map((m) => m[1])))];
report.checks[6] = {
  name: 'كل صورة ليها alt + الخطوط محلية',
  images: imgTotal,
  images_without_alt: imgNoAlt,
  samples_no_alt: noAltSamples,
  css_files: cssRes.length,
  font_faces: fontFace,
  font_faces_external: fontExternal,
  external_font_samples: extFontSamples,
  google_fonts_links: fontHrefs.length,
};

// ---------- ٧) حجم الرئيسية ----------
const home = okPages.find((p) => p.path === '/') || { body: '', len: 0 };
const homeAssets = new Set();
for (const m of home.body.matchAll(/(?:href|src)\s*=\s*["']([^"']+)["']/gi)) {
  const v = m[1];
  if (!/\.(css|js|png|jpe?g|webp|svg|woff2?|ttf|ico|mp4)(\?|$)/i.test(v)) continue;
  try { const u = new URL(v, origin + '/'); if (u.origin === origin) homeAssets.add(u.pathname); } catch {}
}
const assetRes = await pool([...homeAssets], concurrency, async (p) => {
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 20000);
  try {
    const r = await fetch(origin + p, { headers: { 'User-Agent': UA }, signal: ctrl.signal });
    const buf = r.ok ? await r.arrayBuffer() : new ArrayBuffer(0);
    return { p, status: r.status, bytes: buf.byteLength };
  } catch { return { p, status: 0, bytes: 0 }; } finally { clearTimeout(t); }
});
const homeHtmlBytes = Buffer.byteLength(home.body, 'utf8');
const assetsBytes = assetRes.reduce((a, b) => a + b.bytes, 0);
report.checks[7] = {
  name: 'حجم الرئيسية تحت حد',
  html_bytes: homeHtmlBytes,
  assets_count: assetRes.length,
  assets_bytes: assetsBytes,
  total_bytes: homeHtmlBytes + assetsBytes,
  biggest: assetRes.sort((a, b) => b.bytes - a.bytes).slice(0, 6).map((a) => ({ file: a.p, kb: Math.round(a.bytes / 1024) })),
};

// ---------- ٨ + ٩) متصفح: أخطاء الكونسول + تمرير أفقي على 390 ----------
function findChrome() {
  for (const c of [process.env.CHROME_BIN, '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/opt/google/chrome/chrome']) if (c && existsSync(c)) return c;
  return null;
}
const browserCheck = { available: false, pages: [] };
const chrome = findChrome();
if (chrome) {
  const port = 9500 + Math.floor(Math.random() * 300);
  const profile = path.join(os.tmpdir(), 'audit-' + process.pid);
  mkdirSync(profile, { recursive: true });
  const child = spawn(chrome, ['--headless=new', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--no-first-run', '--hide-scrollbars', '--window-size=390,844', '--remote-debugging-port=' + port, '--user-data-dir=' + profile, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  let ready = false;
  for (let i = 0; i < 60; i++) { try { const r = await fetch('http://127.0.0.1:' + port + '/json/version'); if (r.ok) { ready = true; break; } } catch {} await new Promise((s) => setTimeout(s, 250)); }
  if (ready) {
    browserCheck.available = true;
    const targets = ['/', '/quran/', '/preview/', '/shuyukh/', '/search/', '/apps/', '/rawabti/', '/articles/', '/adhkar/', '/v4/'];
    for (const t of targets) {
      const url = origin + t;
      let target;
      try { target = await (await fetch('http://127.0.0.1:' + port + '/json/new?' + encodeURIComponent(url), { method: 'PUT' })).json(); } catch { continue; }
      const ws = new WebSocket(target.webSocketDebuggerUrl);
      const errs = []; let id = 0; const pend = new Map(); let loaded = false;
      const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
      await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
      ws.onmessage = (ev) => {
        const m = JSON.parse(ev.data);
        if (m.id && pend.has(m.id)) { const p = pend.get(m.id); pend.delete(m.id); m.error ? p.rej(new Error('cdp')) : p.res(m.result); return; }
        if (m.method === 'Runtime.exceptionThrown') errs.push('exception: ' + ((m.params.exceptionDetails && m.params.exceptionDetails.text) || '').slice(0, 120));
        if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errs.push('console: ' + (m.params.args || []).map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 120));
        if (m.method === 'Page.loadEventFired') loaded = true;
      };
      let metrics = { scrollWidth: 0, clientWidth: 0, docHeight: 0 };
      try {
        await send('Page.enable'); await send('Runtime.enable');
        await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
        await send('Page.navigate', { url });
        for (let i = 0; i < 60 && !loaded; i++) await new Promise((s) => setTimeout(s, 100));
        await new Promise((s) => setTimeout(s, 1200));
        const r = await send('Runtime.evaluate', { returnByValue: true, expression: '({sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, dh: document.body ? document.body.scrollHeight : 0})' });
        if (r.result && r.result.value) metrics = { scrollWidth: r.result.value.sw, clientWidth: r.result.value.cw, docHeight: r.result.value.dh };
      } catch {}
      try { ws.close(); } catch {}
      try { await fetch('http://127.0.0.1:' + port + '/json/close/' + target.id); } catch {}
      browserCheck.pages.push({ path: t, status: 0, console_errors: errs.length, errors: errs.slice(0, 4), scrollWidth: metrics.scrollWidth, clientWidth: metrics.clientWidth, overflow: metrics.scrollWidth > metrics.clientWidth + 1 });
    }
  }
  try { child.kill('SIGKILL'); } catch {}
}
report.checks[8] = {
  name: 'صفر خطأ JavaScript في الكونسول (١٠ صفحات)',
  browser_available: browserCheck.available,
  pages_checked: browserCheck.pages.length,
  pages_with_errors: browserCheck.pages.filter((p) => p.console_errors > 0).length,
  total_errors: browserCheck.pages.reduce((a, p) => a + p.console_errors, 0),
  detail: browserCheck.pages.map((p) => ({ path: p.path, errors: p.console_errors, samples: p.errors })),
};
report.checks[9] = {
  name: 'صفر تمرير أفقي على 390px',
  pages_checked: browserCheck.pages.length,
  pages_overflowing: browserCheck.pages.filter((p) => p.overflow).length,
  detail: browserCheck.pages.map((p) => ({ path: p.path, scrollWidth: p.scrollWidth, clientWidth: p.clientWidth, overflow_px: Math.max(0, p.scrollWidth - p.clientWidth) })),
};

mkdirSync(path.dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify(report, null, 1));
console.log('\n=== النتايج ===');
for (const [k, v] of Object.entries(report.checks)) {
  const brief = Object.entries(v).filter(([kk]) => !['name', 'samples', 'detail', 'samples_non200', 'samples_missing_title', 'samples_dup_title', 'samples_no_alt', 'external_font_samples', 'biggest'].includes(kk)).map(([kk, vv]) => kk + '=' + vv).join(' ');
  console.log(k + ') ' + v.name + ' → ' + brief);
}
console.log('\nاتكتب في: ' + out);
