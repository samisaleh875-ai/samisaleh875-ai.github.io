#!/usr/bin/env node
/* ==========================================================================
   build-tajweed-colors.mjs — يبني data/tajweed-colors.json (مرة واحدة، مش وقت البناء)
   --------------------------------------------------------------------------
   المصدر: api.quran.com/api/v4/quran/verses/uthmani_tajweed (نفس مصدر quran.com)
   الاحتياطي: data/tajweed/<سورة>.json (بيانات المستودع) لما المحاذاة تفشل.
   المخرج: لكل آية سلسلة حروف بطول كلماتها: g = غنّة، m = مدّ، . = عادي.

   التشغيل (مرة واحدة عند تحديث البيانات):
     node tools/build-tajweed-colors.mjs --api /tmp/tj-api --qtext qtext --repo-data data/tajweed --out data/tajweed-colors.json
   ========================================================================== */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf('--' + name); return i > -1 ? args[i + 1] : def; };

const API_DIR = opt('api', '/tmp/tj-api');
const QTEXT = opt('qtext', join(ROOT, 'qtext'));
const REPO_DATA = opt('repo-data', join(ROOT, 'data/tajweed'));
const OUT = opt('out', join(ROOT, 'data/tajweed-colors.json'));

const GHUNNA = new Set(['ghunnah', 'idgham_ghunnah', 'ikhafa', 'iqlab', 'idgham_shafawi', 'ikhafa_shafawi']);
const MADD = new Set(['madda_normal', 'madda_permissible', 'madda_obligatory', 'madda_necessary']);
const GHUNNA_REPO = new Set(['ghunna', 'ikhfa', 'iqlab', 'idgham_shafawi', 'ikhfa_shafawi']);

const MARK = /[\u0300-\u036F\u0483-\u0489\u0591-\u05BD\u0610-\u061A\u064B-\u065F\u0670\u0672\u06D6-\u06ED\u0640\u06DE\u06E1\u06E2\u06E5-\u06E8\u06EA-\u06ED\u08F0-\u08FF\u200c\u200d\u200e\u200f\u061c]/;
const isMark = c => MARK.test(c);
const isSpace = c => /\s/.test(c);
const FOLD = { '\u0623': '\u0627', '\u0625': '\u0627', '\u0622': '\u0627', '\u066E': '\u0649', '\u0626': '\u0649', '\u0624': '\u0648', '\u06CC': '\u0649' };
const fold = c => FOLD[c] || c;

function lettersFromTagged(tagged) {
  const out = [];
  let stack = [], i = 0;
  while (i < tagged.length) {
    if (tagged[i] === '<') {
      const j = tagged.indexOf('>', i);
      const tag = tagged.slice(i, j + 1);
      if (tag.startsWith('</')) stack.pop();
      else { const m = /class=([a-z_]+)/.exec(tag); stack.push(m ? m[1] : ''); }
      i = j + 1; continue;
    }
    const ch = tagged[i];
    if (!isSpace(ch) && !isMark(ch)) {
      const kind = stack.length ? stack[stack.length - 1] : '';
      out.push({ ch, color: GHUNNA.has(kind) ? 'g' : MADD.has(kind) ? 'm' : '' });
    }
    i++;
  }
  return out;
}

function lettersFromPlain(text) {
  const out = [];
  for (const ch of text) if (!isSpace(ch) && !isMark(ch)) out.push(ch);
  return out;
}

// كلمات نص موسوم: [{letters:[{ch,color}], norm}]
function wordsFromTagged(tagged) {
  const words = [];
  let cur = [];
  let stack = [], i = 0;
  const push = () => {
    if (!cur.length) return;
    words.push({ letters: cur, norm: cur.map(x => fold(x.ch)).join('') });
    cur = [];
  };
  while (i < tagged.length) {
    if (tagged[i] === '<') {
      const j = tagged.indexOf('>', i);
      const tag = tagged.slice(i, j + 1);
      if (tag.startsWith('</')) stack.pop();
      else { const m = /class=([a-z_]+)/.exec(tag); stack.push(m ? m[1] : ''); }
      i = j + 1; continue;
    }
    const ch = tagged[i];
    if (isSpace(ch)) { push(); i++; continue; }
    if (!isMark(ch)) {
      const kind = stack.length ? stack[stack.length - 1] : '';
      cur.push({ ch, color: GHUNNA.has(kind) ? 'g' : MADD.has(kind) ? 'm' : '' });
    }
    i++;
  }
  push();
  return words;
}

