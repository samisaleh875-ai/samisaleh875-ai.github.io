/* ندى — المدرّس: شخصية SVG مفصّلة متحركة (بديل الصورة الثابتة) */
(function () {
  var NS = "http://www.w3.org/2000/svg";
  function E(n, a) { var e = document.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); return e; }

  var DEFS =
    '<linearGradient id="suit" x1="0" y1="0" x2=".9" y2="1">' +
    '<stop offset="0" stop-color="#cfd3da"/><stop offset=".35" stop-color="#b3b8c1"/><stop offset=".7" stop-color="#8b9099"/><stop offset="1" stop-color="#5f646d"/></linearGradient>' +
    '<linearGradient id="suitDark" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9aa0a9"/><stop offset="1" stop-color="#4d525a"/></linearGradient>' +
    '<linearGradient id="shirt" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fbfdff"/><stop offset=".55" stop-color="#e6ecf6"/><stop offset="1" stop-color="#cdd6e4"/></linearGradient>' +
    '<linearGradient id="tie" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3a5fa8"/><stop offset=".5" stop-color="#24427a"/><stop offset="1" stop-color="#132849"/></linearGradient>' +
    '<radialGradient id="skin" cx=".38" cy=".3" r=".85"><stop offset="0" stop-color="#fbe0c8"/><stop offset=".5" stop-color="#eec39f"/><stop offset="1" stop-color="#c9926a"/></radialGradient>' +
    '<radialGradient id="skinShade" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#b9764f" stop-opacity=".28"/><stop offset="1" stop-color="#b9764f" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="hair" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9a9ae"/><stop offset=".5" stop-color="#7c7d83"/><stop offset="1" stop-color="#54555a"/></linearGradient>' +
    '<linearGradient id="beard" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9b9ba1"/><stop offset="1" stop-color="#66676c"/></linearGradient>' +
    '<filter id="soft" x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="0" dy="8" stdDeviation="8" flood-color="#000" flood-opacity=".45"/></filter>' +
    '<filter id="inner" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="6"/></filter>';

  function build() {
    var svg = E("svg", { viewBox: "0 0 300 700", class: "nt-av", preserveAspectRatio: "xMidYMax meet" });
    var defs = E("defs"); defs.innerHTML = DEFS; svg.appendChild(defs);

    var g = E("g", { filter: "url(#soft)" });

    /* ===== الجسم ===== */
    var body = E("g", { class: "avBody" });
    body.appendChild(E("path", { d: "M60 700 L70 470 Q76 400 118 384 L182 384 Q224 400 230 470 L240 700 Z", fill: "url(#suit)" }));
    body.appendChild(E("path", { d: "M118 384 L150 470 L182 384 Q150 372 118 384 Z", fill: "url(#shirt)" }));
    body.appendChild(E("path", { d: "M150 400 L166 400 L174 640 L150 668 L126 640 L134 400 Z", fill: "url(#tie)" }));
    body.appendChild(E("path", { d: "M118 384 L150 470 L112 520 L100 418 Z", fill: "url(#suitDark)" }));
    body.appendChild(E("path", { d: "M182 384 L150 470 L188 520 L200 418 Z", fill: "url(#suitDark)" }));
    body.appendChild(E("path", { d: "M96 520 Q150 556 204 520 L208 700 L92 700 Z", fill: "#000", opacity: ".06" }));
    g.appendChild(body);

    /* ===== الرقبة ===== */
    g.appendChild(E("rect", { x: "132", y: "336", width: "36", height: "58", rx: "16", fill: "#d9a279" }));
    g.appendChild(E("ellipse", { cx: "150", cy: "352", rx: "30", ry: "14", fill: "#000", opacity: ".08" }));

    /* ===== الرأس ===== */
    var head = E("g", { class: "avHead" });
    head.appendChild(E("ellipse", { cx: "150", cy: "252", rx: "74", ry: "86", fill: "url(#skin)" }));
    head.appendChild(E("ellipse", { cx: "150", cy: "292", rx: "58", ry: "46", fill: "url(#skinShade)" }));
    /* أذنين */
    head.appendChild(E("ellipse", { cx: "76", cy: "258", rx: "12", ry: "18", fill: "#e0aa80" }));
    head.appendChild(E("ellipse", { cx: "224", cy: "258", rx: "12", ry: "18", fill: "#e0aa80" }));
    /* شعر */
    head.appendChild(E("path", { d: "M78 236 Q80 156 150 150 Q220 156 222 236 Q214 196 196 184 Q150 168 104 184 Q86 196 78 236 Z", fill: "url(#hair)" }));
    head.appendChild(E("path", { d: "M78 236 Q70 214 82 196 Q92 216 96 238 Z", fill: "url(#hair)" }));
    head.appendChild(E("path", { d: "M222 236 Q230 214 218 196 Q208 216 204 238 Z", fill: "url(#hair)" }));
    /* لحية */
    head.appendChild(E("path", { d: "M92 296 Q104 372 150 380 Q196 372 208 296 Q196 340 150 348 Q104 340 92 296 Z", fill: "url(#beard)", opacity: ".96" }));
    head.appendChild(E("path", { d: "M112 330 Q150 352 188 330", stroke: "#7c7d83", "stroke-width": "2", fill: "none", opacity: ".5" }));
    head.appendChild(E("path", { d: "M108 310 Q150 336 192 310", stroke: "#7c7d83", "stroke-width": "2", fill: "none", opacity: ".45" }));

    /* عيون */
    var eyes = E("g", { class: "avEyes" });
    [116, 184].forEach(function (cx, i) {
      var eye = E("g", {});
      eye.appendChild(E("ellipse", { cx: cx, cy: "246", rx: "20", ry: "13", fill: "#ffffff" }));
      eye.appendChild(E("circle", { cx: cx, cy: "246", r: "9", fill: "#4a3527" }));
      eye.appendChild(E("circle", { cx: cx, cy: "246", r: "4.4", fill: "#1c130c" }));
      eye.appendChild(E("circle", { cx: cx - 3, cy: "242", r: "2.8", fill: "#fff", opacity: ".92" }));
      var lid = E("rect", { class: "avLid", x: cx - 21, y: "233", width: "42", height: "26", rx: "13", fill: "#eec39f" });
      eye.appendChild(lid);
      eyes.appendChild(eye);
    });
    head.appendChild(eyes);

    /* حواجب */
    head.appendChild(E("path", { d: "M94 220 Q116 208 138 218", stroke: "#6f7076", "stroke-width": "8", fill: "none", "stroke-linecap": "round" }));
    head.appendChild(E("path", { d: "M162 218 Q184 208 206 220", stroke: "#6f7076", "stroke-width": "8", fill: "none", "stroke-linecap": "round" }));

    /* نظارة */
    var gl = E("g", { class: "avGlass" });
    gl.appendChild(E("rect", { x: "88", y: "228", width: "56", height: "36", rx: "12", fill: "rgba(190,220,255,.16)", stroke: "#2b3038", "stroke-width": "4" }));
    gl.appendChild(E("rect", { x: "156", y: "228", width: "56", height: "36", rx: "12", fill: "rgba(190,220,255,.16)", stroke: "#2b3038", "stroke-width": "4" }));
    gl.appendChild(E("path", { d: "M144 246 L156 246", stroke: "#2b3038", "stroke-width": "4" }));
    gl.appendChild(E("path", { d: "M88 244 L74 240 M212 244 L226 240", stroke: "#2b3038", "stroke-width": "3.5" }));
    gl.appendChild(E("path", { d: "M96 236 L112 260", stroke: "rgba(255,255,255,.5)", "stroke-width": "5", "stroke-linecap": "round" }));
    head.appendChild(gl);

    /* أنف */
    head.appendChild(E("path", { d: "M150 252 Q144 282 152 290 Q158 294 163 289", stroke: "#c58a60", "stroke-width": "3.6", fill: "none", "stroke-linecap": "round" }));

    /* فم */
    var mouth = E("g", { class: "avMouth" });
    mouth.appendChild(E("ellipse", { class: "avMouthIn", cx: "150", cy: "308", rx: "19", ry: "3", fill: "#5c2b2b" }));
    mouth.appendChild(E("path", { class: "avMouthLip", d: "M131 306 Q150 314 169 306", stroke: "#96514a", "stroke-width": "3.6", fill: "none", "stroke-linecap": "round" }));
    head.appendChild(mouth);
    g.appendChild(head);

    /* ===== الدراع اليمين + العصاية ===== */
    var arm = E("g", { class: "avArm" });
    arm.appendChild(E("path", { d: "M196 418 Q234 448 226 512 L200 512 Q206 456 178 434 Z", fill: "url(#suit)" }));
    arm.appendChild(E("ellipse", { class: "avHand", cx: "214", cy: "520", rx: "17", ry: "15", fill: "#eec39f" }));
    g.appendChild(arm);
    var stickCase = E("line", { class: "avStickCase", x1: "214", y1: "520", x2: "214", y2: "380", stroke: "rgba(8,16,28,.55)", "stroke-width": "8", "stroke-linecap": "round" });
    var stick = E("line", { class: "avStick", x1: "214", y1: "520", x2: "214", y2: "380", stroke: "#f2f7ff", "stroke-width": "5", "stroke-linecap": "round" });
    g.appendChild(stickCase); g.appendChild(stick);

    /* الدراع الشمال */
    g.appendChild(E("path", { d: "M70 418 Q34 450 44 512 L70 512 Q62 458 86 434 Z", fill: "url(#suitDark)" }));
    g.appendChild(E("ellipse", { cx: "58", cy: "518", rx: "15", ry: "13", fill: "#e0aa80" }));

    svg.appendChild(g);
    return svg;
  }

  window.NadaAvatar = {
    mount: function (host) {
      var svg = build(); host.appendChild(svg);
      var head = svg.querySelector(".avHead"), body = svg.querySelector(".avBody");
      var lids = svg.querySelectorAll(".avLid"), mouthIn = svg.querySelector(".avMouthIn"), lip = svg.querySelector(".avMouthLip");
      var stick = svg.querySelector(".avStick"), stickCase = svg.querySelector(".avStickCase"), hand = svg.querySelector(".avHand");
      var raf = null, talking = false, t0 = 0, target = null, nod = 0, nodding = false;

      function loop() {
        var t = (Date.now() - t0) / 1000;
        /* تنفّس */
        var br = Math.sin(t * 1.6);
        body.setAttribute("transform", "translate(0," + (br * 2.2).toFixed(2) + ") scale(1," + (1 + br * 0.006).toFixed(4) + ")");
        /* ميل الراس ناحية الهدف */
        var tilt = 0;
        if (target) tilt = target.dir * 5;
        head.setAttribute("transform", "rotate(" + (tilt + nod).toFixed(2) + " 150 340)");
        /* الفم */
        if (talking) {
          var v = 0.5 + 0.5 * Math.sin(t * 13);
          mouthIn.setAttribute("ry", (2.5 + 9 * v).toFixed(1));
          lip.setAttribute("opacity", String(0.25 + 0.5 * (1 - v)));
        } else {
          mouthIn.setAttribute("ry", "3");
          lip.setAttribute("opacity", "1");
        }
        raf = requestAnimationFrame(loop);
      }
      function blink() {
        lids.forEach(function (l) { l.setAttribute("height", "1"); });
        setTimeout(function () { lids.forEach(function (l) { l.setAttribute("height", "26"); }); }, 120);
        setTimeout(blink, 3000 + Math.random() * 2000);
      }
      setTimeout(blink, 1200);

      return {
        start: function () { if (!raf) { t0 = Date.now(); loop(); } },
        stop: function () { if (raf) { cancelAnimationFrame(raf); raf = null; } },
        talk: function (on) { talking = !!on; },
        nodOnce: function () {
          nodding = true; var t0n = Date.now();
          var iv = setInterval(function () {
            var k = (Date.now() - t0n) / 700;
            nod = Math.sin(k * Math.PI * 2) * 4;
            if (k >= 1) { clearInterval(iv); nod = 0; nodding = false; }
          }, 40);
        },
        aim: function (x, y) {
          /* اتجاه الهدف بالنسبة لمركز السبورة */
          target = { x: x, y: y, dir: (x < 150 ? -1 : 1) };
          stick.setAttribute("x2", x); stick.setAttribute("y2", y);
          stickCase.setAttribute("x2", x); stickCase.setAttribute("y2", y);
        }
      };
    }
  };
})();
