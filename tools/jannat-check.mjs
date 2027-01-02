#!/usr/bin/env node
// tools/jannat-check.mjs — بوابة جَنَّة الواحدة (٥ بوابات صارمة + ٣ بوابات مِربط + ٦ فحوص عرض)
//
// القاعدة: الدين القديم مجمّد في reports/jannat-ratchet.json. أي عيب مسجّل هناك ما بيوقفش النشر،
// والجديد بس هو اللي يمنع. كل فشل بيطلع بسطر فيه البوابة والملف والسطر والسبب.
//
//   node tools/jannat-check.mjs --dir _site                      # فحص
//   node tools/jannat-check.mjs --dir _site --update-baseline    # تجميد الحالة الحالية (بعد المراجعة)
//   node tools/jannat-check.mjs --dir _site --static-only        # من غير متصفح
//
// الخروج: 0 = عدّى · 1 = فيه جديد يمنع · 2 = البوابة نفسها وقعت
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync, mkdirSync } from "node:fs";
import { join, relative, extname, dirname, basename } from "node:path";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { Script } from "node:vm";
import { execFileSync } from "node:child_process";

const args = process.argv.slice(2);
const arg = (n, d) => { const i = args.indexOf(n); return i > -1 ? args[i + 1] : d; };
const has = (n) => args.includes(n);
const DIR = arg("--dir", "_site");
const BASELINE = arg("--baseline", "reports/jannat-ratchet.json");
const UPDATE = has("--update-baseline");
const STATIC_ONLY = has("--static-only");
const PAGES = arg("--pages", "/,/quran/,/hadith/,/adhkar/,/search/").split(",").filter(Boolean);
const WIDTHS = arg("--widths", "390,911,1440").split(",").map(Number);
const BG_MAP = arg("--bg-map", "/:rgb(230, 242, 251);/quran/:rgb(230, 242, 251)");
const ALLOW = (arg("--allow-host", "samisaleh875.workers.dev,everyayah.com,cdn.jsdelivr.net,api.alquran.cloud,www.mp3quran.net") || "")
  .split(",").filter(Boolean);
const CHROME = process.env.CHROME_PATH || "/usr/bin/google-chrome";
const SKIP_DIRS = new Set(["node_modules", ".git", ".github", "_site", "_shuyukh_src", "guard-out", ".pagefind-src"]);

const results = [];           // {gate, key, file, line, reason}
const fail = (gate, key, file, line, reason) => results.push({ gate, key: `${gate}|${key}`, file, line, reason });
const skip = (gate, reason) => results.push({ gate, key: `${gate}|skipped`, file: "", line: 0, reason, skipped: true });

function walk(root, exts, out = []) {
  for (const n of readdirSync(root)) {
    if (SKIP_DIRS.has(n)) continue;
    const p = join(root, n);
    const st = statSync(p);
    if (st.isDirectory()) walk(p, exts, out);
    else if (exts.includes(extname(n).toLowerCase())) out.push(p);
  }
  return out;
}

/* ── ١) صياغة JS ───────────────────────────────────────────────────────── */
function gateJsSyntax() {
  const files = walk(DIR, [".js", ".mjs"]);
  let n = 0;
  for (const f of files) {
    const src = readFileSync(f, "utf8");
    const modErr = (m) => /import statement outside a module|import\.meta|Unexpected token 'export'|Unexpected token "export"/.test(m);
    if (extname(f) === ".mjs") {
      try { execFileSync(process.execPath, ["--check", f], { stdio: "pipe" }); n++; }
      catch (e) {
        const msg = String(e.stderr || e.message).split("\n").filter(Boolean).slice(0, 2).join(" ");
        fail("js-syntax", relative(DIR, f), relative(DIR, f), (msg.match(/:([0-9]+)$/) || [])[1] || 0, msg.replace(/^.*Error: /, "").slice(0, 160));
      }
      continue;
    }
    try { new Script(src, { filename: f }); n++; }
    catch (e) {
      if (modErr(String(e.message))) {
        try { execFileSync(process.execPath, ["--check", f], { stdio: "pipe" }); n++; continue; }
        catch (e2) {
          const msg = String(e2.stderr || e2.message).split("\n").filter(Boolean).slice(0, 2).join(" ");
          fail("js-syntax", relative(DIR, f), relative(DIR, f), (msg.match(/:([0-9]+)$/) || [])[1] || 0, msg.replace(/^.*Error: /, "").slice(0, 160));
          continue;
        }
      }
      const line = (String(e.stack).match(new RegExp(`${basename(f).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}:(\\d+)`)) || [])[1] || 0;
      fail("js-syntax", relative(DIR, f), relative(DIR, f), line, e.message);
    }
  }
  return `${n}/${files.length} ملف JS`;
}

