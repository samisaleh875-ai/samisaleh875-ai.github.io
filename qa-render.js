/* جَنَّة — بنك الأسئلة: كل الـ١٧٩ سؤالًا، بحث ومواضيع، ٢٠ في الشاشة وزر «المزيد» */
(function(){
  var PER=100000, ALL=[], list=[], shown=0, TOPIC='all', Q='';
  var LANG=(function(){try{var l=localStorage.getItem('jannat.lang')||localStorage.getItem('lg')||document.documentElement.lang||'ar';return String(l).slice(0,2).toLowerCase();}catch(e){return 'ar';}})();
  var AR_ONLY=(LANG!=='en');
  var AR='٠١٢٣٤٥٦٧٨٩';
  function ar(n){return String(n).replace(/[0-9]/g,function(d){return AR[+d];});}
  function arDig(t){return AR_ONLY?String(t==null?'':t).replace(/[0-9]/g,function(d){return AR[+d];}):t;}
  function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
  function mk(t,c,h){var e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e;}
  function card(it){
    var d=mk('article','qa-item');
    var qq=(!AR_ONLY&&it.qe)?it.qe:it.q;
    var aa=(!AR_ONLY&&it.ae)?it.ae:it.a;
    d.appendChild(mk('h3','qa-q',esc(arDig(qq))));
    d.appendChild(mk('p','qa-a',esc(arDig(aa))));
    if(!AR_ONLY && (it.qe||it.ae)){var en=mk('div','qa-en');if(it.qe)en.appendChild(mk('p','qa-qe',esc(it.qe)));if(it.ae)en.appendChild(mk('p','qa-ae',esc(it.ae)));d.appendChild(en);}
    var src=[]; if(it.s)src.push('<b>'+esc(arDig(it.s))+'</b>'); if(it.u)src.push('<a href="'+esc(it.u)+'" target="_blank" rel="noopener">الآية</a>');
    if(src.length)d.appendChild(mk('p','qa-src',src.join(' · ')));
    return d;
  }
  function apply(){
    list=ALL.filter(function(it){
      var okT = TOPIC==='all' || it.t===TOPIC;
      var hay=(it.q+' '+it.a+' '+(it.qe||'')+' '+(it.ae||'')).toLowerCase();
      return okT && (!Q || hay.indexOf(Q)>-1);
    });
    shown=0; out.innerHTML=''; more.style.display=''; paint();
  }
  function paint(){
    var end=Math.min(shown+PER,list.length);
    for(var i=shown;i<end;i++) out.appendChild(card(list[i]));
    shown=end;
    count.textContent = list.length? ('عرض '+ar(shown)+' من '+ar(list.length)) : 'لا توجد نتائج مطابقة';
    more.style.display = shown<list.length ? '' : 'none';
    more.textContent='المزيد — عرض '+ar(shown)+' من '+ar(list.length);
  }
  function chips(){
    var topics=[]; ALL.forEach(function(it){ if(it.t && topics.indexOf(it.t)<0) topics.push(it.t); });
    var bar=mk('div','qa-chips');
    var b0=mk('button','qa-chip on','كل الموضوعات'); b0.type='button'; b0.setAttribute('data-t','all'); bar.appendChild(b0);
    topics.forEach(function(t){ var b=mk('button','qa-chip',esc(t)); b.type='button'; b.setAttribute('data-t',t); bar.appendChild(b); });
    bar.addEventListener('click',function(e){
      var b=e.target.closest('.qa-chip'); if(!b)return;
      TOPIC=b.getAttribute('data-t');
      [].forEach.call(bar.children,function(c){c.classList.toggle('on',c===b);});
      apply();
    });
    tools.appendChild(bar);
  }
  var out,more,count,tools;
  function start(){
    var host=document.getElementById('qa-app'); if(!host)return;
    var srch=mk('input','qa-search'); srch.type='search'; srch.placeholder='ابحث في الأسئلة والأجوبة…'; srch.setAttribute('aria-label','بحث');
    tools=mk('div','qa-tools'); tools.appendChild(srch); host.appendChild(tools);
    count=mk('p','qa-count','جارٍ التحميل…'); count.id='qa-count'; host.appendChild(count);
    out=mk('div','qa-list'); out.id='qa-list'; host.appendChild(out);
    more=mk('button','qa-more','المزيد'); more.id='qa-more'; more.type='button'; host.appendChild(more);
    srch.addEventListener('input',function(){Q=srch.value.trim().toLowerCase();apply();});
    more.addEventListener('click',paint);
    fetch('/qa.json?v=20270102a',{cache:'no-store'}).then(function(r){return r.json();}).then(function(d){
      ALL=Array.isArray(d)?d:(d.items||[]);
      if(!ALL.length){count.textContent='تعذّر تحميل الأسئلة.';return;}
      chips(); apply();
    }).catch(function(){count.textContent='تعذّر تحميل الأسئلة.';});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
