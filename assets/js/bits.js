/* Home page background: a field of 0s and 1s that flip slowly, with a few
   green pulses and a soft glow around the mouse. Decoration only: without JS
   the CSS dot grid shows instead, and with reduced motion it is one still frame. */
(function () {
  "use strict";

  var canvas = document.getElementById("bits");
  var core = window.BitsCore;
  var ctx = canvas && core && canvas.getContext("2d");
  if (!ctx) return;

  var CELL = 22;            // px, same pitch as the CSS dot grid
  var FRAME_MS = 1000 / 30;
  var GLOW_RADIUS = 140;    // px around the mouse
  var QUIET_FADE = 44;      // px, soft edge around the text columns
  var WHITE = "#ffffff";
  var GREEN = getComputedStyle(document.documentElement).getPropertyValue("--green").trim() || "#22c55e";

  // Columns with text that has no card behind it: the hero and the projects.
  var columns = Array.from(document.querySelectorAll(".center, .sidebar-right"));
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  var width = 0, height = 0, glyphs = null;
  var time = 8, last = 0, frame = 0;
  var mouse = null;

  // Each digit is drawn once per colour, then stamped: much cheaper than
  // thousands of fillText calls per frame.
  function makeGlyph(text, color, scale) {
    var g = document.createElement("canvas");
    g.width = g.height = Math.ceil(CELL * scale);
    var x = g.getContext("2d");
    x.scale(scale, scale);
    x.font = '12px "Fira Code", ui-monospace, monospace';
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.fillStyle = color;
    x.fillText(text, CELL / 2, CELL / 2);
    return g;
  }

  function resize() {
    var scale = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    glyphs = {
      white: [makeGlyph("0", WHITE, scale), makeGlyph("1", WHITE, scale)],
      green: [makeGlyph("0", GREEN, scale), makeGlyph("1", GREEN, scale)]
    };
    draw();
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    // Read every frame: the columns move when phones scroll.
    var areas = columns.map(function (el) { return el.getBoundingClientRect(); });
    for (var c = 0; c * CELL < width; c++) {
      for (var r = 0; r * CELL < height; r++) {
        var x = c * CELL, y = r * CELL;
        var midX = x + CELL / 2, midY = y + CELL / 2;
        var near = mouse ? core.nearness(midX - mouse.x, midY - mouse.y, GLOW_RADIUS) : 0;
        var quiet = core.quietness(midX, midY, areas, QUIET_FADE);
        var set = near > 0.1 || core.isGreen(c, r) ? glyphs.green : glyphs.white;
        ctx.globalAlpha = Math.min(1, core.alphaAt(c, r, time) + near * 0.5) * quiet;
        ctx.drawImage(set[core.bitAt(c, r, time)], x, y, CELL, CELL);
      }
    }
  }

  // Browsers stop requestAnimationFrame in hidden tabs, so this pauses there.
  function loop(now) {
    frame = requestAnimationFrame(loop);
    if (now - last < FRAME_MS - 2) return; // 2ms slack, or 60Hz screens drop to 20fps
    time += Math.min(0.1, (now - last) / 1000); // no jump after a pause
    last = now;
    draw();
  }

  function start() {
    cancelAnimationFrame(frame);
    if (reduced.matches) { mouse = null; draw(); }
    else frame = requestAnimationFrame(loop);
  }

  window.addEventListener("pointermove", function (e) {
    if (e.pointerType === "mouse" && !reduced.matches) mouse = { x: e.clientX, y: e.clientY };
  }, { passive: true });
  document.documentElement.addEventListener("pointerleave", function () { mouse = null; });
  window.addEventListener("resize", resize);
  // The still frame has no loop to follow the text on scroll.
  window.addEventListener("scroll", function () { if (reduced.matches) draw(); }, { passive: true });
  reduced.addEventListener("change", start);

  canvas.parentNode.classList.add("has-bits"); // hides the CSS dot grid
  resize();
  start();
  // Draw the digits again once the web font is in.
  if (document.fonts) document.fonts.load('12px "Fira Code"').then(resize, function () {});
})();
