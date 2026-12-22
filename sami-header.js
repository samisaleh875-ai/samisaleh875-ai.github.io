/* جَنَّة القرءان — هيدر موحّد نظيف: أيقونة + اسم، وثلاثة أزرار فقط. */
(function(){
  'use strict';
  if(window.__samiHeaderV3)return;
  window.__samiHeaderV3=true;
  var me=document.currentScript||document.querySelector('script[src*="sami-header.js"]');
  function attr(k){return me&&me.getAttribute(k)||''}
  var site=attr('data-site')||'jannat';
  var name=attr('data-name')||document.title||site;
  var icon=attr('data-icon')||'/brand/jannat-v1/header.webp';
  var lang=attr('data-lang')||'/langs/';
  var install=attr('data-install')||'';
  var info={header:'',colors:'',lang:lang,install:''};
  var css=[
    'header.topbar .wrap.bar{display:flex!important;align-items:center!important;justify-content:space-between!important;flex-wrap:nowrap!important;gap:10px!important;min-height:64px!important;padding:8px 12px!important}',
    '.sh-brand{display:flex!important;align-items:center!important;gap:9px!important;min-width:0!important;flex:1 1 auto!important}',
    '.sh-brand img{display:block!important;width:40px!important;height:40px!important;min-width:40px!important;max-width:40px!important;object-fit:cover!important;border-radius:10px!important}',
    '.sh-brand b{display:block!important;min-width:0!important;overflow:hidden!important;text-overflow:ellipsis!important;white-space:nowrap!important;font-size:20px!important;font-weight:800!important;line-height:1.3!important;color:#f7e8c5!important}',
    '.sh-tools{display:flex!important;align-items:center!important;justify-content:flex-end!important;gap:6px!important;flex:0 0 auto!important;margin:0!important;padding:0!important}',
    '.sh-tools>*{display:inline-flex!important;align-items:center!important;justify-content:center!important;width:40px!important;height:40px!important;min-width:40px!important;min-height:40px!important;padding:0!important;margin:0!important;border:1px solid rgba(245,226,183,.55)!important;border-radius:11px!important;background:rgba(255,255,255,.09)!important;color:#fff8e8!important;box-shadow:none!important}',
    '.sh-tools svg{display:block!important;width:21px!important;height:21px!important;fill:none!important;stroke:currentColor!important;stroke-width:1.8!important;stroke-linecap:round!important;stroke-linejoin:round!important}',
    '.sh-tools>*:hover,.sh-tools>*:focus-visible{background:rgba(255,255,255,.2)!important}',
    'sami-a11y,.sami-a11y,.sami-a11y-host,[data-sami-a11y]{display:none!important}',
    '@media(max-width:420px){header.topbar .wrap.bar{gap:7px!important;padding-inline:10px!important}.sh-brand b{font-size:17px!important}.sh-tools{gap:5px!important}.sh-tools>*{width:38px!important;height:38px!important;min-width:38px!important;min-height:38px!important}}'
  ].join('');
  var st=document.createElement('style');st.id='sami-header-v3-css';st.textContent=css;(document.head||document.documentElement).appendChild(st);
  function svg(path){return '<svg viewBox="0 0 24 24" aria-hidden="true">'+path+'</svg>'}
  function removeLegacy(){
    var selectors=['sami-a11y','.sami-a11y-host','[data-sami-a11y]','#sami-a11y','#sami-color-fab','.sami-color-fab','#jnPaletteFab','.jn-palette-fab'];
    selectors.forEach(function(sel){try{document.querySelectorAll(sel).forEach(function(el){if(el.parentNode)el.parentNode.removeChild(el)})}catch(e){}});
  }
  function build(){
    var host=document.querySelector('header.topbar .wrap.bar')||document.querySelector('header.topbar .bar')||document.querySelector('header');
    if(!host){info.header='missing';return}
    host.innerHTML='';
    var brand=document.createElement('div');brand.className='sh-brand';
    var im=document.createElement('img');im.src=icon;im.alt='';im.width=40;im.height=40;im.decoding='async';
    var title=document.createElement('b');title.textContent=name;
    brand.appendChild(im);brand.appendChild(title);
    var tools=document.createElement('div');tools.className='sh-tools';
    var c=document.createElement('button');c.type='button';c.setAttribute('aria-label','الألوان');c.title='الألوان';c.innerHTML=svg('<path d="M12 3a9 9 0 1 0 0 18h1.2a2 2 0 0 0 1.3-3.5 1.6 1.6 0 0 1 1-2.8H17a4 4 0 0 0 4-4c0-4.3-4-7.7-9-7.7Z"/><circle cx="7.8" cy="10" r="1" /><circle cx="11" cy="7.2" r="1"/><circle cx="15.2" cy="8.5" r="1"/><circle cx="7.8" cy="14.2" r="1"/>');
    c.addEventListener('click',function(e){e.preventDefault();if(window.SamiColors&&window.SamiColors.toggle)window.SamiColors.toggle()});
    var l=document.createElement('a');l.href=lang;l.setAttribute('aria-label','اللغات');l.title='اللغات';l.innerHTML=svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>');
    var p=document.createElement('button');p.type='button';p.setAttribute('aria-label','تثبيت التطبيق');p.title='تثبيت التطبيق';p.innerHTML=svg('<path d="M12 3v11m-4-4 4 4 4-4M5 18v2h14v-2"/>');
    p.addEventListener('click',function(){if(deferred){deferred.prompt();deferred=null;return}if(install){location.href=install;return}toast('من قائمة المتصفح اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».')});
    tools.appendChild(c);tools.appendChild(l);tools.appendChild(p);
    host.appendChild(brand);host.appendChild(tools);
    host.setAttribute('data-sami-header','v3');info.header='ok';info.colors='ok';
    removeLegacy();
  }
  var deferred=null;
  window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();deferred=e});
  function toast(msg){var el=document.getElementById('sami-header-toast');if(!el){el=document.createElement('div');el.id='sami-header-toast';el.style.cssText='position:fixed;z-index:99999;bottom:18px;left:50%;transform:translateX(-50%);max-width:calc(100vw - 28px);padding:10px 14px;border-radius:10px;background:#14202b;color:#fff;font:600 14px/1.7 sans-serif';document.body.appendChild(el)}el.textContent=msg;el.hidden=false;clearTimeout(el.__t);el.__t=setTimeout(function(){el.hidden=true},4500)}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',build);else build();
  window.__samiHeaderInfo=info;
  var obs;try{obs=new MutationObserver(removeLegacy);obs.observe(document.documentElement,{childList:true,subtree:true})}catch(e){}
})();