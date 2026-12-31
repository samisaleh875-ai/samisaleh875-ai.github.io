/* jn-motion.js — حركة الصفحة: ظهور الكروت + ميلانها (جَنَّة) */
(function () {
  var cards = [].slice.call(document.querySelectorAll('.card'));
  cards.forEach(function (c, i) { c.setAttribute('data-aos', 'fade-up'); c.setAttribute('data-aos-delay', String((i % 6) * 55)); });
  [].slice.call(document.querySelectorAll('#sections h2, .sec-h, .group-h')).forEach(function (h) { h.setAttribute('data-aos', 'fade-up'); });
  if (window.AOS) AOS.init({ duration: 620, easing: 'ease-out-cubic', once: true, offset: 90, disable: window.matchMedia('(prefers-reduced-motion: reduce)').matches });
  setTimeout(function () {
    document.querySelectorAll('[data-aos]:not(.aos-animate)').forEach(function (e) { e.classList.add('aos-animate'); });
  }, 2500);
  if (!window.matchMedia('(hover:hover)').matches) return;
  cards.forEach(function (c) {
    var raf = 0;
    c.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse' || raf) return;
      raf = requestAnimationFrame(function () {
        raf = 0;
        var r = c.getBoundingClientRect();
        var dx = (e.clientX - r.left) / r.width - .5, dy = (e.clientY - r.top) / r.height - .5;
        c.style.transitionDuration = '.15s';
        c.style.transform = 'perspective(760px) rotateX(' + (-dy * 4).toFixed(2) + 'deg) rotateY(' + (dx * 5).toFixed(2) + 'deg) translateY(-3px)';
      });
    });
    c.addEventListener('pointerleave', function () { c.style.transform = ''; c.style.transitionDuration = ''; });
  });
})();
