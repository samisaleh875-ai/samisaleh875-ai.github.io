/* ==== js/i18n.js ==== */
/*! QI18N — لغات واجهة التطبيق. نص المصحف والتفسير وأسماء السور تبقى بالعربية دائمًا. */
(function () {
  'use strict';
  var KEY = 'qapp2.lang';
  /* اللغات المعروضة: العربية والإنجليزية فقط. الباقي لا يُعرض حتى تُترجم ترجمة كاملة
     ويراجعها متحدث أصلي — انظر docs/i18n-roadmap.md */
  var LANGS = [
    ['ar', 'العربية', 'rtl'], ['en', 'English', 'ltr']
  ];
  var D = {
    ar: {
      highLatNote: 'لا يوجد ليل حقيقي في هذه الفترة — اتبع مسجدك المحلي.', pickCity: 'اختر مدينتك', pickCityHint: 'اختر مدينتك أولًا لتحسب المواقيت بدقة.',
      appTitle: 'جَنَّة القرءان', index: 'فهرس', search: 'بحث', settings: 'الإعدادات',
      prev: '‹ السابقة', next: 'التالية ›', pageOf: 'صفحة {p} من {t}', sura: 'سورة', ayas: '{n} آية',
      indexTitle: 'فهرس السور', pray: 'مواقيت الصلاة', qibla: 'اتجاه القبلة',
      wardEmpty: 'لم يُفتح ورد اليوم بعد', wardOpen: 'افتح الورد', wardDone: 'تم الورد', wardDoneOk: 'تم ✓',
      wardLine: 'ورد اليوم: {n} آيات — من {f} إلى {t}', wardDoneToday: ' ✓ تم اليوم', streak: ' · أيام متتابعة: {n}',
      jumpPh: 'انتقل: رقم السورة أو سورة:آية (مثال ٢:٢٥٥)', jumpBtn: 'انتقال', jumpBad: 'الصيغة: سورة:آية — مثال ٢:٢٥٥',
      setTitle: 'الإعدادات', fontSize: 'حجم خط المصحف', fontName: 'الخط', digits: 'الأرقام', night: 'الوضع الليلي',
      on: 'مفعّل', off: 'مغلق', lang: 'اللغة', langNote: 'نص المصحف والتفسير وأسماء السور بالعربية.',
      noteTanzil: 'نص المصحف بالرسم العثماني من مشروع تنزيل (tanzil.net) بدون تغيير.',
      tafTitle: 'تفسير الجلالين', tafNote: 'تفسير الجلالين (المحلّي والسيوطي، القرن ١٥م) — النص من تنزيل، للاستخدام غير التجاري.',
      asbabTitle: 'سبب النزول', asbabNote: 'أسباب نزول القرآن — الواحدي (ت ٤٦٨هـ) — النص من الموسوعة القرآنية (quranpedia.net).',
      asbabMore: 'اقرأ بقية النص', asbabLess: 'اقصر النص',
      allLinks: 'كل رروابطي',
      tafMissing: 'لا يوجد نص تفسير لهذه الآية في الجلالين.', tafFail: 'تعذّر تحميل التفسير. تحقق من الاتصال.',
      searchTitle: 'بحث في المصحف', searchPh: 'اكتب كلمة أو جزء من آية (بدون تشكيل)', searchBtn: 'بحث',
      searchMin: 'اكتب حرفين على الأقل.', searchRes: 'نتائج: {n}{more}', searchMore: ' (أول ٦٠)', searchNone: 'لا توجد نتائج. جرّب كلمة أخرى.',
      prayTitle: 'مواقيت الصلاة', city: 'المدينة', nextPray: 'الصلاة القادمة: {n} {t}', remain: 'المتبقي {x}',
      dayOver: 'انتهت مواقيت اليوم — والفجر غدًا {t}', min: 'دقيقة', mins: 'دقائق', hour: 'ساعة', hours: 'ساعات', and: ' و',
      prayNote: 'الحساب على الجهاز بطريقة الهيئة المصرية العامة للمساحة (الفجر ١٩.٥°، العشاء ١٧.٥°، العصر ظل ١). قُورنت النتائج بـ AlAdhan لأربع مدن مصرية، والفرق الأقصى دقيقة واحدة.',
      qiblaTitle: 'اتجاه القبلة', qiblaDeg: 'القبلة {d}° من الشمال — {c}',
      qiblaNote: 'هذا الرقم زاوية القبلة من الشمال الحقيقي لمدينتك. وجّه الهاتف بالبوصلة حتى يكون الشمال أعلى الشاشة، ثم أدره حتى تصل إلى هذه الزاوية.',
      hijriToday: 'التاريخ الهجري',
      alertLbl: 'تنبيه الصلاة', alertBefore: 'التنبيه قبل الصلاة', alertAtAdhan: 'مع الأذان',
      calcMethod: 'طريقة الحساب:', calcMethodTail: 'وإن اختلف مسجدك أكثر من دقيقتين فاتبع مسجدك.',
      dShort: 'د',
      backupLbl: 'نسخة احتياطية', bkExport: 'صدّر', bkImport: 'استورد',
      bkNote: 'تشمل النسخة الإعدادات والورد وخطة الحفظ والمسبحة والمدينة والتنبيه، ولا تشمل التلاوات المحمَّلة.',
      bkConfirm: 'سيستبدل الاستيراد بياناتك الحالية ({n} إعداد). هل نُكمل؟',
      bkFail: 'الملف ليس نسخة احتياطية صالحة للتطبيق.',
      guideStep: 'الخطوة {n} من ثلاث خطوات', guideNext: 'التالي', guideBack: 'السابق', guideSkip: 'تخطَّ التعريف',
      guideLabel: 'دليل البدء', guideReplay: 'اعرض الدليل', guideOpen: 'افتح المصحف',
      guideTitle1: 'جَنَّة القرءان', guideBody1: 'اقرأ القرآن واستمع إليه، واطّلع على مواقيت الصلاة واتجاه القبلة.',
      guideTitle2: 'من أين تبدأ؟', guideBody2: 'اختر «المصحف» للقراءة، أو «القبلة» لمعرفة الاتجاه. تجد الأذكار وركن الأطفال في «المزيد».',
      guideTitle3: 'ابدأ القراءة', guideBody3: 'اضغط «افتح المصحف» للبدء. وللقراءة بخط أكبر، غيّر حجم الخط من الإعدادات.',
      tsmIntro: 'التسميع اختياري. يقارن التطبيق ما يتعرّف عليه من تلاوتك بنص الآيات، على جهازك دون إرسال الصوت.',
      tsmLight: 'تنزيل النموذج الخفيف', tsmLightInfo: 'نحو ٦٣ ميغابايت للنموذج. ابدأ به لتجربة التسميع بأقل تنزيل.',
      tsmFull: 'تنزيل النموذج الأكبر', tsmFullInfo: 'نحو ١٠٣ ميغابايت للنموذج. خيار إضافي، ولا يلزم تنزيله مع النموذج الخفيف.',
      tsmRuntime: 'قد يتطلّب التشغيل الأول تنزيل ملفات مساندة أيضًا. يُفضّل استخدام شبكة لاسلكية.',
      tsmSkip: 'المتابعة دون تنزيل', tsmSwitch: 'اختيار نموذج آخر',
      tsmNoticeLead: 'الملاحظات آلية.', tsmNotice: 'قد يخطئ التطبيق في التعرّف على الكلمات. لا يقيّم التجويد، ولا يغني عن معلّمٍ يستمع إلى تلاوتك.',
      asmaTitle: 'أسماء الله الحسنى',
      meccan: 'مكية', medinan: 'مدنية',
      curPray: 'الوقت الحالي: {n} {t}', afterSunrise: 'الفترة الحالية: بين الشروق والظهر',
      starsCount: 'النجوم: {n}', suraNumber: 'السورة {n}', ayahNumber: 'الآية {n}', ayahCountLabel: 'عدد الآيات: {n}',
      countInRound: 'عدد التسبيحات في الدورة', pixelUnit: 'بكسل',
      fastingTitle: 'صيام التطوع',
      fastingNote: 'الأيام المستحبة: الاثنان والخميس، والأيام البيض ١٣ و١٤ و١٥ من كل شهر هجري. هذه مواعيد لا فتوى، والأحاديث بمصادرها أسفل القائمة.',
      shnote: 'الموقع لا يُفتي، يُرجى الرجوع إلى أهل العلم.',
      midNight: 'منتصف الليل', lastThird: 'الثلث الأخير من الليل',
      fastMon: 'اثنين', fastThu: 'خميس', fastWhite: 'بيض',
      fastingSrcH: 'المصادر',
      fastingSrc1: 'صحيح مسلم ١١٦٢ — صيام الاثنين والخميس وثلاثة أيام من كل شهر وعرفة وعاشوراء',
      fastingSrc2: 'سنن أبي داود ٢٤٤٩ — الأيام البيض: ⁦١٣، ١٤، ١٥⁩ (صححه الألباني)',
      qadaTitle: 'قضاء الصلوات',
      qadaNote: 'اكتب ما فاتك دون حسابات معقدة: السنة ٣٥٤ يومًا والشهر ٣٠ يومًا. الحساب تقريبي، فاضبطه على ما تتأكد منه.',
      qadaYears: 'سنين', qadaMonths: 'شهور', qadaDays: 'أيام',
      qadaTotal: 'المجموع: {n} يوم',
      qadaOne: 'أتممت واحدة', qadaReset: 'ابدأ من جديد',
      asmaFail: 'تعذّر تحميل الأسماء. تحقق من الاتصال.',
      asmaAttribution: 'قال رسول الله صلى الله عليه وسلم:',
      asmaHadith: '«إِنَّ لِلَّهِ تِسْعَةً وَتِسْعِينَ اسْمًا، مِائَةً إِلَّا وَاحِدًا، مَنْ أَحْصَاهَا دَخَلَ الْجَنَّةَ».',
      asmaBukhari: 'البخاري (٢٧٣٦)', asmaMuslim: 'مسلم (٢٦٧٧)',
      asmaNotice: 'لم يَسْرُد الحديثُ الصحيحُ الأسماءَ واحدًا واحدًا. والقائمةُ الآتيةُ من روايةِ الترمذي (٣٥٠٧)، وقد اختلف أهلُ العلم في ثبوتِ سردِ الأسماءِ فيها.',
      asmaSource: 'رواية الترمذي (٣٥٠٧)', asmaSrcHadith: 'أصل الحديث في', asmaSrcAnd: 'و',
      asmaNote: 'اضغط على أي اسم للبحث عنه في المصحف.',
      alertTestLbl: 'جرّب التنبيه', alertTestBtn: 'جرّب',
      adhanLbl: 'صوت الأذان', adhanTestLbl: 'تجربة صوت الأذان', adhanPlay: 'تشغيل', adhanStop: 'إيقاف',
      adhanBar: 'الأذان الآن: {n}', adhanOnLbl: 'تشغيل الأذان عند دخول الوقت',
      adhanN1: 'هادئ', adhanN2: 'مقامات', adhanN3: 'مسجد', adhanN4: 'المسجد النبوي',
      adhanLic1: 'الرخصة: CC0 (ملكية عامة) — تسجيل «Beautiful adhan» لصاحبه Adam-synagda على ويكيميديا كومنز.',
      adhanLic2: 'الرخصة: CC BY-SA ٤.٠ — تسجيل Andrewler على ويكيميديا كومنز (يلزم ذكر المصدر والرخصة).',
      adhanLic3: 'الرخصة: CC BY-SA ٤.٠ — تسجيل Esetok من مسجد ماتاي قوقان أولي في شالقار بكازاخستان، على ويكيميديا كومنز (يلزم ذكر المصدر والرخصة).',
      adhanLic4: 'الرخصة: CC BY 3.0 — تسجيل رافعه ejaz215 على فري ساوند وواصفه أنه من المسجد النبوي، دون تأكيد مستقل من مصدر آخر (يلزم ذكر المصدر والرخصة).',
      adhanDl: 'جارٍ تنزيل الصوت…',
      adhanDlOk: 'الصوت محفوظ على الجهاز ويعمل دون إنترنت.',
      adhanDlFail: 'تعذّر تنزيل الصوت. تحقّق من الاتصال ثم اختره مرة أخرى.',
      adhanFallback: 'الملف المختار غير متاح الآن، فيُشغَّل صوت المسجد النبوي المحفوظ داخل التطبيق.',
      adhanNote: 'يُشغَّل صوت الأذان عند دخول وقت الصلاة ما دام التطبيق مفتوحًا أو في تبويب في الخلفية، وهو مستقل عن تنبيه الصلاة. الملفات ١–٣ تُنزَّل مرة واحدة عند أول اختيار ثم تعمل دون إنترنت؛ وملف المسجد النبوي محفوظ داخل التطبيق.',
      alertTitle: 'حان وقت صلاة {n}', alertBody: '{n} {t} · {c}', alertBeforeMin: 'قبلها {x} دقيقة',
      alertTestBody: 'هذه تجربة. سيصلك التنبيه الحقيقي مع كل صلاة.',
      alertNote: 'يعمل التنبيه والتطبيق مفتوح أو في تبويب في الخلفية. وإذا أُغلق التطبيق تمامًا فلا يسمح المتصفح بأي تنبيه دون خادم، وهذا حدُّ المتصفح لا التطبيق.',
      alertNoteDenied: 'الإشعارات مرفوضة من إعدادات المتصفح. سيظهر التنبيه داخل التطبيق فقط. وإن أردته، افتح إعدادات الموقع في المتصفح واسمح بالإشعارات.',
      tasbihTitle: 'المسبحة', tasbihHint: 'اضغط هنا للتسبيح', tasbihReset: 'ابدأ من جديد',
      tasbihRound: 'الدورات: {a} من {b}', tasbihTotal: 'الإجمالي: {n}',
      tasbihNote: 'المسبحة أداة عدّ فقط. وصيغة الأذكار كما هي في «حصن المسلم» على hisnmuslim.com',
      footer: 'نص القرآن من مشروع تنزيل — رسم عثماني، إصدار النص ١.١',
      linksTitle: 'روابط قرآنية', jannat: 'موقع جنة القرءان', radio: 'إذاعة القرآن الكريم', radioNote: 'بث مباشر لتلاوة القرآن الكريم فقط. المصدر: mp3quran.net',
      failLoad: 'تعذّر تحميل نص المصحف. تأكد من الاتصال ثم أعد تحميل الصفحة.', close: 'إغلاق',
      fajr: 'الفجر', sunrise: 'الشروق', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء',
      recite: 'تلاوة', reciteTitle: 'تلاوة', reciterLbl: 'المقرئ', surahLbl: 'السورة', reciteNote: 'التلاوات من mp3quran.net. ويمكنك تنزيل السورة على الجهاز مرة واحدة ثم سماعها دون اتصال. المصدر: mp3quran.net',
      recDlBtn: 'حمّل السورة على الجهاز', recDlWait: 'جاري التحميل…', recDlDone: 'محفوظة على الجهاز ✓',
      recDlNone: 'لا توجد تلاوات محمَّلة على الجهاز',
      recDlStat: 'محفوظة على الجهاز: {n} سورة · {s} ميجا',
      recDlFail: 'تعذّر إكمال التحميل. تحقق من الاتصال وأعد المحاولة.',
      recDlClear: 'امسح التلاوات المحملة',
      wardToday: 'ورد اليوم: {n} آيات', wardRange: 'من {f} إلى {t}',
      installLbl: 'تثبيت التطبيق', installBtn: 'ثبّت', shareLbl: 'مشاركة', shareBtn: 'شارك', shareCopied: 'تم نسخ الرابط', installHint: 'من قائمة المتصفح ⋮ اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».',
      sourceNote: 'يُوزَّع التطبيق من موقعه الرسمي فقط، لا من أي متجر تطبيقات.',
      am: 'صباحًا', pm: 'مساءً', clockLbl: 'نظام الوقت',
      hifzBtn: 'خطة الحفظ', hifzTitle: 'خطة الحفظ', hifzPer: 'كم آية في اليوم؟', hifzDone: 'المحفوظ', hifzLast: 'آخر موضع', hifzWard: 'وِرد اليوم: {f}، من الآية {a} إلى {b}.', hifzOpen: 'افتح السورة واقرأ', hifzMark: 'حفظت وِرد اليوم', hifzReset: 'ابدأ من جديد', hifzFinished: 'أتممت المصحف كاملًا — ما شاء الله. اضغط «ابدأ من جديد» إن أردت الإعادة.', hifzTips: 'أسهل طريقة: استمع إلى الآية من التلاوة، ثم اقرأها بصوت مسموع خمس مرات، ثم غطِّها وحاول تلاوتها دون نظر. واربط كل يوم بوقت ثابت (بعد الفجر مثلًا) حتى لا تنساه.', adhkarBtn: 'الأذكار', adhkarTitle: 'الأذكار', adhkarNote: 'أذكار اليوم من كتاب «حصن المسلم من أذكار الكتاب والسنة» للشيخ سعيد بن علي بن وهف القحطاني، والكتاب منشور كامل على موقعه الرسمي. هذه النسخة لا تتضمن نص الأذكار: الكتاب لمؤلفه وناشره، ولم تصل موافقة إعادة النشر بعد. لقراءة الأذكار افتح موقع الكتاب.',
      hifzWard2: 'وِرد اليوم: من {f} {a} إلى {g} {b}.',
    },
    en: {
      highLatNote: 'There is no real night at this time of year — follow your local mosque.', pickCity: 'Choose your city', pickCityHint: 'Choose your city first so the times are calculated correctly.',
      appTitle: 'Jannat Al-Quran', index: 'Index', search: 'Search', settings: 'Settings',
      prev: '‹ Previous', next: 'Next ›', pageOf: 'Page {p} of {t}', sura: 'Surah', ayas: '{n} verses',
      indexTitle: 'Surah index', pray: 'Prayer times', qibla: 'Qibla direction',
      wardEmpty: 'You haven\u2019t opened today\u2019s portion yet', wardOpen: 'Open today\u2019s portion', wardDone: 'Mark done', wardDoneOk: 'Done ✓',
      wardLine: 'Today\u2019s portion: {n} verses — from {f} to {t}', wardDoneToday: ' ✓ done today', streak: ' · day streak: {n}',
      jumpPh: 'Go to surah number or surah:verse (e.g. 2:255)', jumpBtn: 'Go', jumpBad: 'Format: surah:verse — e.g. 2:255',
      setTitle: 'Settings', fontSize: 'Mushaf font size', fontName: 'Font', digits: 'Numerals', night: 'Night mode',
      on: 'On', off: 'Off', lang: 'Language', langNote: 'Quran text, tafsir and surah names stay in Arabic.',
      noteTanzil: 'Mushaf text in Uthmani script from the Tanzil project (tanzil.net), unchanged.',
      tafTitle: 'Tafsir al-Jalalayn', tafNote: 'Tafsir al-Jalalayn (al-Mahalli & al-Suyuti, 15th c.) — text from Tanzil, non-commercial use. The commentary text itself is Arabic only.',
      asbabTitle: 'Occasion of revelation', asbabNote: 'Asbab al-Nuzul by al-Wahidi (d. 468 AH) — text from Quranpedia (quranpedia.net).',
      asbabMore: 'Read the rest', asbabLess: 'Show less',
      allLinks: 'All my links',
      tafMissing: 'No Jalalayn text for this verse.', tafFail: 'Could not load the tafsir. Check your connection.',
      searchTitle: 'Search the Quran', searchPh: 'Type a word or part of a verse (no diacritics)', searchBtn: 'Search',
      searchMin: 'Type at least two letters.', searchRes: 'Results: {n}{more}', searchMore: ' (first 60)', searchNone: 'No results. Try another word.',
      prayTitle: 'Prayer times', city: 'City', nextPray: 'Next prayer: {n} {t}', remain: '{x} left',
      dayOver: 'Today\u2019s times are done — tomorrow Fajr {t}', min: 'minute', mins: 'minutes', hour: 'hour', hours: 'hours', and: ' and ',
      prayNote: 'Computed on the device with the Egyptian General Authority of Survey method (Fajr 19.5°, Isha 17.5°, Asr factor 1). Checked against AlAdhan for four Egyptian cities; max difference one minute.',
      qiblaTitle: 'Qibla direction', qiblaDeg: 'Qibla {d}° from true north — {c}',
      qiblaNote: 'This is the qibla bearing from true north for your city. Point the phone\u2019s compass north, then turn until you reach this bearing.',
      hijriToday: 'Hijri date',
      alertLbl: 'Prayer alert', alertBefore: 'Alert before prayer', alertAtAdhan: 'At the adhan',
      calcMethod: 'Calculation method:', calcMethodTail: 'If your mosque differs by more than two minutes, follow your mosque.',
      dShort: 'min',
      backupLbl: 'Backup', bkExport: 'Export', bkImport: 'Import',
      bkNote: 'The backup covers settings, the daily portion, the memorisation plan, the counter, the city and the prayer alert. Downloaded recitations are not included.',
      bkConfirm: 'Importing will replace your current data ({n} items). Continue?',
      bkFail: 'That file is not a valid backup for this app.',
      guideStep: 'Step {n} of 3', guideNext: 'Next', guideBack: 'Back', guideSkip: 'Skip the guide',
      guideLabel: 'Getting started', guideReplay: 'Show the guide', guideOpen: 'Open the Quran',
      guideTitle1: 'Quran and Qibla', guideBody1: 'Read and listen to the Quran, check prayer times, and find the qibla.',
      guideTitle2: 'Where to start', guideBody2: 'Open Quran to read or Qibla to find its direction. Adhkar and the kids’ corner are in More.',
      guideTitle3: 'Start reading', guideBody3: 'Tap Open the Quran to start. To read larger text, change the font size in Settings.',
      tsmIntro: 'Recitation checking is optional. The app compares recognized words with the ayahs on your device without uploading your voice.',
      tsmLight: 'Download the light model', tsmLightInfo: 'About 63 MB for the model. Start here to try recitation checking with a smaller download.',
      tsmFull: 'Download the larger model', tsmFullInfo: 'About 103 MB for the model. This is an alternative; you do not need both models.',
      tsmRuntime: 'The first run may also download supporting files. Wi-Fi is recommended.',
      tsmSkip: 'Continue without downloading', tsmSwitch: 'Choose another model',
      tsmNoticeLead: 'Feedback is automated.', tsmNotice: 'The app can mishear words. It does not assess tajwid or replace a teacher listening to your recitation.',
      asmaTitle: 'The Beautiful Names of Allah',
      meccan: 'Meccan', medinan: 'Medinan',
      curPray: 'Current prayer: {n} {t}', afterSunrise: 'Current period: Between sunrise and Dhuhr',
      starsCount: 'Stars: {n}', suraNumber: 'Surah {n}', ayahNumber: 'Ayah {n}', ayahCountLabel: 'Ayahs: {n}',
      countInRound: 'Count in this round', pixelUnit: 'px',
      fastingTitle: 'Voluntary fasting',
      fastingNote: 'The recommended days: Mondays and Thursdays, and the white days (13, 14 and 15 of each Hijri month). These are dates, not a ruling, and the hadith sources are under the list.',
      shnote: "This site does not issue fatwas. Please refer to qualified scholars.",
      midNight: 'Midnight', lastThird: 'Last third of the night',
      fastMon: 'Monday', fastThu: 'Thursday', fastWhite: 'White day',
      fastingSrcH: 'Sources',
      fastingSrc1: 'Sahih Muslim 1162: fasting Mondays and Thursdays, three days each month, Arafah and Ashura',
      fastingSrc2: 'Sunan Abi Dawud 2449: the white days, 13, 14 and 15 (graded Sahih by al-Albani)',
      qadaTitle: 'Missed prayers',
      qadaNote: 'Enter what you missed. The count uses a 354-day year and a 30-day month, so it is an estimate; adjust it to what you are sure of.',
      qadaYears: 'Years', qadaMonths: 'Months', qadaDays: 'Days',
      qadaTotal: 'Total: {n} days',
      qadaOne: 'One done', qadaReset: 'Start over',
      asmaFail: 'Could not load the names. Check your connection.',
      asmaAttribution: 'The Messenger of Allah, peace and blessings be upon him, said:',
      asmaHadith: '“Allah has ninety-nine names, one hundred less one. Whoever enumerates them will enter Paradise.”',
      asmaBukhari: 'Al-Bukhari (2736)', asmaMuslim: 'Muslim (2677)',
      asmaNotice: 'The authentic hadith does not list the names one by one. The list below comes from a narration in At-Tirmidhi (3507). Scholars have differed on whether the list itself is established.',
      asmaSource: 'At-Tirmidhi’s narration (3507)', asmaSrcHadith: 'The hadith is found in', asmaSrcAnd: 'and ',
      asmaNote: 'Tap any name to search for it in the Quran.',
      alertTestLbl: 'Test the alert', alertTestBtn: 'Test',
      adhanLbl: 'Adhan sound', adhanTestLbl: 'Test the adhan sound', adhanPlay: 'Play', adhanStop: 'Stop',
      adhanBar: 'Adhan now: {n}', adhanOnLbl: 'Play the adhan at prayer time',
      adhanN1: 'Calm', adhanN2: 'Maqamat', adhanN3: 'Mosque', adhanN4: 'Prophet\u2019s Mosque',
      adhanLic1: 'Licence: CC0 (public domain) \u2014 \u201cBeautiful adhan\u201d by Adam-synagda on Wikimedia Commons.',
      adhanLic2: 'Licence: CC BY-SA 4.0 \u2014 recording by Andrewler on Wikimedia Commons (credit and licence required).',
      adhanLic3: 'Licence: CC BY-SA 4.0 \u2014 recording by Esetok at the Matey Qoqanuly mosque, Shalkar, Kazakhstan, on Wikimedia Commons (credit and licence required).',
      adhanLic4: 'Licence: CC BY 3.0 \u2014 recording uploaded by ejaz215 on Freesound, described by its uploader as being from the Prophet\u2019s Mosque, without independent confirmation (credit and licence required).',
      adhanDl: 'Downloading the sound\u2026',
      adhanDlOk: 'The sound is saved on the device and works offline.',
      adhanDlFail: 'The sound could not be downloaded. Check the connection and select it again.',
      adhanFallback: 'The chosen file is unavailable now, so the adhan bundled in the app plays instead.',
      adhanNote: 'The adhan plays when the prayer time begins while the app is open or in a background tab, independently of the prayer alert. Files 1\u20133 download once on first selection and then work offline; the Prophet\u2019s Mosque file is bundled in the app.',
      alertTitle: 'Time for {n}', alertBody: '{n} {t} · {c}', alertBeforeMin: '{x} minutes before',
      alertTestBody: 'This is a test. The real alert comes with every prayer.',
      alertNote: 'The alert works while the app is open or in a tab behind. Once you fully close the app the browser blocks notifications without a server. That is the browser limit, not the app.',
      alertNoteDenied: 'Notifications are blocked in the browser settings. The alert will only show inside the app. To get it, open the site settings in the browser and allow notifications.',
      tasbihTitle: 'Tasbih counter', tasbihHint: 'Tap here to count', tasbihReset: 'Start over',
      tasbihRound: 'Rounds: {a} of {b}', tasbihTotal: 'Total: {n}',
      tasbihNote: 'The counter just counts. The dhikr wording is as it appears in Hisn al-Muslim on hisnmuslim.com',
      footer: 'Quran text from the Tanzil project — Uthmani script, text edition 1.1',
      linksTitle: 'Quran links', jannat: 'Jannat al-Quran site', radio: 'Quran radio', radioNote: 'Live Quran recitation only. Source: mp3quran.net',
      failLoad: 'Could not load the Quran text. Check your connection and reload the page.', close: 'Close',
      fajr: 'Fajr', sunrise: 'Sunrise', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha',
      recite: 'Recitation', reciteTitle: 'Recitation', reciterLbl: 'Reciter', surahLbl: 'Surah', reciteNote: 'Recitations come from mp3quran.net. You can save a surah on the device once and listen without internet. Source: mp3quran.net',
      recDlBtn: 'Save this surah on the device', recDlWait: 'Downloading…', recDlDone: 'Saved on the device ✓',
      recDlNone: 'No recitations saved on the device',
      recDlStat: 'Saved on the device: {n} · {s} MB',
      recDlFail: 'The download could not finish. Check your connection and try again.',
      recDlClear: 'Delete saved recitations',
      wardToday: 'Today\u2019s portion: {n} verses', wardRange: 'from {f} to {t}',
      installLbl: 'Install app', installBtn: 'Install', shareLbl: 'Share', shareBtn: 'Share', shareCopied: 'Link copied', installHint: 'From the browser menu ⋮ choose \u201cInstall app\u201d or \u201cAdd to Home screen\u201d.',
      sourceNote: 'The app is distributed only from its official website, not from any app store.',
      am: 'AM', pm: 'PM', clockLbl: 'Time format',
      hifzBtn: 'Memorisation plan', hifzTitle: 'Memorisation plan', hifzPer: 'Verses per day', hifzDone: 'Memorised', hifzLast: 'Last position', hifzWard: 'Today\u2019s portion: {f}, verses {a} to {b}.', hifzOpen: 'Open the surah and read', hifzMark: 'I memorised today\u2019s portion', hifzReset: 'Start over', hifzFinished: 'You have completed the whole Quran. Press \u201cStart over\u201d to begin again.', hifzTips: 'Easiest way: listen to the recitation, read the verse aloud five times, then cover it and try to say it without looking. Attach it to a fixed time each day so you do not forget.', adhkarBtn: 'Adhkar', adhkarTitle: 'Adhkar', adhkarNote: 'The adhkar of the day come from \u201cHisn al-Muslim\u201d by Sheikh Saeed ibn Ali ibn Wahf al-Qahtani, published in full on his official site. This version does not contain the adhkar text: the book belongs to its author and publisher and republication permission has not arrived yet. To read the adhkar, open the book\u2019s site.',
      hifzWard2: 'Today\u2019s portion: from {f} {a} to {g} {b}.',
    },
    ur: {
      highLatNote: 'اس وقتِ سال میں حقیقی رات نہیں ہوتی — اپنی مقامی مسجد کی پیروی کریں۔', pickCity: 'اپنا شہر منتخب کریں', pickCityHint: 'پہلے اپنا شہر منتخب کریں تاکہ اوقات درست ہوں۔',
      appTitle: 'قرآن کریم', index: 'فہرست', search: 'تلاش', settings: 'ترتیبات',
      prev: '‹ پچھلا', next: 'اگلا ›', pageOf: 'صفحہ {p} از {t}', sura: 'سورہ', ayas: '{n} آیات',
      indexTitle: 'سورتوں کی فہرست', pray: 'نماز کے اوقات', qibla: 'قبلہ کی سمت',
      wardEmpty: 'آج کا وظیفہ ابھی نہیں کھولا', wardOpen: 'آج کا وظیفہ کھولیں', wardDone: 'مکمل', wardDoneOk: 'مکمل ✓',
      wardLine: 'آج کا وظیفہ: {n} آیات — {f} سے {t} تک', wardDoneToday: ' ✓ آج مکمل', streak: ' · مسلسل دن: {n}',
      jumpPh: 'سورہ نمبر یا سورہ:آیت (مثلاً ٢:٢٥٥)', jumpBtn: 'جائیں', jumpBad: 'صیغہ: سورہ:آیت — مثلاً ٢:٢٥٥',
      setTitle: 'ترتیبات', fontSize: 'مصحف فونٹ سائز', fontName: 'فونٹ', digits: 'ہندسے', night: 'رات کا موڈ',
      on: 'آن', off: 'آف', lang: 'زبان', langNote: 'قرآن، تفسیر اور سورتوں کے نام عربی میں ہی رہیں گے۔',
      noteTanzil: 'مصحف کا متن عثمانی رسم میں تنزیل پروجیکٹ (tanzil.net) سے، بغیر تبدیلی۔',
      tafTitle: 'تفسیر جلالین', tafNote: 'تفسیر جلالین (محلی و سیوطی، ١٥ویں صدی) — متن تنزیل سے، غیر تجارتی استعمال۔',
      asbabTitle: 'سببِ نزول', asbabNote: 'اسباب نزول القرآن — واحدی (٤٦٨ھ) — متن الموسوعۃ القرآنیۃ (quranpedia.net) سے۔',
      asbabMore: 'باقی متن پڑھیں', asbabLess: 'کم دکھائیں',
      allLinks: 'میرے تمام روابط',
      tafMissing: 'اس آیت کی تفسیر جلالین میں موجود نہیں۔', tafFail: 'تفسیر لوڈ نہیں ہو سکی۔ کنکشن چیک کریں۔',
      searchTitle: 'قرآن میں تلاش', searchPh: 'کوئی لفظ یا آیت کا حصہ لکھیں (بغیر اعراب)', searchBtn: 'تلاش',
      searchMin: 'کم از کم دو حروف لکھیں۔', searchRes: 'نتائج: {n}{more}', searchMore: ' (پہلے ٦٠)', searchNone: 'کوئی نتیجہ نہیں۔ دوسرا لفظ آزمائیں۔',
      prayTitle: 'نماز کے اوقات', city: 'شہر', nextPray: 'اگلی نماز: {n} {t}', remain: '{x} باقی',
      dayOver: 'آج کے اوقات ختم — کل فجر {t}', min: 'منٹ', mins: 'منٹ', hour: 'گھنٹہ', hours: 'گھنٹے', and: ' اور ',
      prayNote: 'حساب موبائل پر مصری جنرل اتھارٹی آف سروے کے طریقے سے (فجر ١٩.٥°، عشاء ١٧.٥°، عصر ظل ١)۔ چار مصری شہروں میں AlAdhan سے موازنہ، زیادہ سے زیادہ ایک منٹ فرق۔',
      qiblaTitle: 'قبلہ کی سمت', qiblaDeg: 'قبلہ {d}° حقیقی شمال سے — {c}',
      qiblaNote: 'یہ آپ کے شہر کے لیے حقیقی شمال سے قبلہ کا زاویہ ہے۔ موبائل کا کمپاس شمال پر رکھیں، پھر اس زاویے تک گھمائیں۔',
      footer: 'قرآن کا متن تنزیل پروجیکٹ سے — عثمانی رسم، نسخہ ١.١',
      linksTitle: 'قرآنی روابط', jannat: 'جنت القرآن ویب سائٹ', radio: 'قرآن ریڈیو', radioNote: 'صرف قرآن کی براہِ راست تلاوت۔ ماخذ: mp3quran.net',
      failLoad: 'قرآن کا متن لوڈ نہیں ہو سکا۔ کنکشن چیک کر کے صفحہ دوبارہ کھولیں۔', close: 'بند کریں',
      fajr: 'فجر', sunrise: 'طلوعِ آفتاب', dhuhr: 'ظہر', asr: 'عصر', maghrib: 'مغرب', isha: 'عشاء',
      recite: 'تلاوت', reciteTitle: 'تلاوت', reciterLbl: 'قاری', surahLbl: 'سورہ', reciteNote: 'تلاوتیں mp3quran.net سے براہِ راست، کوئی ڈاؤن لوڈ یا محفوظ نہیں۔ ماخذ: mp3quran.net',
      wardToday: 'آج کا وظیفہ: {n} آیات', wardRange: '{f} سے {t} تک',
      installLbl: 'ایپ انسٹال کریں', installBtn: 'انسٹال', shareLbl: 'شیئر', shareBtn: 'شیئر', shareCopied: 'لنک کاپی ہو گیا', installHint: 'براؤزر مینو ⋮ سے «ایپ انسٹال کریں» یا «ہوم اسکرین پر شامل کریں» منتخب کریں۔',
      sourceNote: 'ایپ صرف اپنی سرکاری ویب سائٹ سے دستیاب ہے، کسی ایپ اسٹور سے نہیں۔',
      am: 'صبح', pm: 'شام', clockLbl: 'وقت کی صورت',
      hifzBtn: 'حفظ کا منصوبہ',
      hifzTitle: 'حفظ کا منصوبہ',
      hifzPer: 'روزانہ کتنی آیات؟',
      hifzDone: 'محفوظ',
      hifzLast: 'آخری مقام',
      hifzWard: 'آج کا وظیفہ: {f}، آیت {a} سے {b} تک۔',
      hifzWard2: 'آج کا وظیفہ: {f} {a} سے {g} {b} تک۔',
      hifzOpen: 'سورہ کھول کر پڑھیں',
      hifzMark: 'آج کا وظیفہ حفظ ہو گیا',
      hifzReset: 'نئے سرے سے شروع کریں',
      hifzFinished: 'ماشاءاللہ، پورا قرآن مکمل۔ دوبارہ کے لیے «نئے سرے سے شروع کریں» دبائیں۔',
      hifzTips: 'آسان طریقہ: تلاوت سے آیت سنیں، اسے بلند آواز سے پانچ بار پڑھیں، پھر ڈھانپ کر بغیر دیکھے کہنے کی کوشش کریں۔ روزانہ ایک مقرر وقت (مثلاً فجر کے بعد) سے جوڑ دیں تاکہ بھول نہ جائیں۔',
      adhkarBtn: 'اذکار',
      adhkarTitle: 'اذکار',
      adhkarNote: 'دن کے اذکار کتاب «حصن المسلم من أذكار الكتاب والسنة» از شیخ سعید بن علی بن وہف القحطانی سے ہیں، اور کتاب اپنی سرکاری سائٹ پر مکمل شائع ہے۔ اس نسخے میں اذکار کا متن نہیں ہے: کتاب اپنے مصنف اور ناشر کی ہے، اور دوبارہ اشاعت کی اجازت ابھی نہیں آئی۔ اذکار پڑھنے کے لیے کتاب کی سائٹ کھولیں۔',
    },
    id: {
      highLatNote: 'Tidak ada malam yang sebenarnya pada periode ini — ikuti masjid setempat.', pickCity: 'Pilih kota Anda', pickCityHint: 'Pilih kota dulu agar waktunya dihitung dengan benar.',
      appTitle: 'Al-Qur\u2019an', index: 'Indeks', search: 'Cari', settings: 'Pengaturan',
      prev: '‹ Sebelumnya', next: 'Berikutnya ›', pageOf: 'Halaman {p} dari {t}', sura: 'Surah', ayas: '{n} ayat',
      indexTitle: 'Indeks surah', pray: 'Waktu shalat', qibla: 'Arah kiblat',
      wardEmpty: 'Bacaan hari ini belum dibuka', wardOpen: 'Buka bacaan hari ini', wardDone: 'Selesai', wardDoneOk: 'Selesai ✓',
      wardLine: 'Bacaan hari ini: {n} ayat — dari {f} sampai {t}', wardDoneToday: ' ✓ selesai hari ini', streak: ' · hari beruntun: {n}',
      jumpPh: 'Ke nomor surah atau surah:ayat (mis. 2:255)', jumpBtn: 'Buka', jumpBad: 'Format: surah:ayat — mis. 2:255',
      setTitle: 'Pengaturan', fontSize: 'Ukuran huruf mushaf', fontName: 'Huruf', digits: 'Angka', night: 'Mode malam',
      on: 'Aktif', off: 'Mati', lang: 'Bahasa', langNote: 'Teks Quran, tafsir dan nama surah tetap dalam bahasa Arab.',
      noteTanzil: 'Teks mushaf dengan khat Utsmani dari proyek Tanzil (tanzil.net), tanpa perubahan.',
      tafTitle: 'Tafsir Jalalain', tafNote: 'Tafsir Jalalain (al-Mahalli & as-Suyuti, abad ke-15) — teks dari Tanzil, non-komersial.',
      asbabTitle: 'Sebab turunnya ayat', asbabNote: 'Asbab al-Nuzul oleh al-Wahidi (w. 468 H) — teks dari Quranpedia (quranpedia.net).',
      asbabMore: 'Baca sisanya', asbabLess: 'Ringkas',
      allLinks: 'Semua tautan saya',
      tafMissing: 'Tidak ada teks Jalalain untuk ayat ini.', tafFail: 'Tafsir gagal dimuat. Periksa koneksi Anda.',
      searchTitle: 'Cari di Al-Qur\u2019an', searchPh: 'Tulis kata atau potongan ayat (tanpa harakat)', searchBtn: 'Cari',
      searchMin: 'Tulis minimal dua huruf.', searchRes: 'Hasil: {n}{more}', searchMore: ' (60 pertama)', searchNone: 'Tidak ada hasil. Coba kata lain.',
      prayTitle: 'Waktu shalat', city: 'Kota', nextPray: 'Shalat berikutnya: {n} {t}', remain: 'Sisa {x}',
      dayOver: 'Waktu hari ini habis — besok Subuh {t}', min: 'menit', mins: 'menit', hour: 'jam', hours: 'jam', and: ' dan ',
      prayNote: 'Dihitung di perangkat dengan metode Egyptian General Authority of Survey (Subuh 19,5°, Isya 17,5°, Ashar 1). Dibandingkan dengan AlAdhan untuk empat kota Mesir; selisih maksimal satu menit.',
      qiblaTitle: 'Arah kiblat', qiblaDeg: 'Kiblat {d}° dari utara sejati — {c}',
      qiblaNote: 'Ini sudut kiblat dari utara sejati untuk kota Anda. Arahkan kompas ponsel ke utara, lalu putar sampai sudut ini.',
      footer: 'Teks Quran dari proyek Tanzil — khat Utsmani, versi 1.1',
      linksTitle: 'Tautan Quran', jannat: 'Situs Jannat al-Quran', radio: 'Radio Quran', radioNote: 'Hanya bacaan Quran langsung. Sumber: mp3quran.net',
      failLoad: 'Teks Quran gagal dimuat. Periksa koneksi lalu muat ulang halaman.', close: 'Tutup',
      fajr: 'Subuh', sunrise: 'Terbit', dhuhr: 'Zuhur', asr: 'Ashar', maghrib: 'Maghrib', isha: 'Isya',
      recite: 'Murottal', reciteTitle: 'Murottal', reciterLbl: 'Qari', surahLbl: 'Surah', reciteNote: 'Murottal dialirkan langsung dari mp3quran.net, tidak ada unduhan atau penyimpanan. Sumber: mp3quran.net',
      wardToday: 'Bacaan hari ini: {n} ayat', wardRange: 'dari {f} sampai {t}',
      installLbl: 'Pasang aplikasi', installBtn: 'Pasang', shareLbl: 'Bagikan', shareBtn: 'Bagikan', shareCopied: 'Tautan disalin', installHint: 'Dari menu peramban ⋮ pilih \u201cPasang aplikasi\u201d atau \u201cTambahkan ke layar utama\u201d.',
      sourceNote: 'Aplikasi ini hanya tersedia dari situs resminya, bukan dari toko aplikasi mana pun.',
      am: 'AM', pm: 'PM', clockLbl: 'Format waktu',
      hifzBtn: 'Rencana hafalan',
      hifzTitle: 'Rencana hafalan',
      hifzPer: 'Berapa ayat per hari?',
      hifzDone: 'Sudah dihafal',
      hifzLast: 'Posisi terakhir',
      hifzWard: 'Porsi hari ini: {f}, ayat {a} sampai {b}.',
      hifzWard2: 'Porsi hari ini: dari {f} {a} sampai {g} {b}.',
      hifzOpen: 'Buka surah dan baca',
      hifzMark: 'Sudah hafal porsi hari ini',
      hifzReset: 'Mulai dari awal',
      hifzFinished: 'Alhamdulillah, seluruh Quran selesai. Tekan «Mulai dari awal» untuk mengulang.',
      hifzTips: 'Cara termudah: dengarkan ayat dari murottal, baca keras lima kali, lalu tutup dan coba ucapkan tanpa melihat. Kaitkan dengan waktu tetap setiap hari (misalnya setelah Subuh) agar tidak lupa.',
      adhkarBtn: 'Zikir',
      adhkarTitle: 'Zikir',
      adhkarNote: 'Zikir harian diambil dari kitab «Hisnul Muslim» karya Syekh Sa’id bin Ali bin Wahf al-Qahthani, dan kitabnya terbit lengkap di situs resminya. Versi ini tidak memuat teks zikir: kitab milik penulis dan penerbitnya, dan izin penerbitan ulang belum ada. Untuk membaca zikir, buka situs kitabnya.',
    },
    fr: {
      highLatNote: "Il n'y a pas de vraie nuit en cette période — suivez votre mosquée locale.", pickCity: "Choisissez votre ville", pickCityHint: "Choisissez d'abord votre ville pour que les horaires soient corrects.",
      appTitle: 'Coran', index: 'Index', search: 'Rechercher', settings: 'Réglages',
      prev: '‹ Précédent', next: 'Suivant ›', pageOf: 'Page {p} sur {t}', sura: 'Sourate', ayas: '{n} versets',
      indexTitle: 'Index des sourates', pray: 'Heures de prière', qibla: 'Direction de la qibla',
      wardEmpty: 'La lecture du jour n\u2019est pas encore ouverte', wardOpen: 'Ouvrir la lecture du jour', wardDone: 'Terminé', wardDoneOk: 'Terminé ✓',
      wardLine: 'Lecture du jour : {n} versets — de {f} à {t}', wardDoneToday: ' ✓ fait aujourd\u2019hui', streak: ' · jours d\u2019affilée : {n}',
      jumpPh: 'Aller au numéro de sourate ou sourate:verset (ex. 2:255)', jumpBtn: 'Aller', jumpBad: 'Format : sourate:verset — ex. 2:255',
      setTitle: 'Réglages', fontSize: 'Taille du texte du mushaf', fontName: 'Police', digits: 'Chiffres', night: 'Mode nuit',
      on: 'Activé', off: 'Désactivé', lang: 'Langue', langNote: 'Le texte du Coran, le tafsir et les noms des sourates restent en arabe.',
      noteTanzil: 'Texte du mushaf en écriture uthmanienne du projet Tanzil (tanzil.net), sans modification.',
      tafTitle: 'Tafsir al-Jalalayn', tafNote: 'Tafsir al-Jalalayn (al-Mahalli et al-Suyuti, XVe s.) — texte de Tanzil, usage non commercial.',
      asbabTitle: 'Occasion de la révélation', asbabNote: 'Asbāb al-Nuzūl d\u2019al-Wāḥidī (m. 468 H) — texte de Quranpedia (quranpedia.net).',
      asbabMore: 'Lire la suite', asbabLess: 'Réduire',
      allLinks: 'Tous mes liens',
      tafMissing: 'Pas de texte de Jalalayn pour ce verset.', tafFail: 'Impossible de charger le tafsir. Vérifiez la connexion.',
      searchTitle: 'Rechercher dans le Coran', searchPh: 'Tapez un mot ou un fragment de verset (sans diacritiques)', searchBtn: 'Rechercher',
      searchMin: 'Tapez au moins deux lettres.', searchRes: 'Résultats : {n}{more}', searchMore: ' (60 premiers)', searchNone: 'Aucun résultat. Essayez un autre mot.',
      prayTitle: 'Heures de prière', city: 'Ville', nextPray: 'Prochaine prière : {n} {t}', remain: 'reste {x}',
      dayOver: 'Les heures du jour sont passées — demain Fajr {t}', min: 'minute', mins: 'minutes', hour: 'heure', hours: 'heures', and: ' et ',
      prayNote: 'Calculé sur l\u2019appareil selon la méthode de l\u2019Egyptian General Authority of Survey (Fajr 19,5°, Isha 17,5°, Asr 1). Comparé à AlAdhan pour quatre villes égyptiennes ; écart maximal d\u2019une minute.',
      qiblaTitle: 'Direction de la qibla', qiblaDeg: 'Qibla {d}° du nord vrai — {c}',
      qiblaNote: 'C\u2019est l\u2019angle de la qibla depuis le nord vrai pour votre ville. Orientez la boussole vers le nord, puis tournez jusqu\u2019à cet angle.',
      footer: 'Texte du Coran du projet Tanzil — écriture uthmanienne, version 1.1',
      linksTitle: 'Liens coraniques', jannat: 'Site Jannat al-Quran', radio: 'Radio du Coran', radioNote: 'Récitation du Coran en direct uniquement. Source : mp3quran.net',
      failLoad: 'Impossible de charger le texte du Coran. Vérifiez la connexion puis rechargez.', close: 'Fermer',
      fajr: 'Fajr', sunrise: 'Lever du soleil', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha',
      recite: 'Récitation', reciteTitle: 'Récitation', reciterLbl: 'Récitateur', surahLbl: 'Sourate', reciteNote: 'Les récitations sont diffusées en direct depuis mp3quran.net, rien n\u2019est téléchargé ni stocké. Source : mp3quran.net',
      wardToday: 'Lecture du jour : {n} versets', wardRange: 'de {f} à {t}',
      installLbl: 'Installer l\u2019application', installBtn: 'Installer', shareLbl: 'Partager', shareBtn: 'Partager', shareCopied: 'Lien copié', installHint: 'Dans le menu du navigateur ⋮ choisissez « Installer l\u2019application » ou « Ajouter à l\u2019écran d\u2019accueil ».',
      sourceNote: 'L’application est distribuée uniquement depuis son site officiel, pas depuis une boutique d’applications.',
      am: 'AM', pm: 'PM', clockLbl: 'Format de l\u2019heure',
      hifzBtn: 'Plan de mémorisation',
      hifzTitle: 'Plan de mémorisation',
      hifzPer: 'Combien de versets par jour ?',
      hifzDone: 'Mémorisé',
      hifzLast: 'Dernière position',
      hifzWard: 'Part du jour : {f}, versets {a} à {b}.',
      hifzWard2: 'Part du jour : de {f} {a} à {g} {b}.',
      hifzOpen: 'Ouvrir la sourate et lire',
      hifzMark: 'J’ai mémorisé la part du jour',
      hifzReset: 'Recommencer',
      hifzFinished: 'Vous avez terminé tout le Coran. Appuyez sur « Recommencer » pour reprendre.',
      hifzTips: 'Méthode la plus simple : écoutez le verset, lisez-le à voix haute cinq fois, puis couvrez-le et récitez-le sans regarder. Rattachez-le à un moment fixe chaque jour (après le Fajr par exemple).',
      adhkarBtn: 'Invocations',
      adhkarTitle: 'Invocations',
      adhkarNote: 'Les invocations du jour viennent du livre « Hisn al-Muslim » du cheikh Sa’id ibn Ali ibn Wahf al-Qahtani, publié intégralement sur son site officiel. Cette version ne contient pas le texte : le livre appartient à son auteur et à son éditeur et l’autorisation de republication n’est pas encore arrivée. Pour lire les invocations, ouvrez le site du livre.',
    },
    tr: {
      highLatNote: 'Bu dönemde gerçek gece yok — yerel caminizi takip edin.', pickCity: 'Şehrinizi seçin', pickCityHint: 'Saatlerin doğru hesaplanması için önce şehrinizi seçin.',
      appTitle: 'Kur\u2019an', index: 'Dizin', search: 'Ara', settings: 'Ayarlar',
      prev: '‹ Önceki', next: 'Sonraki ›', pageOf: 'Sayfa {p} / {t}', sura: 'Sûre', ayas: '{n} ayet',
      indexTitle: 'Sûre dizini', pray: 'Namaz vakitleri', qibla: 'Kıble yönü',
      wardEmpty: 'Günün bölümü henüz açılmadı', wardOpen: 'Günün bölümünü aç', wardDone: 'Tamamlandı', wardDoneOk: 'Tamam ✓',
      wardLine: 'Günün bölümü: {n} ayet — {f} ile {t} arası', wardDoneToday: ' ✓ bugün tamamlandı', streak: ' · üst üste gün: {n}',
      jumpPh: 'Sûre numarası veya sûre:ayet (örn. 2:255)', jumpBtn: 'Git', jumpBad: 'Biçim: sûre:ayet — örn. 2:255',
      setTitle: 'Ayarlar', fontSize: 'Mushaf yazı boyutu', fontName: 'Yazı tipi', digits: 'Rakamlar', night: 'Gece modu',
      on: 'Açık', off: 'Kapalı', lang: 'Dil', langNote: 'Kur\u2019an metni, tefsir ve sûre adları Arapça kalır.',
      noteTanzil: 'Mushaf metni Tanzil projesinden (tanzil.net) Osmanlı hattıyla, değiştirilmeden.',
      tafTitle: 'Celaleyn tefsiri', tafNote: 'Celaleyn tefsiri (Mahallî ve Suyûtî, 15. yy) — metin Tanzil\u2019den, ticari olmayan kullanım.',
      asbabTitle: 'Nüzul sebebi', asbabNote: 'Vâhidî\u2019nin Esbâbü\u2019n-Nüzûl\u2019ü (ö. 468 H) — metin Quranpedia\u2019dan (quranpedia.net).',
      asbabMore: 'Devamını oku', asbabLess: 'Daralt',
      allLinks: 'Tüm bağlantılarım',
      tafMissing: 'Bu ayet için Celaleyn metni yok.', tafFail: 'Tefsir yüklenemedi. Bağlantınızı kontrol edin.',
      searchTitle: 'Kur\u2019an\u2019da ara', searchPh: 'Bir kelime veya ayet parçası yazın (harekesiz)', searchBtn: 'Ara',
      searchMin: 'En az iki harf yazın.', searchRes: 'Sonuç: {n}{more}', searchMore: ' (ilk 60)', searchNone: 'Sonuç yok. Başka bir kelime deneyin.',
      prayTitle: 'Namaz vakitleri', city: 'Şehir', nextPray: 'Sıradaki vakit: {n} {t}', remain: '{x} kaldı',
      dayOver: 'Bugünün vakitleri bitti — yarın imsak/Fecr {t}', min: 'dakika', mins: 'dakika', hour: 'saat', hours: 'saat', and: ' ve ',
      prayNote: 'Cihazda Egyptian General Authority of Survey yöntemiyle hesaplanır (Fecr 19,5°, Yatsı 17,5°, İkindi 1). Dört Mısır şehrinde AlAdhan ile karşılaştırıldı; en fazla bir dakika fark.',
      qiblaTitle: 'Kıble yönü', qiblaDeg: 'Kıble gerçek kuzeyden {d}° — {c}',
      qiblaNote: 'Bu, şehriniz için gerçek kuzeyden kıble açısıdır. Telefonun pusulasını kuzeye alın, sonra bu açıya gelene kadar döndürün.',
      footer: 'Kur\u2019an metni Tanzil projesinden — Osmanlı hattı, sürüm 1.1',
      linksTitle: 'Kur\u2019an bağlantıları', jannat: 'Jannat al-Quran sitesi', radio: 'Kur\u2019an radyosu', radioNote: 'Yalnızca canlı Kur\u2019an tilaveti. Kaynak: mp3quran.net',
      failLoad: 'Kur\u2019an metni yüklenemedi. Bağlantıyı kontrol edip sayfayı yenileyin.', close: 'Kapat',
      fajr: 'Fecr', sunrise: 'Güneş', dhuhr: 'Öğle', asr: 'İkindi', maghrib: 'Akşam', isha: 'Yatsı',
      recite: 'Tilavet', reciteTitle: 'Tilavet', reciterLbl: 'Kâri', surahLbl: 'Sûre', reciteNote: 'Tilavetler mp3quran.net üzerinden canlı yayınlanır; indirme veya kayıt yoktur. Kaynak: mp3quran.net',
      wardToday: 'Günün bölümü: {n} ayet', wardRange: '{f} ile {t} arası',
      installLbl: 'Uygulamayı y\u00fckle', installBtn: 'Y\u00fckle', shareLbl: 'Payla\u015f', shareBtn: 'Payla\u015f', shareCopied: 'Ba\u011flant\u0131 kopyaland\u0131', installHint: 'Taray\u0131c\u0131 men\u00fcs\u00fcnden ⋮ \u201cUygulamay\u0131 y\u00fckle\u201d veya \u201cAna ekrana ekle\u201d se\u00e7in.',
      sourceNote: 'Uygulama yalnızca resmî web sitesinden dağıtılır, herhangi bir uygulama mağazasından değil.',
      am: 'ÖÖ', pm: 'ÖS', clockLbl: 'Saat biçimi',
      hifzBtn: 'Ezber planı',
      hifzTitle: 'Ezber planı',
      hifzPer: 'Günde kaç ayet?',
      hifzDone: 'Ezberlenen',
      hifzLast: 'Son konum',
      hifzWard: 'Bugünün bölümü: {f}, {a}. ayetten {b}. ayete kadar.',
      hifzWard2: 'Bugünün bölümü: {f} {a} ile {g} {b} arası.',
      hifzOpen: 'Sûreyi aç ve oku',
      hifzMark: 'Bugünün bölümünü ezberledim',
      hifzReset: 'Baştan başla',
      hifzFinished: 'Kur’an’ın tamamını bitirdiniz. Tekrar için «Baştan başla»ya basın.',
      hifzTips: 'En kolay yol: ayeti tilavetten dinleyin, sesli olarak beş kez okuyun, sonra kapatıp bakmadan söylemeyi deneyin. Her gün sabit bir zamana (örneğin sabah namazından sonra) bağlayın.',
      adhkarBtn: 'Zikirler',
      adhkarTitle: 'Zikirler',
      adhkarNote: 'Günün zikirleri Şeyh Said bin Ali bin Vehf el-Kahtani’nin «Hisnü’l-Müslim» kitabından; kitap resmî sitesinde tam olarak yayımlanmıştır. Bu sürümde zikir metni yoktur: kitap yazarına ve yayıncısına aittir, yeniden yayın izni henüz gelmemiştir. Zikirleri okumak için kitabın sitesini açın.',
    },
    es: {
      highLatNote: 'No hay noche real en esta época — siga la mezquita de su localidad.', pickCity: 'Elija su ciudad', pickCityHint: 'Elija primero su ciudad para que los horarios se calculen bien.',
      appTitle: 'Corán', index: 'Índice', search: 'Buscar', settings: 'Ajustes',
      prev: '‹ Anterior', next: 'Siguiente ›', pageOf: 'Página {p} de {t}', sura: 'Sura', ayas: '{n} aleyas',
      indexTitle: 'Índice de suras', pray: 'Horarios de oración', qibla: 'Dirección de la alquibla',
      wardEmpty: 'La lectura de hoy aún no está abierta', wardOpen: 'Abrir la lectura de hoy', wardDone: 'Hecho', wardDoneOk: 'Hecho ✓',
      wardLine: 'Lectura de hoy: {n} aleyas — de {f} a {t}', wardDoneToday: ' ✓ hecho hoy', streak: ' · días seguidos: {n}',
      jumpPh: 'Ir al número de sura o sura:aleya (ej. 2:255)', jumpBtn: 'Ir', jumpBad: 'Formato: sura:aleya — ej. 2:255',
      setTitle: 'Ajustes', fontSize: 'Tamaño del texto del mushaf', fontName: 'Fuente', digits: 'Números', night: 'Modo nocturno',
      on: 'Activado', off: 'Desactivado', lang: 'Idioma', langNote: 'El texto del Corán, el tafsir y los nombres de las suras siguen en árabe.',
      noteTanzil: 'Texto del mushaf en escritura uthmaní del proyecto Tanzil (tanzil.net), sin cambios.',
      tafTitle: 'Tafsir al-Jalalayn', tafNote: 'Tafsir al-Jalalayn (al-Mahalli y al-Suyuti, s. XV) — texto de Tanzil, uso no comercial.',
      asbabTitle: 'Motivo de la revelación', asbabNote: 'Asbab al-Nuzul de al-Wahidi (m. 468 H) — texto de Quranpedia (quranpedia.net).',
      asbabMore: 'Leer el resto', asbabLess: 'Mostrar menos',
      allLinks: 'Todos mis enlaces',
      tafMissing: 'No hay texto de Jalalayn para esta aleya.', tafFail: 'No se pudo cargar el tafsir. Revisa tu conexión.',
      searchTitle: 'Buscar en el Corán', searchPh: 'Escribe una palabra o parte de una aleya (sin diacríticos)', searchBtn: 'Buscar',
      searchMin: 'Escribe al menos dos letras.', searchRes: 'Resultados: {n}{more}', searchMore: ' (primeros 60)', searchNone: 'Sin resultados. Prueba otra palabra.',
      prayTitle: 'Horarios de oración', city: 'Ciudad', nextPray: 'Próxima oración: {n} {t}', remain: 'quedan {x}',
      dayOver: 'Los horarios de hoy terminaron — mañana Fajr {t}', min: 'minuto', mins: 'minutos', hour: 'hora', hours: 'horas', and: ' y ',
      prayNote: 'Calculado en el dispositivo con el método de la Egyptian General Authority of Survey (Fajr 19,5°, Isha 17,5°, Asr 1). Comparado con AlAdhan en cuatro ciudades egipcias; diferencia máxima de un minuto.',
      qiblaTitle: 'Dirección de la alquibla', qiblaDeg: 'Alquibla {d}° desde el norte verdadero — {c}',
      qiblaNote: 'Este es el ángulo de la alquibla desde el norte verdadero para tu ciudad. Orienta la brújula al norte y gira hasta ese ángulo.',
      footer: 'Texto del Corán del proyecto Tanzil — escritura uthmaní, versión 1.1',
      linksTitle: 'Enlaces coránicos', jannat: 'Sitio Jannat al-Quran', radio: 'Radio del Corán', radioNote: 'Solo recitación del Corán en directo. Fuente: mp3quran.net',
      failLoad: 'No se pudo cargar el texto del Corán. Revisa la conexión y recarga la página.', close: 'Cerrar',
      fajr: 'Fajr', sunrise: 'Amanecer', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha',
      recite: 'Recitación', reciteTitle: 'Recitación', reciterLbl: 'Recitador', surahLbl: 'Sura', reciteNote: 'Las recitaciones se transmiten en directo desde mp3quran.net, sin descargas ni almacenamiento. Fuente: mp3quran.net',
      wardToday: 'Lectura de hoy: {n} aleyas', wardRange: 'de {f} a {t}',
      installLbl: 'Instalar la aplicación', installBtn: 'Instalar', shareLbl: 'Compartir', shareBtn: 'Compartir', shareCopied: 'Enlace copiado', installHint: 'En el menú del navegador ⋮ elige \u201cInstalar aplicación\u201d o \u201cAñadir a pantalla de inicio\u201d.',
      sourceNote: 'La aplicación se distribuye solo desde su sitio web oficial, no desde ninguna tienda de aplicaciones.',
      am: 'a. m.', pm: 'p. m.', clockLbl: 'Formato de hora',
      hifzBtn: 'Plan de memorización',
      hifzTitle: 'Plan de memorización',
      hifzPer: '¿Cuántas aleyas al día?',
      hifzDone: 'Memorizado',
      hifzLast: 'Última posición',
      hifzWard: 'Porción de hoy: {f}, aleyas {a} a {b}.',
      hifzWard2: 'Porción de hoy: de {f} {a} a {g} {b}.',
      hifzOpen: 'Abrir la sura y leer',
      hifzMark: 'He memorizado la porción de hoy',
      hifzReset: 'Empezar de nuevo',
      hifzFinished: 'Has completado todo el Corán. Pulsa «Empezar de nuevo» para repetir.',
      hifzTips: 'La forma más fácil: escucha la aleya, léela en voz alta cinco veces, luego cúbrela e intenta decirla sin mirar. Fíjala a una hora constante cada día (por ejemplo, después del Fajr).',
      adhkarBtn: 'Adhkar',
      adhkarTitle: 'Adhkar',
      adhkarNote: 'Los adhkar del día provienen del libro «Hisn al-Muslim» del sheij Said ibn Ali ibn Wahf al-Qahtani, publicado íntegro en su sitio oficial. Esta versión no incluye el texto: el libro pertenece a su autor y editor y el permiso de republicación aún no ha llegado. Para leer los adhkar, abre el sitio del libro.',
    }
  };

  /* ---------- ترجمة النصوص المكتوبة مباشرة في الصفحة ----------
     بعض النصوص في index.html مكتوبة بالعربية بدون data-i18n. الجهذه هذا هو مفتاحها:
     النص العربي كما هو => الترجمة الإنجليزية. المتصفح بيستبدل النص عند اختيار
     الإنجليزية ويرجّع العربي عند الرجوع. أي نص جديد في الصفحة لازم يتضاف هنا. */
  var PHRASES = {
    'القرآن والقبلة': 'Jannat al-Quran',
    'مواقيت الصلاة كاملة': 'Full prayer times',
    'أكمل قراءتك': 'Continue your reading',
    'افتح المصحف': 'Open the mushaf',
    'آية اليوم': 'Verse of the day',
    'افتح موضع الآية': 'Open the verse',
    'ركن الأطفال': 'Children’s corner',
    'استمع إلى السور القصيرة، وكرّر الآيات، وجرّب التمارين.': 'Listen to short surahs, repeat the ayahs, and try the exercises.',
    'افتح ركن الأطفال': 'Open the children’s corner',
    'ورد اليوم': 'Today’s portion',
    'افتح الورد': 'Open the portion',
    'تم الورد': 'Portion done',
    'ختمة القرآن': 'Qur’an completion',
    'افتح وردي': 'Open my portion',
    'تم': 'Done',
    'فهرس السور': 'Surah index',
    'بحث في المصحف': 'Search the mushaf',
    'اتجاه القبلة': 'Qibla direction',
    'الأذكار': 'Adhkar',
    'المسبحة': 'Tasbih counter',
    'أسماء الله': 'Names of Allah',
    'خطة الحفظ': 'Memorisation plan',
    'تلاوة': 'Recitation',
    'ابدأ من هنا': 'Start here',
    'القراءة: افتح المصحف، وقلّب الصفحات بزرار «السابقة» و«التالية» تحت.': 'Reading: open the mushaf and turn the pages with the Previous and Next buttons below.',
    'الحفظ: من «خطة الحفظ» اختر ٣ أو ٥ آيات في اليوم، ويتذكّر التطبيق موضعك.': 'Memorisation: choose 3 or 5 verses a day in the memorisation plan, and the app remembers where you stopped.',
    'المواقيت والقبلة: من البطاقات أعلاه، ويُحدَّث الموعد تلقائيًا كل ثانية.': 'Prayer times and qibla: from the cards above; the countdown updates every second.',
    'حسنًا، أزل هذه البطاقة': 'OK, remove this card',
    'الرئيسية': 'Home',
    'المصحف': 'Mushaf',
    'القبلة': 'Qibla',
    'المزيد': 'More',
    'التقويم الهجري': 'Hijri calendar',
    'جدول المراجعة والتقارير': 'Review schedule and reports',
    'المكتبة الإسلامية': 'Islamic library',
    'فهرس الأجزاء والأحزاب': 'Juz and hizb index',
    'صيام التطوع': 'Voluntary fasting',
    'قضاء الصلوات': 'Missed prayers',
    'أسماء الله الحسنى': 'The most beautiful names of Allah',
    'التسميع (تجريبي)': 'Recitation check (beta)',
    'تنزيل الصوت': 'Download audio',
    'اختبار الحفظ': 'Memorisation test',
    'متشابهات الآيات': 'Similar verses',
    'خريطة المحفوظ': 'Memorised map',
    'مواقيت الصلاة': 'Prayer times',
    'النص والمصادر': 'Text and sources',
    'محفوظاتي': 'My memorisation',
    'فهرس الصفحات (٦٠٤)': 'Page index (604)',
    'بحث شامل': 'Search everything',
    'فهرس الأذكار (١٣٣ باب)': 'Adhkar index (133 chapters)',
    'الإعدادات': 'Settings',
    'امسح التلاوات المحملة': 'Delete downloaded recitations',
    'إلى آية': 'to verse',
    'من آية': 'from verse',
    'القارئ': 'Reciter',
    'مقفول': 'Locked',
    'التكرار': 'Repetitions',
    '▶ اسمع وكرّر': '▶ Listen and repeat',
    '⏹ وقف': '⏹ Stop',
    'حفظت المدى': 'I memorised this range',
    'التلاوة آية بآية من everyayah.com (تلاوات مجانية متاحة للاستخدام). يُنزَّل المقطع مرة واحدة ويُحفظ على الجهاز، ثم يعمل دون اتصال.': 'Verse-by-verse recitation from everyayah.com (recitations free to use). Each clip downloads once, is stored on the device, and then works offline.',
    'ضعيف': 'Weak',
    'تصنيف دار السلام': 'Darussalam grading',
    'نص المصحف': 'Mushaf text',
    'المصحف العثماني من': 'The Uthmani mushaf from',
    'تنزيل — Tanzil.net': 'Tanzil — Tanzil.net',
    '، مستخدم كما هو بدون تغيير في الرسم ولا في الترقيم، مع الإسناد. تحققنا من مطابقة الآيات ٦٢٣٦ كلها ملفَّ تنزيل الرسمي حرفًا بحرف (الإصدار ١٫١).': ', used unchanged in script and numbering, with attribution. We verified that all 6,236 verses match Tanzil’s official text file character for character (version 1.1).',
    'الصفحات والأجزاء والأحزاب': 'Pages, juz and hizb',
    'ملف بيانات تنزيل': 'Tanzil data file',
    'بترخيص': 'under licence',
    ': ٦٠٤ صفحة، ٣٠ جزءًا، ٦٠ حزبًا، ٢٤٠ ربعًا.': ': 604 pages, 30 juz, 60 hizb, 240 quarters.',
    'الملف الأصلي': 'Original file',
    'التفسير': 'Tafsir',
    'تفسير الجلالين (جلال الدين المحلّي وجلال الدين السيوطي) — نص الكتاب في الملك العام.': 'Tafsir al-Jalalayn (al-Mahalli and al-Suyuti) — the text of the book is in the public domain.',
    'أسباب النزول': 'Occasions of revelation',
    'أسباب نزول القرآن للإمام الواحدي — نص الكتاب في الملك العام، ٥٦٤ رواية مربوطة بآياتها.': 'Asbab al-Nuzul by Imam al-Wahidi — the text of the book is in the public domain; 564 reports linked to their verses.',
    'من': 'from',
    'سنن الترمذي ٣٥٠٧': 'Sunan al-Tirmidhi 3507',
    'سنن ابن ماجه ٣٨٦١': 'Sunan Ibn Majah 3861',
    '، والحديث الضعيف مكتوب عليه.': ', and any weak hadith is labelled as such.',
    'التلاوات': 'Recitations',
    'السور الكاملة من': 'Full surahs from',
    '، والتلاوة آية بآية في شاشة التحفيظ من': ', and verse-by-verse recitation in the memorisation screen from',
    '(تلاوات متاحة مجانًا للاستخدام).': '(recitations free to use).',
    'الخطوط': 'Fonts',
    'Scheherazade New وAmiri Quran — ترخيص SIL Open Font License.': 'Scheherazade New and Amiri Quran — SIL Open Font License.',
    'حساب فلكي على الجهاز نفسه (دون خادم) حسب المدينة التي تختارها.': 'Astronomical calculation on the device itself (no server) for the city you choose.',
    'الخصوصية': 'Privacy',
    'لا إعلانات ولا اشتراكات ولا تتبع شخصي. عدّاد الزوار رقم مجمَّع على خادمنا فقط.': 'No ads, no subscriptions, no personal tracking. The visitor counter is an aggregate number on our server only.',
    'إذا وجدت أي خطأ في نص أو مصدر، فأخبرنا ونصلحه فورًا.': 'If you find an error in a text or a source, tell us and we will fix it at once.',
    'اختر سورة وابدأ': 'Choose a surah and begin',
    'النوع': 'Type',
    'السورة كاملة (للاستماع)': 'Full surah (listening)',
    'آية بآية (للتحفيظ)': 'Verse by verse (memorisation)',
    'السورة': 'Surah',
    'احسب الحجم': 'Calculate size',
    'تنزيل': 'Download',
    'إيقاف': 'Stop',
    'التنزيل مرة واحدة ويبقى على الجهاز، ويعمل التطبيق بعدها دون اتصال.': 'Downloads once and stays on the device; the app then works offline.',
    'الأسئلة من': 'Questions from',
    'محفوظي': 'My memorisation',
    'السورة الحالية': 'Current surah',
    'القرآن كله': 'The whole Qur’an',
    'ابدأ اختبار': 'Start test',
    'اختر المصدر واضغط «ابدأ الاختبار» — ستة أسئلة مما حفظته.': 'Choose a source and press Start test — six questions from what you have memorised.',
    'تُولَّد الأسئلة من نص المصحف على جهازك: أكمل الآية، الآية التالية، في أي سورة، الكلمة الناقصة، وترتيب الآيات. وتُسجَّل الأخطاء وتظهر في «خريطة المحفوظ».': 'The questions are generated from the mushaf text on your device: complete the verse, the next verse, which surah, the missing word, and verse order. Mistakes are recorded and appear in the memorised map.',
    'الآية': 'Verse',
    'تُحسب المتشابهات من نص المصحف نفسه على جهازك — لا خدمة خارجية.': 'Similar verses are computed from the mushaf text itself on your device — no external service.',
    'المدى الذي حفظته': 'The range you memorised',
    'أخطائي': 'My mistakes',
    'الصفحة التي مضى عليها أسبوع دون مراجعة تتحول إلى البرتقالي. سجّل مقدارًا من شاشة التحفيظ لتتحرك الخريطة.': 'A page not reviewed for a week turns orange. Record a range in the memorisation screen to move the map.',
    'التسميع': 'Recitation check',
    'اقرأ من حفظك ويستمع التطبيق ويقارن ما قلته بنص الآية — كل ذلك على جهازك، وصوتك لا يخرج من الهاتف.': 'Recite from memory and the app listens and compares what you said with the verse text — all on your device, and your voice never leaves the phone.',
    'يحتاج تنزيل النموذج مرة واحدة:': 'Needs a one-time model download:',
    'نحو ١٣٤ ميجابايت': 'about 134 MB',
    '(بيانات تُنزَّل عندك). وبعد التنزيل يعمل دون اتصال.': '(data downloaded on your device). After that it works offline.',
    'نزّل موديل التسميع': 'Download the recitation-check model',
    '● ابدأ التسميع': '● Start recitation check',
    'الملاحظات آلية وقد تخطئ، وليست بديلًا عن شيخ يسمعك.': 'These notes are automatic and may be wrong; they are no substitute for a teacher who listens to you.',
    'فهرس الأذكار': 'Adhkar index',
    'يفتح كل باب على صفحته الرسمية في hisnmuslim.com — والنصوص نفسها غير محفوظة داخل التطبيق.': 'Each chapter opens its official page on hisnmuslim.com — the texts themselves are not stored in the app.',
    'تقرير الحفظ كصورة': 'Memorisation report as an image',
    'فهرس الصفحات': 'Page index',
    'افتح': 'Open',
    'اعرض المزيد': 'Show more',
    'يبحث في: القرآن · الصحيحين والسنن · الأدعية · الأنبياء · السيرة · الموسوعة · أسماء الله · الأذكار. كل نتيجة مكتوب تحت مصدرها.': 'Searches: the Qur’an · Bukhari, Muslim and the Sunan · supplications · prophets · seerah · encyclopedia · names of Allah · adhkar. Every result shows its source underneath.',
    'طريقة الحساب:': 'Calculation method:',
    "الإذاعة": "Radio",
    "متابعة القراءة": "Continue reading",
    "حفظ موضع القراءة": "Save my place",
    "رفيق اليوم": "Today’s companion",
    "دعاء": "Supplication",
    "افتح الآية": "Open the verse",
    "الأقسام": "Sections",
    "صفحتك التي وقفت عندها": "The page you stopped at",
    "العدّاد والتنبيه": "Countdown and alerts",
    "١١٤ سورة": "114 surahs",
    "حديث وتفسير وسيرة": "Hadith, tafsir and seerah",
    "الختمة": "Khatma",
    "تقدّمك في المصحف": "Your progress in the mushaf",
    "استمع لقارئ": "Listen to a reciter",
    "عدّ وذكر": "Counting and dhikr",
    "٣ أو ٥ آيات": "3 or 5 verses",
    "اتجاه الكعبة": "Qibla direction",
    "التاريخ والمناسبات": "Dates and occasions",
    "نجوم وتكرار": "Stars and repetition",
    "٠٪": "0%",
    "آيات مؤثرة": "Impactful verses",
    "مقاطع قصيرة بصوت الشيخ أحمد بن علي العجمي، آية بآية. المقطع يُنزَّل مرة واحدة ويُحفظ على الجهاز، وبعدها يعمل دون اتصال.": "Short clips in the voice of Sheikh Ahmad ibn Ali al-Ajmi, verse by verse. Each clip downloads once and is kept on your device.",
    "تنزيل الكل للاستماع دون اتصال": "Download all for offline listening",
    "شهرزاد": "Scheherazade",
    "نسخ": "Naskh",
    "أميري": "Amiri",
    "خط الواجهة": "Interface font",
    "تجوال": "Tajawal",
    "النظام": "System",
    "٠١٢٣": "0123",
    "آخر الصفحة ↓": "End of page ↓",
    "تفسير الجلالين": "Tafsir al-Jalalayn (al-Mahalli and al-Suyuti, 15th c.) — text from Tanzil (tanzil.net), for non-commercial use. The commentary itself is Arabic only.",
    "تحفيظ مدى بالتكرار": "Continuous memorisation by repetition",
    "التسبيح المسنون": "Sunnah tasbih",
    "التسبيح الحر": "Free tasbih",
    "سُبْحَانَ اللهِ": "Subhan Allah",
    "من ٣٣": "of 33",
    "سبحان الله": "Subhan Allah",
    "الحمد لله": "Alhamdulillah",
    "الله أكبر": "Allahu Akbar",
    "صوت العدّ": "Counting sound",
    "الاهتزاز": "Vibration",
    "الشكل": "Style",
    "دائرة": "Circle",
    "خرز": "Beads",
    "الطريقة": "Method",
    "ثبّت التطبيق على جهازك": "Install the app on your device",
    "ثبّته مرة واحدة، ثم يُفتح من الشاشة الرئيسية ويعمل دون اتصال.": "Install it once; it then opens from your home screen and works offline.",
    "ثبّت التطبيق": "Install the app",
    "سياسة الخصوصية": "Privacy policy",
    "تواصل معنا": "Contact us",
    "صدقة جارية عن سامي صالح ووالديه وإخوته، تقبل الله منهم": "An ongoing charity on behalf of Sami Saleh, his parents and his siblings. May Allah accept it from them.",
    "© ٢٠٢٦ سامي صالح — جميع الحقوق محفوظة": "© 2026 Sami Saleh — All rights reserved",
    "٥ د": "5 min",
    "١٠ د": "10 min",
    "١٥ د": "15 min"
  };
  var origText = new WeakMap();

  function translateNode(node) {
    var el = node.parentNode;
    if (!el) return;
    if (el.closest('[data-i18n]')) return;
    if (/^(SCRIPT|STYLE|TEXTAREA|OPTION)$/.test(el.tagName)) return;
    var txt = node.nodeValue;
    var key = txt.trim();
    if (!key) return;
    if (!origText.has(node)) origText.set(node, txt);
    var orig = origText.get(node);
    if (cur === 'ar') { if (txt !== orig) node.nodeValue = orig; return; }
    var tr = PHRASES[orig.trim()];
    if (tr == null) return;
    var lead = orig.match(/^\s*/)[0], tail = orig.match(/\s*$/)[0];
    node.nodeValue = lead + tr + tail;
  }
  function translatePhrases() {
    try {
      var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
      var n, list = [];
      while ((n = w.nextNode())) list.push(n);
      list.forEach(translateNode);
    } catch (e) {}
  }

  var SHORT = { ar: 'ع', en: 'EN', ur: 'اردو', id: 'ID', fr: 'FR', tr: 'TR', es: 'ES' };
  var cur = 'ar';
  try { var s = localStorage.getItem(KEY); if (s && D[s]) cur = s; } catch (e) {}
  function urlLang() {
    try {
      var q = new URLSearchParams(location.search).get('lang');
      return (q && D[q]) ? q : null;
    } catch (e) { return null; }
  }
  var fromUrl = urlLang();
  if (fromUrl) cur = fromUrl;
  function t(k, vars) {
    var d = D[cur] || D.ar;
    var v = d[k] != null ? d[k] : (D.ar[k] != null ? D.ar[k] : k);
    if (vars) { Object.keys(vars).forEach(function (x) { v = v.split('{' + x + '}').join(String(vars[x])); }); }
    return v;
  }
  function dir(l) { var r = 'ltr'; LANGS.forEach(function (x) { if (x[0] === l) r = x[2]; }); return r; }
  function apply() {
    document.documentElement.lang = cur;
    document.documentElement.dir = dir(cur);
    document.title = cur === 'ar' ? 'جَنَّة القرءان | التطبيق' : t('appTitle');
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var k = el.getAttribute('data-i18n');
      if (el.hasAttribute('data-i18n-ph')) el.placeholder = t(k);
      else el.textContent = t(k);
      if (el.hasAttribute('data-i18n-aria')) el.setAttribute('aria-label', t(k));
    });
    buildSwitcher();
    translatePhrases();
    document.dispatchEvent(new CustomEvent('qi18n'));
    /* حدث متأخر: يضمن إن كل الوحدات أعادت الرسم بعد تغيير الأرقام */
    setTimeout(function () { try { document.dispatchEvent(new CustomEvent('qi18n-late')); } catch (e) {} }, 0);
  }
  function syncUrl(l) {
    try {
      var u = new URL(location.href);
      u.searchParams.set('lang', l);
      history.replaceState(null, '', u.toString());
    } catch (e) {}
  }
  function setLang(l) {
    if (!D[l]) return;
    cur = l;
    try { localStorage.setItem(KEY, l); } catch (e) {}
    syncUrl(l);
    apply();
  }
  function buildSwitcher() {
    var btn = document.getElementById('btnLang');
    var sheet = document.getElementById('langSheet');
    var list = document.getElementById('langList');
    if (btn) { var lt = btn.querySelector('.lt'); if (lt) lt.textContent = SHORT[cur] || cur.toUpperCase(); else btn.textContent = SHORT[cur] || cur.toUpperCase(); }
    if (list) {
      list.innerHTML = LANGS.map(function (l) {
        return '<button data-lang="' + l[0] + '"' + (l[0] === cur ? ' class="on"' : '') + '>' +
          '<span>' + l[1] + '</span>' + (l[0] === cur ? '<span class="ck">✓</span>' : '') + '</button>';
      }).join('');
      if (!list.dataset.bound) {
        list.dataset.bound = '1';
        list.addEventListener('click', function (e) {
          var b = e.target.closest('button[data-lang]'); if (!b) return;
          setLang(b.getAttribute('data-lang'));
          if (sheet) sheet.hidden = true;
        });
      }
    }
    if (btn && !btn.dataset.bound) {
      btn.dataset.bound = '1';
      btn.addEventListener('click', function () {
        document.querySelectorAll('.sheet').forEach(function (x) { x.hidden = true; });
        if (sheet) sheet.hidden = false;
      });
    }
  }
  window.QI = { t: t, setLang: setLang, apply: apply, langs: LANGS, get lang() { return cur; }, dir: dir };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', apply); else apply();
})();

