/* جَنَّة — حركة الواجهة: دخول عند السكرول، عدّاد أرقام، زجاج الهيدر. آمنة لو الجافاسكريبت وقع. */
(function(){
  var reduce=false;
  try{ reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){}
  // الأنيميشن تحسين اختياري: مانضيفش jn-anim غير لما نكون جاهزين نظهر العناصر.
  // لو أي حاجة وقعت، الصفحة تفضل ظاهرة عادي (مفيش شفافية صفر بدونها).
  function safe(){ document.documentElement.classList.remove('jn-anim'); document.documentElement.classList.add('jn-safe'); }
  var guard=setTimeout(safe,900); /* مؤقت أمان: بعد ٩٠٠ مللي كل شيء ظاهر */
  try{
    var targets=[];
    document.documentElement.classList.add('jn-anim');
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
      setTimeout(function(){ targets.forEach(function(t){t.classList.add('jn-in');}); safe(); },900);
    } else { targets.forEach(function(t){t.classList.add('jn-in');}); }

    /* الأرقام ثابتة: شيلنا أنيميشن العدّ — الرقم النهائي من أول رسم */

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
