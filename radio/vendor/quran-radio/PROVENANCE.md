# مصدر نواة التشغيل — melied/quran-radio

- **الريبو:** https://github.com/melied/quran-radio
- **الترخيص:** MIT (نص الترخيص في `LICENSE` بجانب الملف ده)
- **آخر كوميت وقت الاقتباس:** `2026-09-11` (feat: Chrome/Edge browser extension (MV3))
- **الملف المقتبس:** `public/preview.html` — قسم المشغّل داخل السكربت (الدوال: `startStream`, `stopStream`, `scheduleRetry`, `changeRadio`, `updateMediaSession`, `sleepSet`).

## اللي اتغيّر عندنا (radio/engine.js)

1. المحطات بقت تيجي من عناصر الصفحة المولّدة من `radio/stations.json`، مش من مصفوفة ثابتة في الكود.
2. إضافة دعم HLS (m3u8) عبر hls.js للبث الرسمي المصري — الأصل بيشتغل على mp3 بس.
3. إضافة مراقب تعليق (watchdog) للبث اللي بيسكت من غير حدث `error`.
4. الإيقاف بيشيل `src` ويعمل `load()` (إيقاف حقيقي مش pause مؤقت)، والتشغيل بيرجّع نفس المحطة.
5. نصوص عربية، ومن غير Font Awesome، والواجهة بتتحدّث بأحداث (`onState` / `onStation`).

كل ما سبق إضافة على نواة المشروع الأصلي؛ مفيش كود من أي مصدر تاني.