/* ==== js/prayer.js ==== */
/* حساب مواقيت الصلاة والقبلة على الجهاز.
   الافتراضي طريقة الهيئة المصرية العامة للمساحة (الفجر 19.5°، العشاء 17.5°، العصر ظل 1)،
   وتقدر تختار طريقة مرة أخرىة للمدن برّه مصر (أم القرى، رابطة العالم الإسلامي، ISNA، كراتشي). */
(function (global) {
  'use strict';
  var D2R = Math.PI / 180, R2D = 180 / Math.PI;
  function sin(d) { return Math.sin(d * D2R); }
  function cos(d) { return Math.cos(d * D2R); }
  function tan(d) { return Math.tan(d * D2R); }
  function asin(x) { return Math.asin(x) * R2D; }
  function acos(x) { return Math.acos(x) * R2D; }
  function atan2(y, x) { return Math.atan2(y, x) * R2D; }
  function fix(a, b) { a = a - b * Math.floor(a / b); return a < 0 ? a + b : a; }
  function fixAngle(a) { return fix(a, 360); }
  function fixHour(a) { return fix(a, 24); }

  function julian(y, m, d) {
    if (m <= 2) { y -= 1; m += 12; }
    var A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4);
    return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
  }
  function sunPos(jd) {
    var D = jd - 2451545.0;
    var g = fixAngle(357.529 + 0.98560028 * D);
    var q = fixAngle(280.459 + 0.98564736 * D);
    var L = fixAngle(q + 1.915 * sin(g) + 0.020 * sin(2 * g));
    var e = 23.439 - 0.00000036 * D;
    var RA = fixHour(atan2(cos(e) * sin(L), cos(L)) / 15);
    var decl = asin(sin(e) * sin(L));
    var eqt = q / 15 - RA;
    return { decl: decl, eqt: eqt };
  }
  function timeAtAngle(lat, decl, angle) {
    var c = (-sin(angle) - sin(decl) * sin(lat)) / (cos(decl) * cos(lat));
    /* إذا لم تصل الشمس إلى هذه الزاوية (خطوط العرض العالية في الصيف) نعيد NaN ونعالجها أعلاه */
    if (c > 1 || c < -1) return NaN;
    return 1 / 15 * acos(c);
  }
  function asrAngle(lat, decl, factor) {
    return -atan2(1, factor + tan(Math.abs(lat - decl)));
  }

  /* opts: {lat, lon, tz, date:Date, fajr:19.5, isha:17.5, ishaMinutes, asrFactor:1} */
  function times(opts) {
    var d = opts.date || new Date();
    var tz = opts.tz, lat = opts.lat, lon = opts.lon;
    var jd = julian(d.getFullYear(), d.getMonth() + 1, d.getDate()) - lon / (15 * 24);
    var sp = sunPos(jd);
    var dhuhr = fixHour(12 - sp.eqt - lon / 15 + tz);
    var riseSpan = timeAtAngle(lat, sp.decl, 0.833);
    var sunrise = dhuhr - riseSpan;
    var sunset = dhuhr + riseSpan;
    /* طول الليل بالساعات — أساس القاعدة الاحتياطية لخطوط العرض العالية */
    var night = isFinite(riseSpan) ? 24 - 2 * riseSpan : NaN;
    var fajrSpan = timeAtAngle(lat, sp.decl, opts.fajr || 19.5);
    /* قاعدة سُبع الليل: تُستخدم فقط إذا لم تصل الشمس إلى زاوية الفجر */
    var highLat = false;
    if (!isFinite(fajrSpan) && isFinite(night)) { fajrSpan = riseSpan + night / 7; highLat = true; }
    var fajr = dhuhr - fajrSpan;
    var ishaSpan = opts.ishaMinutes ? NaN : timeAtAngle(lat, sp.decl, opts.isha || 17.5);
    if (!opts.ishaMinutes && !isFinite(ishaSpan) && isFinite(night)) { ishaSpan = riseSpan + night / 7; highLat = true; }
    var isha = opts.ishaMinutes ? (sunset + (opts.ishaMinutes / 60))
      : (dhuhr + ishaSpan);
    var asr = dhuhr + timeAtAngle(lat, sp.decl, asrAngle(lat, sp.decl, opts.asrFactor || 1));
    /* highLat: القاعدة الاحتياطية اشتغلت (لا يوجد ليل حقيقي) — والواجهة تنبّه الزائر */
    return { fajr: fixHour(fajr), sunrise: fixHour(sunrise), dhuhr: fixHour(dhuhr),
      asr: fixHour(asr), maghrib: fixHour(sunset), isha: fixHour(isha),
      highLat: highLat, night: night };
  }

  /* اتجاه القبلة بالدرجات من الشمال الحقيقي */
  function qibla(lat, lon) {
    var K_LAT = 21.4225, K_LON = 39.8262;
    var dLon = (K_LON - lon) * D2R;
    var y = Math.sin(dLon);
    var x = Math.cos(lat * D2R) * Math.tan(K_LAT * D2R) - Math.sin(lat * D2R) * Math.cos(dLon);
    return fixAngle(Math.atan2(y, x) * R2D);
  }

  global.QPRAY = { times: times, qibla: qibla };
})(typeof window !== 'undefined' ? window : globalThis);

