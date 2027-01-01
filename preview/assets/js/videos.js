/* مشغل فيديوهات القناة: مفيش iframe غير لما الزائر يدوس على الكارت */
(function () {
  var grid = document.querySelector('.vid-grid');
  if (!grid) return;
  grid.addEventListener('click', function (e) {
    var btn = e.target.closest('.vid');
    if (!btn || btn.dataset.loaded === '1') return;
    var id = btn.getAttribute('data-id');
    if (!id) return;
    btn.dataset.loaded = '1';
    var thumb = btn.querySelector('.vid-thumb');
    var frame = document.createElement('iframe');
    frame.className = 'vid-frame';
    frame.setAttribute('src', 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(id) + '?autoplay=1&rel=0&modestbranding=1');
    frame.setAttribute('title', btn.getAttribute('data-title') || 'فيديو');
    frame.setAttribute('allow', 'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture');
    frame.setAttribute('allowfullscreen', '');
    frame.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    frame.setAttribute('loading', 'lazy');
    thumb.innerHTML = '';
    thumb.appendChild(frame);
    thumb.classList.add('is-playing');
  });
})();
