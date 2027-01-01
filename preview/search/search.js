/*!
 * jannah-search — محرك بحث «جَنَّة» الثابت
 * لا اعتماد على أي مكتبة. يعمل في المتصفح وفي الخادم (بلا DOM).
 *
 * الاستخدام:
 *   import { createSearch, mountSearch } from './search.js';
 *   const s = createSearch({ base: '/search/index/' });
 *   const r = await s.search('صبر');
 *   mountSearch(document.querySelector('#search'), { base: '/search/index/' });
 */
export const VERSION = 1;

/* ---------------------------------------------------------------- تطبيع */
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const ALL_DIGITS = '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹';
const LETTER_MAP = {
  'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ٱ': 'ا', 'ٲ': 'ا', 'ٳ': 'ا',
  'ؤ': 'و', 'ئ': 'ي', 'ى': 'ي', 'ة': 'ه', 'ک': 'ك', 'ی': 'ي', 'ۃ': 'ه',
};
const TASHKEEL = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u06DD\u08D3-\u08E1\u08E3-\u08FF]/g;
const TOKEN_RE = /[\u0621-\u064A0-9]+/g;
const WORD_RE = /[\u0621-\u064A\u064B-\u065F\u0670\u06D6-\u06ED]+/g;

/** يحوّل الأرقام إلى أرقام عربية-هندية (٠١٢…) */
export function arNum(n) {
  return String(n).replace(/[0-9]/g, (d) => AR_DIGITS[+d]);
}

/** ثوانٍ بأرقام عربية وفاصلة عشرية عربية: ٠٫٠٦ */
export function arSeconds(ms) {
  const v = Math.max(0, ms) / 1000;
  const s = v.toFixed(2).split('.');
  return arNum(s[0]) + '٫' + arNum(s[1]);
}

/** تطبيع عربي: همزات + تشكيل + ألف مقصورة + تاء مربوطة + أرقام */
export function normalize(s) {
  s = String(s || '').replace(/\u0648\u0670/g, 'ا');   // «الصلوٰة» ← «الصلاة»
  s = s.replace(/[٠-٩۰-۹]/g, (d) => String(ALL_DIGITS.indexOf(d) % 10));
  let out = '';
  for (const ch of s) out += LETTER_MAP[ch] || ch;
  return out.replace(TASHKEEL, '');
}

export function tokenize(s) {
  return normalize(s).match(TOKEN_RE) || [];
}

const STOP = new Set((
  'من في على الى عن ان انه انها انهم انك اني ما لا لم لن هو هي هم هما كان كانت يكون هذا هذه ذلك تلك ' +
  'التي الذي الذين يا ثم قد كل بعد قبل بين حتى او اي اذا فان فيه فيها منه منها له لها لهم به بها بهم ' +
  'عليه عليها عليهم مع عند كما لكن بل غير سوى نحو ايضا الا الان هنا هناك هنالك وهو وهي وهم فما مما ' +
  'فيه قال قالت يقول قالوا رضي عنه عنها وسلم صلى'
).split(' '));

const PROCLITIC = 'وفبلكس';
const SUFFIX = ['كما', 'هما', 'ات', 'ون', 'ين', 'ان', 'ها', 'هم', 'هن', 'كم', 'نا',
  'وا', 'تم', 'تن', 'ه', 'ك', 'ي'];

export function stems(t) {
  t = normalize(t);
  const out = new Set();
  for (const suf of SUFFIX) {
    if (t.endsWith(suf) && t.length - suf.length >= 3) out.add(t.slice(0, -suf.length));
  }
  if (t[0] === 'ا' && t.length >= 4 && t[1] !== 'ل') out.add(t.slice(1));
  return [...out];
}

/** صيغ الكلمة بعد نزع «ال» وحروف الجرّ المتصلة — مطابقة لدالة البناء */
export function variants(t) {
  t = normalize(t);
  const out = new Set([t]);
  if (t.length >= 3 && PROCLITIC.includes(t[0])) {
    const b = t.slice(1);
    out.add(b);
    if (b.length >= 5 && b.startsWith('ال')) out.add(b.slice(2));
  }
  if (t.length >= 5 && t.startsWith('ال')) out.add(t.slice(2));
  return [...out].filter((v) => v.length >= 2);
}

