/* براعم الإيمان — ثلاث ألعاب من data/kids.json */
(function () {
  "use strict";
  var ROOT = (function () {
    var s = document.currentScript, u = s ? s.src : "";
    return u.replace(/[^\/]*$/, "").replace(/(assets|quran|learn|kids)\/$/, "");
  })();

  var AR = "٠١٢٣٤٥٦٧٨٩";
  function ar(n) { return String(n).replace(/\d/g, function (d) { return AR.charAt(+d); }); }
  var LETTERS = "ابتثجحخدذرزسشصضطظعغفقكلمنهوي";
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  function clean(w) { return w.replace(/[.،:؛]+$/g, "").trim(); }
  var host = document.getElementById("kd-games"), D = null;

  function parseOptions(prompt, marker) {
    var i = prompt.indexOf(marker);
    var tail = i > -1 ? prompt.slice(i + marker.length) : prompt;
    return tail.split("،").map(clean).filter(Boolean);
  }

  function render() {
    host.innerHTML = D.games.map(function (g, gi) {
      var steps = g.steps.map(function (s, i) {
        return "<li><b>" + ar(i + 1) + "</b>" + s.ar + "</li>";
      }).join("");
      return '<article class="card" data-g="' + gi + '">' +
        "<h3 style=\"margin:0 0 6px\">" + g.name.ar + "</h3>" +
        '<p style="color:var(--muted);margin:0 0 12px;line-height:1.8">' + g.desc.ar + "</p>" +
        '<ul class="steps">' + steps + "</ul>" +
        '<p class="prog" data-prog></p>' +
        '<div data-play></div>' +
        '<p class="msg" data-msg></p></article>';
    }).join("");
    D.games.forEach(function (g, gi) { start(gi); });
  }

  function start(gi) {
    var card = host.querySelector('[data-g="' + gi + '"]');
    var play = card.querySelector("[data-play]"), msg = card.querySelector("[data-msg]"), prog = card.querySelector("[data-prog]");
    var g = D.games[gi], i = 0, solved = 0;
    msg.textContent = ""; msg.className = "msg";

    function paint() {
      prog.textContent = "التمرين " + ar(Math.min(i + 1, g.items.length)) + " من " + ar(g.items.length);
      var it = g.items[i];
      if (!it) {
        play.innerHTML = '<p class="prompt">أكملت اللعبة — أصبت في ' + ar(solved) + " من " + ar(g.items.length) + '.</p>' +
          '<button class="opt2" type="button" data-again>العب من جديد</button>';
        play.querySelector("[data-again]").onclick = function () { i = 0; solved = 0; msg.textContent = ""; paint(); };
        return;
      }
      if (g.id === "isma-ikhtar") {
        var opts = shuffle(parseOptions(it.prompt.ar, "الكلمة:"));
        play.innerHTML = '<p class="prompt">' + it.prompt.ar + "</p><div class=\"opts\">" +
          opts.map(function (o) { return '<button class="opt2" type="button" data-w="' + o + '">' + o + "</button>"; }).join("") + "</div>";
        play.querySelectorAll("[data-w]").forEach(function (b) {
          b.onclick = function () { judge(b.dataset.w === clean(it.answer.ar), it, b, paint); };
        });
      } else if (g.id === "rattib-ayah") {
        var words = it.answer.ar.split(/\s+/), order = [];
        var shuffled = shuffle(words.slice());
        play.innerHTML = '<p class="prompt">' + it.prompt.ar + '</p><div class="line" data-line></div><div class="words">' +
          shuffled.map(function (w, k) { return '<button type="button" data-k="' + k + '">' + w + "</button>"; }).join("") + "</div>";
        var line = play.querySelector("[data-line]");
        play.querySelectorAll("[data-k]").forEach(function (b) {
          b.onclick = function () {
            b.disabled = true; order.push(b.textContent);
            line.textContent = order.join(" ");
            if (order.length === words.length) { judge(order.join(" ") === it.answer.ar, it, null, paint); }
          };
        });
      } else {
        var letter = (it.prompt.ar.match(/الحرف:\s*([^\.]+)\./) || [])[1] || "";
        letter = clean(letter);
        var lopts = shuffle(parseOptions(it.prompt.ar, "اختر:"));
        var idx = LETTERS.indexOf(letter.replace(/[أإآٱ]/g, "ا")) + 1;
        play.innerHTML = '<p class="prompt">الحرف: <bdi style="color:var(--gold)">' + letter + '</bdi>. اختر الكلمة التي تبدأ به.</p>' +
          (idx > 0 ? '<button class="spk" type="button" data-spk>استمع إلى الحرف</button>' : "") +
          '<div class="opts">' + lopts.map(function (o) { return '<button class="opt2" type="button" data-w="' + o + '">' + o + "</button>"; }).join("") + "</div>";
        var spk = play.querySelector("[data-spk]");
        if (spk) { spk.onclick = function () { new Audio("/letters/l" + ("0" + idx).slice(-2) + ".mp3").play().catch(function () {}); }; }
        play.querySelectorAll("[data-w]").forEach(function (b) {
          b.onclick = function () { judge(b.dataset.w === clean(it.answer.ar), it, b, paint); };
        });
      }
    }

    function judge(ok, it, btn, again) {
      if (ok) {
        solved++;
        if (btn) { btn.className = "opt2 ok"; }
        msg.textContent = g.strings.correct.ar; msg.className = "msg y";
        play.querySelectorAll("button").forEach(function (x) { x.disabled = true; });
        i++; setTimeout(again, 900);
      } else {
        if (btn) { btn.className = "opt2 no"; btn.disabled = true; }
        msg.textContent = g.strings.wrong.ar; msg.className = "msg n";
        if (g.id === "rattib-ayah") { setTimeout(function () { msg.textContent = g.strings.try_again.ar; paint(); }, 1200); }
      }
    }
    paint();
  }

  fetch(ROOT + "data/kids.json").then(function (r) { return r.json(); }).then(function (d) { D = d; render(); })
    .catch(function () { host.innerHTML = "<p>تعذّر تحميل الألعاب.</p>"; });
})();
