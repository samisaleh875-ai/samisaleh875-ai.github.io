/* Keep the existing prayer-time widget and its geolocation behavior; only place it in the hero panel. */
(function(){
 'use strict';
 function mount(){
  var root=document.getElementById('jvDigitalHome');
  var stage=root&&root.querySelector('.jv-stage-body');
  var panel=root&&root.querySelector('.jv-prayer-widget');
  if(stage&&panel&&panel.parentElement!==stage)stage.appendChild(panel);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});
 else mount();
})();