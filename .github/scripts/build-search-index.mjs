#!/usr/bin/env node
// فهرس البحث — منظومة Pagefind (github.com/pagefind/pagefind · MIT).
// بيتولّد من صفحات البناء كلها في كل بناء، مش ملف مكتوب بإيد ولا فهرس قديم.
// بيقف بالبناء لو الفهرس طلع فاضي أو أصغر من الحد — فهرس ناقص أسوأ من مفيش فهرس.
// ملاحظة مهمة: مفيش --force-language. الصفحة اللي <html lang="ar"> بتفهرس عربي واللي
// lang="en" بتفهرس إنجليزي، والواجهة بتسأل لغة الصفحة بس. لما كان --force-language ar
// بيجبر كل حاجة عربي، ظهرت نتايج إنجليزية (عناوين كتب) وسط نتايج البحث العربي.
//
//   node .github/scripts/build-search-index.mjs --site _site [--min-pages 1000]
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const arg = (name, def) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : def;
};
const SITE = path.resolve(arg("site", "_site"));
const MIN_PAGES = Number(arg("min-pages", "1000"));
const OUT = path.join(SITE, "search", "pagefind");

const size = (dir) => {
  let total = 0, files = 0;
  const walk = (d) => {
    if (!fs.existsSync(d)) return;
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const full = path.join(d, e.name);
      if (e.isDirectory()) walk(full);
      else { total += fs.statSync(full).size; files += 1; }
    }
  };
  walk(dir);
  return { bytes: total, files };
};

if (!fs.existsSync(SITE)) {
  console.error(`::error::مجلد البناء مش موجود: ${SITE}`);
  process.exit(1);
}
fs.rmSync(OUT, { recursive: true, force: true });
const started = Date.now();
let log = "";
try {
  log = execFileSync("npx", ["--yes", "pagefind@1.6.0", "--site", SITE, "--output-path", OUT], {
    encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 20 * 60 * 1000
  });
} catch (e) {
  log = String((e.stdout || "") + (e.stderr || ""));
  console.error("::error::Pagefind فشل:\n" + log.slice(-2000));
  process.exit(1);
}
const secs = Math.round((Date.now() - started) / 1000);
const entryPath = path.join(OUT, "pagefind-entry.json");
if (!fs.existsSync(entryPath)) {
  console.error("::error::Pagefind خلّص من غير ما يكتب pagefind-entry.json");
  process.exit(1);
}
const entry = JSON.parse(fs.readFileSync(entryPath, "utf8"));
const pages = Object.values(entry.languages || {}).reduce((s, l) => s + (l.page_count || 0), 0);
const words = (log.match(/Indexed (\d+) words/) || [])[1] || null;
const { bytes, files } = size(OUT);
let buildId = null;
try { buildId = JSON.parse(fs.readFileSync(path.join(SITE, "build.json"), "utf8")).id || null; } catch {}
fs.writeFileSync(path.join(OUT, "_build.json"), JSON.stringify({
  engine: "pagefind", version: entry.version, pages, words: words ? Number(words) : null,
  bytes, files, seconds: secs, build_id: buildId, at: new Date().toISOString()
}, null, 2));
console.log(`Pagefind: ${pages} صفحة · ${words || "?"} كلمة · ${(bytes / 1048576).toFixed(1)} ميجا · ${secs} ثانية`);
if (pages < MIN_PAGES) {
  console.error(`::error::الفهرس ناقص: ${pages} صفحة والحد الأدنى ${MIN_PAGES} — البناء هيقف`);
  process.exit(1);
}