export function queryTerms(q) {
  const out = [];
  for (const t of tokenize(q)) {
    if (t.length < 2 || STOP.has(t)) continue;
    if (!out.includes(t)) out.push(t);
  }
  return out;
}

/* ---------------------------------------------------------------- مسافة التحرير */
function editDistance(a, b, max) {
  const la = a.length, lb = b.length;
  if (Math.abs(la - lb) > max) return max + 1;
  let prev = new Array(lb + 1), cur = new Array(lb + 1);
  for (let j = 0; j <= lb; j++) prev[j] = j;
  for (let i = 1; i <= la; i++) {
    cur[0] = i;
    let best = cur[0];
    for (let j = 1; j <= lb; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (cur[j] < best) best = cur[j];
    }
    if (best > max) return max + 1;
    [prev, cur] = [cur, prev];
  }
  return prev[lb];
}

/* ---------------------------------------------------------------- فك الترميز */
function decodePostings(b64) {
  const bin = atob(b64);
  const out = [];
  let id = -1, i = 0;
  while (i < bin.length) {
    let shift = 0, val = 0, b;
    do { b = bin.charCodeAt(i++); val |= (b & 0x7f) << shift; shift += 7; } while (b & 0x80);
    id += (val >>> 2);
    out.push(id, val & 3);
  }
  return out;
}

const TYPE_WEIGHT = [1.0, 1.0, 1.1, 1.0];   // آية، حديث، قسم، كتاب
const LEVEL_W = [0.55, 0.95, 1.35, 1.85];    // أوزان التكرار النسبي داخل الوثيقة
const EXPAND_MAX = 24;                          // أقصى توسيع بادئة لكل مصطلح
const FUZZY_MAX = 8;

