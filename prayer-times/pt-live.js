/* يملأ قسم «مواقيت اليوم» و«الصلاة القادمة» و«اتجاه القبلة» من بيانات الصفحة نفسها */
(function(){
  var KA={lat:21.4225,lon:39.8262};
  function ar(n){return String(n).replace(/[0-9]/g,function(d){return '٠١٢٣٤٥٦٧٨٩'[+d];});}
  function city(){
    var n=(document.getElementById('jndCity')||{}).textContent||'';
    n=n.trim();
    if(window.CITIES) for(var i=0;i<window.CITIES.length;i++){ if(window.CITIES[i][0]===n) return window.CITIES[i]; }
    return null;
  }
  function qibla(c){
    if(!c) return null;
    var p1=c[2]*Math.PI/180, p2=KA.lat*Math.PI/180, dl=(KA.lon-c[3])*Math.PI/180;
    var y=Math.sin(dl), x=Math.cos(p1)*Math.tan(p2)-Math.sin(p1)*Math.cos(dl);
    var b=Math.atan2(y,x)*180/Math.PI;
    return (b+360)%360;
  }
  function rows(){
    var out=[], ts=document.querySelectorAll('#jndTimes .jnd-t');
    for(var i=0;i<ts.length;i++){
      var n=(ts[i].querySelector('.n')||{}).textContent||'';
      var h=(ts[i].querySelector('.h')||{}).textContent||'';
      var p=(ts[i].querySelector('.p')||{}).textContent||'';
      if(n&&h&&h.indexOf('—')<0) out.push([n.trim(),(h.trim()+' '+p.trim()).trim()]);
    }
    return out;
  }
  function fill(){
    var t=rows();
    if(!t.length) return false;
    var box=document.getElementById('ptTable');
    if(box){
      var html='<table><tbody>';
      t.forEach(function(r){ html+='<tr><th scope="row">'+r[0]+'</th><td>'+r[1]+'</td></tr>'; });
      box.innerHTML=html+'</tbody></table>';
    }
    var nx=document.getElementById('jndNext'), nEl=document.getElementById('ptNext');
    if(nEl && nx) nEl.textContent=nx.textContent.replace(/^باقي على /,'الصلاة القادمة: ');
    var ck=document.getElementById('clock'), nowEl=document.getElementById('ptNow');
    if(nowEl && ck) nowEl.innerHTML='الساعة الآن <b>'+ck.textContent+'</b>';
    var q=document.getElementById('ptQibla'), c=city(), deg=qibla(c);
    if(q){
      if(deg===null) q.textContent='اختر مدينتك لعرض اتجاه القبلة بالدرجات.';
      else q.textContent='اتجاه القبلة من '+c[0]+': '+ar(deg.toFixed(1))+'° من الشمال الحقيقي.';
    }
    return true;
  }
  var n=0;
  function boot(){
    if(fill()){ setInterval(fill,1000); return; }
    if(++n<40) setTimeout(boot,400);
    else { var b=document.getElementById('ptTable'); if(b) b.innerHTML='<p>تعذّر جلب المواقيت الآن. أعد تحميل الصفحة أو اختر مدينتك.</p>'; }
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',boot); else boot();
  var sel=document.getElementById('pCitySel');
  if(sel) sel.addEventListener('change',function(){ setTimeout(fill,900); });
})();