/* ── ٢) صلاحية JSON ────────────────────────────────────────────────────── */
function gateJson() {
  const files = walk(DIR, [".json"]).filter((f) => statSync(f).size < 40e6);
  let n = 0;
  for (const f of files) {
    try { JSON.parse(readFileSync(f, "utf8")); n++; }
    catch (e) {
      const m = String(e.message).match(/position (\d+)/);
      let line = 0;
      if (m) line = readFileSync(f, "utf8").slice(0, +m[1]).split("\n").length;
      fail("json", relative(DIR, f), relative(DIR, f), line, e.message);
    }
  }
  return `${n}/${files.length} ملف JSON`;
}

/* ── ٣) عقود المدن الذهبية (مكة ٢١٫٤٢/٣٩٫٨٣ · قبلة القاهرة ~١٣٦°) ──────── */
function gateCityContracts() {
  const f = join(DIR, "cities.js");
  if (!existsSync(f)) { skip("city-contract", "cities.js مش موجود"); return "متخطّاة"; }
  const src = readFileSync(f, "utf8");
  const lineOf = (needle) => (src.slice(0, Math.max(0, src.indexOf(needle))).split("\n").length) || 1;
  let CITIES;
  try { const box = {}; new Script(src).runInNewContext({ window: box }); CITIES = box.CITIES; }
  catch (e) { fail("city-contract", "parse", "cities.js", 1, e.message); return "فشلت"; }
  if (!Array.isArray(CITIES) || !CITIES.length) { fail("city-contract", "empty", "cities.js", 1, "CITIES فاضية"); return "فشلت"; }

  const makkah = CITIES.find((c) => /مكة|Makkah|Mecca/.test(String(c[0]) + String(c[1])));
  if (!makkah) fail("city-contract", "makkah-missing", "cities.js", 1, "مكة مش في القايمة");
  else {
    const [, , lat, lng] = makkah;
    if (Math.abs(lat - 21.42) > 0.02 || Math.abs(lng - 39.83) > 0.02)
      fail("city-contract", "makkah-coords", "cities.js", lineOf(String(lat)),
        `إحداثيات مكة ${lat}/${lng} — المتوقع 21.42/39.83`);
  }
  // قبلة القاهرة بالحساب الكروي = ١٣٦٫١°
  const cairo = CITIES.find((c) => /القاهرة|Cairo/.test(String(c[0]) + String(c[1])));
  if (cairo) {
    const q = qibla(cairo[2], cairo[3], 21.4225, 39.8262);
    if (Math.abs(q - 136.1) > 1.0)
      fail("city-contract", "cairo-qibla", "cities.js", lineOf(String(cairo[2])),
        `قبلة القاهرة ${q.toFixed(1)}° — المتوقع ١٣٦٫١° ±١`);
  }
  return `${CITIES.length} مدينة`;
}
function qibla(lat, lng, mlat = 21.4225, mlng = 39.8262) {
  const r = (x) => (x * Math.PI) / 180, d = (x) => (x * 180) / Math.PI;
  const dl = r(mlng - lng);
  return (d(Math.atan2(Math.sin(dl), Math.cos(r(lat)) * Math.tan(r(mlat)) - Math.sin(r(lat)) * Math.cos(dl))) + 360) % 360;
}

