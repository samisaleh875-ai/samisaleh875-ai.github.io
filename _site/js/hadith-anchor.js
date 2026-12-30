/* أنكور الحديث — id لكل حديث في صفحته + الانتقال لنتيجة البحث.
   ملاحظة: الكود بيضيف سمات id فقط، ومش بيلمس نص الحديث ولا ترتيبه. */
(function(){
  var AR='٠١٢٣٤٥٦٧٨٩';
  function numOf(t){
    var out='',i,c,k;
    for(i=0;i<t.length;i++){c=t.charAt(i);k=AR.indexOf(c);out+=(k>=0?String(k):c);}
    out=out.replace(/[^0-9.]/g,'').replace(/\./g,'-').replace(/-+$/,'');
    return out;
  }
  function apply(){
    var blocks=document.querySelectorAll('.a.hz'),i,b,id,el;
    for(i=0;i<blocks.length;i++){
      b=blocks[i].querySelector('b');
      if(!b) continue;
      id='h'+numOf(b.textContent||'');
      if(id!=='h'&&!document.getElementById(id)) blocks[i].id=id;
    }
    var h=location.hash||'';
    if(/^#h[0-9-]+$/.test(h)){
      el=document.getElementById(h.slice(1));
      if(el){
        el.scrollIntoView({block:'center'});
        el.style.transition='background-color .6s';
        el.style.backgroundColor='rgba(181,138,27,.14)';
        setTimeout(function(){el.style.backgroundColor='';},1800);
      }
    }
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',apply);
  else apply();
  window.addEventListener('hashchange',apply);
})();
