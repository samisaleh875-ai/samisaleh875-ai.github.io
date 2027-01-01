# الأصول التقيلة على CDN — فرع منفصل + قاعدة واحدة

صور المصحف وكتب الـPDF هي اللي واخدة أغلب حجم المستودع. المستودع بيقترب من سقف
GitHub Pages الناعم (١ جيجا)، والنمو الجاي (٢–٥ جيجا) مش ممكن يبقى كله في الشجرة اللي
بتتنشر. الحل: الملفات دي بتعيش على **فرع `assets`** جوه نفس المستودع، والموقع بيبني من
`main` بس، والصور بتتخدّم من شبكة توصيل مجانية (jsDelivr) — كل مسار أصل بيتحل من
**متغيّر أساس واحد**.

ليه فرع مش مستودع تاني: GitHub Pages بيبني من `main`، فالشجرة المنشورة بتفضل صغيرة؛
والصور على الفرع التاني بتتخدّم من الـCDN. مفيش مستودع جديد ولا صلاحية جديدة.

## الأرقام

| المجموعة | ملفات | ميجا | الحالة |
|---|---:|---:|---|
| صور المصحف (`mushaf/madani` · `tajweed` · `hafs`) | 1,815 | 291.4 | ← على فرع `assets` |
| كتب PDF (`books/sira1.pdf` · `sira2.pdf`) | 2 | 35.4 | ← على فرع `assets` |
| APK (`app/` · `apps/` · `apk/`) | 11 | 37.1 | يفضل في `main` (سقف jsDelivr ٢٠ ميجا للملف، والتطبيق ٢٩.٤) |
| صوت محلي | 32 | 5.3 | يفضل (٥.١ ميجا منها جوّه حزمة التطبيق) |
| HTML | 5,679 | 194.1 | يفضل — هي الصفحات |
| JSON (تفسير وبحث) | 5,067 | 155.0 | يفضل — بيتحمّل وقت فتح الصفحة |
| صور تانية (كروت · معجم · هوية) | — | 53.7 | يفضل |
| CSS/JS/خطوط | 267 | 13.9 | يفضل — المسار الحرج |

**قبل:** 791.1 ميجا · **بعد:** 464.6 ميجا (‑41٪).

**سقف jsDelivr ٢٠ ميجا للملف** (مقاس: ١٨.٥ ميجا عدّى ٢٠٠، ٢٩.٤ ميجا رجّع ٤٠٣).
الـPDF الحاليين تحت السقف؛ أي كتاب أكبر من ٢٠ ميجا لازم يفضل على `main` أو GitHub Releases.

## الفرع

- الفرع: `assets` (بيتقرأ منه الـCDN **بوسم ثابت** زي `assets-20270102`) — بيتعمل من `main` (`git worktree add -b assets ../jannat-assets`)،
  يعني الملفات موجودة فيه أصلًا؛ `copy` بيتأكد من البصمات بس.
- نفس شكل المسارات بالحرف: `mushaf/madani/p001.png` · `books/sira1.pdf` — التحويل
  «القاعدة + نفس المسار»، والرجوع سحب الملفات لـ`main`.
- `mushaf/NOTICE.md` بيتنسخ معاهم (المصدر والترخيص).
- الصور بتتشال من `main` بعد التحقق، فالشجرة المنشورة تنزل ٣٢٦ ميجا، والـ`.git` ما بيكبرش
  (نفس الـblobs موجودة على الفرعين).

## القاعدة الواحدة

`tools/apply_asset_base.py` — سطرين:

```python
ASSET_REPO = "samisaleh875-ai/samisaleh875-ai.github.io"
ASSET_REF  = "assets-20270102"   # وسم ثابت، مش فرع متحرك
```

**ليه وسم مش فرع:** jsDelivr بيكاش الفرع (`@assets`) ساعات طويلة، فأي تحديث بيوصل متأخر
وسامي بيرفض حكاية «الكاش عندك قديم». الوسم ثابت للأبد: الرابط بيتغيّر لما الأصول تتغيّر،
فمفيش كاش قديم خالص. أي تغيير في الأصول = وسم جديد + تعديل `ASSET_REF` + تشغيل السكربت:

```bash
git -C ../jannat-assets tag assets-20270201 && git -C ../jannat-assets push origin assets-20270201
# عدّل ASSET_REF في tools/apply_asset_base.py، وبعدين:
python3 tools/apply_asset_base.py && python3 tools/apply_asset_base.py --check
```

بيولّد `js/jn-assets.js` (المتغيّر + حماية الصور) وبيستبدل أي بادئة CDN قديمة في الموقع كله.
**تبديل الـCDN = تعديل `BASE` + تشغيل السكربت** — مش بحث واستبدال في ٥٦٧٩ صفحة.