/* ── ٤) توأمة ملفات المدن بالهاش ───────────────────────────────────────── */
function gateHashTwinning() {
  const files = readdirSync(DIR).filter((n) => /^cities(\.[0-9a-f]{8})?\.js$/.test(n));
  if (!files.length) { skip("city-hash", "مفيش ملفات مدن"); return "متخطّاة"; }
  const byHash = new Map();
  for (const n of files) {
    const h = createHash("md5").update(readFileSync(join(DIR, n))).digest("hex");
    byHash.set(n, h);
    const named = n.match(/\.([0-9a-f]{8})\.js$/);
    if (named && !h.startsWith(named[1]))
      fail("city-hash", `stale:${n}`, n, 1, `الاسم بيقول ${named[1]} والمحتوى ${h.slice(0, 8)}`);
  }
  const hashes = new Set([...byHash.values()]);
  if (hashes.size > 1)
    fail("city-hash", "divergent", [...byHash.keys()].join(" · "), 1,
      `نسخ المدن مختلفة: ${[...byHash.entries()].map(([n, h]) => `${n}=${h.slice(0, 8)}`).join(" ")}`);
  return `${files.length} ملف`;
}

/* ── ٥) الملفات الحية ──────────────────────────────────────────────────── */
const REQUIRED = ["index.html", "404.html", "robots.txt", "sitemap.xml", "manifest.webmanifest",
  "search/index.html", "cities.js", "prayer-local.js", "js/jn-assets.js"];
function gateLiveFiles() {
  let ok = 0;
  for (const f of REQUIRED) {
    const p = join(DIR, f);
    if (!existsSync(p)) fail("live-files", f, f, 0, "الملف مش موجود");
    else if (statSync(p).size === 0) fail("live-files", f, f, 0, "الملف فاضي");
    else ok++;
  }
  return `${ok}/${REQUIRED.length} ملف`;
}