/* ==== js/juzhizb.js ==== */
/* حدود الأجزاء والأحزاب والأرباع — المصدر: بيانات Tanzil.net (quran-data.xml) بترخيص CC-BY */
window.QJZ = {"src": "Tanzil.net quran-data.xml (CC-BY)", "srcUrl": "https://tanzil.net/res/text/metadata/quran-data.xml", "juz": [[1, 1], [2, 142], [2, 253], [3, 93], [4, 24], [4, 148], [5, 82], [6, 111], [7, 88], [8, 41], [9, 93], [11, 6], [12, 53], [15, 1], [17, 1], [18, 75], [21, 1], [23, 1], [25, 21], [27, 56], [29, 46], [33, 31], [36, 28], [39, 32], [41, 47], [46, 1], [51, 31], [58, 1], [67, 1], [78, 1]], "quarter": [[1, 1], [2, 26], [2, 44], [2, 60], [2, 75], [2, 92], [2, 106], [2, 124], [2, 142], [2, 158], [2, 177], [2, 189], [2, 203], [2, 219], [2, 233], [2, 243], [2, 253], [2, 263], [2, 272], [2, 283], [3, 15], [3, 33], [3, 52], [3, 75], [3, 93], [3, 113], [3, 133], [3, 153], [3, 171], [3, 186], [4, 1], [4, 12], [4, 24], [4, 36], [4, 58], [4, 74], [4, 88], [4, 100], [4, 114], [4, 135], [4, 148], [4, 163], [5, 1], [5, 12], [5, 27], [5, 41], [5, 51], [5, 67], [5, 82], [5, 97], [5, 109], [6, 13], [6, 36], [6, 59], [6, 74], [6, 95], [6, 111], [6, 127], [6, 141], [6, 151], [7, 1], [7, 31], [7, 47], [7, 65], [7, 88], [7, 117], [7, 142], [7, 156], [7, 171], [7, 189], [8, 1], [8, 22], [8, 41], [8, 61], [9, 1], [9, 19], [9, 34], [9, 46], [9, 60], [9, 75], [9, 93], [9, 111], [9, 122], [10, 11], [10, 26], [10, 53], [10, 71], [10, 90], [11, 6], [11, 24], [11, 41], [11, 61], [11, 84], [11, 108], [12, 7], [12, 30], [12, 53], [12, 77], [12, 101], [13, 5], [13, 19], [13, 35], [14, 10], [14, 28], [15, 1], [15, 50], [16, 1], [16, 30], [16, 51], [16, 75], [16, 90], [16, 111], [17, 1], [17, 23], [17, 50], [17, 70], [17, 99], [18, 17], [18, 32], [18, 51], [18, 75], [18, 99], [19, 22], [19, 59], [20, 1], [20, 55], [20, 83], [20, 111], [21, 1], [21, 29], [21, 51], [21, 83], [22, 1], [22, 19], [22, 38], [22, 60], [23, 1], [23, 36], [23, 75], [24, 1], [24, 21], [24, 35], [24, 53], [25, 1], [25, 21], [25, 53], [26, 1], [26, 52], [26, 111], [26, 181], [27, 1], [27, 27], [27, 56], [27, 82], [28, 12], [28, 29], [28, 51], [28, 76], [29, 1], [29, 26], [29, 46], [30, 1], [30, 31], [30, 54], [31, 22], [32, 11], [33, 1], [33, 18], [33, 31], [33, 51], [33, 60], [34, 10], [34, 24], [34, 46], [35, 15], [35, 41], [36, 28], [36, 60], [37, 22], [37, 83], [37, 145], [38, 21], [38, 52], [39, 8], [39, 32], [39, 53], [40, 1], [40, 21], [40, 41], [40, 66], [41, 9], [41, 25], [41, 47], [42, 13], [42, 27], [42, 51], [43, 24], [43, 57], [44, 17], [45, 12], [46, 1], [46, 21], [47, 10], [47, 33], [48, 18], [49, 1], [49, 14], [50, 27], [51, 31], [52, 24], [53, 26], [54, 9], [55, 1], [56, 1], [56, 75], [57, 16], [58, 1], [58, 14], [59, 11], [60, 7], [62, 1], [63, 4], [65, 1], [66, 1], [67, 1], [68, 1], [69, 1], [70, 19], [72, 1], [73, 20], [75, 1], [76, 19], [78, 1], [80, 1], [82, 1], [84, 1], [87, 1], [90, 1], [94, 1], [100, 9]]};

