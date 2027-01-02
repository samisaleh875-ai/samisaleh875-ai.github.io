// tools/preflight/preflight.mjs — بوابة ما قبل النشر لجَنَّة
// axe (تباين/إتاحة) + قص أفقي + أخطاء كونسول + ٤٠٤/٥٠٠ + طلبات خارجية + أرقام لاتينية
// + اسم «سامي» بره الفوتر + لون خلفية لكل صفحة على حدة.
//
// التشغيل:
//   node tools/preflight/preflight.mjs --dir _site --pages "/,/quran/,/hadith/" --widths 390,911,1440 \
//     --bg-map "/:rgb(230, 242, 251);/quran/:rgb(5, 13, 28)" \
//     --allow-host "samisaleh875.workers.dev,jsdelivr.net,everyayah.com"
// يرجع 1 لو فيه مشكلة = ممنوع النشر.
import { createServer } from "node:http";
import { readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { chromium } from "playwright-core";

const args = process.argv.slice(2);
const arg = (n, d) => { const i = args.indexOf(n); return i > -1 ? args[i + 1] : d; };
const DIR = arg("--dir", process.cwd());
const PAGES = arg("--pages", "/").split(",").filter(Boolean);
const WIDTHS = arg("--widths", "390,911,1440").split(",").map(Number);
const CHROME = process.env.CHROME_PATH || "/usr/bin/google-chrome";
const SHOTS = arg("--shots", "gate");
// "/:rgb(230, 242, 251);/quran/:rgb(5, 13, 28)" — الأطول بادئة بتفوز
const BG_MAP = (arg("--bg-map", "") || "").split(";").filter(Boolean).map((s) => {
  const i = s.lastIndexOf(":");
  return { prefix: s.slice(0, i) || "/", bg: s.slice(i + 1) };
}).sort((a, b) => b.prefix.length - a.prefix.length);
const ALLOW = (arg("--allow-host", "") || "").split(",").filter(Boolean);

const MIME = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript",
  ".mjs": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml",
  ".woff2": "font/woff2", ".woff": "font/woff", ".png": "image/png", ".webp": "image/webp",
  ".jpg": "image/jpeg", ".ico": "image/x-icon", ".mp3": "audio/mpeg", ".webmanifest": "application/manifest+json" };