// محاذاة كلمات بLCS على تسلسل الحروف المطوي — الكلمات المتطابقة بس
function alignWords(apiWords, qWords) {
  const n = apiWords.length, m = qWords.length;
  const dp = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = apiWords[i].norm && apiWords[i].norm === qWords[j].norm
        ? dp[i + 1][j + 1] + 1
        : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const pairs = [];
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (apiWords[i].norm && apiWords[i].norm === qWords[j].norm) { pairs.push([i, j]); i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }
  return pairs;
}

const result = {};
let fromApi = 0, fromRepo = 0, none = 0, coloredWords = 0, fromWords = 0;

for (let s = 1; s <= 114; s++) {
  const qfile = join(QTEXT, `s${s}.txt`);
  if (!existsSync(qfile)) continue;
  const qlines = readFileSync(qfile, 'utf8').split('\n').filter(l => l.trim());
  let apiByAyah = new Map();
  const apiFile = join(API_DIR, `c${s}.json`);
  if (existsSync(apiFile)) {
    for (const v of JSON.parse(readFileSync(apiFile, 'utf8')).verses) {
      apiByAyah.set(Number(v.verse_key.split(':')[1]), v.text_uthmani_tajweed);
    }
  }
  let repoData = {};
  const repoFile = join(REPO_DATA, `${s}.json`);
  if (existsSync(repoFile)) repoData = JSON.parse(readFileSync(repoFile, 'utf8'));

  for (const line of qlines) {
    const parts = line.split('|');
    const a = Number(parts[1]);
    const qtext = parts.slice(2).join('|').trim();
    const words = qtext.split(/\s+/).filter(Boolean);
    let codes = null;

    // ١) من api.quran.com بمحاذاة الحروف
    const tagged = apiByAyah.get(a);
    if (tagged) {
      const clean = tagged.replace(/<span class=end>[\s\S]*?<\/span>/g, '');
      const apiL = lettersFromTagged(clean);
      const qL = lettersFromPlain(qtext);
      if (apiL.length === qL.length && apiL.every((x, i) => fold(x.ch) === fold(qL[i]))) {
        codes = [];
        let li = 0;
        for (const w of words) {
          let c = '';
          for (const ch of w) {
            if (isSpace(ch) || isMark(ch)) continue;
            const k = apiL[li].color;
            if (k === 'g') c = 'g';
            else if (k === 'm' && !c) c = 'm';
            li++;
          }
          codes.push(c || '.');
        }
        fromApi++;
      }
    }

    // ٢) محاذاة على مستوى الكلمة (لما محاذاة الحروف تفشل): الكلمة المتطابقة حرفًا بحرف بس
    if (!codes && tagged) {
      const clean = tagged.replace(/<span class=end>[\s\S]*?<\/span>/g, '');
      const apiWords = wordsFromTagged(clean);
      const qWordObjs = words.map(w => ({ w, letters: lettersFromPlain(w), norm: lettersFromPlain(w).map(fold).join('') }));
      const pairs = alignWords(apiWords, qWordObjs);
      if (pairs.length) {
        codes = new Array(words.length).fill('.');
        let any = false;
        for (const [ai, qi] of pairs) {
          const aw = apiWords[ai], qw = qWordObjs[qi];
          if (aw.letters.length !== qw.letters.length) continue; // مش متطابقة حرفًا بحرف
          if (!aw.letters.every((x, k) => fold(x.ch) === qw.norm[k])) continue;
          let c = '';
          for (const L of aw.letters) { if (L.color === 'g') c = 'g'; else if (L.color === 'm' && !c) c = 'm'; }
          if (c) { codes[qi] = c; any = true; }
        }
        if (!any) codes = null; else fromWords++;
      }
    }

    // ٣) احتياطي: بيانات المستودع (غنّة بس، بلا مدّ)
    if (!codes && repoData[a]) {
      const ranges = repoData[a];
      const letters = [];
      for (const w of words) for (const ch of w) if (!isSpace(ch) && !isMark(ch)) letters.push(ch);
      const marks = new Array(letters.length).fill('');
      for (const [idx, rule] of ranges) {
        if (idx >= 0 && idx < marks.length && GHUNNA_REPO.has(rule)) marks[idx] = 'g';
      }
      codes = [];
      let li = 0;
      for (const w of words) {
        let c = '';
        for (const ch of w) {
          if (isSpace(ch) || isMark(ch)) continue;
          if (marks[li] === 'g') c = 'g';
          li++;
        }
        codes.push(c || '.');
      }
      fromRepo++;
    }

    if (!codes) { none++; continue; }
    const code = codes.join('');
    coloredWords += code.replace(/\./g, '').length;
    result[`${s}:${a}`] = code;
  }
}

writeFileSync(OUT, JSON.stringify(result));
console.log(JSON.stringify({ verses: Object.keys(result).length, fromApi, fromWords, fromRepo, none, coloredWords, bytes: readFileSync(OUT).length, out: OUT }, null, 1));
