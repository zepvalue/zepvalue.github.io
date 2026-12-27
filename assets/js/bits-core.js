// Pure helpers for the home page's bit-field background. No DOM access, so
// Node can test them (tests/bits-core.test.js). In the browser: window.BitsCore.
// c, r = column and row of a cell; t = time in seconds. Every value comes from
// c, r and t only, so there is no per-cell state to store.
(function (root) {
  // Repeatable pseudo-random number in [0, 1) for a pair of numbers.
  function hash(a, b) {
    var s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return s - Math.floor(s);
  }

  // The digit a cell shows. Each cell picks again every 1.5–7 seconds, at its
  // own rate, so the field never flips all at once.
  function bitAt(c, r, t) {
    var seed = hash(c, r);
    var step = Math.floor(t * (0.15 + seed * 0.5) + seed * 9);
    return hash(c + step * 3, r + 7) > 0.5 ? 1 : 0;
  }

  // About one cell in seven is green; the rest are white.
  function isGreen(c, r) { return hash(c + 3, r + 5) > 0.86; }

  // Opacity: a faint base plus a short, occasional pulse.
  function alphaAt(c, r, t) {
    var seed = hash(c, r);
    var pulse = Math.pow(Math.max(0, Math.sin(t * (0.3 + seed * 0.5) + seed * 40)), 12);
    return isGreen(c, r) ? 0.1 + pulse * 0.5 : 0.07 + pulse * 0.12;
  }

  // 1 at the pointer, falling to 0 at `radius` pixels away.
  function nearness(dx, dy, radius) {
    return Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) / radius);
  }

  // Opacity factor that keeps text readable: 0.3 inside any of `areas`
  // ({ left, top, right, bottom }), rising to 1 at `fade` pixels outside.
  function quietness(x, y, areas, fade) {
    var away = 1; // 0 inside an area, 1 at `fade` pixels or more from all of them
    for (var i = 0; i < areas.length; i++) {
      var a = areas[i];
      var dx = Math.max(a.left - x, 0, x - a.right);
      var dy = Math.max(a.top - y, 0, y - a.bottom);
      away = Math.min(away, Math.sqrt(dx * dx + dy * dy) / fade);
    }
    return 0.3 + 0.7 * away;
  }

  var api = {
    bitAt: bitAt, isGreen: isGreen, alphaAt: alphaAt,
    nearness: nearness, quietness: quietness
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.BitsCore = api;
})(this);
