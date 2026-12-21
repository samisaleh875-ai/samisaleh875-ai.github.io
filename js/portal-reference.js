/* Move the existing prayer panel into the hero grid; do not clone it or alter its behavior. */
(function(){
 'use strict';
 function placePrayerPanel(){
  var stage=document.querySelector('#jvDigitalHome .jv-stage-body');
  var panel=document.querySelector('#jvDigitalHome .jv-prayer-widget');
  if(stage&&panel&&panel.parentElement!==stage)stage.appendChild(panel);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',placePrayerPanel,{once:true});
 else placePrayerPanel();
})();