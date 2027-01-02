/* مشغّل التلاوة الثابت — جَنَّة القُرآن
   شريط سفلي بيكمّل مع التنقّل بين الصفحات، وتحكّم من شاشة القفل (MediaSession).
   المصدر: cdn.mp3quran.net (مسموح في CSP الموقع). */
(function () {
  "use strict";
  if (window.__jnPlayer) return; window.__jnPlayer = 1;
  var KEY = "jn_play_v1";
  var CDN = "https://cdn.mp3quran.net/";
  var RECITERS = [
    { id: "ar.ahmed_ibn_ali_al_ajamy", name: "أحمد بن علي العجمي" },
    { id: "ar.abdulbasitmurattal", name: "عبد الباسط (مرتل)" },
    { id: "ar.husary", name: "محمود خليل الحصري" },
    { id: "ar.minshawi", name: "محمد صديق المنشاوي" }
  ];
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function url(rec, surah) { return CDN + rec + "/" + pad(surah) + ".mp3"; }
  function read() { try { return JSON.parse(sessionStorage.getItem(KEY) || "null"); } catch (e) { return null; } }
  function save(o) { try { sessionStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }

  var st = read() || { rec: RECITERS[0].id, surah: 1, t: 0, playing: false };
  var audio = document.createElement("audio");
  audio.preload = "none"; audio.id = "jn-player-audio";
  document.body.appendChild(audio);

  var bar = document.createElement("div");
  bar.id = "jn-player-bar";
  bar.setAttribute("dir", "rtl");
  bar.style.cssText = "position:fixed;inset-inline:0;bottom:0;z-index:99990;display:none;align-items:center;gap:8px;" +
    "padding:8px 12px;background:#0b1a2b;color:#eef3fb;border-top:1px solid rgba(201,162,74,.45);" +
    "font:600 14px/1.5 system-ui,Tahoma,Arial;box-shadow:0 -6px 18px rgba(0,0,0,.25)";
  bar.innerHTML =
    '<button id="jnp-play" type="button" aria-label="تشغيل" style="width:38px;height:38px;border-radius:50%;border:0;' +
    'background:#c9a24a;color:#0b1a2b;font-size:16px;cursor:pointer">▶</button>' +
    '<span id="jnp-title" style="flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"></span>' +
    '<select id="jnp-rec" aria-label="القارئ" style="max-width:42vw;padding:6px 8px;border-radius:10px;' +
    'border:1px solid rgba(201,162,74,.5);background:#122c49;color:#eef3fb;font:inherit"></select>' +
    '<button id="jnp-close" type="button" aria-label="إغلاق المشغّل" style="background:transparent;border:0;color:#9fb0c4;' +
    'font-size:20px;line-height:1;cursor:pointer;padding:0 4px">×</button>';
  document.body.appendChild(bar);

  var sel = bar.querySelector("#jnp-rec");
  RECITERS.forEach(function (r) {
    var o = document.createElement("option"); o.value = r.id; o.textContent = r.name; sel.appendChild(o);
  });
  sel.value = st.rec;

  function title() {
    var s = document.title.split("|")[0].split("—")[0].trim() || ("سورة " + st.surah);
    return s + " · " + (RECITERS.filter(function (r) { return r.id === st.rec; })[0] || {}).name;
  }
  function paint() {
    bar.style.display = "flex";
    bar.querySelector("#jnp-title").textContent = title();
    bar.querySelector("#jnp-play").textContent = audio.paused ? "▶" : "❚❚";
    bar.querySelector("#jnp-play").setAttribute("aria-label", audio.paused ? "تشغيل" : "إيقاف مؤقت");
    if ("mediaSession" in navigator) {
      try {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: title(), artist: "جَنَّةُ القُرآن", album: "المصحف المرتل"
        });
        navigator.mediaSession.playbackState = audio.paused ? "paused" : "playing";
      } catch (e) {}
    }
  }
  function load(autoplay) {
    audio.src = url(st.rec, st.surah);
    if (st.t) audio.currentTime = st.t;
    if (autoplay) audio.play().catch(function () {});
    paint();
  }
  bar.querySelector("#jnp-play").onclick = function () {
    if (!audio.src) load(true);
    else if (audio.paused) audio.play().catch(function () {}); else audio.pause();
    st.playing = !audio.paused; save(st); paint();
  };
  sel.onchange = function () { st.rec = sel.value; st.t = 0; load(!audio.paused); save(st); };
  bar.querySelector("#jnp-close").onclick = function () {
    audio.pause(); bar.style.display = "none"; st.playing = false; save(st);
  };
  audio.addEventListener("timeupdate", function () { st.t = audio.currentTime; save(st); });
  audio.addEventListener("play", paint); audio.addEventListener("pause", paint);

  if ("mediaSession" in navigator) {
    try {
      navigator.mediaSession.setActionHandler("play", function () { audio.play().catch(function () {}); });
      navigator.mediaSession.setActionHandler("pause", function () { audio.pause(); });
      navigator.mediaSession.setActionHandler("seekbackward", function () { audio.currentTime = Math.max(0, audio.currentTime - 10); });
      navigator.mediaSession.setActionHandler("seekforward", function () { audio.currentTime = Math.min(audio.duration || 0, audio.currentTime + 10); });
    } catch (e) {}
  }
  /* استكمال بعد التنقّل: لو كان شغّال، بيكمّل من نفس الثانية */
  var m = location.pathname.match(/\/surah\/(\d+)\.html/);
  if (m) st.surah = +m[1];
  if (st.playing) load(true); else if (read()) paint();
})();
