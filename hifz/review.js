/* جهاز المراجعة — جَنَّة القُرءان */
(function () {
  "use strict";
  var body = document.getElementById("rv-body"),
      cntEl = document.getElementById("rv-count"),
      msgEl = document.getElementById("rv-msg"),
      queue = [], cur = null, shown = false;

  function load() {
    queue = HF.due();
    if (!queue.length) {
      cntEl.textContent = "مفيش مراجعة مستحقة دلوقتي.";
      body.hidden = true;
      body.innerHTML = "";
      return;
    }
    cntEl.textContent = "مستحق للمراجعة: " + HF.ar(queue.length) + " آية";
    next();
  }
  function next() {
    cur = queue.shift(); shown = false;
    cntEl.textContent = "مستحق للمراجعة: " + HF.ar(queue.length + 1) + " آية";
    msgEl.textContent = "";
    if (!cur) { return load(); }
    body.hidden = false;
    body.innerHTML = '<p class="q">' + HF.nameOf(cur.s) + " · الآية " + HF.ar(cur.a) + "</p>" +
      '<p class="sub" style="color:#4a6076">اقرأها من حفظك، وبعدين شوف النص.</p>' +
      '<div class="row"><button class="go" type="button" id="rv-show">أظهر الآية</button></div>' +
      '<p class="q" id="rv-text" hidden></p>' +
      '<div class="row" id="rv-grades" hidden>' +
      '<button class="go" type="button" data-g="hard">صعب</button>' +
      '<button class="go" type="button" data-g="ok">تمام</button>' +
      '<button class="go" type="button" data-g="easy">سهل</button></div>' +
      '<p class="sub" style="color:#4a6076" id="rv-note"></p>';
    document.getElementById("rv-show").onclick = function () {
      if (shown) { return; }
      shown = true;
      var t = document.getElementById("rv-text");
      t.hidden = false; t.textContent = "…";
      fetch("/qtext/s" + cur.s + ".txt").then(function (r) { return r.text(); }).then(function (txt) {
        var line = txt.split("\n").filter(Boolean).map(function (l) { return l.split("|"); })
          .filter(function (p) { return +p[1] === cur.a; })[0];
        t.textContent = line ? line.slice(2).join("|") : "تعذّر جلب نص الآية.";
      }).catch(function () { t.textContent = "تعذّر جلب نص الآية."; });
      document.getElementById("rv-grades").hidden = false;
    };
    Array.prototype.forEach.call(body.querySelectorAll("[data-g]"), function (b) {
      b.onclick = function () {
        var days = HF.grade(cur.key, b.dataset.g);
        document.getElementById("rv-note").textContent = "رجعت لك بعد " + HF.ar(days) + " يوم.";
        Array.prototype.forEach.call(body.querySelectorAll("[data-g]"), function (x) { x.disabled = true; });
        setTimeout(next, 900);
      };
    });
  }
  load();
})();