const server = createServer(async (req, res) => {
  try {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    let f = join(DIR, normalize(p));
    if (f.endsWith("/")) f = join(f, "index.html");
    if (!existsSync(f) && existsSync(f + ".html")) f += ".html";
    if (!existsSync(f)) { res.writeHead(404); res.end("nf"); return; }
    res.writeHead(200, { "content-type": MIME[extname(f)] || "application/octet-stream" });
    res.end(await readFile(f));
  } catch { res.writeHead(500); res.end("err"); }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const axeSource = await readFile(new URL("./node_modules/axe-core/axe.min.js", import.meta.url), "utf8");

const fail = [], warn = [], report = [];
const browser = await chromium.launch({ executablePath: CHROME });
const engine = browser.version();
console.log(`engine: ${engine}`);

const expectedBg = (path) => (BG_MAP.find((m) => path.startsWith(m.prefix)) || {}).bg;

for (const path of PAGES) {
  for (const width of WIDTHS) {
    const ctx = await browser.newContext({ viewport: { width, height: 900 }, locale: "ar-EG" });
    const page = await ctx.newPage();
    const tag = `${path} @${width}`;
    const errs = [], bad = [], ext = [];
    page.on("console", (m) => { if (m.type() === "error") errs.push(m.text().slice(0, 160)); });
    page.on("pageerror", (e) => errs.push(String(e).slice(0, 160)));
    page.on("response", (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${r.url()}`); });
    page.on("request", (r) => { const u = r.url();
      if (!u.startsWith(BASE) && !/^(data|blob):/.test(u)) ext.push(u); });

    await page.goto(BASE + path, { waitUntil: "load", timeout: 45000 });
    await page.waitForTimeout(800);

    await page.addScriptTag({ content: axeSource });
    const axe = await page.evaluate(async () => {
      const r = await window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21aa"] });
      return r.violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length,
        sample: v.nodes.slice(0, 3).map((x) => (x.target || []).join(" ")) }));
    });
    const contrast = axe.filter((v) => v.id === "color-contrast").reduce((a, v) => a + v.n, 0);
    for (const v of axe) {
      const line = `${tag}: axe ${v.id} (${v.impact}) ×${v.n} — ${v.sample.join(" | ")}`;
      if (v.id === "color-contrast" || v.impact === "critical" || v.impact === "serious") fail.push(line);
      else warn.push(line);
    }

    const clip = await page.evaluate(() => {
      const de = document.documentElement;
      const wide = [...document.querySelectorAll("body *")]
        .filter((el) => { const r = el.getBoundingClientRect();
          return r.width > 0 && (r.right > de.clientWidth + 2 || r.left < -2); })
        .slice(0, 5).map((el) => el.tagName + (el.className ? "." + String(el.className).split(" ")[0] : ""));
      return { over: de.scrollWidth - de.clientWidth, wide };
    });
    if (clip.over > 2) fail.push(`${tag}: horizontal overflow ${clip.over}px — ${clip.wide.join(", ")}`);

    const bg = await page.evaluate(() => {
      const solid = (c) => c && c !== "rgba(0, 0, 0, 0)" && c !== "transparent";
      const b = getComputedStyle(document.body).backgroundColor;
      const h = getComputedStyle(document.documentElement).backgroundColor;
      return solid(b) ? b : (solid(h) ? h : b);
    });
    const want = expectedBg(path);
    if (want && bg !== want) fail.push(`${tag}: background ${bg}, expected ${want}`);

    const latin = await page.evaluate(() => {
      const out = [];
      for (const el of document.querySelectorAll("[data-live],.stat b,.g b,#counters,.counters"))
        if (/[0-9]/.test(el.textContent || "")) out.push(el.className || el.tagName);
      return [...new Set(out)].slice(0, 6);
    });
    if (latin.length) fail.push(`${tag}: Latin digits in ${latin.join(", ")}`);

    const names = await page.evaluate(() => {
      const bad = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
      while ((n = w.nextNode())) { const t = n.textContent || "";
        if (!t.includes("سامي")) continue;
        const p = n.parentElement;
        if (!p || p.closest("script,style,code,pre")) continue;
        if (p.closest("footer,.copyright,.sadaqa,.dedication")) continue;
        bad.push(t.trim().slice(0, 60)); }
      return bad.slice(0, 5);
    });
    if (names.length) fail.push(`${tag}: "سامي" outside footer — ${names.join(" | ")}`);

    if (errs.length) fail.push(`${tag}: console errors — ${errs.slice(0, 3).join(" | ")}`);
    if (bad.length) fail.push(`${tag}: bad responses — ${bad.slice(0, 3).join(" | ")}`);
    const extHosts = [...new Set(ext.map((u) => { try { return new URL(u).host; } catch { return u; } }))];
    const notAllowed = extHosts.filter((h) => !ALLOW.some((a) => h === a || h.endsWith("." + a)));
    if (notAllowed.length) fail.push(`${tag}: external requests — ${notAllowed.join(", ")}`);
    else if (extHosts.length) warn.push(`${tag}: allowlisted external hosts — ${extHosts.join(", ")}`);

    report.push({ page: path, width, contrast, axe: axe.length, errors: errs.length,
      bad: bad.length, ext: extHosts, overflow: clip.over, bg });
    await page.screenshot({ path: `${SHOTS}-${(path.replace(/\W+/g, "_") || "home")}-${width}.png` });
    await ctx.close();
  }
}
await browser.close();
server.close();

const totalContrast = report.reduce((a, r) => a + r.contrast, 0);
console.log(`pages checked: ${report.length} viewport(s) · contrast violations: ${totalContrast}`);
await writeFile("gate-report.json", JSON.stringify({ engine, report, fail, warn }, null, 2));
if (fail.length) {
  console.error(`\nBLOCKED — ${fail.length} problem(s):\n- ` + fail.join("\n- "));
  process.exit(1);
}
console.log("PASS — publish allowed");