/* ---------------------------------------------------------------- المحرك */
export function createSearch(opts = {}) {
  const base = (opts.base || './index/').replace(/\/?$/, '/');
  let docsPerShard = opts.docsPerShard || 0;   // يُقرأ من دليل الفهرس
  const pageSize = opts.pageSize || 20;

  const cache = {
    manifest: null, facets: null, docmap: null, suggest: null,
    post: new Map(), docs: new Map(),
  };

  const fetchJson = async (path) => {
    const res = await fetch(base + path, { cache: 'force-cache' });
    if (!res.ok) throw new Error('HTTP ' + res.status + ' — ' + path);
    return res.json();
  };
  const memo = (map, key, fn) => {
    if (map.has(key)) return map.get(key);
    const p = fn();
    map.set(key, p);
    p.catch(() => map.delete(key));
    return p;
  };

  async function ready() {
    if (cache.manifest) return cache;
    const [manifest, facets] = await Promise.all([fetchJson('manifest.json'), fetchJson('facets.json')]);
    cache.manifest = manifest;
    docsPerShard = opts.docsPerShard || manifest.docs_per_shard || 50;
    cache.facets = facets;
    const dm = await fetchJson('docmap.json');
    const arr = new Uint8Array(dm.n * 2);
    let p = 0;
    for (const [cnt, ty, g] of dm.runs) {
      for (let i = 0; i < cnt; i++) { arr[p++] = ty; arr[p++] = g; }
    }
    cache.docmap = arr;
    return cache;
  }

  function shardOf(term) {
    const m = cache.manifest.post_shards;
    for (const len of [3, 2, 1]) {
      const p = term.slice(0, len);
      if (m[p]) return p;
    }
    return null;
  }

  function loadShard(prefix) {
    return memo(cache.post, prefix, () => fetchJson('post/' + encodeURIComponent(prefix) + '.json'));
  }

  async function loadGroup(letter) {
    const list = (cache.manifest.post_groups || {})[letter] || [];
    const shards = await Promise.all(list.map(loadShard));
    const terms = {};
    for (const sh of shards) Object.assign(terms, sh.terms);
    return terms;
  }

  /** يرجّع [{term, df, weight}] لكل صيغ مصطلح الاستعلام */
  async function resolve(term) {
    const found = [];
    const seen = new Set();
    const all = [...new Set([...variants(term), ...variants(term).flatMap((v) => stems(v))])];
    for (const v of all) {
      const prefix = shardOf(v);
      if (!prefix) continue;
      const shard = await loadShard(prefix);
      const terms = shard.terms;
      if (terms[v] && !seen.has(v)) {
        found.push({ term: v, df: terms[v][0], weight: v === term ? 1 : 0.95 });
        seen.add(v);
      }
    }
    if (found.length) return found;

    // تصحيح أخطاء الكتابة: كل شظايا الحرف الأول
    const letter = term[0];
    const groupTerms = await loadGroup(letter);
    const max = term.length >= 7 ? 2 : term.length >= 4 ? 1 : 0;
    if (!max) return [];
    const near = [];
    for (const k in groupTerms) {
      if (Math.abs(k.length - term.length) > max) continue;
      const d = editDistance(term, k, max);
      if (d <= max) near.push([k, groupTerms[k][0], d]);
    }
    if (!near.length) return [];
    near.sort((a, b) => a[2] - b[2] || b[1] - a[1]);
    const best = near[0][2];
    return near.filter((x) => x[2] === best).slice(0, 2)
      .map(([k, df]) => ({ term: k, df, weight: 0.45 }));
  }

  function docType(id) { return cache.docmap[id * 2]; }
  const titleCache = new Map();
  function titleNorm(type, g) {
    const k = type + ':' + g;
    if (titleCache.has(k)) return titleCache.get(k);
    const f = cache.facets;
    const t = type === 2 ? (f.sections[g] || {}).t : type === 3 ? (f.books[g] || {}).t : '';
    const n = normalize(t || '');
    titleCache.set(k, n);
    return n;
  }
  function docGroup(id) { return cache.docmap[id * 2 + 1]; }

  function cardShard(id) { return Math.floor(id / docsPerShard); }

  async function loadCards(ids) {
    const shards = [...new Set(ids.map(cardShard))];
    const loaded = await Promise.all(
      shards.map((n) => memo(cache.docs, n, () => fetchJson('docs/' + n + '.json')))
    );
    const byShard = new Map(shards.map((n, i) => [n, loaded[i]]));
    return ids.map((id) => {
      const arr = byShard.get(cardShard(id));
      return arr[id % docsPerShard];
    });
  }

  /** يضمن ظهور كل نوع موجود في الصفحة الأولى: حصة لكل نوع ثم الباقي بالترتيب. */
  function diversify(kept, limit) {
    const byType = [[], [], [], []];
    for (const it of kept) byType[docType(it.id)].push(it);
    const total = kept.length || 1;
    const present = [0, 1, 2, 3].filter((t) => byType[t].length);
    const cap = Math.max(1, Math.ceil(limit * 0.6));
    const quota = [0, 0, 0, 0];
    for (const t of present) {
      const floor = t === 0 && limit >= 8 ? 2 : 1;
      quota[t] = Math.min(cap, Math.max(floor, Math.round(limit * byType[t].length / total)));
    }
    let sum = present.reduce((a, t) => a + quota[t], 0);
    while (sum > limit) {
      let big = present[0];
      for (const t of present) if (quota[t] > quota[big]) big = t;
      if (quota[big] <= 1) break;
      quota[big]--;
      sum--;
    }
    const page = [];
    for (const t of present) page.push(...byType[t].slice(0, quota[t]));
    const picked = new Set(page.map((x) => x.id));
    for (const it of kept) {
      if (page.length >= limit) break;
      if (!picked.has(it.id)) { page.push(it); picked.add(it.id); }
    }
    page.sort((a, b) => b.s - a.s);
    return page.slice(0, limit);
  }

  var LOCAL = { surah:1, mushaf:1, reciters:1, fahras:1, masader:1, videos:1, search:1 };
  function insidePreview(href) {
    if (!href) return '../soon/index.html';
    var h = href.replace(/^\//, '');
    var seg = h.split('/')[0];
    return LOCAL[seg] ? '../' + h : '../soon/index.html?p=' + seg;
  }
  function linkFor(card, id) {
    const [type, g, n] = card;
    const f = cache.facets;
    if (type === 0) return '../surah/' + g + '.html#a' + n;
    if (type === 1) return insidePreview((f.books[g] ? f.books[g].href : '/hadith/') + n);
    if (type === 2) return insidePreview(f.sections[g] ? f.sections[g].href : '/');
    return insidePreview(f.books[g] ? f.books[g].href : '/maktaba/');
  }

  function refFor(card) {
    const [type, g, n] = card;
    const f = cache.facets;
    if (type === 0) {
      const s = f.surahs.find((x) => x.n === g);
      return (s ? 'سورة ' + s.name : 'سورة ' + arNum(g)) + ' · الآية ' + arNum(n);
    }
    if (type === 1) return (f.books[g] ? f.books[g].t : 'حديث') + ' · الحديث ' + arNum(n);
    if (type === 2) {
      const sec = f.sections[g];
        return (sec && sec.g && !sec.g.startsWith('المزيد')) ? sec.g : 'من أقسام الموقع';
    }
    return (f.books[g] && f.books[g].a) || 'من المكتبة';
  }

  /* ------------------------------------------------------------ البحث */
  async function search(query, filter = {}) {
    const t0 = (typeof performance !== 'undefined' ? performance : Date).now();
    const now = () => ((typeof performance !== 'undefined' ? performance : Date).now()) - t0;
    const terms = queryTerms(query);
    const out = {
      query, terms, results: [], total: 0, counts: { 0: 0, 1: 0, 2: 0, 3: 0 },
      facets: { types: {}, surahs: {}, books: {} }, state: 'ready', ms: 0, expanded: [],
    };
    if (!terms.length) { out.state = 'empty-query'; out.ms = now(); return out; }

    await ready();
    const N = cache.manifest.docs;

    const resolved = await Promise.all(terms.map(resolve));
    resolved.forEach((r) => r.forEach((x) => { if (x.weight <= 0.5) out.expanded.push(x.term); }));

    const score = new Map();
    const cov = new Map();
    for (let ti = 0; ti < terms.length; ti++) {
      const seen = new Set();
      for (const { term, df, weight } of resolved[ti]) {
        const shard = await loadShard(shardOf(term));
        const enc = shard.terms[term] && shard.terms[term][1];
        if (!enc) continue;
        const idf = Math.log(1 + N / Math.max(1, df));
        const post = decodePostings(enc);
        for (let i = 0; i < post.length; i += 2) {
          const id = post[i], lvl = post[i + 1];
          score.set(id, (score.get(id) || 0) + idf * LEVEL_W[lvl] * weight);
          if (!seen.has(id)) { seen.add(id); cov.set(id, (cov.get(id) || 0) + 1); }
        }
      }
    }

    if (!score.size) { out.state = 'none'; out.ms = now(); return out; }

    // ترتيب أوّلي + عدّ المرشّحات
    const qn = normalize(query).trim();
    const ids = [...score.keys()];
    const scored = ids.map((id) => {
      const c = cov.get(id) || 1;
      const cover = c / terms.length;
      const ty = docType(id), g = docGroup(id);
      let mult = TYPE_WEIGHT[ty];
      if (ty === 2 || ty === 3) {
        const tn = titleNorm(ty, g);
        if (tn) {
          if (qn && tn.includes(qn)) mult *= ty === 2 ? 2.0 : 1.6;
          else if (terms.some((t) => tn.includes(t))) mult *= ty === 2 ? 1.4 : 1.2;
        }
      }
      return { id, s: score.get(id) * (0.35 + 0.65 * cover * cover) * mult };
    });

    const passType = filter.type == null || filter.type === '';
    const passSurah = filter.surah == null || filter.surah === '';
    const passBook = filter.book == null || filter.book === '';
    const facets = { types: { 0: 0, 1: 0, 2: 0, 3: 0 }, surahs: {}, books: {} };
    let total = 0;
    const kept = [];
    for (const it of scored) {
      const ty = docType(it.id), g = docGroup(it.id);
      const okT = passType || +filter.type === ty;
      const okS = passSurah || (ty === 0 && +filter.surah === g);
      const okB = passBook || (ty === 1 && +filter.book === g);
      if (okS && okB) facets.types[ty] = (facets.types[ty] || 0) + 1;
      if (okT && okB && ty === 0) facets.surahs[g] = (facets.surahs[g] || 0) + 1;
      if (okT && okS && ty === 1) facets.books[g] = (facets.books[g] || 0) + 1;
      if (okT && okS && okB) { kept.push(it); total++; }
    }
    kept.sort((a, b) => b.s - a.s);
    out.total = total;
    out.counts = facets.types;
    out.facets = facets;

    const page = diversify(kept, filter.limit || pageSize);
    if (!page.length) { out.state = 'none'; out.ms = now(); return out; }

    const cards = await loadCards(page.map((x) => x.id));
    out.results = page.map((it, i) => {
      const card = cards[i];
      return {
        id: it.id, type: card[0], group: card[1], num: card[2],
        text: card[3] || '', ref: refFor(card), href: linkFor(card, it.id),
        score: it.s, matched: (cov.get(it.id) || 0),
      };
    });
    out.ms = now();
    out.state = out.results.length ? 'ready' : 'none';
    return out;
  }

  /* ------------------------------------------------------------ الاقتراحات */
  async function suggestions(prefix, n = 8) {
    const p = normalize(prefix).trim();
    if (p.length < 2) return [];
    await ready();
    if (!cache.suggest) cache.suggest = fetchJson('suggest.json');
    const list = await cache.suggest;
    const out = [];
    for (const t of list) {
      if (t.startsWith(p) && t !== p) { out.push(t); if (out.length >= n) break; }
    }
    if (out.length < n) {
      for (const sec of cache.facets.sections) {
        if (normalize(sec.t).includes(p) && !out.includes(sec.t)) {
          out.push(sec.t);
          if (out.length >= n) break;
        }
      }
    }
    return out;
  }

  return { ready, search, suggestions, linkFor, refFor, normalize, get manifest() { return cache.manifest; }, get facets() { return cache.facets; }, base };
}

/* ---------------------------------------------------------------- الواجهة */
const UI_TEXT = {
  placeholder: 'ابحث في الآيات والأحاديث والأقسام',
  label: 'بحث جَنَّة',
  loading: 'جارٍ تحميل الفهرس…',
  error: 'تعذّر تحميل الفهرس. تأكد من الاتصال ثم أعد المحاولة.',
  retry: 'إعادة المحاولة',
  none: 'لا نتائج',
  noneHint: 'جرّب كلمة أقصر، أو اكتبها بلا أداة تعريف، أو تحقّق من الإملاء.',
  didYouMean: 'هل تقصد:',
  types: ['آية', 'حديث', 'قسم', 'كتاب'],
  all: 'الكل',
  typeFilter: 'نوع المحتوى',
  surahFilter: 'السورة',
  bookFilter: 'الكتاب',
  more: 'عرض المزيد',
  resultsWord: 'نتيجة',
  inWord: 'في',
  second: 'ثانية',
  corrected: 'بحث تقريبي عن:',
  clear: 'مسح',
};

export function mountSearch(root, opts = {}) {
  const engine = createSearch(opts);
  const el = (tag, cls, html) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  root.classList.add('jn-search');
  root.setAttribute('dir', 'rtl');
  const form = el('form', 'jn-bar');
  form.setAttribute('role', 'search');
  const input = el('input', 'jn-input');
  input.type = 'search';
  input.placeholder = UI_TEXT.placeholder;
  input.setAttribute('aria-label', UI_TEXT.label);
  input.autocomplete = 'off';
  const clearBtn = el('button', 'jn-clear');
  clearBtn.type = 'button';
  clearBtn.setAttribute('aria-label', UI_TEXT.clear);
  clearBtn.textContent = '×';
  clearBtn.hidden = true;
  const status = el('p', 'jn-status');
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  const sugg = el('ul', 'jn-sugg');
  sugg.hidden = true;
  const filters = el('div', 'jn-filters');
  filters.hidden = true;
  const list = el('div', 'jn-results');
  const more = el('button', 'jn-more');
  more.type = 'button';
  more.textContent = UI_TEXT.more;
  more.hidden = true;
  form.append(input, clearBtn);
  root.append(form, sugg, status, filters, list, more);

  const state = { filter: { type: '', surah: '', book: '' }, last: null, limit: opts.pageSize || 20, seq: 0 };

  const setStatus = (text, kind) => {
    status.textContent = text || '';
    status.dataset.kind = kind || '';
  };

  function highlight(text, terms) {
    const tset = terms.filter((t) => t.length >= 2);
    if (!tset.length) return esc(text);
    let out = '', last = 0;
    text.replace(WORD_RE, (w, off) => {
      const nw = normalize(w);
      const hit = tset.some((t) => nw === t || nw.startsWith(t) || (t.length >= 4 && editDistance(t, nw, 1) <= 1));
      if (hit) { out += esc(text.slice(last, off)) + '<mark>' + esc(w) + '</mark>'; last = off + w.length; }
      return w;
    });
    return out + esc(text.slice(last));
  }

  function renderFilters(res) {
    const f = res.facets;
    const parts = [];
    const chip = (label, count, active, attrs) =>
      `<button type="button" class="jn-chip${active ? ' on' : ''}" ${attrs}>${esc(label)}` +
      (count != null ? ` <span class="jn-n">${arNum(count)}</span>` : '') + '</button>';
    parts.push(chip(UI_TEXT.all, null, state.filter.type === '', 'data-type=""'));
    for (let t = 0; t < 4; t++) {
      const c = f.types[t] || 0;
      if (!c && state.filter.type !== String(t)) continue;
      parts.push(chip(UI_TEXT.types[t], c, state.filter.type === String(t), `data-type="${t}"`));
    }
    filters.innerHTML = `<div class="jn-frow"><span class="jn-flabel">${UI_TEXT.typeFilter}</span>${parts.join('')}</div>`;

    const surahEntries = Object.entries(f.surahs).sort((a, b) => b[1] - a[1]).slice(0, 40);
    if (surahEntries.length > 1) {
      const opts2 = [`<option value="">${UI_TEXT.surahFilter}: ${UI_TEXT.all}</option>`]
        .concat(surahEntries.map(([g, c]) => {
          const s = engine.facets.surahs.find((x) => x.n === +g);
          return `<option value="${g}"${state.filter.surah === g ? ' selected' : ''}>${esc(s ? s.name : g)} (${arNum(c)})</option>`;
        }));
      filters.insertAdjacentHTML('beforeend', `<div class="jn-frow"><select class="jn-sel" data-f="surah">${opts2.join('')}</select></div>`);
    }
    const bookEntries = Object.entries(f.books).sort((a, b) => b[1] - a[1]).slice(0, 30);
    if (bookEntries.length > 1) {
      const opts2 = [`<option value="">${UI_TEXT.bookFilter}: ${UI_TEXT.all}</option>`]
        .concat(bookEntries.map(([g, c]) => {
          const b = engine.facets.books[+g];
          return `<option value="${g}"${state.filter.book === g ? ' selected' : ''}>${esc(b ? b.t : g)} (${arNum(c)})</option>`;
        }));
      filters.insertAdjacentHTML('beforeend', `<div class="jn-frow"><select class="jn-sel" data-f="book">${opts2.join('')}</select></div>`);
    }
    filters.hidden = false;
  }

  function renderResults(res) {
    list.innerHTML = res.results.map((r) => `
      <a class="jn-card jn-t${r.type}" href="${esc(r.href)}">
        <span class="jn-badge">${UI_TEXT.types[r.type]}</span>
        <span class="jn-ref">${esc(r.ref)}</span>
        <span class="jn-text">${highlight(r.text, res.terms)}</span>
      </a>`).join('');
  }

  async function run(reset) {
    const q = input.value.trim();
    clearBtn.hidden = !input.value;
    if (!q) {
      list.innerHTML = ''; filters.hidden = true; more.hidden = true;
      setStatus('', '');
      return;
    }
    if (reset) { state.limit = opts.pageSize || 20; state.filter = { type: '', surah: '', book: '' }; }
    const my = ++state.seq;
    setStatus(UI_TEXT.loading, 'loading');
    list.setAttribute('aria-busy', 'true');
    try {
      const res = await engine.search(q, { ...state.filter, limit: state.limit });
      if (my !== state.seq) return;
      state.last = res;
      list.removeAttribute('aria-busy');
      if (res.state === 'none') {
        list.innerHTML = '';
        filters.hidden = true;
        more.hidden = true;
        const sug = await engine.suggestions(q, 4);
        setStatus(
          `${UI_TEXT.none} «${q}»` + (sug.length ? ` — ${UI_TEXT.didYouMean} ${sug.join(' · ')}` : ''),
          'none'
        );
        const hint = el('p', 'jn-hint', UI_TEXT.noneHint);
        list.append(hint);
        return;
      }
      renderFilters(res);
      /* الحالة تتحدّث قبل رسم البطاقات: «جارٍ التحميل» تختفي بمجرد معرفة النتائج */
      setStatus(
        `${arNum(res.total)} ${UI_TEXT.resultsWord} ${UI_TEXT.inWord} ${arSeconds(res.ms)} ${UI_TEXT.second}` +
        (res.expanded.length ? ` · ${UI_TEXT.corrected} ${res.expanded.slice(0, 3).join('، ')}` : ''),
        'ok'
      );
      renderResults(res);
      more.hidden = res.total <= state.limit;
    } catch (err) {
      if (my !== state.seq) return;
      list.innerHTML = '';
      filters.hidden = true;
      more.hidden = true;
      setStatus(UI_TEXT.error, 'error');
      const btn = el('button', 'jn-retry', UI_TEXT.retry);
      btn.type = 'button';
      btn.addEventListener('click', () => run(true));
      list.append(btn);
    }
  }

  let timer = 0;
  input.addEventListener('input', () => {
    clearBtn.hidden = !input.value;
    clearTimeout(timer);
    const q = input.value.trim();
    if (q.length < 2) { sugg.hidden = true; return; }
    timer = setTimeout(async () => {
      const s = await engine.suggestions(q, 6);
      if (!s.length) { sugg.hidden = true; return; }
      sugg.innerHTML = s.map((t) => `<li><button type="button">${esc(t)}</button></li>`).join('');
      sugg.hidden = false;
    }, 140);
  });
  sugg.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    input.value = b.textContent;
    sugg.hidden = true;
    run(true);
  });
  clearBtn.addEventListener('click', () => { input.value = ''; clearBtn.hidden = true; run(true); input.focus(); });
  form.addEventListener('submit', (e) => { e.preventDefault(); sugg.hidden = true; run(true); });
  filters.addEventListener('click', (e) => {
    const b = e.target.closest('[data-type]');
    if (!b) return;
    state.filter.type = b.dataset.type;
    run(false);
  });
  filters.addEventListener('change', (e) => {
    const sel = e.target.closest('select[data-f]');
    if (!sel) return;
    state.filter[sel.dataset.f] = sel.value;
    run(false);
  });
  more.addEventListener('click', () => { state.limit += opts.pageSize || 20; run(false); });

  if (opts.initial) { input.value = opts.initial; run(true); }
  return { engine, run, input };
}