/* ==== data/azkar-index.js ==== */
window.QAZKAR = [[1, "أذكار النوم"], [2, "أذكار الصباح والمساء"], [3, "دعاء ُلبْس الثوب"], [4, "دعاء ُلبْس الثوب الجديد"], [5, "الدعاء لمن لبس ثوبا جديدا"], [6, "ما يقول إذا وضع ثوبه"], [7, "دعاء دخول الخلاء"], [8, "دعاء الخروج من الخلاء"], [9, "الذكر قبل الوضوء"], [10, "الذكر بعد الفراغ من الوضوء"], [11, "الذكر عند الخروج من المنزل"], [12, "الذكر عند دخول المنزل"], [13, "دعاء الذهاب إلى المسجد"], [14, "دعاء دخول المسجد"], [15, "دعاء الخروج من المسجد"], [16, "أذكار الآذان"], [17, "دعاء الاستفتاح"], [18, "دعاء الركوع"], [19, "دعاء الرفع من الركوع"], [20, "دعاء السجود"], [21, "دعاء الجلسة بين السجدتين"], [22, "دعاء سجود التلاوة"], [23, "التشهد"], [24, "الصلاة على النبي بعد التشهد"], [25, "الدعاء بعد التشهد الأخير قبل السلام"], [26, "الأذكار بعد السلام من الصلاة"], [27, "دعاء صلاة الاستخارة"], [28, "أذكار الصباح والمساء"], [29, "أذكار الاستيقاظ من النوم"], [30, "الدعاء إذا تقلب ليلا"], [31, "دعاء الفزع في النوم و من بُلِيَ بالوحشة"], [32, "ما يفعل من رأى الرؤيا أو الحلم"], [33, "دعاء قنوت الوتر"], [34, "الذكر عقب السلام من الوتر"], [35, "دعاء الهم والحزن"], [36, "دعاء الكرب"], [37, "دعاء لقاء العدو و ذي السلطان"], [38, "دعاء من خاف ظلم السلطان"], [39, "الدعاء على العدو"], [40, "ما يقول من خاف قوما"], [41, "دعاء من أصابه وسوسة في الإيمان"], [42, "دعاء قضاء الدين"], [43, "دعاء الوسوسة في الصلاة و القراءة"], [44, "دعاء من استصعب عليه أمر"], [45, "ما يقول ويفعل من أذنب ذنبا"], [46, "دعاء طرد الشيطان و وساوسه"], [47, "الدعاء حينما يقع ما لا يرضاه أو ُ غلب على أمره"], [48, "ﺗﻬنئة المولود له وجوابه"], [49, "ما يعوذ به الأولاد"], [50, "الدعاء للمريض في عيادته"], [51, "فضل عيادة المريض"], [52, "دعاء المريض الذي يئس من حياته"], [53, "تلقين المحتضر"], [54, "دعاء من أصيب بمصيبة"], [55, "الدعاء عند إغماض الميت"], [56, "الدعاء للميت في الصلاة عليه"], [57, "الدعاء للفرط في الصلاة عليه"], [58, "دعاء التعزية"], [59, "الدعاء عند إدخال الميت القبر"], [60, "الدعاء بعد دفن الميت"], [61, "دعاء زيارة القبور"], [62, "دعاء الريح"], [63, "دعاء الرعد"], [64, "من أدعية الاستسقاء"], [65, "الدعاء إذا نزل المطر"], [66, "الذكر بعد نزول المطر"], [67, "من أدعية الاستصحاء"], [68, "دعاء رؤية الهلال"], [69, "الدعاء عند إفطار الصائم"], [70, "الدعاء قبل الطعام"], [71, "الدعاء عند الفراغ من الطعام"], [72, "دعاء الضيف لصاحب الطعام"], [73, "التعريض بالدعاء لطلب الطعام أو الشراب"], [74, "الدعاء إذا أفطر عند أهل بيت"], [75, "دعاء الصائم إذا حضر الطعام ولم يفطر"], [76, "ما يقول الصائم إذا سابه أحد"], [77, "الدعاء عند رؤية باكورة الثمر"], [78, "دعاء العطاس"], [79, "ما يقال للكافر إذا عطس فحمد الله"], [80, "الدعاء للمتزوج"], [81, "دعاء المتزوج و شراء الدابة"], [82, "الدعاء قبل إتيان الزوجة"], [83, "دعاء الغضب"], [84, "دعاء من رأى مبتلى"], [85, "ما يقال في اﻟﻤﺠلس"], [86, "كفارة اﻟﻤﺠلس"], [87, "الدعاء لمن قال غفر الله لك"], [88, "الدعاء لمن صنع إليك معروفا"], [89, "ما يعصم الله به من الدجال"], [90, "الدعاء لمن قال إني أحبك في الله"], [91, "الدعاء لمن عرض عليك ماله"], [92, "الدعاء لمن أقرض عند القضاء"], [93, "دعاء الخوف من الشرك"], [94, "الدعاء لمن قال بارك الله فيك"], [95, "دعاء كراهية الطيرة"], [96, "دعاء الركوب"], [97, "دعاء السفر"], [98, "دعاء دخول القرية أو البلدة"], [99, "دعاء دخول السوق"], [100, "الدعاء إذا تعس المركوب"], [101, "دعاء المسافر للمقيم"], [102, "دعاء المقيم للمسافر"], [103, "التكبير و التسبيح في سير السفر"], [104, "دعاء المسافر إذا أسحر"], [105, "الدعاء إذا نزل مترلا في سفر أو غيره"], [106, "ذكر الرجوع من السفر"], [107, "ما يقول من أتاه أمر يسره أو يكرهه"], [108, "فضل الصلاة على النبي صلى الله عليه و سلم"], [109, "إفشاء السلام"], [110, "كيف يرد السلام على الكافر إذا سلم"], [111, "الدُّعاءُ عِنْدَ سَمَاعِ صِياحِ الدِّيكِ ونَهِيقِ الْحِمَارِ"], [112, "دعاء نباح الكلاب بالليل"], [113, "الدعاء لمن سببته"], [114, "ما يقول المسلم إذا مدح المسلم"], [115, "ما يقول المسلم إذا زكي"], [116, "كيف يلبي المحرم في الحج أو العمرة ؟"], [117, "التكبير إذا أتى الركن الأسود"], [118, "الدعاء بين الركن اليماني والحجر الأسود"], [119, "دعاء الوقوف على الصفا والمروة"], [120, "الدعاء يوم عرفة"], [121, "الذكر عند المشعر الحرام"], [122, "التكبير عند رمي الجمار مع كل حصاة"], [123, "دعاء التعجب والأمر السار"], [124, "ما يفعل من أتاه أمر يسره"], [125, "ما يقول من أحس وجعا في جسده"], [126, "دعاء من خشي أن يصيب شيئا بعينه"], [127, "ما يقال عند الفزع"], [128, "ما يقول عند الذبح أو النحر"], [129, "ما يقول لرد كيد مردة الشياطين"], [130, "الاستغفار و التوبة"], [131, "فضل التسبيح و التحميد، و التهليل، و التكبير"], [132, "كيف كان النبي يسبح؟"], [133, "من أنواع الخير والآداب الجامعة"]];

/* ==== js/tasbih-open.js ==== */
/* v1: توصيل أزرار «المسبحة» بشيت المسبحة.
   الأزرار كانت موجودة والشيت مش موصول بأي حاجة، وفيه معالج تاني بيلتقط الضغط قبلهم،
   فبنسمع في مرحلة الالتقاط (capture) عشان الزرار يفتح الشيت مهما كان اللي بعده. */
(function(){
  function open(){
    var m=document.getElementById('moreSheet');if(m)m.hidden=true;
    var s=document.getElementById('tasbihSheet');if(s)s.hidden=false;
  }
  window.addEventListener('click',function(e){
    var t=e.target;
    if(!t||!t.closest)return;
    var b=t.closest('[data-more="tasbih"]');
    if(!b)return;
    e.preventDefault();
    e.stopPropagation();
    open();
  },true);
})();
