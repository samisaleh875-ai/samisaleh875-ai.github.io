/* ندى — خريطة الشعب والمواد. البيانات هنا مفصولة عن العرض:
   أي نقل مادة من شعبة لشعبة أو من «مجموع» لـ«خارج المجموع» بيتعمل هنا في سطر واحد،
   من غير ما نلمس app.js ولا أي كود عرض.

   exam: "core" = مادة ضمن المجموع · "extra" = مادة مقررة بس خارج المجموع
   track: sci = شعبة علمي · lit = شعبة أدبي · both = الاتنين · extra = مواد إضافية
   detail: تفصيل الشعبة لما يتأكد (sci_science / sci_math) */
window.NADA_TRACKS = {
  version: 1,
  updated: "2026-12-17",
  source: "قرار وزاري ٢٣٤ لسنة ٢٠٢٥ (ساري ٢٠٢٦/٢٠٢٧) + قرار سامي ١٧ ديسمبر ٢٠٢٦ بشأن الجيولوجيا",
  tracks: [
    { id: "sci", ar: "شعبة علمي", en: "SCIENCE TRACK" },
    { id: "lit", ar: "شعبة أدبي", en: "LITERARY TRACK" },
    { id: "extra", ar: "مواد إضافية", en: "MORE SUBJECTS" }
  ],
  subjects: {
    arabic: { track: "both", exam: "core" },
    english: { track: "both", exam: "core" },
    physics: { track: "sci", detail: "sci_science|sci_math", exam: "core" },
    chem: { track: "sci", detail: "sci_science|sci_math", exam: "core" },
    bio: { track: "sci", detail: "sci_science", exam: "core" },
    /* الجيولوجيا: رسميًا مش ضمن مجموع النظام الجديد، وسامي طلب تفضل موجودة.
       حاليًا تحت علمي علوم وموسومة «خارج المجموع». لو اتأكد إنها علمي رياضة، غيّر track هنا وبس. */
    geo: { track: "sci", detail: "sci_science", exam: "extra", note: "علمي علوم · خارج المجموع" },
    /* الرياضيات البحتة: مادة أساسية ضمن مجموع علمي رياضة (مش «إضافية»). */
    math: { track: "sci", detail: "sci_math", exam: "core" },
    hist: { track: "lit", exam: "core" },
    geog: { track: "lit", exam: "core" },
    stats: { track: "lit", exam: "core" },
    phil: { track: "lit", exam: "extra", note: "أدبي · خارج المجموع" }
  },
  /* مواد مقررة على شعبة ولم يُضَف محتواها بعد إلى data.js — تُسجَّل هنا حتى تُضاف،
     ليبقى النقص ظاهرًا في الخريطة بدل أن يختفي. */
  missing: [
    { id: "applied", ar: "الرياضيات التطبيقية (ديناميكا واستاتيكا)", track: "sci", detail: "sci_math", exam: "core", note: "علمي رياضة · المحتوى لم يُضَف بعد" }
  ],
  /* بتحقن الخريطة في بيانات التطبيق. العرض نفسه بيفضل في app.js. */
  apply: function (D) {
    if (!D || !D.subjects) return D;
    var self = this;
    D.subjects.forEach(function (s) {
      var m = self.subjects[s.id];
      if (!m) return;
      if (m.track) s.branch = m.track;
      s.exam = m.exam || "core";
      if (m.detail) s.detail = m.detail;
      if (m.note) s.note = m.note;
    });
    return D;
  },
  label: function (id) {
    var m = this.subjects[id] || {};
    var t = this.tracks.filter(function (x) { return x.id === (m.track || "extra"); })[0];
    return (t ? t.ar : "") + (m.exam === "extra" ? " · خارج المجموع" : " · ضمن المجموع");
  }
};
