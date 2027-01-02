// scripts/build-search.mjs — بناء فهرس بحث الموقع كله بـPagefind (من غير تثبيت محلي)
// التشغيل:  node scripts/build-search.mjs --site _site --out search/pagefind
// محتاج pagefind على PATH، أو PAGE_FIND_BIN=/path/to/pagefind، أو npx (بيحمّله لحظتها).
import { readdirSync, statSync, mkdirSync, writeFileSync, readFileSync, rmSync, existsSync } from "node:fs";
import { join, relative, dirname } from "node:path";
import { execFileSync } from "node:child_process";

const args = process.argv.slice(2);
const arg = (n, d) => { const i = args.indexOf(n); return i > -1 ? args[i + 1] : d; };
const SITE = arg("--site", process.cwd());
const OUT = arg("--out", "search/pagefind");
const WORK = join(SITE, ".pagefind-src");
const BIN = process.env.PAGE_FIND_BIN || "pagefind";
const USE_NPX = process.env.PAGE_FIND_BIN ? false : true; // npx pagefind@1.6.0 لو مفيش بايناري محلي

// تطبيع عربي — لازم يكون نفسه في الودجت وقت البحث
const TASHKEEL = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
const normalizeArabic = (s) => s
  .replace(TASHKEEL, "")
  .replace(/[\u0622\u0623\u0625\u0671]/g, "\u0627")
  .replace(/\u0649/g, "\u064A")
  .replace(/\u0629/g, "\u0647")
  .replace(/[\u200B-\u200F\u202A-\u202E\uFEFF]/g, "")
  .replace(/\s+/g, " ").trim();

const SKIP = new Set([".git", ".github", "node_modules", ".pagefind-src", "search"]);
function walk(dir, out = []) {
  for (const n of readdirSync(dir)) {
    if (SKIP.has(n)) continue;
    const p = join(dir, n), st = statSync(p);
    if (st.isDirectory()) walk(p, out); else if (n.endsWith(".html")) out.push(p);
  }
  return out;
}
const normalizeHtml = (html) => html
  .split(/(<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>)/i)
  .map((chunk, i) => i % 2 ? chunk : chunk.split(/(<[^>]+>)/)
    .map((part) => part.startsWith("<") ? part : normalizeArabic(part)).join("")).join("");

const t0 = Date.now();
if (existsSync(WORK)) rmSync(WORK, { recursive: true, force: true });
const files = walk(SITE);
for (const f of files) {
  const dest = join(WORK, relative(SITE, f));
  mkdirSync(dirname(dest), { recursive: true });
  writeFileSync(dest, normalizeHtml(readFileSync(f, "utf8")));
}
const tCopy = Date.now();
const argv = ["--site", WORK, "--output-path", join(SITE, OUT), "--force-language", "ar", "--verbose"];
if (USE_NPX) execFileSync("npx", ["--yes", "pagefind@1.6.0", ...argv], { stdio: "inherit" });
else execFileSync(BIN, argv, { stdio: "inherit" });
rmSync(WORK, { recursive: true, force: true });
console.log(JSON.stringify({ pages: files.length, copy_ms: tCopy - t0,
  index_ms: Date.now() - tCopy, total_s: Math.round((Date.now() - t0) / 1000) }, null, 2));