```bash
python3 tools/apply_asset_base.py            # يطبّق
python3 tools/apply_asset_base.py --check    # بوابة (ووركفلو asset-base-guard بيشغّلها)
```

## لو الـCDN وقع أو رجّع ٤٠٤

1. **jsDelivr** (`cdn.jsdelivr.net/gh/…@<وسم>/…`) — الأساس، مثبّت بإصدار.
2. **GitHub خام** (`raw.githubusercontent.com/…/<نفس الوسم>/…`) — نفس الملفات. أول فشل بيحوّل
   القاعدة كلها ويعيد تحميل اللي فشل.
3. **خانة بديلة** بدل أيقونة الصورة المكسورة + زرار «إعادة المحاولة».

## الأوفلاين (مهم — ده شرط سامي)

الصور بقت بره النطاق، فكاش الـservice worker القديم ما كانش هيمسكها. اتعمل الاتنين:

1. **حفظ تلقائي:** الـSW بيمسك طلبات `mushaf/` الجاية من الـCDN (jsDelivr أو GitHub خام)
   ويحفظها في كاش `mushaf-auto-v1` بـstale-while-revalidate، **سقف ٣٢٠ صفحة ≈ ٦٠ ميجا
   بـLRU** (الأقدم بيتشال). يعني اللي قارئه بيفضل متاح بدون نت.
2. **زرار «حمّل المصحف للقراءة بدون نت»** في `/mushaf/`: بينزّل طبعة حفص (webp، ~١٠٠ ك.ب
   للصفحة → ٦٠٤ صفحة ≈ ٦٠ ميجا) في كاش `mushaf-full-v1` على دفعات ٤، وبيوري النسبة،
   وبيكمّل من حيث ما وقف (بيتخطى المحفوظ)، وبيطلب `storage.persist()` عشان المتصفح
   ما يمسحوش. اختياري — الزائر اللي عايزه بيدوسه.

الكاشين اسمهم بلا بادئة `jn-` عشان ما يتمسحوش مع كل بناء جديد (الـ`activate` بيمسح
`jn-*` القديمة). مفتاح الإيقاف `/sw-off.txt` بيمسحهم معاهم.

النتيجة: اللي فتح صفحة أو نزّل المصحف بيقرأ بدون نت؛ اللي لسه ما فتحهوش محتاج نت —
وده أفضل من إن الشجرة تعدّي الجيجا.

## الترتيب والتحقق

```bash
python3 tools/migrate_assets_to_cdn.py status
python3 tools/migrate_assets_to_cdn.py branch --assets-dir ../jannat-assets
python3 tools/migrate_assets_to_cdn.py copy   --group pdf    --assets-dir ../jannat-assets
python3 tools/migrate_assets_to_cdn.py copy   --group mushaf --assets-dir ../jannat-assets
#   (دفع الفرع + الوسم: cd ../jannat-assets && git add -A && git commit && git push -u origin assets
#                      && git tag assets-20270102 && git push origin assets-20270102)
python3 tools/migrate_assets_to_cdn.py verify --group pdf      # ٢٠ رابط عشوائي لازم ٢٠٠
python3 tools/migrate_assets_to_cdn.py verify --group mushaf
python3 tools/migrate_assets_to_cdn.py prune  --group pdf    --assets-dir ../jannat-assets
python3 tools/migrate_assets_to_cdn.py prune  --group mushaf --assets-dir ../jannat-assets
```

`prune` بيرفض يشتغل قبل ما `verify` يعدّي (بصمة في `reports/cdn-verified.json`)، وبيكتب كل
حذف في `reports/allowlist.txt` بسطر يبدأ بـ`-` (بوابة النشر بتقبل الحذف المعلن صريح بس).

## اللي مابيتلمسش

`sitemap.xml` · `fresh-check.js` · `__jnLangSwitch` · المسار الحرج (CSS/JS/خطوط) ·
بيانات التفسير والبحث (JSON) · التطبيق (APK) وصوته.

`sw.js` اتلمس بحذر وبس في حاجتين: فرع كاش صور المصحف من الـCDN، ومسح الكاشين دول مع
مفتاح الإيقاف. كل سلوك تاني زي ما هو (الصفحات شبكة-أولًا، الأصول same-origin
stale-while-revalidate، الصوت والشيلدنج زي ما هم).

## التراجع

- تراجع كامل: `git revert` لكوميت الحذف — الملفات بترجع لـ`main`، والباتش بيحلّها محليًا تاني.
- تراجع الـCDN بس: غيّر `BASE` (مثلًا لـ`@main`) وشغّل السكربت.
