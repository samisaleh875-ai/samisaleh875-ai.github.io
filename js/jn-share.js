/* ==========================================================================
   jn-share.js — نسخ وطباعة ومشاركة الآية كصورة · جَنَّةُ القُرءَانِ
   --------------------------------------------------------------------------
   مكتبة صغيرة بتشتغل في أي صفحة:
     JNShare.copy(text)            → نسخ نص مع بديل قديم (كروم ١٠٩ وأقدم)
     JNShare.printNode(el, title)  → طباعة عنصر (إطار مخفي، من غير نوافذ منبثقة)
     JNShare.ayahImage(o)          → Promise<Blob> صورة الآية (١٠٨٠×١٣٥٠)
     JNShare.saveOrShare(blob,name,title) → مشاركة الجهاز أو تنزيل
   كل الحاجة محليّة: مفيش أي طلب شبكة، ومفيش رفع لأي خادم.
   ========================================================================== */
(function (w) {
  'use strict';
  var GOLD = '#e3c07a', GOLD2 = '#c9a24a', NAVY = '#0a1226', INK = '#f6efdc';

  function ar(x) { return String(x).replace(/[0-9]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'[+c]; }); }

  /* ---------- نسخ ---------- */
  function copy(text) {
    text = String(text == null ? '' : text);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }
  function legacyCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:-1000px;left:-1000px;opacity:0';
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, ta.value.length);
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  /* ---------- طباعة ---------- */
  function printHTML(html, title) {
    var old = document.getElementById('jn-print-frame');
    if (old) old.parentNode.removeChild(old);
    var f = document.createElement('iframe');
    f.id = 'jn-print-frame';
    f.setAttribute('aria-hidden', 'true');
    f.style.cssText = 'position:fixed;left:-10000px;top:0;width:794px;height:1123px;border:0';
    document.body.appendChild(f);
    var d = f.contentDocument || f.contentWindow.document;
    d.open();
    d.write('<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8">' +
      '<title>' + esc(title || 'جَنَّةُ القُرءَانِ') + '</title><style>' +
      '@page{size:A4;margin:18mm 16mm}' +
      'html,body{margin:0;padding:0;background:#fff;color:#111}' +
      'body{font-family:"Amiri","Scheherazade New",serif;font-size:15pt;line-height:2.1}' +
      '.jp-h{font-family:system-ui,"Segoe UI",sans-serif;font-size:11pt;color:#7a6320;border-bottom:1px solid #d9c68a;padding-bottom:6px;margin:0 0 12px}' +
      '.jp-b{white-space:normal}' +
      '.jp-b .ayah-end{font-size:1.1em;color:#7a6320}' +
      '.jp-t{font-family:system-ui,"Segoe UI",sans-serif;font-size:10.5pt;line-height:1.9;color:#333;margin-top:10px;border-top:1px dashed #d9c68a;padding-top:8px}' +
      '.jp-f{font-family:system-ui,"Segoe UI",sans-serif;font-size:8.5pt;color:#888;margin-top:14px}' +
      'a{color:#111;text-decoration:none}' +
      '</style></head><body>' + html + '</body></html>');
    d.close();
    var go = function () {
      try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) {}
      setTimeout(function () { if (f.parentNode) f.parentNode.removeChild(f); }, 60000);
    };
    if (f.contentWindow.document.readyState === 'complete') setTimeout(go, 120);
    else f.contentWindow.addEventListener('load', function () { setTimeout(go, 120); });
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function printNode(el, title) {
    if (!el) return;
    printHTML('<div class="jp-b">' + el.innerHTML + '</div>' +
      '<div class="jp-f">جَنَّةُ القُرءَانِ — samisaleh875-ai.github.io</div>', title);
  }

  /* ---------- صورة الآية ---------- */
  function wrap(ctx, text, maxW) {
    var words = text.split(/\s+/), lines = [], line = '';
    for (var i = 0; i < words.length; i++) {
      var t = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = words[i]; }
      else line = t;
    }
    if (line) lines.push(line);
    return lines;
  }

  function ayahImage(o) {
    o = o || {};
    var W = o.w || 1080, H = o.h || 1350;
    var text = String(o.text || '').replace(/\s+/g, ' ').trim();
    var surah = o.surah || '';
    var ayah = o.ayah;
    var tafsir = (o.tafsir || '').replace(/\s+/g, ' ').trim();
    var c = document.createElement('canvas');
    c.width = W; c.height = H;
    var x = c.getContext('2d');
    var font = o.font || 'Amiri';
    var ready = (document.fonts && document.fonts.load)
      ? document.fonts.load('700 56px "' + font + '"').catch(function () {})
      : Promise.resolve();
    return Promise.resolve(ready).then(function () { return document.fonts && document.fonts.ready; }).then(function () {
      /* خلفية كحلي متدرّج + إطار ذهبي */
      var g = x.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#0b1730'); g.addColorStop(0.55, NAVY); g.addColorStop(1, '#060c1a');
      x.fillStyle = g; x.fillRect(0, 0, W, H);
      /* زخرفة خفيفة */
      x.save();
      x.globalAlpha = 0.08; x.strokeStyle = GOLD; x.lineWidth = 2;
      for (var i = 0; i < 7; i++) {
        x.beginPath(); x.arc(W / 2, H / 2, 120 + i * 70, 0, Math.PI * 2); x.stroke();
      }
      x.restore();
      /* إطار */
      x.strokeStyle = GOLD; x.lineWidth = 3;
      x.strokeRect(36, 36, W - 72, H - 72);
      x.strokeStyle = 'rgba(227,192,122,.35)'; x.lineWidth = 1.5;
      x.strokeRect(52, 52, W - 104, H - 104);

      /* رأس: اسم السورة */
      x.textAlign = 'center'; x.direction = 'rtl';
      x.fillStyle = GOLD; x.font = '700 40px "Amiri", serif';
      x.fillText(surah || 'القُرءَان الكريم', W / 2, 140);
      x.fillStyle = 'rgba(227,192,122,.5)';
      x.fillRect(W / 2 - 60, 165, 120, 2);

      /* نص الآية */
      var size = 56, maxW = W - 200, lines, lineH;
      do {
        x.font = '700 ' + size + 'px "' + font + '", "Scheherazade New", serif';
        lines = wrap(x, text + (ayah ? ' ۝' + ar(ayah) : ''), maxW);
        lineH = size * 1.85;
        if (lines.length * lineH <= H - 520) break;
        size -= 3;
      } while (size > 26);
      x.fillStyle = INK;
      x.font = '700 ' + size + 'px "' + font + '", "Scheherazade New", serif';
      var startY = H / 2 - (lines.length - 1) * lineH / 2 - (tafsir ? 60 : 0);
      for (var j = 0; j < lines.length; j++) x.fillText(lines[j], W / 2, startY + j * lineH);

      /* تفسير مختصر (اختياري) */
      if (tafsir) {
        var ts = 26;
        x.font = '400 ' + ts + 'px system-ui, "Segoe UI", sans-serif';
        var tl = wrap(x, tafsir.length > 260 ? tafsir.slice(0, 258) + '…' : tafsir, W - 240);
        tl = tl.slice(0, 4);
        x.fillStyle = 'rgba(246,239,220,.72)';
        var ty = H - 300;
        for (var k = 0; k < tl.length; k++) x.fillText(tl[k], W / 2, ty + k * (ts * 1.7));
      }

      /* التذييل */
      x.fillStyle = GOLD; x.font = '700 34px "Amiri", serif';
      x.fillText('جَنَّةُ القُرءَانِ', W / 2, H - 130);
      x.fillStyle = 'rgba(246,239,220,.55)'; x.font = '400 24px system-ui, "Segoe UI", sans-serif';
      x.fillText('samisaleh875-ai.github.io', W / 2, H - 92);

      return new Promise(function (res) {
        if (c.toBlob) c.toBlob(function (b) { res(b); }, 'image/png');
        else res(null);
      });
    });
  }

  function saveOrShare(blob, name, title, text) {
    if (!blob) return Promise.reject(new Error('no blob'));
    var file = null;
    try { file = new File([blob], name, { type: 'image/png' }); } catch (e) { file = null; }
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
      return navigator.share({ files: [file], title: title || 'آية', text: text || '' }).catch(function () { download(blob, name); });
    }
    download(blob, name);
    return Promise.resolve('download');
  }
  function download(blob, name) {
    var u = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = u; a.download = name || 'ayah.png';
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(u); if (a.parentNode) a.parentNode.removeChild(a); }, 1500);
  }

  w.JNShare = { copy: copy, printNode: printNode, printHTML: printHTML, ayahImage: ayahImage, saveOrShare: saveOrShare, download: download, ar: ar };
})(window);
