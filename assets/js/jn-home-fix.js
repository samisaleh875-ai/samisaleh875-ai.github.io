/* جَنَّة — معاينة دفاع الرئيسية: أيقونة جَنَّة + زر ليلي/نهاري + تلاوة لكل آية معروضة */
(function(){
  'use strict';
  var CDN='https://everyayah.com/data/Ahmed_Ibn_Ali_Al_Ajamy_128kbps/';
  function pad3(n){n=String(n);while(n.length<3)n='0'+n;return n;}
  function urlFor(s,a){return CDN+pad3(s)+pad3(a)+'.mp3';}

  /* ---------- (٣) أيقونة جَنَّة بدل دواير الألوان ---------- */
  var SPRITE='<svg xmlns="http://www.w3.org/2000/svg" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true">'+
    '<symbol id="i-jannah" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+
      '<path d="M4 21V12a8 8 0 0 1 16 0v9"/>'+
      '<path d="M2.5 21h19"/>'+
      '<path d="M12 21v-6.2"/>'+
      '<path d="M12 14.8c-2.1 0-3.4-1.3-3.4-3.1 1.9-.3 3.4.9 3.4 3.1z"/>'+
      '<path d="M12 14.8c2.1 0 3.4-1.3 3.4-3.1-1.9-.3-3.4.9-3.4 3.1z"/>'+
      '<path d="M8.6 21v-3.6a3.4 3.4 0 0 1 6.8 0V21"/>'+
    '</symbol>'+
    '<symbol id="i-play" viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></symbol>'+
    '<symbol id="i-stop" viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2"/></symbol>'+
    '</svg>';
  function ensureSprite(){
    if(document.getElementById('jn-preview-sprite'))return;
    var d=document.createElement('div');d.id='jn-preview-sprite';d.innerHTML=SPRITE;
    document.body.appendChild(d);
  }
  function swapPaletteIcon(){
    document.querySelectorAll('#c-open-m use, #c-open use, [aria-label="الألوان"] use, .ibtn use').forEach(function(u){
      var h=u.getAttribute('href')||u.getAttribute('xlink:href')||'';
      if(h==='#i-palette'||h==='#ni-colors'){
        u.setAttribute('href','#i-jannah');u.setAttribute('xlink:href','#i-jannah');
      }
    });
  }

  /* ---------- (٤) زر ليلي/نهاري لوحده ---------- */
  function themeBtn(){
    if(document.getElementById('jnThemeBtn'))return;
    var existing=document.getElementById('t-btn');
    if(existing){ /* الزر المنفصل موجود بالفعل — نتأكد بس إنه ظاهر وموسوم */
      existing.style.setProperty('display','inline-flex','important');
      existing.style.setProperty('visibility','visible','important');
      existing.setAttribute('aria-label','الوضع الليلي/النهاري');
      existing.title='الوضع الليلي/النهاري';
      return;
    }
    var host=document.querySelector('#hdr .hdr-in')||document.querySelector('#hdr')||document.querySelector('header.hdr');
    if(!host)return;
    var b=document.createElement('button');
    b.type='button';b.id='jnThemeBtn';b.className='ibtn';
    b.setAttribute('aria-label','الوضع الليلي/النهاري');
    b.title='الوضع الليلي/النهاري';
    b.innerHTML='<svg class="ico" aria-hidden="true" width="20" height="20"><use href="#i-moon"/></svg>';
    var anchor=document.getElementById('c-open-m');
    if(anchor&&anchor.parentNode){anchor.parentNode.insertBefore(b,anchor.nextSibling);}
    else{host.appendChild(b);}
    function sync(){
      var light=document.documentElement.getAttribute('data-theme')==='light';
      b.querySelector('use').setAttribute('href',light?'#i-moon':'#i-sun');
      b.setAttribute('aria-pressed',light?'true':'false');
    }
    b.addEventListener('click',function(){
      var d=document.documentElement;
      var n=d.getAttribute('data-theme')==='light'?'dark':'light';
      d.setAttribute('data-theme',n);
      try{localStorage.setItem('jn.theme',n)}catch(e){}
      sync();
    });
    try{var t=localStorage.getItem('jn.theme');if(t==='light'||t==='dark')document.documentElement.setAttribute('data-theme',t);}catch(e){}
    sync();
    new MutationObserver(sync).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  }

  /* ---------- (٥) تلاوة لكل آية بتتعرض ---------- */
  var audio=null, currentBtn=null;
  function getAudio(){
    if(!audio){audio=new Audio();audio.preload='none';document.body.appendChild(audio);
      audio.addEventListener('ended',function(){reset()});
      audio.addEventListener('error',function(){reset();});
    }
    return audio;
  }
  function reset(){
    if(currentBtn){currentBtn.classList.remove('playing');
      var u=currentBtn.querySelector('use'); if(u)u.setAttribute('href','#i-play');
      currentBtn.setAttribute('aria-pressed','false');}
    currentBtn=null;
  }
  function play(btn,s,a){
    var au=getAudio();
    if(currentBtn===btn){au.pause();au.currentTime=0;reset();return;}
    reset();
    au.src=urlFor(s,a);
    var p=au.play();
    if(p&&p.catch)p.catch(function(){reset()});
    btn.classList.add('playing');
    btn.setAttribute('aria-pressed','true');
    var u=btn.querySelector('use'); if(u)u.setAttribute('href','#i-stop');
    currentBtn=btn;
  }
  function makeBtn(s,a){
    var b=document.createElement('button');
    b.type='button';b.className='jn-audio';
    b.setAttribute('data-s',s);b.setAttribute('data-a',a);
    b.setAttribute('aria-pressed','false');
    b.setAttribute('aria-label','تلاوة الآية '+a);
    b.style.setProperty('color','#ffffff','important');
    b.innerHTML='<svg aria-hidden="true" style="fill:#ffffff"><use href="#i-play"/></svg><span style="color:#ffffff">تلاوة</span>';
    b.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();play(b,s,a);});
    return b;
  }
  function surahFromPath(){
    var m=(location.pathname||'').match(/\/quran\/(\d+)\.html/);
    if(m)return +m[1];
    var e=document.querySelector('[data-surah]');
    if(e)return +e.getAttribute('data-surah');
    return null;
  }
  function addSurahAudio(){
    var s=surahFromPath(); if(!s)return 0;
    var n=0;
    document.querySelectorAll('p.a[id^="a"], .ayah[id^="a"], [data-ayah][id^="a"]').forEach(function(p){
      if(p.querySelector('.jn-audio'))return;
      var a=+p.id.replace(/^a/,'');
      if(!a||isNaN(a))return;
      p.appendChild(makeBtn(s,a)); n++;
    });
    return n;
  }
  function addHomeAyahAudio(){
    var el=document.getElementById('ayahDay'); if(!el)return 0;
    var ref=document.getElementById('adRef'), link=document.getElementById('adLink');
    if(!ref||!link)return 0;
    function build(){
      var m=(link.getAttribute('href')||'').match(/\/quran\/(\d+)\.html/);
      var s=m?+m[1]:null;
      var am=(ref.textContent||'').match(/الآية\s*([\d٠-٩]+)/);
      var a=am?parseInt(am[1].replace(/[٠-٩]/g,function(d){return '٠١٢٣٤٥٦٧٨٩'.indexOf(d)}),10):null;
      if(!s||!a)return;
      if(el.querySelector('audio'))return;
      var native=document.createElement('audio');
      native.controls=true;native.preload='none';native.className='jn-audio-native';
      native.src=urlFor(s,a);
      el.appendChild(native);
    }
    build();
    new MutationObserver(build).observe(ref,{childList:true,characterData:true,subtree:true});
    return 1;
  }

  /* (١) دهان الهيرو: اتشال — بقى ستايل ثابت في assets/css/jn-home-fix.css
     (البانر، نصوصه، شريط الثقة، التلميح). مفيش أي تغيير خلفيات بعد التحميل. */

  function boot(){
    ensureSprite(); swapPaletteIcon(); themeBtn(); addHomeAyahAudio(); addSurahAudio();
    [1200,2500].forEach(function(t){setTimeout(function(){
      swapPaletteIcon(); themeBtn(); addHomeAyahAudio(); addSurahAudio();
    },t);});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);
  else boot();
})();
