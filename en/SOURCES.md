# SOURCES — every dataset on the English side, with its address and its licence

This file records where each text on the English pages (`/en/`) comes from and
under what terms it is published here. Two rules govern the whole English side:

1. **No machine translation is published.** Not one word of the Qur'an, the
   hadith, the tafsir, the adhkar or a fatwa is machine-translated.
2. **If a verified translation does not exist, the Arabic is shown, labelled,
   rather than invented.** Those blocks carry `lang="ar" dir="rtl"`.

---

## 1. Qur'an — translation of the meanings (English)

| | |
| --- | --- |
| Work | English Translation — Rowwad Translation Center |
| Publisher | Encyclopedia of the Noble Qur'an, **QuranEnc.com** |
| Translation key | `english_rwwad` |
| Version | **1.0.22**, last updated 2026-12-09 |
| Source page | https://quranenc.com/en/browse/english_rwwad |
| File used | https://quranenc.com/downloads/csv/english_rwwad_v1.0.22-csv.1.csv |
| API (same text) | https://quranenc.com/api/v1/translation/sura/english_rwwad/{surah} |
| Translation list | https://quranenc.com/api/v1/translations/list |
| Coverage | 114 surahs · 6,236 verses |
| Where it is used | `/en/surah/*.html`, `/en/quran/`, `/en/quran/reader/`, `/en/tafsir/*.html`, verse quotations in `/en/maqalat/`, `/en/ad3iya/`, `/en/ayah-week/` |
| Stored as | `en/quran/data/<surah>.json` — one file per surah, loaded on demand |
| Local metadata | `en/data/quranenc.json` |

