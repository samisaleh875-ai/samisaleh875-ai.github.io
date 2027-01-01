#!/usr/bin/env node
// مصدر البيانات — Tanzil (CC BY 3.0) + quran-api / fawazahmed0 (Unlicense).
// بيتنزّل ويتحقّق ويتحوّل في البناء. مفيش نص من تأليف ولا ترجمة مولّدة.
// بيتحقق: ١١٤ سورة · ٦٢٣٦ آية · بصمة sha256 لكل مصدر · مطابقة نص تَنْزيل لمرجعنا.
//
//   node .github/scripts/fetch-quran-data.mjs [--site _site] [--emit] [--strict]
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i > -1 ? process.argv[i + 1] : d; };
const flag = (n) => process.argv.includes(`--${n}`);
const SITE = path.resolve(arg("site", "_site"));
const EMIT = flag("emit");
const STRICT = flag("strict");
const EXPECT_AYAHS = 6236, EXPECT_SURAHS = 114;

const SOURCES = [
  { key: "tanzil-uthmani", url: "https://tanzil.net/pub/download/index.php?quranType=uthmani&outType=txt-2&agree=true",
    license: "CC BY 3.0", repo: "https://tanzil.net", note: "النص العثماني مرجعًا" },
  { key: "quran-api-info", url: "https://cdn.jsdelivr.net/gh/fawazahmed0/quran-api@1/info.json",
    license: "Unlicense", repo: "https://github.com/fawazahmed0/quran-api", note: "بيانات السور والآيات" },
  { key: "quran-api-uthmanihaf", url: "https://cdn.jsdelivr.net/gh/fawazahmed0/quran-api@1/editions/ara-quranuthmanihaf.json",
    license: "Unlicense", repo: "https://github.com/fawazahmed0/quran-api", note: "نص عثماني حفص" }
];

const norm = (s) => String(s)
  .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "")
  .replace(/[\u0623\u0625\u0622\u0671]/g, "\u0627").replace(/\u0649/g, "\u064A")
  .replace(/[\u200F\u200E\s]+/g, "").trim();

const get = async (url) => {
  const r = await fetch(url, { headers: { "user-agent": "jannat-build/1" } });
  if (!r.ok) throw new Error(`HTTP ${r.status} ${url}`);
  return Buffer.from(await r.arrayBuffer());
};

const faults = [];
const manifest = { engine: "quran-data", at: new Date().toISOString(), sources: [], checks: {} };

try {
  const blobs = {};
  for (const s of SOURCES) {
    const buf = await get(s.url);
    blobs[s.key] = buf;
    manifest.sources.push({ key: s.key, url: s.url, repo: s.repo, license: s.license,
      bytes: buf.length, sha256: crypto.createHash("sha256").update(buf).digest("hex") });
    console.log(`${s.key}: ${(buf.length / 1024).toFixed(0)} ك.ب · sha256 ${manifest.sources.at(-1).sha256.slice(0, 12)}`);
  }

  const info = JSON.parse(blobs["quran-api-info"].toString("utf8"));
  const ayahs = info.verses?.count ?? null;
  const surahs = Array.isArray(info.chapters) ? info.chapters.length : null;
  manifest.checks.counts = { ayahs, surahs };
  if (ayahs !== EXPECT_AYAHS) faults.push(`عدد الآيات ${ayahs} ≠ ${EXPECT_AYAHS}`);
  if (surahs !== EXPECT_SURAHS) faults.push(`عدد السور ${surahs} ≠ ${EXPECT_SURAHS}`);

  const edition = JSON.parse(blobs["quran-api-uthmanihaf"].toString("utf8"));
  const verses = edition.quran || [];
  manifest.checks.api_verses = verses.length;
  if (verses.length !== EXPECT_AYAHS) faults.push(`آيات النسخة ${verses.length} ≠ ${EXPECT_AYAHS}`);

  // تَنْزيل: "سورة|آية|نص"
  const tanzil = blobs["tanzil-uthmani"].toString("utf8").split("\n").filter((l) => l.trim());
  manifest.checks.tanzil_lines = tanzil.length;
  const tanzilMap = new Map();
  for (const line of tanzil) {
    const p = line.split("|");
    if (p.length >= 3) tanzilMap.set(`${p[0]}:${p[1]}`, p.slice(2).join("|"));
  }
  manifest.checks.tanzil_verses = tanzilMap.size;
  if (tanzilMap.size !== EXPECT_AYAHS) faults.push(`آيات تَنْزيل ${tanzilMap.size} ≠ ${EXPECT_AYAHS}`);

  // مطابقة نص تَنْزيل لمرجعنا quran-uthmani.txt (تقرير — البوابة هي اللي بتمنع)
  const refPath = "quran-uthmani.txt";
  let diff = 0, compared = 0;
  if (fs.existsSync(refPath)) {
    for (const line of fs.readFileSync(refPath, "utf8").split("\n")) {
      const m = line.match(/^\s*(\d+)\|(\d+)\|(.+)$/);
      if (!m) continue;
      compared += 1;
      const t = tanzilMap.get(`${m[1]}:${m[2]}`);
      if (t === undefined) { diff += 1; continue; }
      if (norm(t) !== norm(m[3])) diff += 1;
    }
  }
  manifest.checks.reference_compared = compared;
  manifest.checks.reference_diff = diff;
  console.log(`مطابقة المرجع: ${compared - diff}/${compared} آية متطابقة (${diff} فرق)`);

  if (EMIT) {
    fs.mkdirSync(path.join(SITE, "data"), { recursive: true });
    const out = path.join(SITE, "data", "quran-tanzil.json");
    const arr = [...tanzilMap.entries()].map(([k, text]) => {
      const [surah, ayah] = k.split(":");
      return { surah: Number(surah), ayah: Number(ayah), text };
    }).sort((a, b) => a.surah - b.surah || a.ayah - b.ayah);
    fs.writeFileSync(out, JSON.stringify({ source: "tanzil", license: "CC BY 3.0", verses: arr }));
    const bytes = fs.statSync(out).size;
    manifest.emitted = { path: "data/quran-tanzil.json", bytes };
    console.log(`اتكتب ${out} · ${(bytes / 1048576).toFixed(1)} ميجا`);
  }

  fs.mkdirSync(path.join(SITE, "data"), { recursive: true });
  fs.writeFileSync(path.join(SITE, "data", "manifest.json"), JSON.stringify(manifest, null, 1));
} catch (e) {
  console.error(`::error::تنزيل/تحقّق البيانات فشل: ${e.message}`);
  process.exit(1);
}

if (faults.length) {
  for (const f of faults) console.error(`::error::${f}`);
  if (STRICT) process.exit(1);
}
console.log("البيانات: تمام");
