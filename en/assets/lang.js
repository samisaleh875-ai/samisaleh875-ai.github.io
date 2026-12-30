/* Jannat Al-Qur'an — English layer for /en/ pages.
   - remembers the language choice
   - renders dynamic widgets (clock, dates, prayer names, city list, notices) in English
   - never touches the Arabic text of the Qur'an (elements marked dir="rtl"/class="ar") */
(function () {
  'use strict';
  if (document.documentElement.lang !== 'en') return;
  try { localStorage.setItem('jq_lang', 'en'); localStorage.setItem('lg', 'en'); } catch (e) {}

  var D = {
    'تم نسخ رابط الصفحة': 'Page link copied',
    'المتصفح مش بيسمح بتحديد الموقع': 'Your browser does not allow location access',
    'بنجيب موقعك…': 'Getting your location…',
    'بنجيب موقعك...': 'Getting your location…',
    'مقدرناش نحدد موقعك، اختار المدينة من القايمة': 'We could not detect your location. Please choose your city from the list.',
    'الشهر الهجري': 'Hijri month', 'الشهر الميلادي': 'Gregorian month',
    'عدد أيام الشهر الهجري': 'Days in the Hijri month', 'الباقي من الشهر': 'Days left in the month',
    'يومًا': 'days', 'محسوب': 'Calculated', 'مشهور': 'Well known', 'مختلف فيه': 'Disputed',
    'مصر': 'Egypt', 'السعودية': 'Saudi Arabia', 'التاريخ الهجري': 'Hijri date',
    'الاثنين': 'Monday', 'الثلاثاء': 'Tuesday', 'الأربعاء': 'Wednesday', 'الخميس': 'Thursday',
    'الجمعة': 'Friday', 'السبت': 'Saturday',
    'الرئيسية': 'Home', 'رجوع': 'Back', 'المشهد الحي': 'Live view', 'جنة القرءان': "Jannat Al-Qur'an",
    'شبكة المعرفة': 'Knowledge Network', 'مِعراج': "Mi'raj", 'موسوعة الشيوخ': 'Preachers Encyclopedia',
    'موسوعة الشطرنج': 'Chess Encyclopedia', 'تطبيقاتي': 'My apps', 'موسوعة': 'Encyclopedia',
    'المصحف': 'Mushaf', 'الأذكار': 'Adhkar', 'المكتبة': 'Library', 'المواقيت': 'Prayer times',
    'الأقسام': 'Sections', 'المصادر': 'Sources', 'عن الموقع': 'About the site', 'الخصوصية': 'Privacy',
    'الشروط': 'Terms', 'اتصل بنا': 'Contact us', 'الراديو': 'Radio', 'الأطفال': 'Kids',
    'التفسير': 'Tafsir', 'الحديث': 'Hadith', 'القرءان': 'Qur\'an', 'القرآن': 'Qur\'an',
    'القائمة': 'Menu', 'بحث في الموقع': 'Search the site',
    'موقعي': 'My location', 'مكانك': 'your location',
    'صباحًا': 'AM', 'مساءً': 'PM', 'ص': 'AM', 'م': '',
    'الفجر': 'Fajr', 'الشروق': 'Sunrise', 'الظهر': 'Dhuhr', 'العصر': 'Asr', 'المغرب': 'Maghrib', 'العشاء': 'Isha',
    'محرم': 'Muharram', 'صفر': 'Safar', 'ربيع الأول': 'Rabi al-Awwal', 'ربيع الآخر': 'Rabi al-Thani',
    'جمادى الأولى': 'Jumada al-Ula', 'جمادى الآخرة': 'Jumada al-Akhira', 'رجب': 'Rajab', "شعبان": "Sha'ban",
    'رمضان': 'Ramadan', 'شوال': 'Shawwal', 'ذو القعدة': "Dhu al-Qa'da", 'ذو الحجة': "Dhu al-Hijja",
    'يناير': 'January', 'فبراير': 'February', 'مارس': 'March', 'أبريل': 'April', 'مايو': 'May', 'يونيو': 'June',
    'يوليو': 'July', 'أغسطس': 'August', 'سبتمبر': 'September', 'أكتوبر': 'October', 'نوفمبر': 'November', 'ديسمبر': 'December',
    'الأحد': 'Sunday', 'الاحد': 'Sunday', 'الاثنين': 'Monday', 'الثلاثاء': 'Tuesday', 'الأربعاء': 'Wednesday',
    'الخميس': 'Thursday', 'الجمعة': 'Friday', 'السبت': 'Saturday',
    'القاهرة': 'Cairo', 'دسوق': 'Desouk', 'الإسكندرية': 'Alexandria', 'الجيزة': 'Giza',
    'العاشر من رمضان': '10th of Ramadan City', 'الزقازيق': 'Zagazig', 'المنصورة': 'Mansoura', 'طنطا': 'Tanta',
    'بنها': 'Banha', 'شبرا الخيمة': 'Shubra El Kheima', 'دمياط': 'Damietta', 'بورسعيد': 'Port Said',
    'الإسماعيلية': 'Ismailia', 'السويس': 'Suez', 'كفر الشيخ': 'Kafr El Sheikh', 'دمنهور': 'Damanhur',
    'مرسى مطروح': 'Marsa Matruh', 'الفيوم': 'Fayoum', 'بني سويف': 'Beni Suef', 'المنيا': 'Minya',
    'أسيوط': 'Asyut', 'سوهاج': 'Sohag', 'قنا': 'Qena', 'الأقصر': 'Luxor', 'أسوان': 'Aswan',
    'الغردقة': 'Hurghada', 'شرم الشيخ': 'Sharm El Sheikh', 'مكة المكرمة': 'Makkah',
    'المدينة المنورة': 'Madinah', 'الرياض': 'Riyadh', 'جدة': 'Jeddah', 'الدمام': 'Dammam',
    'دبي': 'Dubai', 'أبوظبي': 'Abu Dhabi', 'الدوحة': 'Doha', 'الكويت': 'Kuwait City', 'المنامة': 'Manama',
    'مسقط': 'Muscat', 'عمّان': 'Amman', 'القدس': 'Jerusalem', 'غزة': 'Gaza', 'بيروت': 'Beirut',
    'دمشق': 'Damascus', 'بغداد': 'Baghdad', 'الخرطوم': 'Khartoum', 'طرابلس': 'Tripoli', 'تونس': 'Tunis',
    'الجزائر': 'Algiers', 'الرباط': 'Rabat', 'نواكشوط': 'Nouakchott', 'إستانبول': 'Istanbul',
    'لندن': 'London', 'باريس': 'Paris', 'برلين': 'Berlin', 'نيويورك': 'New York'
  };
  function latin(s) {
    return s.replace(/[\u0660-\u0669]/g, function (c) { return String(c.charCodeAt(0) - 1632); })
            .replace(/\u066B/g, '.').replace(/\u066C/g, ',');
  }
  function lookup(w) {
    var m = w.replace(/\u0640/g, '').match(/^([\u0621-\u064A\u064B-\u0652\u0670]+)([^\u0621-\u064A\u064B-\u0652\u0670]*)$/);
    if (m) {
      var bare = m[1].replace(/[\u064B-\u0652\u0670]/g, '');
      if (D[bare]) return D[bare] + m[2];
      if (D[m[1]]) return D[m[1]] + m[2];
    }
    return w;
  }
  function tr(s) {
    var t = s.trim().replace(/\u0647\u0640/g, ' AH ');
    if (!t) return null;
    if (D[t]) return D[t];
    var toks = latin(t).split(/\s+/), out = [], i = 0;
    while (i < toks.length) {
      var done = false;
      for (var n = Math.min(4, toks.length - i); n >= 2; n--) {
        var key = toks.slice(i, i + n).join(' ');
        if (D[key]) { out.push(D[key]); i += n; done = true; break; }
      }
      if (done) continue;
      out.push(/[\u0600-\u06FF]/.test(toks[i]) ? lookup(toks[i]) : toks[i]);
      i++;
    }
    var res = out.join(' ').replace(/\s*\u060C\s*/g, ', ').replace(/\u061B/g, ';').replace(/\s+/g, ' ').trim();
    return res === t ? null : res;
  }
  function inArabicChunk(el) {
    for (var n = el; n && n.nodeType === 1; n = n.parentNode) {
      if (n.getAttribute && (n.getAttribute('dir') === 'rtl' || /(^|\s)ar(\s|$)/.test(n.className || ''))) return true;
    }
    return false;
  }
  function fix(root) {
    if (!root || root.nodeType !== 1 || inArabicChunk(root)) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null, false), n;
    while ((n = w.nextNode())) {
      var v = n.nodeValue;
      if (!v || !/[\u0600-\u06FF\u0660-\u0669]/.test(v)) continue;
      if (n.parentNode && n.parentNode.closest && n.parentNode.closest('.ar,[data-keep-ar],[dir="rtl"]')) continue;
      var hasArabicLetters = /[\u0621-\u064A]/.test(v);
      var rtl = inArabicChunk(n.parentNode);
      if (hasArabicLetters && rtl) {
        /* page content deliberately kept in Arabic: never touch it */
        if (n.parentNode && n.parentNode.closest && n.parentNode.closest('.ar,[data-keep-ar],[dir="rtl"]')) continue;
        /* inside an RTL block: only swap words that are known interface labels */
        var parts = v.split(/(\s+)/).map(function (w) {
          if (!/[\u0621-\u064A]/.test(w)) return latin(w);
          var k = w.replace(/[\u064B-\u0652\u0670]/g, '');
          return D[w] || D[k] || w;
        });
        var swapped = parts.join('');
        if (swapped !== v) n.nodeValue = swapped;
        continue;
      }
      var t = tr(v);
      if (t) n.nodeValue = v.replace(v.trim(), t);
    }
  }
  function wireBack() {
    var ar = document.querySelector('link[rel="alternate"][hreflang="ar"]');
    var lb = document.getElementById('lb'), lbt = document.getElementById('lbt');
    if (!ar || !lb) return;
    if (lbt) lbt.textContent = '\u0639\u0631\u0628\u064a';
    lb.setAttribute('aria-label', '\u0627\u0644\u0639\u0631\u0628\u064a\u0629');
    lb.title = '\u0627\u0644\u0639\u0631\u0628\u064a\u0629';
    lb.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      try { localStorage.setItem('jq_lang', 'ar'); } catch (err) {}
      location.href = ar.href;
    }, true);
  }
  function start() {
    wireBack();
    fix(document.body);
    try {
      new MutationObserver(function (muts) {
        for (var i = 0; i < muts.length; i++) {
          var m = muts[i];
          if (m.type === 'characterData') fix(m.target.parentNode || document.body);
          else for (var j = 0; j < m.addedNodes.length; j++) {
            var a = m.addedNodes[j];
            if (a.nodeType === 1) fix(a); else if (a.nodeType === 3 && a.parentNode) fix(a.parentNode);
          }
        }
      }).observe(document.body, {childList: true, subtree: true, characterData: true});
    } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
  /* a light sweep for anything a widget injects later (counters, live times) */
  try { setInterval(function () { fix(document.body); }, 2500); } catch (e) {}

  window.__jnTr = tr; window.__jnFix = fix;
  window.jqSetLang = function (l) { try { localStorage.setItem('jq_lang', l); } catch (e) {} };

  /* shared site chrome: search overlay and the encyclopedia menu */
  var UI = {"البحث الشامل": "Search everything", "الحديث والسيرة والعلماء": "Hadith, the Prophet's life and scholars", "الحديث النبوي": "The Prophet's Hadith", "السيرة النبوية": "The Prophet's life", "موسوعة العلماء": "Scholars encyclopedia", "الفتاوى والإرشادات": "Fatwas and guidance", "مقالات وخواطر": "Articles and reflections", "العبادة والذكر": "Worship and remembrance", "مواقيت الصلاة والقبلة": "Prayer times and Qibla", "الرقية الشرعية": "Ruqyah", "السبحة الإلكترونية": "Electronic tasbih", "الحفظ والمراجعة": "Memorisation and revision", "التسميع الصوتي": "Recitation practice", "المكتبة والوسائط": "Library and media", "المكتبة الإسلامية": "Islamic library", "إذاعة القرءان": "Qur'an radio", "ركن الأطفال": "Kids corner", "كل أقسام الموسوعة": "All encyclopedia sections", "تطبيق جنة القرءان": "Jannat Al-Qur'an app", "لا توجد أقسام مطابقة لبحثك.": "No sections match your search.", "وضع كبير ومريح": "Large comfortable text", "تقدم": "Forward", "لا توجد عناصر في المفضلة بعد. اضغط النجمة ☆ بجانب أي محطة أو قارئ لإضافته.": "Nothing in your favourites yet. Tap the star next to any station or reciter to add it.", "الرئيسية": "Home", "رجوع": "Back", "القرآن وعلومه": "Qur'an and its sciences", "القرآن الكريم": "The Holy Qur'an", "التفسير": "Tafsir", "علوم القرآن": "Qur'anic sciences", "موسوعة الشيوخ": "Preachers encyclopedia", "إذاعة القرآن": "Qur'an radio", "تطبيق جنة القرآن": "Jannat Al-Qur'an app", "ابحث في أقسام جنة القرآن": "Search Jannat Al-Qur'an sections", "ابحث عن قسم أو خدمة…": "Search for a section or service…", "قائمة جنة القرءان": "Jannat Al-Qur'an menu", "قفل القائمة": "Close the menu", "القائمة": "Menu", "الوضع النهاري": "Light mode", "الوضع الليلي": "Night mode", "تشغيل المشهد الحي": "Start the live scene", "إيقاف المشهد الحي": "Stop the live scene", "المشهد الحي": "Live scene", "شريط جنة القرءان": "Jannat Al-Qur'an bar", "جنة القرءان": "Jannat Al-Qur'an", "الأذكار": "Adhkar", "Qur'an وعلومه": "Qur'an and its sciences", "Qur'an الكريم": "The Holy Qur'an", "Qur'an علوم": "Qur'anic sciences", "Hadith والسيرة والعلماء": "Hadith, the Prophet's life and scholars", "Hadith النبوي": "The Prophet's Hadith", "Encyclopedia العلماء": "Scholars encyclopedia", "Library والوسائط": "Library and media", "Library الإسلامية": "Islamic library", "إذاعة Qur'an": "Qur'an radio", "ركن Kids": "Kids corner", "تطبيق جنة Qur'an": "Jannat Al-Qur'an app", "علوم Qur'an": "Qur'anic sciences", "قيد التطوير": "In development", "تخطَّ إلى المحتوى": "Skip to content", "شطرنج برو": "Shatranj Pro", "العب": "Play", "مشغّل الأدوار": "Game player", "ألعاب": "Games", "لاعب ضد لاعب": "Player vs player", "مسابقة السرعة": "Speed contest", "تحدي الدقيقة": "One-minute challenge", "موقف مستحيل": "Impossible position", "مستواي": "My level", "الألغاز": "Puzzles", "تكتيكات الأبطال": "Champion tactics", "كش مات في 3": "Mate in 3", "مدرّب الإحداثيات": "Coordinates trainer", "اختبار القطع": "Piece quiz", "ألغاز": "Puzzles", "تحدي اليوم": "Daily challenge", "خمّن الافتتاح": "Guess the opening", "التعلّم": "Learn", "قواعد": "Rules", "أخطاء شائعة": "Common mistakes", "المتحف": "Museum", "شجرة الافتتاحيات": "Opening tree", "المدرّب": "Coach", "الموسوعة": "Encyclopedia", "مصطلحات": "Glossary", "المتابعة": "Follow", "أخبار": "News", "تاريخ": "History", "أبطال": "Champions", "أسطورية": "Immortal games", "البطولات": "Tournaments", "قنوات": "Channels", "الأدوات": "Tools", "خلفيات": "Wallpapers", "تحليل": "Analysis", "لوحة الصدارة": "Leaderboard", "تحميل التطبيق": "Download the app", "الحساب": "Account", "حسابي": "My account", "سامي صالح — جميع الحقوق محفوظة.": "Sami Saleh — All rights reserved.", "عن التطبيق": "About the app", "حقوق الملكية": "Copyright", "الخصوصية": "Privacy", "الشروط": "Terms", "تواصل": "Contact", "النهايات": "Endgames", "كل الأدوات": "All tools", "آراء واقتراحات": "Feedback & suggestions", "إحصائياتي": "My stats", "الوقت:": "Time:", "المصادر: نقلات الدور منشورة في صفحته على ويكيبيديا (": "Sources: the moves of this game are published on its Wikipedia page (", "). الشرح والفحص الآلي من شغل الموقع.": "). The commentary and the automated check are the site's own work.", "موسوعة الافتتاحيات": "Opening encyclopedia", "مراجعة مباراة": "Game review", "آخر تحديث للأرقام:": "Numbers last updated:", "الأبيض: بول مورفي · الأسود: الدوق دي برونزفيك والكونت إيزوار · النتيجة 1-0 · آخر نقلة": "White: Paul Morphy · Black: Duke de Brunswick and Count Isouard · Result 1-0 · Last move", "مورفي لعب على حاجة واحدة: إن الأسود لسه ما طوّرش قطعه. بعد": "Morphy played for one thing: Black had not developed his pieces. After", "طلع الوزير الأبيض على f3 والفيل على c4، وبقى فيه تهديد مباشر على f7، والحصان الأسود لما جه على f6 اتحبس بفيل g5. بعدها ضحّى مورفي بحصانه على b5 عشان يفتح الخطوط، ونزّل الرخ على عمود d.": "White's queen came to f3 and the bishop to c4, creating a direct threat on f7, and when Black's knight came to f6 it was pinned by the bishop on g5. Morphy then sacrificed his knight on b5 to open the lines and brought his rook to the d-file.", "الأبيض: أدولف أندرسن · الأسود: ليونيل كيزيريتسكي · النتيجة 1-0 · آخر نقلة": "White: Adolf Anderssen · Black: Lionel Kieseritzky · Result 1-0 · Last move", "أندرسن ضحّى في الدور ده بالرخين والوزير، ولعب آخر نقلة بالفيلين والحصان. الفكرة إن ملك الأسود فضل في نص الرقعة، وكل تضحية كانت بتقرّبه من مربع واحد.": "In this game Anderssen sacrificed both rooks and the queen, and finished with two bishops and a knight. The point is that Black's king stayed in the middle of the board, and every sacrifice drove it toward one square.", "سدّ الطريق على الملك، و": "Blocking the king's path, and", "ضحية وزير سحبت الحصان بعيد عن الدفاع.": "A queen sacrifice dragged the knight away from its defence.", "الأبيض: أدولف أندرسن · الأسود: جان دوفريسن · النتيجة 1-0 · آخر نقلة": "White: Adolf Anderssen · Black: Jean Dufresne · Result 1-0 · Last move", "هجوم من أول نقلة تقريبًا: أندرسن رمى بيدقين وفيل عشان يفتح عمود e وقطر a3-f8. النقلة اللي بتتدرّس لحد النهارده هي": "An attack from almost the first move: Anderssen threw in two pawns and a bishop to open the e-file and the a3-f8 diagonal. The move still taught today is", "— رخ بيتحرك ويستفز الوزير الأسود ياخد الحصان على f3، فتفتح الطريق لسلسلة التضحيات.": "— a rook move provoking Black's queen to take the knight on f3, opening the way for a chain of sacrifices.", "الأبيض: ليجال دو كيرمور · الأسود: سان بري · النتيجة 1-0 · آخر نقلة": "White: Legal de Kermeur · Black: Saint Brie · Result 1-0 · Last move", "الأبيض: إستيبان كانال · الأسود: لاعب غير معروف · النتيجة 1-0 · آخر نقلة": "White: Esteban Canal · Black: unknown player · Result 1-0 · Last move", "كانال ضحّى بالرخين والوزير في دور واحد، والمات جه بفيلين.": "Canal sacrificed both rooks and the queen in one game, and delivered mate with two bishops.", "— الوزير الأسود خد الرخين، وفي الوقت ده الأبيض كان بيجهّز النهاية.": "— Black's queen took both rooks, while White was setting up the finish.", "مشغّل الأدوار بياخد أي دور بصيغة PGN، من ملف أو من نص، ويشغّله نقلة نقلة.": "The game player takes any game in PGN format, from a file or pasted text, and plays it move by move.", "المصادر: نقلات كل مباراة منشورة في صفحتها على ويكيبيديا —": "Sources: the moves of each game are published on its Wikipedia page —", "بول مورفي لعب الدور ده وهو قاعد في صندوق في دار الأوبرا في باريس، ضد الدوق دي برونزفيك والكونت إيزوار اللي كانوا بيستشيروا بعض. بقى أشهر درس في تطوير القطع بسرعة: الأسود لسه ما طلّعش قطعه، ومورفي كمل هجوم من غير ما يديله وقت.": "Morphy played this game sitting in a box at the Paris Opera House, against the Duke de Brunswick and Count Isouard, who were conferring with each other. It became the most famous lesson in developing your pieces quickly: Black had not brought his pieces out, and Morphy attacked without giving him time.", "— ضحية رخ تسحب رخ الأسود بعيد، وتفتح عمود d.": "— a rook sacrifice drags Black's rook away and opens the d-file.", "— ضحية الوزير: الحصان لازم ياخده، وكده d8 بقت فاضية.": "— a queen sacrifice: the knight has to take it, leaving d8 empty.", "— الرخ التاني يعمل كش مات، والأسود عنده كل قطعه تقريبًا.": "— the second rook delivers mate while Black still has almost all his pieces.", "أندرسن ضحّى بالرخين والوزير وكمّل ينتصر بثلاث قطع صغيرة. اتلعب بين جولات بطولة لندن الدولية 1851 (أول بطولة دولية)، واتسمّى الخالد لأنه أشهر مثال إن المات أهم من عدد القطع.": "Anderssen sacrificed both rooks and the queen and still won with three minor pieces. It was played during the London International 1851, the first international tournament, and it is called the Immortal because it is the most famous example that mate matters more than material.", "— الفيل بيسد الطريق على الملك، حتى مع وزن القطع اللي راحت.": "— the bishop blocks the king's path, even with all the material that has gone.", "— ضحية الوزير: الحصان لازم ياخده، والملك ينسحب.": "— a queen sacrifice: the knight has to take it, and the king has to step away.", "— كش مات بفيل وحصانين، والأبيض ناقصه رخين ووزير.": "— mate with a bishop and two knights, with White missing both rooks and the queen.", "اتلعب في الجولة الرابعة من بطولة هوجوفينس في فيك آن زي سنة 1999. كاسباروف ضحّى برخ بعد رخ في نص الدور، وبعدها طارد ملك توبالوف من الجناح الوزير لحد الصف الأول عند الأبيض. كتير من محبي الشطرنج بيسمّوه «خالد كاسباروف».": "Played in round four of the Hoogovens tournament in Wijk aan Zee, 1999. Kasparov sacrificed rook after rook in the middlegame, then chased Topalov's king from the queenside all the way to the first rank. Many chess fans call it \"Kasparov's Immortal\".", "— ضحية رخ بتفتح الملك الأسود وتجبره يتحرك.": "— a rook sacrifice opens up Black's king and forces it to move.", "— رخ تاني بيدخل ويضغط على الملك، والأبيض لسه مش بيخاف من خسارة المادة.": "— a second rook comes in and presses the king, and White is still not afraid of losing material.", "— بيدق بيفتح الطريق، والملك الأسود بقى بعيد عن حمايته.": "— a pawn opens the path, and Black's king is left far from its defenders.", "— الأبيض كسب في آخر الأمر، والأسود استسلم.": "— White won in the end, and Black resigned.", "المصادر: نقلات الدور اتقارنت بين صفحتين (": "Sources: the moves of this game were compared between two pages (", ") واتطابقت، والمحرك بتاعنا فحص كل نقلة إنها قانونية. الشرح من شغل الموقع.": ") and matched, and our engine checked that every move is legal. The commentary is the site's own work.", "فرانك مارشال حضر التكتيك ده من سنين عشان يوقّع بكابابلانكا، ولما جه اليوم فتحه. كابابلانكا ما كانش يعرف الخط، وقعد يحسب على الرقعة لحد ما لقى الرد، وكسب الدور.": "Frank Marshall prepared this tactic years in advance to beat Capablanca, and when the day came he played it. Capablanca did not know the line, worked it out at the board until he found the answer, and won the game.", "— كابابلانكا جهّز d4 زي العادة في الافتتاح الإسباني. وده بالظبط اللي مارشال كان مستنيه.": "— Capablanca prepared d4 as usual in the Spanish, which is exactly what Marshall was waiting for.", "— الفيل وقف قصاد h2، والوزير جاي على h4. الهجوم بقى جاهز.": "— the bishop stood against h2 and the queen came to h4. The attack was ready.", "— كش، والملك الأبيض لسه في النص.": "— check, and White's king is still in the middle.", "— مارشال استسلم. النظرية بعد كده لقيت تحسينات للأسود في هجوم مارشال، بس وقتها الرد ده كان كفاية.": "— Marshall resigned. Theory later found improvements for Black in the Marshall Attack, but at the time this answer was enough.", "الدور ده أشهر حاجة فيه مسيرة الملك: كابابلانكا طلع بالملك من g1 لـg3 لـh4 لـg5 لـf6 في وسط الرقعة، وده حاجة بيعملها عادةً في النهايات البسيطة بس. الدور اتسمى بعد كده «مسيرة الملك».": "The most famous thing about this game is the king walk: Capablanca took his king from g1 to g3, h4, g5 and f6 in the middle of the board, something normally done only in simple endgames. The game became known as \"the king walk\".", "— تارتاكور لعب الدفاع الهولندي، وده افتتاح بيدي الأسود مساحة على جناح الملك.": "— Tartakower played the Dutch Defence, an opening that gives Black space on the kingside.", "— المادة بقت متساوية، والدور دخل نهاية قلعتين وبيادق، ودي بالظبط نوع النهايات اللي كابابلانكا كان أقوى واحد فيها.": "— material was level and the game reached a rook and pawn endgame, exactly the kind of ending Capablanca was strongest in.", "— الملك على h4، والبيادق بتدعمه.": "— the king on h4, with the pawns supporting it.", "— تارتاكور استسلم هنا.": "— Tartakower resigned here.", "أشهر دور في مسيرة لاسكر. نهاية ملك وبيادق ضد ملك وبيادق، لعبها بمشي الملك لحد f4 وحسمها في 42 نقلة.": "The most famous game of Lasker's career. A king and pawns versus king and pawns ending, which he played by walking his king to f4 and settled in 42 moves.", "— لاسكر قفل النص بالبيدق f5، والدور دخل نهاية ملك وبيادق من بدري.": "— Lasker closed the centre with the f5 pawn, and the game went into a king and pawns ending early.", "— الحصان دخل e6 وقفل على القلعة والعمود.": "— the knight came to e6 and shut out the rook and the file.", "— الملك وصل g3 وحمى البيادق، والأسود مابقاش عنده أي خطة.": "— the king reached g3 and protected the pawns, and Black was left with no plan.", "— كابابلانكا استسلم. الحصان بياخد على b7 والبيدق e5 بيكسب.": "— Capablanca resigned. The knight takes on b7 and the e5 pawn wins.", "أشهر دور بيرتبط باسم أليخين. من غير أي تضحية ولا كش، لَفّ القلعتين والوزير على عمود c ولزّق الأسود في وضع ميّت، لحد ما نيمزوفيتش استسلم وهو لسه عنده كل قطعه.": "The most famous game associated with Alekhine. Without a single sacrifice or check, he wrapped both rooks and the queen around the c-file and froze Black in a dead position, until Nimzowitsch resigned with all his pieces still on the board.", "— الفرنسي بصيغة فيناور. الأسود بيضغط على e4 وبيدفع c5، والأبيض بيرد بغزو المساحة على الجناح.": "— the French, Winawer variation. Black presses on e4 and pushes c5, and White answers by grabbing space on the wing.", "— أليخين ساب الحصان القوي وخد الفيل، بس المهم إنه قفل عمود b تمامًا وسدّ كل مداخل الأسود.": "— Alekhine gave up a strong knight for a bishop, but what matters is that he sealed the b-file completely and blocked every entry for Black.", "— القلعة التانية جت ورا الأولى على c2. الشكل ده هو اللي بيتسمى «مدفع أليخين»: قلعتين ورا بعض على نفس العمود.": "— the second rook came behind the first on c2. This is what is called Alekhine's gun: two rooks doubled on the same file.", "— الأسود استسلم. كل قطعه في مكانها ومفيش ولا نقلة تخرج من الزنقة؛ ده نموذج «زوجزوانج» كامل من غير أي كش.": "— Black resigned. Every piece was stuck in place with no move to break out; a complete zugzwang without a single check.", "أشهر دور في مسيرة بوتفينيك. خد الحصان على a6 وقفل على الجناح، وبعدها ضحّى بالحصان والفيل في نفس الوقت.": "The most famous game of Botvinnik's career. He took the knight on a6 and closed the wing, then sacrificed a knight and a bishop at the same time.", "— تضحية قلعة على e6 عشان يفتح العمود ويقرب الوزير من الملك.": "— a rook sacrifice on e6 to open the file and bring the queen closer to the king.", "— تضحية فيل: بوتفينيك عرض الفيل على الوزير الأسود عشان يفتح خانة e7 للبيدق.": "— a bishop sacrifice: Botvinnik offered the bishop to Black's queen to clear e7 for the pawn.", "— الوزير دخل بكش على g5، والملك الأسود مش لاقي مكان.": "— the queen came in with check on g5, and Black's king had nowhere to go.", "— البيدق e7 قفل على الملك، وكابابلانكا استسلم بعدها.": "— the e7 pawn closed in on the king, and Capablanca resigned.", "أشهر دور في مباراة اللقب 1972، وسباسكي نفسه صفّق ليه بعد المباراة. فيشر لعب جامبيت الوزير لأول مرة في حياته، ودخل نهاية متفوقة تمامًا.": "The most famous game of the 1972 title match, and Spassky himself applauded it afterwards. Fischer played the Queen's Gambit for the first time in his life and reached a completely winning endgame.", "— فيشر لعب جامبيت الوزير لأول مرة في مسيرته كلها، وده كان مفاجأة لسباسكي.": "— Fischer played the Queen's Gambit for the first time in his whole career, which surprised Spassky.", "— الحصان خد الفيل على e6، وبكده بقى الأسود عنده بيدق مزدوج على e6 للأبد.": "— the knight took the bishop on e6, leaving Black with doubled pawns on e6 for good.", "— البيدق طلع على f5، وبدأ الحصار على الجناح الملكي.": "— the pawn came to f5, and the siege of the kingside began.", "— سباسكي استسلم. مفيش دفاع على h6 ولا على f6، والوزير الأبيض بيدخل على g7 وh6.": "— Spassky resigned. There is no defence of h6 or f6, and White's queen comes in on g7 and h6.", "من المصدر الرسمي: عناوين أخبار الاتحاد الدولي للشطرنج (FIDE) بتتحدّث لوحدها كل نص ساعة. العناوين سايبينها زي ما المصدر كتبها عشان مفيش ترجمة تغيّر المعنى، واللينك بيفتح الخبر كامل عند المصدر.": "From the official source: FIDE news headlines update on their own every half hour. Headlines are left exactly as the source wrote them so that no translation changes the meaning, and the link opens the full story at the source.", "المصدر:": "Source:", ". الموقع هنا بيعرض العناوين واللينك بس، ومش بينشر الخبر نفسه.": ". The site shows only the headlines and the link; it does not publish the story itself.", "إنت بتلعب ضد الكمبيوتر، وبعد كل نقلة المدرّب بيحلل بمحرّك Stockfish شغال على موبايلك (مفيش سيرفر ولا حساب)، ويعلّق بالعربي: قيّم نقلتك، وإيه الغلط، وإيه الأحسن وليه. التعليق بقوالب عربي مكتوبة على أنواع الأفكار، مش شات مفتوح.": "You play against the computer, and after every move the coach analyses with Stockfish running on your own phone (no server, no account) and comments on your move: how good it was, what went wrong, and what was better and why. The commentary comes from written templates built around types of ideas, not an open chat.", "المحرّك": "The engine", "برنامج حر برخصة GPL-3.0، ومجمّع للمتصفح بمشروع": "Free software under the GPL-3.0 licence, compiled for the browser by", "لـNathan Rugg. الملفات بتتحمل من موقعنا نفسه، ونص الرخصة هنا:": "by Nathan Rugg. The files load from our own site, and the licence text is here:", ". الكود المصدري عند الأصل:": ". The original source code:", ". التحليل بيتم على جهازك ومفيش حاجة بتتبعت لأي حد.": ". The analysis runs on your device and nothing is sent to anyone.", "حلّيت": "Solved", "من 23 موقف في الجلسة دي (العدّاد على جهازك).": "of 23 positions in this session (the counter is on your device).", "صفحة القواعد فيها حركة كل قطعة بالتفصيل، ومدرّب الإحداثيات بيساعدك تحفظ أسماء المربعات.": "The rules page explains how every piece moves in detail, and the coordinates trainer helps you memorise square names.", "ألغاز محلولة على الجهاز:": "Puzzles solved on this device:", "النقاط:": "Score:", "10 ألغاز ورا بعض، والوقت هو الخصم. أول ما تحل لغز بيظهر اللي بعده على طول. في الآخر بيطلعلك وقتك وعدد غلطاتك، والنتيجة = الوقت + 5 ثواني على كل غلطة. المسابقة مش بتغيّر تقييمك ولا عدّاد ألغازك، هي للسرعة بس.": "Ten puzzles back to back, with the clock as your opponent. As soon as you solve one, the next appears. At the end you see your time and your mistakes, and the score is the time plus five seconds for each mistake. This contest does not change your rating or your puzzle count; it is only for speed.", "لغز:": "Puzzle:", "غلطات:": "Mistakes:", "الموقع ما بيستضيفش أي كتاب. كل زر بيفتح الكتاب على موقعه الرسمي (أرشيف الإنترنت أو مشروع جوتنبرج أو ويكي مصدر). كتب ويكي مصدر نص بتقرأه على الإنترنت، مش ملف. كل الكتب اتنشرت قبل 1924، وتحت كل كتاب الأساس اللي اعتمدنا عليه في إنه ملكية عامة. الحكم القانوني بيختلف من بلد لبلد، فالمسجّل هنا هو أساس كل كتاب، مش استشارة قانونية.": "The site does not host any book. Each button opens the book on its official site (Internet Archive, Project Gutenberg or Wikisource). Wikisource books are text you read online, not a file. All the books were published before 1924, and under each book is the basis on which we treat it as public domain. The legal position differs from country to country, so what is recorded here is the basis for each book, not legal advice.", "مستوى كل كتاب وموضوعه": "Each book's level and subject", "، فممكن يكون غلط في بعض الكتب. استثنينا كتب الألعاب العامة والدوريات والمسرحيات. معظم الكتب بالإنجليزي والألماني والإيطالي والفرنسي.": ", so it may be wrong for some books. We excluded general game books, periodicals and plays. Most of the books are in English, German, Italian and French.", "— William Caxton (ترجمة إنجليزية لكتاب Jacobus de Cessolis اللاتيني)، طُبع سنة 1474. من أقدم كتب الشطرنج المطبوعة، وفيه شرح القطع والقواعد وأخلاق اللاعب على طريقة زمانه.": "— William Caxton (an English translation of Jacobus de Cessolis's Latin book), printed in 1474. One of the oldest printed chess books, covering the pieces, the rules and a player's conduct in the manner of its time.", "ملكية عامة (Public Domain). الكتاب نُشر سنة 1474 — قبل 1924 — ومؤلفه تُوفي سنة 1492، ومشروع جوتنبرج بيوزّعه مجانًا للقراءة والتحميل. مفيش أي قيود على النسخ أو الاستخدام.": "Public domain. The book was published in 1474, before 1924, its author died in 1492, and Project Gutenberg distributes it free to read and download. There are no restrictions on copying or use.", "بحث بالعنوان أو المؤلف": "Search by title or author", "اللغة": "Language", "الموضوع": "Subject", "المستوى": "Level", "بحث": "Search", "المصادر:": "Sources:", ". الفيديوهات بتتفتح من يوتيوب نفسه، والموقع مش بيستضيف أي فيديو.": ". Videos open on YouTube itself, and the site does not host any video.", "اكتبوا الأسماء، والموقع ينبّه على صاحب الدور في كل نقلة، ويقول «كش» و«كش مات» بنفسه.": "Enter the names, and the site announces whose turn it is on every move and calls check and checkmate itself.", "ده يشمل نسخ الكود أو التصميم أو المحتوى أو إعادة نشره أو بيعه أو استعماله في منتج أو موقع تاني.": "This covers copying the code, the design or the content, republishing it, selling it, or using it in another product or site.", "مش عارف تبدأ بإيه؟": "Not sure where to start?", "اختار ملف PGN": "Choose a PGN file", "قاعدة مباريات أساتذة مفتوحة. اللقطة اتاخدت بتاريخ": "An open database of master games. The snapshot was taken on", "مرة واحدة، ومخزنة على موقعنا. مفيش نداء لأي خدمة وانت بتتصفح. النسب بتتحسب من أعداد الألعاب.": "once and is stored on our site. Nothing is called while you browse. The percentages are computed from the number of games.", "المعلومات التاريخية في الفصول دي متطابقة مع المراجع العامة عن تاريخ اللعبة، وأهمها كتاب": "The historical information in these chapters matches the general references on the history of the game, chief among them", "، و": "; and", "، وويكيبيديا في مواد: Chaturanga، History of chess، Luis Ramírez de Lucena، World Chess Championship 1886.": "; and Wikipedia entries on Chaturanga, History of chess, Luis Ramírez de Lucena and the World Chess Championship 1886.", "تقييمك": "Your rating", "تقييم الخصم": "Opponent's rating", "معامل K": "K factor", "البيدق على": "Pawn on", "ملك الخصم على": "Opponent's king on", "الدور": "Side to move", "الـFEN": "FEN", "الأدوات دي كلها كود الموقع نفسه وحساباته، مفيش فيها أي مواد أو صور من حد تاني، فمفيش تراخيص خارجية. معادلة إيلو هي المعادلة الرسمية المعلنة من الاتحاد الدولي للشطرنج، وقاعدة المربع من نظرية النهايات المعروفة.": "These tools are all the site's own code and calculations, with no material or images from anyone else, so there are no third-party licences. The Elo formula is the official one published by FIDE, and the square rule comes from standard endgame theory.", "بتقوّي حسك بالرقعة من غير ما تلعب ماتش: جولة الفارس (عدّي على كل مربع بحركة الحصان)، الوزيرات الثمانية (حط 8 وزيرات ما بيتهددوش بعض)، وحفظ الموقف (بص على قطع وافتكر مكانها). كلها شغالة على جهازك، مفيش حساب ولا نت بعد ما الصفحة تفتح.": "Sharpen your board sense without playing a game: the knight's tour (visit every square with knight moves), the eight queens (place eight queens so none attacks another), and position memory (look at pieces and recall where they were). All of them run on your device, with no account and no network once the page has loaded.", "المربعات:": "Squares:", "الوزيرات:": "Queens:", "مجموعك:": "Your total:", "/ الفصل 2": "/ Chapter 2", "/ الفصل 5": "/ Chapter 5", "/ الفصل 4": "/ Chapter 4", "/ الفصل 3": "/ Chapter 3", "/ الفصل 1": "/ Chapter 1", "/ الفصل 6": "/ Chapter 6", "شطرنج": "Chess", "موسوعة الشطرنج: دروس وألغاز ولعب شطرنج": "Shatranj Encyclopedia: lessons, puzzles and online chess", "رقم الموبايل": "Phone number", "موقف بصيغة FEN": "A position in FEN", "لونك": "Your colour", "مستوى الخصم": "Opponent level", "اختار المباراة": "Choose the game", "رقعة داكنة": "Dark board", "تدرّج أخضر": "Green gradient", "خطوط ذهبية": "Gold lines", "أرابيسك": "Arabesque", "قطع مجردة": "Plain pieces", "رقعة فاتحة": "Light board", "عمق التحليل": "Analysis depth", "الرقعة": "The board", "مستوى الألغاز": "Puzzle level", "افتتاحيات، نهايات، اسم لاعب…": "openings, endgames, a player's name…", "تصنيف الفيديوهات": "Video category", "أول المباراة": "Start of the game", "النقلة السابقة": "Previous move", "النقلة التالية": "Next move", "آخر المباراة": "End of the game", "الأبيض": "White", "الأسود": "Black", "مسار النقلات": "Move list", "أبيض X%، تعادل Y%، أسود Z%": "White X%, draw Y%, Black Z% (١٠ صيغ إحصاءات)"};
  (function applyUI() {
    var keys = Object.keys(UI).sort(function (a, b) { return b.length - a.length; });
    function fixNode(n) {
      var t = n.nodeValue;
      if (!t || !/[\u0600-\u06FF]/.test(t)) return;
      if (n.parentNode && n.parentNode.closest && n.parentNode.closest('.ar,[data-keep-ar],[dir="rtl"]')) return;
      var out = t;
      for (var i = 0; i < keys.length; i++) if (out.indexOf(keys[i]) !== -1) out = out.split(keys[i]).join(UI[keys[i]]);
      if (out !== t) n.nodeValue = out;
    }
    var ATTR = { 'placeholder': UI, 'aria-label': UI, 'title': UI };
    function sweepAttrs() {
      var els = document.querySelectorAll('[placeholder],[aria-label],[title]'), i;
      for (i = 0; i < els.length; i++) {
        ['placeholder', 'aria-label', 'title'].forEach(function (a) {
          var v = els[i].getAttribute(a);
          if (v && /[\u0600-\u06FF]/.test(v)) {
            var out = v, ks = Object.keys(UI).sort(function (x, y) { return y.length - x.length; });
            for (var k = 0; k < ks.length; k++) if (out.indexOf(ks[k]) !== -1) out = out.split(ks[k]).join(UI[ks[k]]);
            if (out !== v) els[i].setAttribute(a, out);
          }
        });
      }
    }
    function sweepUI() {
      var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false), n;
      while ((n = w.nextNode())) fixNode(n);
    }
    function start() {
      sweepUI(); sweepAttrs();
      [400, 1200, 2500, 4500].forEach(function (ms) { setTimeout(function(){sweepUI();sweepAttrs();}, ms); });
      try { new MutationObserver(function () { setTimeout(function(){sweepUI();sweepAttrs();}, 60); })
        .observe(document.body, { childList: true, subtree: true, characterData: true }); } catch (e) {}
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  })();

})();