**Terms of re-publication** (QuranEnc.com, "Terms and Policies", https://quranenc.com/en/home):

1. No modification, addition or deletion of the content.
2. Clear reference to the publisher and to the source (QuranEnc.com).
3. The version number is stated when the translation is re-published.
4. Notes on the translation are reported to the source.
5. The copy is updated to the latest version issued by the source.
6. No inappropriate advertisements beside the text.

How the site meets them: the text is stored and printed unchanged; every page
that shows it names the Rowwad Translation Center, QuranEnc.com and version
1.0.22; the translation's own footnotes are printed with the verses; and
`en/data/quranenc.json` keeps the version and the update date so a new release
can be detected and pulled with `python3 en/tools/fetch_quranenc.py english_rwwad`.

The Arabic text of the mushaf is **not** copied into `/en/`. It stays in the
Arabic tree, and each English page links to it (`/quran/<surah>.html`).

---

## 2. Tafsir — al-Muyassar and al-Sa'di (Arabic, shown as the original)

| | |
| --- | --- |
| al-Muyassar | A body of scholars under the supervision of the King Fahd Complex for the Printing of the Holy Qur'an; digital text from **QuranEnc.com**, release 1.0.1 |
| al-Sa'di | *Taysir al-Karim al-Rahman* by Abd al-Rahman ibn Nasir al-Sa'di (d. 1376 AH); al-Risalah Foundation edition, 1420 AH; public domain (author died 1957) |
| Where it is used | `/en/tafsir/*.html`, each passage with its source card |
| Language | Arabic only. No English translation of either work is published under a licence this site can use, so the Arabic is shown and labelled, and nothing is invented. |

---

## 3. Hadith — HadeethEnc.com (encyclopedia of translated hadith)

| | |
| --- | --- |
| Site | https://hadeethenc.com |
| API | https://hadeethenc.com/api/v1 — `languages`, `categories/list`, `categories/roots`, `hadeeths/list`, `hadeeths/one`, `hadeeths/multiple`, search |
| API documentation | https://hadeethenc.com/en/api-docs |
| Whole-content downloads | linked from the API documentation ("downloads section") |
| Languages | 72 (list at https://hadeethenc.com/api/v1/languages) |

**Terms** (as published on the API documentation page):

- Required: keep the translated text intact, credit HadeethEnc.com clearly, no
  inappropriate advertisements beside the content.
- Allowed: download and store the content for offline use in apps and
  platforms; commercial use, provided the hadith translations stay free to
  access and are not put behind a paywall.
- Recommended: show the translation version, keep version metadata, sync with
  updates, report any note to HadeethEnc.com.

**Status on this site:** *recorded, not yet used.* HadeethEnc translates a
selected corpus of hadith with explanations; the Bukhari books in
`/en/hadith/bukhari/` follow the numbering of the printed edition and of
sunnah.com, and there is no verified mapping from that numbering to HadeethEnc
entries. Matching them by guesswork would risk attaching the wrong translation
to a hadith, so those pages keep the Arabic matn, labelled
("The hadith text is given in Arabic; an English translation is not included"),
with the source and the numbering stated.

---

## 4. Islamic terms — TerminologyEnc.com

| | |
| --- | --- |
| Site | https://terminologyenc.com |
| Content | 7 categories — Qur'an and its sciences 62, hadith and its sciences 42, creed 445, jurisprudence and its principles 1,325, virtues and manners 280, da'wah and hisbah 58, Seerah and history 5, other 578 — and 4 dictionaries: Beautiful Names of Allah 98, sects 60, places 182, persons 146; in 10 languages |
| Terms of use | no separate terms page is published on the site; it is a project of the same association as QuranEnc and HadeethEnc (see below) |
| Status on this site | *recorded, not yet used.* The site publishes no API documentation and no export file that this project could use (the `/api/v1/...` paths answer "Unknown method" and are undocumented), so no term is quoted from it yet. `/en/mawsu/` still shows its term definitions in the Arabic original, labelled. |

---

## 5. The association behind the three encyclopedias

QuranEnc.com, HadeethEnc.com and TerminologyEnc.com are projects of
**جمعية خدمة المحتوى الإسلامي باللغات** — the Association for Islamic Content
Service in Languages, https://islamiccontent.org. The QuranEnc translation
description names the association among the bodies behind the English
translation ("in cooperation with … the Islamic Content Service Association in
Languages").

---

## 6. Other sources already named on the site

| Text | Source | Licence |
| --- | --- | --- |
| Arabic Qur'an text (Uthmani) | Tanzil Project, https://tanzil.net | CC BY 3.0, unaltered |
| Arabic hadith text (Bukhari) | https://github.com/fawazahmed0/hadith-api | The Unlicense (public domain) |
| Fatwas | Dar al-Ifta al-Misriyyah, https://www.dar-alifta.org | quoted verbatim with number, date and link |
| Adhkar and du'a | *Hisn al-Muslim* by Sa'id ibn Ali ibn Wahf al-Qahtani | quoted with the takhrij and the grading as printed |

---

## 7. How the data is laid out, and why it works offline

```
en/quran/data/1.json … 114.json     one file per surah, ~1.5 MB in total
en/data/quranenc.json               version, date and terms of the translation
en/quran/reader/index.html          fetches one surah file when the reader picks it
en/surah/<n>.html                   carries its own surah only
```

- Nothing on the English side calls a third-party API at read time. The
  translation was written into the repository once, per surah, so a page shows
  its text with no network at all.
- The reader asks for `/en/quran/data/<surah>.json` only when a surah is
  chosen: one surah, never the whole book.
- A surah page holds one surah. The largest (al-Baqarah) is ~330 KB of HTML.

## 8. What stays in Arabic, and why

| Section | Pages | Why |
| --- | --- | --- |
| `/en/adhkar/` (267 remembrances, 9 chapters) | 278 files | A du'a is recited in Arabic. The page says so, and gives the takhrij and the grading. No verified English translation of *Hisn al-Muslim* exists under a licence this site can use. |
| `/en/hadith/bukhari/` | 98 | The matn in Arabic with its source and numbering; no verified English translation is licensed for this edition. |
| `/en/tafsir/` | 117 | Arabic tafsir with its source card. |
| `/en/fatawa/` | 1 | Fatwas quoted verbatim in Arabic from Dar al-Ifta, with number, date and link. |
| `/en/ruqya/` | 3 | Qur'anic verses recited as ruqya: the Arabic is the text that is recited. |
| `/en/mawsu/`, `/en/m3jam/` | 7 | Term definitions and Qur'anic word roots, Arabic, labelled. |
| Qur'anic quotations inside articles | 12 | Replaced with the published English translation (section 1); the Arabic is not reprinted there. |
