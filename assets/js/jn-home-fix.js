/* جَنَّة — معاينة دفاع الرئيسية: أيقونة جَنَّة + زر ليلي/نهاري + تلاوة لكل آية معروضة */
(function(){
  'use strict';
  var CDN='https://verses.quran.com/Alafasy/mp3/';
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

  /* ---------- (١) دهان الهيرو والهيدر — inline عشان يغلب أي !important أقدم ---------- */
  function paint(){
    var GRAD='radial-gradient(1200px 720px at 50% -12%, rgba(31,68,112,.60), rgba(7,20,39,0) 62%),radial-gradient(900px 620px at 88% 18%, rgba(233,196,111,.07), rgba(7,20,39,0) 58%),linear-gradient(180deg,#0a1c31 0%,#071427 58%,#050f1d 100%)';
    var de=document.documentElement, bd=document.body;
    if(de){
      de.style.setProperty('background-color','#071427','important');
      de.style.setProperty('background-image',GRAD,'important');
      de.style.setProperty('background-attachment','fixed','important');
      de.style.setProperty('background-repeat','no-repeat','important');
    }
    if(bd){
      bd.style.setProperty('background','transparent','important');
      bd.style.setProperty('background-image','none','important');
      bd.style.setProperty('color','#e8f0f8','important');
    }
    var sky='#e6f2fb', ink='#0d2b4e', ink2='#123a5a';
    var hero=document.querySelector('.hero-stage');
    if(hero){
      hero.style.setProperty('background-color','#0a1b2e','important');
      hero.style.setProperty('background-image','url(/assets/img/hero-night.webp)','important');
      var mob=window.innerWidth<560;
      var cp=document.querySelector('.hero-stage .hero-copy');
      if(cp)cp.style.setProperty('padding-top',mob?'150px':'14px','important');
      hero.style.setProperty('background-size',mob?'100% auto':'cover','important');
      hero.style.setProperty('background-position',mob?'top center':'25% center','important');
      hero.style.setProperty('background-repeat','no-repeat','important');
      hero.style.setProperty('border','1px solid #cfe2f5','important');
    }
    var hc=document.querySelector('.hero-card');
    if(hc && !hc.textContent.replace(/\s/g,'').length){
      hc.style.setProperty('background','transparent','important');
      hc.style.setProperty('border','0','important');
      hc.style.setProperty('box-shadow','none','important');
    }
    var ph=document.querySelector('.hero-photo');
    if(ph){
      ph.style.setProperty('background-image','url(/assets/img/hero-night.webp)','important');
      ph.style.setProperty('background-size','cover','important');
      ph.style.setProperty('background-position','center center','important');
    }
    document.querySelectorAll('.hero-stage .hero-art,.hero-stage .hero-photo img').forEach(function(e){e.style.setProperty('display','none','important')});
    var shadow='0 2px 14px rgba(0,0,0,.92),0 0 3px rgba(0,0,0,.75)';
    var t=document.querySelector('.hero-stage .title');
    if(t){t.style.setProperty('color','#ffffff','important');t.style.setProperty('background','none','important');
      t.style.setProperty('-webkit-text-fill-color','#ffffff','important');t.style.setProperty('text-shadow',shadow,'important');}
    var s2=document.querySelector('.hero-stage .sub');
    if(s2){s2.style.setProperty('color','#fdf3dc','important');s2.style.setProperty('background','none','important');
      s2.style.setProperty('-webkit-text-fill-color','#fdf3dc','important');s2.style.setProperty('text-shadow',shadow,'important');}
    var g=document.querySelector('.hero-stage .tag');
    if(g){g.style.setProperty('color','#f6e6c2','important');g.style.setProperty('text-shadow',shadow,'important');
      g.style.setProperty('-webkit-text-fill-color','#f6e6c2','important');
      g.style.setProperty('background','rgba(6,18,34,.82)','important');
      g.style.setProperty('border','1px solid rgba(233,196,111,.35)','important');}
    document.querySelectorAll('.ayah-day,.ay-card,.sura-meta,.sura-stats>div,.hero-stats>div,.card,.pcard').forEach(function(c){
      c.style.setProperty('border','1px solid #4a739b','important');
      c.style.setProperty('box-shadow','0 6px 18px -10px rgba(13,43,78,.45)','important');
    });
    var hint=document.querySelector('.hero-stage .hs-hint,.hero-stage .hero-hint');
    if(hint){hint.style.setProperty('color',ink2,'important');hint.style.setProperty('opacity','1','important');}
    Array.prototype.slice.call(document.querySelectorAll('.hero-stage div,.hero-stage section,.hero-stage ul')).forEach(function(e){
      if(e.textContent.length>200)return;
      if(!/قراءة بلا إعلانات|مساحات هادئة/.test(e.textContent))return;
      var cs=getComputedStyle(e);
      var m=(cs.backgroundColor||'').match(/rgba?\(([\d.]+), ([\d.]+), ([\d.]+)/);
      var darkBg = (m && ((+m[1]+ +m[2]+ +m[3])/3)<110) || (cs.backgroundImage && cs.backgroundImage!=='none');
      if(!darkBg)return;
      e.style.setProperty('background','rgba(255,255,255,.88)','important');
      e.style.setProperty('background-image','none','important');
      e.style.setProperty('border','1px solid #cfe2f5','important');
      e.querySelectorAll('*').forEach(function(c){
        c.style.setProperty('color',ink,'important');
        c.style.setProperty('fill',ink,'important');
        c.style.setProperty('stroke',ink,'important');
        c.style.setProperty('background','transparent','important');
        c.style.setProperty('background-image','none','important');
      });
    });
  }


  /* ---------- (٨/٩) الخلفية الكحلي + الكروت الزجاجية ---------- */
  var CARDISH = /(^|\s)(card|ayah-day|hero-stats|zk|bab|panel|pcard|sura-meta|ay-card|tile|stile|box|dl-card|sec-card|info-card|jn-tasbih|sh-paths|start-here)(\s|$)/;
  function parseRGB(c){
    var m=(c||'').match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/);
    if(!m)return null;
    return {r:+m[1],g:+m[2],b:+m[3],a:m[4]===undefined?1:+m[4]};
  }
  function glassify(){
    var all=document.querySelectorAll('body *');
    for(var i=0;i<all.length;i++){
      var e=all[i];
      if(e.hasAttribute('data-jng'))continue;
      if(e.closest('#jn-reader'))continue;
      var tag=e.tagName;
      if(tag==='SVG'||tag==='PATH'||tag==='IMG'||tag==='CANVAS'||tag==='VIDEO'||tag==='INPUT'||tag==='AUDIO')continue;
      var r=e.getBoundingClientRect();
      if(r.width*r.height<1200)continue;
      var cs=getComputedStyle(e);
      var bg=parseRGB(cs.backgroundColor);
      var isCard=CARDISH.test(' '+(e.className||'')+' ');
      if(bg && bg.a>0.5 && (bg.r+bg.g+bg.b)/3>150){
        e.setAttribute('data-jng','1');
        if(isCard){
          e.style.setProperty('background-color','rgba(18,39,66,.62)','important');
          e.style.setProperty('background-image','none','important');
          e.style.setProperty('border','1px solid rgba(233,196,111,.30)','important');
          e.style.setProperty('box-shadow','0 20px 44px -26px rgba(0,0,0,.9),inset 0 1px 0 rgba(255,255,255,.07)','important');
          e.style.setProperty('-webkit-backdrop-filter','blur(14px) saturate(118%)','important');
          e.style.setProperty('backdrop-filter','blur(14px) saturate(118%)','important');
          e.style.setProperty('color','#eaf1f9','important');
        }else{
          e.style.setProperty('background-color','transparent','important');
          e.style.setProperty('background-image','none','important');
        }
      }
      /* نص غامق على الأزرار الذهبية */
      if(bg && bg.a>0.4 && bg.r>140 && bg.g>100 && bg.b<140 && (bg.r-bg.b)>50){
        e.setAttribute('data-jng','1');
        e.style.setProperty('color','#12243d','important');
        e.style.setProperty('-webkit-text-fill-color','#12243d','important');
        var kids=e.querySelectorAll('*');
        for(var k=0;k<kids.length;k++){
          if(kids[k].tagName==='SVG'||kids[k].tagName==='PATH'||kids[k].tagName==='USE')continue;
          kids[k].style.setProperty('color','#12243d','important');
          kids[k].style.setProperty('-webkit-text-fill-color','#12243d','important');
        }
      }
      /* لون النص الغامق على الخلفية الغامقة */
      var fg=parseRGB(cs.color);
      if(fg && fg.a>0.5 && (fg.r+fg.g+fg.b)/3<110 && e.children.length===0 && (e.textContent||'').trim()){
        e.setAttribute('data-jng','1');
        var isHead=/^(H1|H2|H3|H4|H5)$/.test(tag)||/sh-h|card-h|title/.test(e.className||'');
        e.style.setProperty('color',isHead?'#f3d99a':'#e8f0f8','important');
        e.style.setProperty('-webkit-text-fill-color',isHead?'#f3d99a':'#e8f0f8','important');
      }
    }
  }

  function boot(){
    ensureSprite(); paint(); glassify(); swapPaletteIcon(); themeBtn(); addHomeAyahAudio(); addSurahAudio();
    window.addEventListener('resize',function(){paint();});
    [400,1200,2500,4000].forEach(function(t){setTimeout(function(){
      paint(); glassify(); swapPaletteIcon(); themeBtn(); addHomeAyahAudio(); addSurahAudio();
    },t);});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);
  else boot();
})();
