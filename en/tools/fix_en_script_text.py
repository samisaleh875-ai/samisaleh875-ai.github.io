#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Three pages drew interface text from Arabic strings inside their scripts.

  en/khatma   numbers were spelled in Arabic words, and the notices were Arabic
  en/tajweed  the quiz and its buttons were Arabic
  en/qiraat   the narrations and the notices were Arabic

All three are now English, with the technical terms transliterated. No Qur'anic
text and no hadith is touched: these are labels, questions and notices.

Usage: python3 fix_en_script_text.py
"""
import os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
EN = os.path.dirname(HERE)

KHATMA_NUMBERS = [
    ("  var U=['صفر','واحد','اتنين','تلاتة','أربعة','خمسة','ستة','سبعة','تمانية','تسعة'];\n"
     "  var TEEN=['عشرة','حداشر','اتناشر','تلتاشر','أربعتاشر','خمستاشر','ستاشر','سبعتاشر','تمنتاشر','تسعتاشر'];\n"
     "  var TEN=['','','عشرين','تلاتين','أربعين','خمسين','ستين','سبعين','تمانين','تسعين'];\n"
     "  function words(n){\n"
     "    n=+n||0;\n"
     "    if(n<10) return U[n];\n"
     "    if(n<20) return TEEN[n-10];\n"
     "    if(n<100){ var t=Math.floor(n/10), u=n%10; return u? (U[u]+' و'+TEN[t]) : TEN[t]; }\n"
     "    if(n===100) return 'مية';\n"
     "    return String(n);\n"
     "  }", "  function words(n){ return String(+n||0); }"),
]

KHATMA_TEXT = [
    ("لسه مفيش أسماء. اكتب اسم أول واحد فوق واضغط «ضيف».",
     "No names yet. Type the first name above and press \u201cAdd\u201d."),
    ("خلص ", "Completed "),
    (" من تلاتين · <button class=\"btn\" type=\"button\" data-del=\"",
     " of thirty · <button class=\"btn\" type=\"button\" data-del=\""),
    ("امسح الاسم", "Remove the name"),
    ("تمسح «", "Remove \u201c"),
    ("» من الختمة؟", "\u201d from the khatmah?"),
    ("لسه مفيش حد اتضاف.", "Nobody has been added yet."),
    ("الأجزاء اللي خلصت: ", "Parts completed: "),
    (" من تلاتين · ", " of thirty · "),
    ("٪", "%"),
    ("إنت فاتح نسخة من لينك مشترك. أي تعديل هيتحفظ على جهازك، وبعد ما تعدّل اضغط «اعمل لينك المشاركة» وابعت اللينك الجديد.",
     "You have opened a copy from a shared link. Any change is saved on your device; after you edit, "
     "press \u201cMake a sharing link\u201d and send the new link."),
    ("الختمة محفوظة على الجهاز ده لحد ما تعمل لينك وتشاركه.",
     "The khatmah is saved on this device until you make a link and share it."),
    ("اتنسخ. ابعته لأهل البيت.", "Copied. Send it to the family."),
    ("انسخ اللينك اللي تحت بإيدك.", "Copy the link below by hand."),
    ("تبدأ ختمة جديدة؟ الأسماء والعلامات هتتمسح من الجهاز.",
     "Start a new khatmah? The names and the marks will be erased from this device."),
]

TAJWEED_Q = """var Q=[
 ["What is the ruling on the silent nūn in «min māʾ»?",["Clear pronunciation (izhar)","Merging with nasalisation (idgham bi-ghunnah)","Conversion (iqlab)","Concealment (ikhfa)"],1,"It is followed by mīm, one of the letters of idghām with ghunnah: yāʾ, nūn, mīm, wāw."],
 ["In «min rabbihim» the silent nūn is followed by rāʾ; its ruling is:",["Idgham with ghunnah","Idgham without ghunnah","Ikhfa","Izhar"],1,"Rāʾ and lām are the two letters of idghām without ghunnah: the nūn is fully merged into them, with no nasalisation."],
 ["The letters of clear pronunciation (izhar) are:",["ʾ h ʿ ḥ gh kh","y n m w","ṣ s z","q ṭ b j d"],0,"Six letters from the throat; the nūn is pronounced clearly before them."],
 ["In «min baʿdi» the ruling is:",["Ikhfa shafawi","Iqlab","Idgham without ghunnah","Izhar"],1,"The silent nūn is followed by bāʾ, so it is turned into a concealed mīm with ghunnah."],
 ["In «tarmīhim bi-ḥijārah», the ruling on the silent mīm is:",["Izhar shafawi","Idgham mutamathil","Ikhfa shafawi","Qalqalah"],2,"The silent mīm is followed by bāʾ, so it is concealed with ghunnah."],
 ["The length of the necessary prolongation (madd lazim) is:",["Two counts","Four counts","Six counts","One count"],2,"Madd lāzim is six counts, because of the necessary sukūn that follows it."],
 ["In «āmanū» there is:",["Madd badal","Madd muttasil","Madd lazim","Madd lin"],0,"The hamzah comes before the letter of prolongation in one word, so it is prolonged two counts."],
 ["The letters of qalqalah are gathered in:",["ʾj d qṭ bkt","qṭb jd","fḥth shkhṣ skt","khṣ ḍghṭ qẓ"],1,"Five letters: qāf, ṭāʾ, bāʾ, jīm, dāl."],
 ["Stopping on «al-ḥamdu» in «al-ḥamdu lillāh» is:",["Tamm","Kaf","Hasan","Qabih"],2,"It is a ḥasan stop: one begins with what follows it, not with what precedes it."],
 ["The reading followed in the printed mushafs of today:",["Warsh ʿan Nafiʿ","Hafs ʿan ʿAsim","Qalun ʿan Nafiʿ","al-Duri ʿan Abi ʿAmr"],1,"Printed muṣḥafs today follow the narration of Ḥafṣ ʿan ʿĀṣim."],
 ["The letters of istiʿlaʾ are gathered in:",["khṣ ḍghṭ qẓ","qṭb jd","ln ʿmr","ṣ s z"],0,"Seven letters: kh, ṣ, ḍ, gh, ṭ, q, ẓ."]
];"""

TAJWEED_UI = [
    ("'انتهى الاختبار'", "'The quiz is finished'"),
    ("'نتيجتك: '+score+' من '+Q.length", "'Your score: '+score+' out of '+Q.length"),
    ("'أعِد الاختبار'", "'Start again'"),
    ("(ok?'صح. ':'الصح هو «'+q[1][q[2]]+'». ')", "(ok?'Correct. ':'The correct answer is \"'+q[1][q[2]]+'\". ')"),
    ("'السؤال التالي'", "'Next question'"),
    ("'النتيجة'", "'Result'"),
]

QIRAAT = [
    ("حفص عن عاصم", "Hafs 'an 'Asim"),
    ("شعبة عن عاصم", "Shu'bah 'an 'Asim"),
    ("ورش عن نافع", "Warsh 'an Nafi'"),
    ("قالون عن نافع", "Qalun 'an Nafi'"),
    ("الدوري عن أبي عمرو", "al-Duri 'an Abi 'Amr"),
    ("السوسي عن أبي عمرو", "al-Susi 'an Abi 'Amr"),
    ("البزي عن ابن كثير", "al-Bazzi 'an Ibn Kathir"),
    ("سورة ", "Surah "),
    ("بنجهّز", "Loading"),
    ("عدد آيات المصحف في هذه الرواية: ", "Verses in the mushaf of this narration: "),
    ("مفيش نص في الملف ده.", "There is no text in this file."),
    ("المصدر:", "Source:"),
    ("نص مجمع الملك فهد لطباعة المصحف الشريف، عن طريق مشروع ",
     "The text of the King Fahd Complex for the Printing of the Holy Qur'an, through the project "),
    ("الملف: ", "File: "),
    ("تنبيه:", "Note:"),
    ("النص لمجمع الملك فهد، وإعادة توزيعه تخضع لشروطهم.",
     "The text belongs to the King Fahd Complex, and its redistribution is subject to their terms."),
    ("الملف كما هو", "The file as it is"),
    ("تعذّر تحميل نص هذه الرواية دلوقتي. تأكد من النت وجرّب تاني.",
     "The text of this narration could not be loaded just now. Check your connection and try again."),
]


def edit(path, pairs):
    if not os.path.exists(path):
        return 0
    t = open(path, encoding='utf-8').read()
    o = t
    n = 0
    for a, b in pairs:
        if a in t:
            t = t.replace(a, b)
            n += 1
    if t != o:
        open(path, 'w', encoding='utf-8').write(t)
    return n


def main():
    k1 = edit(os.path.join(EN, 'khatma', 'index.html'), KHATMA_NUMBERS)
    k2 = edit(os.path.join(EN, 'khatma', 'index.html'), KHATMA_TEXT)
    p = os.path.join(EN, 'tajweed', 'index.html')
    t = open(p, encoding='utf-8').read()
    t2 = re.sub(r'var Q=\[[\s\S]*?\n\];', TAJWEED_Q, t, count=1)
    if t2 != t:
        open(p, 'w', encoding='utf-8').write(t2)
    u = edit(p, TAJWEED_UI)
    q = edit(os.path.join(EN, 'qiraat', 'index.html'), QIRAAT)
    print('khatma numbers: %d · khatma text: %d · tajweed quiz: %s · tajweed labels: %d · qiraat: %d'
          % (k1, k2, 'rewritten' if t2 != t else 'unchanged', u, q))
    return 0


if __name__ == '__main__':
    sys.exit(main())
