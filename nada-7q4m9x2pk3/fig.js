/* ندى — شخصية المدرّس الكرتونية (SVG + CSS، خفيفة جدًا: ~4 كيلوبايت، بلا صور ولا 3D) */
(function(g){
var CSS=''
+'.nfig{width:118px;height:150px;flex:none;display:block}'
+'.nfig .arm{transform-origin:64px 96px;transition:transform .45s cubic-bezier(.3,1.4,.5,1)}'
+'.nfig.talk .mouth{animation:nmouth .28s steps(2,end) infinite}'
+'.nfig.blink .eye{animation:nblink 3.4s infinite}'
+'.nfig.point .arm{transform:rotate(-58deg)}'
+'.nfig.nod .head{animation:nnod 1.1s ease-in-out infinite}'
+'@keyframes nmouth{0%,49%{transform:scaleY(1)}50%,100%{transform:scaleY(.25)}}'
+'@keyframes nblink{0%,94%,100%{transform:scaleY(1)}96%{transform:scaleY(.08)}}'
+'@keyframes nnod{0%,100%{transform:translateY(0)}50%{transform:translateY(3px)}}'
+'@media (prefers-reduced-motion:reduce){.nfig *{animation:none!important}}';
function css(){if(document.getElementById('nfigcss'))return;var s=document.createElement('style');s.id='nfigcss';s.textContent=CSS;document.head.appendChild(s)}
function svg(){return ''
+'<svg class="nfig blink" viewBox="0 0 120 150" role="img" aria-label="المدرّس">'
+'<g class="head">'
+'<ellipse cx="60" cy="42" rx="26" ry="27" fill="#f4c9a8" stroke="#2b2340" stroke-width="2.5"/>'
+'<path d="M34 34c2-16 14-22 26-22s24 6 26 22c-6-7-14-10-26-10s-20 3-26 10z" fill="#3a2b1f" stroke="#2b2340" stroke-width="2.5"/>'
+'<g class="eyes"><ellipse class="eye" cx="50" cy="42" rx="4.4" ry="5.2" fill="#2b2340" style="transform-origin:50px 42px"/><ellipse class="eye" cx="70" cy="42" rx="4.4" ry="5.2" fill="#2b2340" style="transform-origin:70px 42px"/></g>'
+'<circle cx="50" cy="43" r="1.4" fill="#fff"/><circle cx="70" cy="43" r="1.4" fill="#fff"/>'
+'<path d="M42 36c3-3 8-3 11-1M63 35c3-2 8-2 11 1" stroke="#2b2340" stroke-width="2" fill="none" stroke-linecap="round"/>'
+'<g><circle cx="50" cy="42" r="8.6" fill="none" stroke="#6d48cc" stroke-width="2.2"/><circle cx="70" cy="42" r="8.6" fill="none" stroke="#6d48cc" stroke-width="2.2"/><path d="M58.6 42h2.8" stroke="#6d48cc" stroke-width="2.2"/></g>'
+'<ellipse class="mouth" cx="60" cy="58" rx="7" ry="4.6" fill="#a12b2b" stroke="#2b2340" stroke-width="2" style="transform-origin:60px 58px"/>'
+'</g>'
+'<path d="M40 96c0-14 8-22 20-22s20 8 20 22v26H40z" fill="#43267d" stroke="#2b2340" stroke-width="2.5"/>'
+'<path d="M52 74h16l-4 12h-8z" fill="#fff" stroke="#2b2340" stroke-width="2"/>'
+'<rect x="46" y="88" width="28" height="20" rx="3" fill="#2f5d4a" stroke="#2b2340" stroke-width="2"/>'
+'<path d="M60 88v20" stroke="#e8e2d0" stroke-width="1.6"/>'
+'<g class="arm"><path d="M80 82c8 4 14 8 16 14" stroke="#2b2340" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M80 82c8 4 14 8 16 14" stroke="#43267d" stroke-width="4.4" fill="none" stroke-linecap="round"/><circle cx="97" cy="97" r="4.6" fill="#f4c9a8" stroke="#2b2340" stroke-width="2"/></g>'
+'<g class="arm2"><path d="M40 82c-8 4-13 9-15 15" stroke="#2b2340" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M40 82c-8 4-13 9-15 15" stroke="#43267d" stroke-width="4.4" fill="none" stroke-linecap="round"/><circle cx="24" cy="99" r="4.6" fill="#f4c9a8" stroke="#2b2340" stroke-width="2"/></g>'
+'</svg>'}
function el(){var d=document.createElement('div');d.className='nfig';d.innerHTML=svg();return d}
function setState(node,st){if(!node)return;node.className='nfig '+st}
g.NadaFig={css:css,svg:svg,el:el,setState:setState};
})(window);
