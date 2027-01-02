/* جَنَّة v3 — تصحيحات صغيرة بعد سكربتات الموقع الحي */
(function(){
  if(!document.getElementById('v3-h')){var st=document.createElement('style');st.id='v3-h';
    st.textContent='#jn-gates-sec h2,#jn-gates-sec .sec-t{color:#B89455!important}';
    (document.head||document.documentElement).appendChild(st);}
  function lum(c){var m=c&&c.match(/rgba?\(([^)]+)\)/);if(!m)return null;var p=m[1].split(',').map(parseFloat);if(p.length>3&&p[3]===0)return null;
    function l(v){v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4);}return 0.2126*l(p[0])+0.7152*l(p[1])+0.0722*l(p[2]);}
  function bgLum(el){for(var n=el;n;n=n.parentElement){var v=lum(getComputedStyle(n).backgroundColor);if(v!==null)return v;}return 1;}
  function fix(){
    var bl=document.querySelectorAll('.msq_top');
    for(var i=0;i<bl.length;i++){
      if(bgLum(bl[i])<0.5) continue;              /* خلفية غامقة: سيبها زي ما هي */
      var els=bl[i].querySelectorAll('*');
      for(var j=0;j<els.length;j++){
        var e=els[j], t=e.tagName;
        if(/^(H1|H2|H3|H4|H5|STRONG|B|A|SPAN)$/.test(t)) e.style.setProperty('color','#174638','important');
        else if(/^(P|LI|SMALL|EM)$/.test(t)) e.style.setProperty('color','#586A60','important');
      }
    }
  }
  if(document.readyState!=='loading') fix(); else document.addEventListener('DOMContentLoaded',fix);
  window.addEventListener('load',fix);
  var n=0,iv=setInterval(function(){fix();if(++n>12)clearInterval(iv);},400);
})();

/* ط١٠ — زر «اقرأ لي» اتشال نهائيًا (سامي مش طالبه وكان بيسأل هو إيه). */

/* المواقيت: تاريخ اليوم من ساعة الجهاز + عدّاد مقروء (بدون أرقام مقلوبة) */
(function(){
  function arDigits(n){return String(n).replace(/[0-9]/g,function(d){return '٠١٢٣٤٥٦٧٨٩'[+d];});}
  function setDates(){
    var g=document.getElementById('gdate'), h=document.getElementById('hdate');
    var now=new Date();
    if(g){
      try{ var gv=new Intl.DateTimeFormat('ar-EG',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(now); if(g.textContent!==gv) g.textContent=gv; }
      catch(e){ g.textContent=now.toLocaleDateString('ar-EG'); }
    }
    if(h){
      try{ var ht=new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(now); ht=/هـ\s*$/.test(ht)?ht:ht+' هـ'; if(h.textContent!==ht) h.textContent=ht; }
      catch(e){}
    }
  }
  function toLatin(t){return t.replace(/[٠-٩]/g,function(d){return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d));});}
  function fmtCd(txt){
    var t0=toLatin(txt);
    var m=t0.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?/);
    if(!m) return txt;
    txt=t0;
    var h=+m[1], mi=+m[2], s=m[3]?+m[3]:0;
    var name=txt.replace(/\s*\d{1,2}:\d{2}(:\d{2})?\s*/,'').replace(/باقي على/,'').trim();
    var parts=[];
    if(h) parts.push(arDigits(h)+' ساعة');
    if(mi) parts.push(arDigits(mi)+' دقيقة');
    if(!h && !mi) parts.push('أقل من دقيقة');
    return 'باقي على '+name+' '+parts.join(' و');
  }
  var tries=0;
  function hook(){
    setDates();
    var el=document.getElementById('jndNext');
    if(!el){ if(++tries<12) setTimeout(hook,700); return; }
    setInterval(function(){
      var t=el.textContent;
      if(/[0-9٠-٩]{1,2}:[0-9٠-٩]{2}/.test(t)) el.textContent=fmtCd(t);
    },500);
  }
  if(document.readyState!=='loading') setTimeout(hook,600); else document.addEventListener('DOMContentLoaded',function(){setTimeout(hook,600);});
  setTimeout(hook,1500);
  /* التاريخ: نكتبه مرة، ونراقب العنصرين بـMutationObserver بدل مؤقت بيعد ٢٠ ثانية */
  function watchDates(){
    setDates();
    try{
      var mo=new MutationObserver(function(){ setDates(); });
      ['gdate','hdate'].forEach(function(id){
        var el=document.getElementById(id);
        if(el) mo.observe(el,{childList:true,characterData:true,subtree:true});
      });
      window.__jnDateObserver=mo;
    }catch(e){}
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',watchDates); else watchDates();
  window.addEventListener('load',watchDates);
})();

/* إزالة أي شاشة تحميل قديمة فورًا */
(function(){
  function kill(){
    var ids=['splash','jn-splash','boot-splash'];
    for(var i=0;i<ids.length;i++){var e=document.getElementById(ids[i]); if(e&&e.parentNode)e.parentNode.removeChild(e);}
    var cls=document.querySelectorAll('.splash,.jn-splash,.boot-splash,.loading-screen,[data-splash]');
    for(var j=0;j<cls.length;j++){if(cls[j].parentNode)cls[j].parentNode.removeChild(cls[j]);}
    try{ if(typeof hideSplash==='function') hideSplash(); }catch(e){}
  }
  kill();
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',kill);
  window.addEventListener('load',kill);
  setTimeout(kill,120); setTimeout(kill,600);
})();