/* ── ٦) فحوص العرض (متصفح + axe) ───────────────────────────────────────── */
async function gatePresentation() {
  const { createRequire } = await import("node:module");
  const req = createRequire(new URL("./preflight/package.json", import.meta.url));
  const { chromium } = req("playwright-core");
  const axeSource = readFileSync(new URL("./preflight/node_modules/axe-core/axe.min.js", import.meta.url), "utf8");
  const bgMap = BG_MAP.split(";").filter(Boolean).map((s) => {
    const i = s.lastIndexOf(":"); return { prefix: s.slice(0, i) || "/", bg: s.slice(i + 1) };
  }).sort((a, b) => b.prefix.length - a.prefix.length);
  const MIME = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript",
    ".json": "application/json", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png",
    ".webp": "image/webp", ".jpg": "image/jpeg", ".ico": "image/x-icon", ".mp3": "audio/mpeg",
    ".webmanifest": "application/manifest+json" };
  const server = createServer(async (req, res) => {
    try {
      let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
      const isDir = p.endsWith("/");
      let f = join(DIR, p.startsWith("/") ? p.slice(1) : p);
      if (isDir || (existsSync(f) && statSync(f).isDirectory())) f = join(f, "index.html");
      if (!existsSync(f) && existsSync(f + ".html")) f += ".html";
      if (!existsSync(f)) { if (!res.headersSent) res.writeHead(404); res.end("nf"); return; }
      const body = await readFile(f);
      if (res.headersSent) return;
      res.writeHead(200, { "content-type": MIME[extname(f)] || "application/octet-stream" });
      res.end(body);
    } catch { if (!res.headersSent) { res.writeHead(500); res.end("err"); } else res.destroy(); }
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const BASE = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: CHROME });
  let n = 0;
  try {
    for (const path of PAGES) for (const width of WIDTHS) {
      const ctx = await browser.newContext({ viewport: { width, height: 900 }, locale: "ar-EG" });
      const page = await ctx.newPage();
      const where = `${path}@${width}`;
      const errs = [], bad = [], ext = [];
      page.on("console", (m) => { if (m.type() === "error") errs.push(m.text().slice(0, 140)); });
      page.on("pageerror", (e) => errs.push(String(e).slice(0, 140)));
      page.on("response", (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${new URL(r.url()).pathname}`); });
      page.on("request", (r) => { const u = r.url(); if (!u.startsWith(BASE) && !/^(data|blob):/.test(u)) ext.push(u); });
      await page.goto(BASE + path, { waitUntil: "load", timeout: 45000 });
      await page.waitForTimeout(700);

      await page.addScriptTag({ content: axeSource });
      const axe = await page.evaluate(async () => {
        const r = await window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21aa"] });
        return r.violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length,
          sample: v.nodes.slice(0, 2).map((x) => (x.target || []).join(" ")) }));
      });
      for (const v of axe) {
        if (v.id === "color-contrast") fail("contrast", `${where}:${v.sample.join(",")}`, path, 0,
          `${v.n} عنصر تباينه أقل من ٤٫٥ — ${v.sample.join(" | ")}`);
        else if (v.impact === "critical" || v.impact === "serious")
          fail("a11y", `${where}:${v.id}`, path, 0, `${v.id} (${v.impact}) ×${v.n} — ${v.sample.join(" | ")}`);
      }

      const clip = await page.evaluate(() => {
        const de = document.documentElement;
        const wide = [...document.querySelectorAll("body *")].filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && (r.right > de.clientWidth + 2 || r.left < -2);
        }).slice(0, 3).map((el) => el.tagName + (el.className ? "." + String(el.className).split(" ")[0] : ""));
        return { over: de.scrollWidth - de.clientWidth, wide };
      });
      if (clip.over > 2) fail("clip", `${where}:${clip.wide[0] || "body"}`, path, 0,
        `سحب أفقي ${clip.over}px — ${clip.wide.join(", ")}`);

      const bg = await page.evaluate(() => {
        const solid = (c) => c && c !== "rgba(0, 0, 0, 0)" && c !== "transparent";
        const b = getComputedStyle(document.body).backgroundColor;
        const h = getComputedStyle(document.documentElement).backgroundColor;
        return solid(b) ? b : (solid(h) ? h : b);
      });
      const want = (bgMap.find((m) => path.startsWith(m.prefix)) || {}).bg;
      if (want && bg !== want) fail("background", `${where}:${bg}`, path, 0, `الخلفية ${bg} — المتوقع ${want}`);

      const latin = await page.evaluate(() => {
        const out = [];
        for (const el of document.querySelectorAll("[data-live],.stat b,.g b,#counters,.counters"))
          if (/[0-9]/.test(el.textContent || "")) out.push(el.className || el.tagName);
        return [...new Set(out)].slice(0, 4);
      });
      if (latin.length) fail("latin-digits", `${where}:${latin[0]}`, path, 0, `أرقام لاتينية في ${latin.join(", ")}`);

      const names = await page.evaluate(() => {
        const bad = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let x;
        while ((x = w.nextNode())) {
          const t = x.textContent || "";
          if (!t.includes("سامي")) continue;
          const p = x.parentElement;
          if (!p || p.closest("script,style,code,pre")) continue;
          if (p.closest("footer,.copyright,.sadaqa,.dedication,.jn-sadaqa-line")) continue;
          bad.push(t.trim().slice(0, 40));
        }
        return bad.slice(0, 3);
      });
      if (names.length) fail("name-outside-footer", `${where}:${names[0]}`, path, 0, `«سامي» بره الفوتر — ${names.join(" | ")}`);

      if (errs.length) fail("console", `${where}:${errs[0]}`, path, 0, `أخطاء كونسول — ${errs.slice(0, 2).join(" | ")}`);
      for (const b of [...new Set(bad)].slice(0, 3)) fail("http-404", `${where}:${b}`, path, 0, `رد ${b}`);
      const extHosts = [...new Set(ext.map((u) => { try { return new URL(u).host; } catch { return u; } }))];
      for (const h of extHosts) if (!ALLOW.some((a) => h === a || h.endsWith("." + a)))
        fail("external", `${where}:${h}`, path, 0, `طلب خارجي مش معلن: ${h}`);

      n++;
      await ctx.close();
    }
  } finally { await browser.close(); server.close(); }
  return `${n} مقاس`;
}

/* ── التجميد (ratchet) ─────────────────────────────────────────────────── */
function loadBaseline() {
  if (!existsSync(BASELINE)) return { version: 1, keys: {} };
  try { return JSON.parse(readFileSync(BASELINE, "utf8")); } catch { return { version: 1, keys: {} }; }
}
function saveBaseline(base, current) {
  mkdirSync(dirname(BASELINE), { recursive: true });
  base.version = 1;
  base.updated = new Date().toISOString();
  base.keys = current;
  writeFileSync(BASELINE, JSON.stringify(base, null, 2) + "\n");
}

/* ── التشغيل ───────────────────────────────────────────────────────────── */
const t0 = Date.now();
const summary = [];
summary.push(["js-syntax", gateJsSyntax()]);
summary.push(["json", gateJson()]);
summary.push(["city-contract", gateCityContracts()]);
summary.push(["city-hash", gateHashTwinning()]);
summary.push(["live-files", gateLiveFiles()]);
if (!STATIC_ONLY) summary.push(["presentation", await gatePresentation()]);

const counts = {};
for (const r of results) if (!r.skipped) counts[r.key] = (counts[r.key] || 0) + 1;
const base = loadBaseline();
const known = base.keys || {};

if (UPDATE) {
  saveBaseline(base, counts);
  console.log("\nتم تجميد الخط الأساسي في " + BASELINE + " — " + Object.keys(counts).length + " بند مسجّل.");
  console.log("الدين القديم بقى مجمّد؛ من دلوقتي الجديد بس هو اللي بيوقف النشر.");
  process.exit(0);
}

const newFails = [], oldDebt = [];
for (const [k, c] of Object.entries(counts)) {
  const before = known[k] || 0;
  if (c > before) newFails.push({ key: k, count: c, before, items: results.filter((r) => r.key === k) });
  else if (c > 0) oldDebt.push({ key: k, count: c, before });
}

console.log("\nبوابة جَنَّة — " + ((Date.now() - t0) / 1000).toFixed(1) + "ث");
for (const [g, s] of summary) console.log(`  ${g}: ${s}`);

if (oldDebt.length) {
  console.log(`\nدين قديم مجمّد (ما بيوقفش النشر): ${oldDebt.length} بند`);
  for (const d of oldDebt.slice(0, 12)) console.log(`  · ${d.key} ×${d.count} (مسجّل ${d.before})`);
  if (oldDebt.length > 12) console.log(`  · … و${oldDebt.length - 12} بند كمان`);
}

if (newFails.length) {
  console.error(`\n✗ فشل جديد — ${newFails.length} بند بيمنع النشر:`);
  for (const f of newFails) {
    for (const it of f.items.slice(0, 3)) {
      const loc = it.file ? `${it.file}${it.line ? ":" + it.line : ""}` : "—";
      console.error(`  ✗ [${it.gate}] ${loc} — ${it.reason}`);
    }
    if (f.items.length > 3) console.error(`    … و${f.items.length - 3} مرة كمان لنفس البند`);
    console.error(`    (كان مسجّل ${f.before}، بقى ${f.count})`);
  }
  process.exit(1);
}

console.log("\n✓ عدّى — مفيش فشل جديد. النشر مسموح.");
process.exit(0);
