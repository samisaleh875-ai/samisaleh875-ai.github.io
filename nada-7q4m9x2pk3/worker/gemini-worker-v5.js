/* ندى — Worker وسيط لموديل Gemini (النسخة ٤: زي ٣ + مصالحة الرد مع نص الدرس وفحص الكلمات/الأرقام).
   إعداد: wrangler secret put GEMINI_KEY
   اختياري: MODEL (افتراضي gemini-3.5-flash-lite) · ALLOW (أصول مسموحة، مفصولة بفاصلة)
            CLIENT_KEY (لو اتظبط، لازم ييجي في الهيدر X-Nada-Key) */
const DEFAULT_MODEL = "gemini-3.5-flash-lite";
const PROMPT = (b) => `أنت مدرّس لمادة الثانوية العامة المصرية، تشرح بالفصحى المشكولة.
قواعد إلزامية:
١) اعتمد على «نص الدرس» المرفق فقط. ممنوع أي معلومة من خارجه.
٢) أجب عن السؤال المسؤول تحديدًا. لو السؤال عن تعريف عام فلا تجب بتعريف نوع فرعي، ولو عن مقارنة فاذكر الفرق بين الطرفين كما في النص. لو النص لا يجيب عن السؤال نفسه بوضوح فأعد {"found":false}.
٣) ممنوع تغيير أي رقم أو تعريف أو قاعدة، وممنوع اختراع كلمات أو رموز غير موجودة في النص. انقل المصطلحات كما وردت.
٤) ممنوع النداء العامي أو المخاطبة الشخصية («يا بني»، «يا صديقي»). خاطب الطالب بصيغة عامة مثل «لاحظ أن…» أو «تذكّر أن…».
٥) اكتب الإجابة والسبب والخطوة التالية بالفصحى المشكولة بالكامل، بنفس الأسلوب في كل الحقول.
٦) الإجابة في جملة أو جملتين، ثم السبب، ثم خطوة عملية واحدة قصيرة.
٧) الأرقام عربية-هندية (٠١٢٣٤٥٦٧٨٩)، والرموز الرياضية كما هي في النص.
٨) أعِد JSON فقط:
{"found":true,"answer":"…","reason":"…","source":"…","next":"…"}
سؤال الطالب: ${b.q}
عنوان الدرس: ${b.title}
المصدر: ${b.src}
نص الدرس:
${b.text}`;

const HITS = new Map();
function limited(ip, perMin) {
  const now = Date.now(), w = Math.floor(now / 60000);
  const cur = HITS.get(ip) || { w, n: 0 };
  if (cur.w !== w) { cur.w = w; cur.n = 0; }
  cur.n++;
  HITS.set(ip, cur);
  if (HITS.size > 5000) HITS.clear();
  return cur.n > perMin;
}


