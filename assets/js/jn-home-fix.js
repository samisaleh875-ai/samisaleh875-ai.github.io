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
    '<symbol id="i-pause" viewBox="0 0 24 24"><rect x="7" y="5.5" width="3.6" height="13" rx="1.2"/><rect x="13.4" y="5.5" width="3.6" height="13" rx="1.2"/></symbol>'+
    '<symbol id="i-volume" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3l4.2-3.4v11.8L7 14.5H4z"/><path d="M15.6 9.2a4 4 0 0 1 0 5.6"/><path d="M18.1 6.7a7.5 7.5 0 0 1 0 10.6"/></symbol>'+
    '<symbol id="i-mute" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3l4.2-3.4v11.8L7 14.5H4z"/><path d="M15.5 9.5l4.5 5"/><path d="M20 9.5l-4.5 5"/></symbol>'+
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
    var D='٠١٢٣٤٥٦٧٨٩';
    function ar(x){return String(x).replace(/[0-9]/g,function(c){return D[+c];});}
    function fmt(t){ if(!isFinite(t)||t<0)t=0; var m=Math.floor(t/60), s2=Math.floor(t%60);
      return ar(m<10?'0'+m:m)+':'+ar(s2<10?'0'+s2:s2); }
    function build(){
      var m=(link.getAttribute('href')||'').match(/\/quran\/(\d+)\.html/);
      var s=m?+m[1]:null;
      var am=(ref.textContent||'').match(/الآية\s*([\d٠-٩]+)/);
      var a=am?parseInt(am[1].replace(/[٠-٩]/g,function(d){return '٠١٢٣٤٥٦٧٨٩'.indexOf(d)}),10):null;
      if(!s||!a)return;
      if(el.querySelector('.jn-ap'))return;
      var audio=document.createElement('audio');
      audio.preload='none'; audio.style.display='none';
      var wrap=document.createElement('div');
      wrap.className='jn-ap'; wrap.setAttribute('dir','rtl');
      wrap.innerHTML=
        '<button type="button" class="jn-ap-play" aria-label="تشغيل التلاوة"><svg class="ico" width="20" height="20" aria-hidden="true"><use href="#i-play"/></svg></button>'+
        '<input class="jn-ap-seek" type="range" min="0" max="1000" value="0" step="1" aria-label="موضع التشغيل">'+
        '<span class="jn-ap-time" aria-live="off"></span>'+
        '<button type="button" class="jn-ap-vol" aria-label="الصوت" aria-expanded="false"><svg class="ico" width="18" height="18" aria-hidden="true"><use href="#i-volume"/></svg></button>'+
        '<div class="jn-ap-volpop" hidden><input class="jn-ap-volr" type="range" min="0" max="100" value="100" aria-label="مستوى الصوت"></div>';
      el.appendChild(wrap); el.appendChild(audio);
      var play=wrap.querySelector('.jn-ap-play'), icon=play.querySelector('use');
      var seek=wrap.querySelector('.jn-ap-seek'), timeEl=wrap.querySelector('.jn-ap-time');
      var volBtn=wrap.querySelector('.jn-ap-vol'), volIcon=volBtn.querySelector('use');
      var volPop=wrap.querySelector('.jn-ap-volpop'), volr=wrap.querySelector('.jn-ap-volr');
      function setIcon(id){ icon.setAttribute('href',id); }
      function paintTime(){
        var d=audio.duration, c=audio.currentTime;
        /* الوقت ما يظهرش غير لما المدة تتحمّل — «٠:٠٠» لوحدها بتتقرأ نقط */
        if(d&&isFinite(d)&&d>0){
          /* في السكون نعرض المدة بس (أرقام مفهومة)، وأثناء التشغيل المنقضي / المدة */
          timeEl.textContent = (c>0.4) ? (fmt(c)+' / '+fmt(d)) : fmt(d);
        }
      }
      play.addEventListener('click',function(){
        /* الملف مبيتنزّلش غير عند أول ضغطة (بند ٧١: كان بيسحب ٢٣٩ كيلو على كل زائر) */
        if(!audio.getAttribute('src')){
          audio.src=urlFor(s,a);
          if(!timeEl.textContent) timeEl.textContent='--:--';
        }
        if(audio.paused){ var pr=audio.play(); if(pr&&pr.catch)pr.catch(function(){}); }
        else audio.pause();
      });
      audio.addEventListener('play',function(){ setIcon('#i-pause'); play.setAttribute('aria-label','إيقاف مؤقت'); });
      audio.addEventListener('pause',function(){ setIcon('#i-play'); play.setAttribute('aria-label','تشغيل التلاوة'); });
      audio.addEventListener('ended',function(){ setIcon('#i-play'); seek.value=0; audio.currentTime=0; paintTime(); });
      audio.addEventListener('loadedmetadata',paintTime);
      audio.addEventListener('timeupdate',function(){
        if(audio.duration) seek.value=Math.round(audio.currentTime/audio.duration*1000);
        paintTime();
      });
      seek.addEventListener('input',function(){
        if(!audio.duration)return;
        audio.currentTime=(+seek.value/1000)*audio.duration; paintTime();
      });
      volBtn.addEventListener('click',function(){
        var open=!volPop.hasAttribute('hidden');
        if(open){ volPop.setAttribute('hidden',''); volBtn.setAttribute('aria-expanded','false'); }
        else { volPop.removeAttribute('hidden'); volBtn.setAttribute('aria-expanded','true'); }
      });
      volr.addEventListener('input',function(){
        audio.volume=(+volr.value)/100;
        if(audio.volume===0){ audio.muted=true; volIcon.setAttribute('href','#i-mute'); }
        else { audio.muted=false; volIcon.setAttribute('href','#i-volume'); }
      });
    }
    build();
    new MutationObserver(build).observe(ref,{childList:true,characterData:true,subtree:true});
    return 1;
  }

  /* (١) دهان الهيرو: اتشال — بقى ستايل ثابت في assets/css/jn-home-fix.css
     (البانر، نصوصه، شريط الثقة، التلميح). مفيش أي تغيير خلفيات بعد التحميل. */

  /* عدّادات الزوار/التحميل بتيجي من سكربت تاني — نحولها لأرقام عربية كل ١.٥ ثانية (٣ عناصر بس) */
  function arabicCounters(){
    var D='٠١٢٣٤٥٦٧٨٩';
    function fix(el){
      if(!el)return;
      var t=el.textContent;
      if(t&&/[0-9]/.test(t)) el.textContent=t.replace(/[0-9]/g,function(d){return D[+d];});
    }
    function run(){
      fix(document.getElementById('ctr-visits'));
      fix(document.getElementById('ctr-dl'));
      var g=document.querySelectorAll('.jn-live b[data-live]');
      for(var i=0;i<g.length;i++)fix(g[i]);
    }
    run();
    setInterval(run,1500);
  }

  function boot(){
    ensureSprite(); swapPaletteIcon(); themeBtn(); addHomeAyahAudio(); addSurahAudio(); arabicCounters();
    [1200,2500].forEach(function(t){setTimeout(function(){
      swapPaletteIcon(); themeBtn(); addHomeAyahAudio(); addSurahAudio();
    },t);});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);
  else boot();
})();
