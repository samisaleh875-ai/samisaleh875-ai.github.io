#!/usr/bin/env python3
# الـ٩٩ كتاب pending: «بيانات ببليوغرافية فقط — غير متاح للتحميل»، بلا لينك خارجي.
import sys
p = 'maktaba/catalog/index.html'
s = open(p, encoding='utf-8').read()
if 'بيانات ببليوغرافية فقط — غير متاح للتحميل' in s:
    print('متعمول قبل كده'); sys.exit(0)
a = ": '<span class=\"badge b-wait\">قيد المراجعة</span>';"
b = ": '<span class=\"badge b-wait\">بيانات ببليوغرافية فقط</span>';"
assert a in s, 'badge not found'
s = s.replace(a, b, 1)
c = "${b.source_record_url?`<a class=\"go\""
d = "${(b.status==='verified'&&b.source_record_url)?`<a class=\"go\""
assert c in s, 'link cond not found'
s = s.replace(c, d, 1)
e = "${b.status==='verified'?'فتح سجل النسخة على ACO':'بحث السجل في ACO'}"
f = "فتح سجل النسخة على ACO"
assert e in s, 'label not found'
s = s.replace(e, f, 1)
g = '  <div class="rights">'
h = '  ${b.status===\'verified\'?\'\':\'<div class="biblio">بيانات ببليوغرافية فقط — غير متاح للتحميل</div>\'}\n  <div class="rights">'
assert g in s, 'rights div not found'
s = s.replace(g, h, 1)
open(p, 'w', encoding='utf-8').write(s)
print('الكتالوج: الـpending اتعلّموا «بيانات ببليوغرافية فقط» وبلا لينك')
