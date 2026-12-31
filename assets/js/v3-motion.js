/* جَنَّة — حركة الواجهة: دخول عند السكرول، عدّاد أرقام، زجاج الهيدر. آمنة لو الجافاسكريبت وقع. */
(function(){
  var reduce=false;
  try{ reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){}
  document.documentElement.classList.add('jn-anim');
  function safe(){ document.documentElement.classList.add('jn-safe'); }
  var guard=setTimeout(safe,1400); /* مؤقت أمان */
  try{
    var targets=[];
    document.querySelectorAll('.card,.tile,.qa-item,.rq-item,section.block>h2,section.sec>h2,.jnd-t,.stat').forEach(function(el,i){
      if(el.closest('.mushaf')||el.closest('.quran'))return;
      el.classList.add('jn-reveal');
      el.style.transitionDelay=(Math.min(i,8)*40)+'ms';
      targets.push(el);
    });
    if(!reduce && 'IntersectionObserver' in window){
      var io=new IntersectionObserver(function(es){
        es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('jn-in'); io.unobserve(e.target); } });
      },{rootMargin:'0px 0px -8% 0px',threshold:.06});
      targets.forEach(function(t){io.observe(t);});
      setTimeout(function(){ targets.forEach(function(t){t.classList.add('jn-in');}); },1600);
    } else { targets.forEach(function(t){t.classList.add('jn-in');}); }

    /* عدّاد الأرقام */
    if(!reduce){
      document.querySelectorAll('.stat b,.hero-stats b,[data-count]').forEach(function(b){
        var raw=b.textContent.trim(), digits=raw.replace(/[^0-9٠-٩]/g,'');
        if(digits.length<2)return;
        var latin=digits.replace(/[٠-٩]/g,function(d){return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d));});
        var end=parseInt(latin,10); if(!end||end<10)return;
        var t0=null, dur=900, ar=true; /* الموقع عربي: الأرقام عربية دائمًا */
        function fmt(n){ var s=String(Math.round(n)); if(ar)s=s.replace(/[0-9]/g,function(d){return '٠١٢٣٤٥٦٧٨٩'[+d];}); return s; }
        function step(ts){ if(!t0)t0=ts; var p=Math.min(1,(ts-t0)/dur); var v=end*(1-Math.pow(1-p,3)); b.textContent=fmt(v); if(p<1)requestAnimationFrame(step); else b.textContent=fmt(end); }
        requestAnimationFrame(step);
      });
    }

    /* زجاج الهيدر */
    function onScroll(){ document.body.classList.toggle('jn-scrolled', window.scrollY>8); }
    onScroll(); window.addEventListener('scroll',onScroll,{passive:true});

    /* انتقال الصفحات */
    if(!reduce){
      document.addEventListener('click',function(e){
        var a=e.target.closest('a[href]'); if(!a)return;
        var href=a.getAttribute('href');
        if(!href||href.charAt(0)==='#'||a.target==='_blank'||/^(https?:|mailto:|tel:|javascript:)/.test(href))return;
        if(e.metaKey||e.ctrlKey||e.shiftKey||e.button!==0)return;
        e.preventDefault();
        document.body.style.transition='opacity .18s ease'; document.body.style.opacity='0';
        setTimeout(function(){ location.href=href; },170);
      });
    }
    clearTimeout(guard); safe();
  }catch(err){ safe(); }
})();
