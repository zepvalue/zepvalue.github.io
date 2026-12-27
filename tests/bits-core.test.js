// Tests for the pure helpers behind the home page's bit-field background.
// Run: node --test tests/bits-core.test.js   (or: make test)
const test = require("node:test");
const assert = require("node:assert/strict");
const { bitAt, isGreen, alphaAt, nearness, quietness } = require("../assets/js/bits-core.js");

const cells = [];
for (let c = 0; c < 60; c++) for (let r = 0; r < 40; r++) cells.push([c, r]);
const share = (list, f) => list.filter(f).length / list.length;

test("bitAt: always 0 or 1, in a roughly even mix", () => {
  assert.ok(cells.every(([c, r]) => [0, 1].includes(bitAt(c, r, 8))));
  const ones = share(cells, ([c, r]) => bitAt(c, r, 8) === 1);
  assert.ok(ones > 0.4 && ones < 0.6, `share of ones: ${ones}`);
});

test("bitAt: the same cell and time give the same bit", () => {
  assert.equal(bitAt(3, 4, 8), bitAt(3, 4, 8));
});

test("bitAt: bits flip slowly, a few at a time", () => {
  const flipped = (dt) => share(cells, ([c, r]) => bitAt(c, r, 8) !== bitAt(c, r, 8 + dt));
  assert.ok(flipped(1 / 30) < 0.03, "one frame changes almost nothing");
  assert.ok(flipped(10) > 0.3, "ten seconds change a lot");
});

test("isGreen: only a small part of the cells", () => {
  const green = share(cells, ([c, r]) => isGreen(c, r));
  assert.ok(green > 0.08 && green < 0.2, `share of green: ${green}`);
});

test("alphaAt: visible but faint, and green glows more than white", () => {
  let maxWhite = 0;
  let maxGreen = 0;
  for (let t = 0; t < 60; t += 0.5) {
    for (const [c, r] of cells) {
      const a = alphaAt(c, r, t);
      assert.ok(a > 0 && a <= 0.6);
      if (isGreen(c, r)) maxGreen = Math.max(maxGreen, a);
      else maxWhite = Math.max(maxWhite, a);
    }
  }
  assert.ok(maxWhite < 0.2);
  assert.ok(maxGreen > maxWhite);
});

test("nearness: 1 at the pointer, 0 from the radius outwards", () => {
  assert.equal(nearness(0, 0, 140), 1);
  assert.equal(nearness(70, 0, 140), 0.5);
  assert.equal(nearness(140, 0, 140), 0);
  assert.equal(nearness(500, 500, 140), 0);
});

test("quietness: dims inside every text area, with a soft edge", () => {
  const area = [
    { left: 100, top: 100, right: 300, bottom: 300 },
    { left: 500, top: 100, right: 700, bottom: 300 }
  ];
  assert.equal(quietness(600, 200, area, 40), 0.3);
  assert.equal(quietness(400, 200, area, 40), 1);
  assert.equal(quietness(400, 200, [], 40), 1);
  assert.equal(quietness(200, 200, area, 40), 0.3);
  assert.equal(quietness(100, 200, area, 40), 0.3);
  assert.ok(Math.abs(quietness(80, 200, area, 40) - 0.65) < 1e-9);
  assert.equal(quietness(60, 200, area, 40), 1);
  assert.equal(quietness(900, 900, area, 40), 1);
});