/* ---------- مصالحة الرد مع نص الدرس (بدون أي نداء إضافي للموديل) ---------- */
const TASH = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
const ARL = /[\u0621-\u064A\u064B-\u0652\u0670\u06D6-\u06ED]/g;
const PARTICLES = new Set(("من في علي على عن الي إلى مع هذا هذه ذلك تلك التي الذي الذين هو هي هم كان كانت يكون تكون قد لقد ثم لكن بل ان أن إن لا لم لن ما هل أي كل بعض غير بين عند منذ حتى كما كذلك أيضا اما أما أو و ف ب ل ك يا").split(" "));
const stripAll = t => String(t || "").replace(TASH, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه");
const core = w => String(w || "").replace(/[^\u0621-\u064A\u064B-\u0652\u0670\u06D6-\u06ED]/g, "");
const keyOf = w => stripAll(core(w));
function variants(w) {
  const k = keyOf(w), out = [k];
  if (k.length > 4 && (k[0] === "و" || k[0] === "ف")) out.push(k.slice(1));
  if (k.length > 5 && k.startsWith("وال")) out.push(k.slice(3));
  return out;
}
function buildMap(text) {
  const m = new Map();
  for (const raw of String(text || "").split(/\s+/)) {
    const w = core(raw);
    if (w.length < 3) continue;
    const k = keyOf(w);                       // مفتاح دقيق فقط (بدون شيل و/ف) عشان ما نضيفش واو للكلمة
    if (k.length >= 3 && !m.has(k)) m.set(k, w);
  }
  return m;
}
function buildSet(text) {
  const set = new Set();
  for (const raw of String(text || "").split(/\s+/)) {
    const w = core(raw);
    if (w.length < 3) continue;
    for (const k of variants(w)) { if (k.length >= 3) set.add(k); }
  }
  return set;
}
function reconcile(ans, map) {
  return String(ans || "").split(/(\s+)/).map(w => {
    const c = core(w);
    if (c.length < 3) return w;
    const good = map.get(keyOf(c));
    if (!good || good === c) return w;
    if (good[0] !== c[0]) return w;            // ممنوع تغيير أول حرف (و/ف/ال)
    return w.replace(c, good);
  }).join("");
}
const diacCov = t => {
  const ar = (String(t).match(ARL) || []).join("");
  if (!ar.length) return 0;
  return (String(t).match(/[\u064B-\u0652]/g) || []).length / ar.length;
};
function uniform(t, keep) { return keep ? t : (diacCov(t) >= 0.6 ? t : String(t).replace(/[\u064B-\u0652\u0670]/g, "")); }
function known(set, w) { for (const v of variants(w)) if (set.has(v)) return true; return false; }
function unknowns(ans, set) {
  const out = [];
  for (const w of String(ans || "").split(/\s+/)) {
    const c = core(w), k = keyOf(c);
    if (k.length < 4 || PARTICLES.has(k)) continue;
    if (/^[يتن]/.test(k) && k.length <= 7) continue;
    if (/^(ال)?(لان|عندما|حيث|بينما|لكن|كلما|بعد|قبل|حتي)/.test(k)) continue;
    if (!known(set, c)) out.push(c);
  }
  return [...new Set(out)];
}
function badDigits(ans, text) {
  const toLat = x => x.replace(/[\u0660-\u0669]/g, d => String(d.charCodeAt(0) - 0x0660));
  const T = toLat(text), nums = String(ans || "").match(/[0-9\u0660-\u0669]+/g) || [];
  return nums.filter(n => T.indexOf(toLat(n)) < 0);
}
function polish(out, body) {
  const corpus = String(body.text || "") + " " + String(body.q || "");
  const map = buildMap(corpus), set = buildSet(corpus);
  const keep = String(body.keep || "") === "1";
  const fields = ["answer", "reason", "next"].map(k => uniform(reconcile(out[k] || "", map), keep));
  const all = fields.join(" ");
  // فحص الكلمات على «الإجابة» فقط (السبب والخطوة فيهم كلام تعليمي عام)، والأرقام على الكل
  const unk = unknowns(fields[0], set), bad = badDigits(all, String(body.text || ""));
  const maxUnk = Number(body.maxUnknown || 3);
  if (out.found !== false && (unk.length >= maxUnk || bad.length > 0)) {
    return { found: false, why: { unknowns: unk, badDigits: bad } };
  }
  return { found: out.found !== false, answer: fields[0], reason: fields[1], source: String(out.source || "").trim(), next: fields[2] };
}

export default {
  async fetch(req, env) {
    const allow = (env.ALLOW || "*").split(",").map(s => s.trim()).filter(Boolean);
    const origin = req.headers.get("Origin") || "";
    // طلب من غير Origin (سكربت/اختبار): مسموح بشرط وجود مفتاح العميل الصحيح
    const keyOk = !!env.CLIENT_KEY && req.headers.get("X-Nada-Key") === env.CLIENT_KEY;
    const ok = allow.includes("*") || allow.includes(origin) || (origin === "" && keyOk);
    const cors = {
      "Access-Control-Allow-Origin": ok ? (origin || "*") : "null",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, X-Nada-Key",
      "Access-Control-Max-Age": "86400"
    };
    const json = (o, s) => new Response(JSON.stringify(o), { status: s, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } });
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (req.method !== "POST" || !ok) return json({ error: "forbidden" }, 403);
    if (env.CLIENT_KEY && !keyOk) return json({ error: "unauthorized" }, 401);
    const ip = req.headers.get("CF-Connecting-IP") || "0";
    if (limited(ip, Number(env.PER_MIN || 20))) return json({ error: "rate" }, 429);
    let b;
    try { b = await req.json(); } catch { return json({ error: "bad json" }, 400); }
    if (!b || !b.q || !b.text) return json({ error: "missing" }, 400);
    if (String(b.q).length > 500 || String(b.text).length > 12000) return json({ error: "too big" }, 413);
    const model = env.MODEL || DEFAULT_MODEL;
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${env.GEMINI_KEY}`;
    const body = {
      contents: [{ role: "user", parts: [{ text: PROMPT(b) }] }],
      generationConfig: { temperature: 0.1, topP: 0.9, responseMimeType: "application/json", maxOutputTokens: 800 }
    };
    try {
      const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (!r.ok) return json({ error: "upstream", status: r.status }, 502);
      const j = await r.json();
      const txt = j?.candidates?.[0]?.content?.parts?.[0]?.text || "";
      let out = null;
      try { out = JSON.parse(txt); } catch { out = null; }
      if (!out || typeof out.answer !== "string") return json({ found: false }, 200);
      const clean = s => String(s || "").replace(/\s+/g, " ").trim();
      const p = polish({ found: out.found !== false, answer: clean(out.answer), reason: clean(out.reason), source: clean(out.source), next: clean(out.next) }, b);
      if (p.found === false && p.why) return json({ found: false }, 200);
      return json({ found: p.found, answer: p.answer, reason: p.reason, source: p.source, next: p.next }, 200);
    } catch (e) {
      return json({ error: "fetch failed" }, 502);
    }
  }
};
