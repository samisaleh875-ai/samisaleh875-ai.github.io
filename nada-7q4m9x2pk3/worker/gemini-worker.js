/* ندى — Worker وسيط لموديل Gemini. المفتاح سر على الـWorker، ممنوع في المتصفح.
   إعداد: wrangler secret put GEMINI_KEY   (واختياري: MODEL و ALLOW)
   النشر: wrangler deploy --name nada-ai */
const DEFAULT_MODEL = "gemini-3.5-flash-lite";
const PROMPT = (b) => `أنت مدرّس مصري لمادة الثانوية العامة، تشرح بالفصحى المشكولة.
قواعد صارمة:
1) اعتمد على نص الدرس المرفق فقط. ممنوع أي معلومة من خارجه.
2) لو الإجابة غير موجودة في النص، أعد {"found":false}.
3) ممنوع تغيير أي رقم أو تعريف أو قاعدة.
4) الإجابة في جملة أو جملتين واضحتين، ثم السبب، ثم الخطوة التالية.
5) الأرقام عربية-هندية (٠١٢٣٤٥٦٧٨٩) في النص العربي، والرموز الرياضية كما هي.
6) أعِد JSON فقط بهذا الشكل:
{"found":true,"answer":"…","reason":"…","source":"اسم المصدر والصفحة إن وُجد في النص","next":"…"}
سؤال الطالب: ${b.q}
عنوان الدرس: ${b.title}
المصدر: ${b.src}
نص الدرس:
${b.text}`;

export default {
  async fetch(req, env) {
    const allow = (env.ALLOW || "*").split(",").map(s => s.trim());
    const origin = req.headers.get("Origin") || "";
    const ok = allow.includes("*") || allow.includes(origin);
    const cors = {
      "Access-Control-Allow-Origin": ok ? (origin || "*") : "null",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Max-Age": "86400"
    };
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (req.method !== "POST" || !ok) return new Response(JSON.stringify({ error: "forbidden" }), { status: 403, headers: { ...cors, "Content-Type": "application/json" } });
    let b;
    try { b = await req.json(); } catch { return new Response(JSON.stringify({ error: "bad json" }), { status: 400, headers: { ...cors, "Content-Type": "application/json" } }); }
    if (!b || !b.q || !b.text) return new Response(JSON.stringify({ error: "missing" }), { status: 400, headers: { ...cors, "Content-Type": "application/json" } });
    if (String(b.q).length > 500 || String(b.text).length > 12000) return new Response(JSON.stringify({ error: "too big" }), { status: 413, headers: { ...cors, "Content-Type": "application/json" } });
    const model = env.MODEL || DEFAULT_MODEL;
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${env.GEMINI_KEY}`;
    const body = {
      contents: [{ role: "user", parts: [{ text: PROMPT(b) }] }],
      generationConfig: { temperature: 0.2, responseMimeType: "application/json", maxOutputTokens: 700 }
    };
    const t0 = Date.now();
    try {
      const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (!r.ok) return new Response(JSON.stringify({ error: "upstream", status: r.status }), { status: 502, headers: { ...cors, "Content-Type": "application/json" } });
      const j = await r.json();
      const txt = j?.candidates?.[0]?.content?.parts?.[0]?.text || "";
      let out;
      try { out = JSON.parse(txt); } catch { out = null; }
      if (!out || typeof out.answer !== "string") return new Response(JSON.stringify({ found: false }), { status: 200, headers: { ...cors, "Content-Type": "application/json" } });
      out.ms = Date.now() - t0;
      return new Response(JSON.stringify(out), { status: 200, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } });
    } catch (e) {
      return new Response(JSON.stringify({ error: "fetch failed" }), { status: 502, headers: { ...cors, "Content-Type": "application/json" } });
    }
  }
};
