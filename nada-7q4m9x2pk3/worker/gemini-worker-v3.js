/* ندى — Worker وسيط لموديل Gemini (النسخة ٣: زي ٢ + يسمح بطلب من غير Origin لو المفتاح صح).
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
      return json({ found: out.found !== false, answer: clean(out.answer), reason: clean(out.reason), source: clean(out.source), next: clean(out.next) }, 200);
    } catch (e) {
      return json({ error: "fetch failed" }, 502);
    }
  }
};
