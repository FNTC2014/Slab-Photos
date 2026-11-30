import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const M = require("../src/typematch.js")();

const N = 256, C = (N - 1) / 2;

// Synthetic, non-symmetric "coin": gaussian blobs and bars at irregular places inside the circle,
// defined as a function of position so a rotated copy can be sampled exactly (no interpolation).
const blobs = [[0.55, 20, 9], [0.35, 100, 12], [0.7, 170, 7], [0.8, 250, 10], [0.2, 310, 8], [0.62, 215, 6], [0.45, 60, 5]];
const bars = [[0.5, 140, 14, 3], [0.75, 330, 20, 2.5], [0.3, 200, 10, 2]]; // radius frac, angle, length px, width px
const toXY = (rf, deg) => { const t = (deg * Math.PI) / 180, r = rf * (N / 2); return [r * Math.sin(t), -r * Math.cos(t)]; };
function pattern(x, y) { // x, y relative to the centre, pixels
  let v = 60;
  for (const [rf, deg, s] of blobs) { const [bx, by] = toXY(rf, deg); v += 150 * Math.exp(-((x - bx) ** 2 + (y - by) ** 2) / (2 * s * s)); }
  for (const [rf, deg, len, w] of bars) {
    const [bx, by] = toXY(rf, deg), t = (deg * Math.PI) / 180;
    const ax = Math.cos(t), ay = Math.sin(t); // bar runs tangentially
    const dx = x - bx, dy = y - by, along = dx * ax + dy * ay, across = -dx * ay + dy * ax;
    v += 120 * Math.exp(-(along * along) / (2 * len * len) - (across * across) / (2 * w * w));
  }
  return Math.min(255, v);
}
// Image of the pattern turned `deg` degrees clockwise (screen sense, y down): a feature at
// compass angle t in the original sits at t + deg in the result.
function render(deg) {
  const g = new Float32Array(N * N), th = (-deg * Math.PI) / 180; // sample from the angle minus deg
  const cs = Math.cos(th), sn = Math.sin(th);
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const x = i - C, y = j - C;
      // rotate (x, y) by `th` clockwise in screen coordinates
      const sx = x * cs - y * sn, sy = x * sn + y * cs;
      g[j * N + i] = pattern(sx, sy);
    }
  }
  return g;
}
const angDiff = (a, b) => Math.abs((((a - b) % 360) + 540) % 360 - 180);

const original = render(0);
const ref = M.prepare(M.describe(original, N));

test("an unturned copy matches itself with turn 0", () => {
  const r = M.compare(ref, ref);
  assert.ok(angDiff(r.turn, 0) < 0.5, `turn ${r.turn}`);
  assert.ok(r.score > 0.95);
});

// Sign convention (from compare()): turn is how many degrees clockwise the query is turned from the reference.
for (const angle of [37, -121, 160]) {
  test(`rotated by ${angle} degrees is recovered`, () => {
    const q = M.prepare(M.describe(render(angle), N));
    const r = M.compare(q, ref);
    assert.ok(angDiff(r.turn, angle) <= 1.5, `turn ${r.turn} vs ${angle}`);
    assert.ok(r.score > 0.8, `score ${r.score}`);
    assert.ok(r.margin > 0, `margin ${r.margin}`);
  });
}

test("describe on a different input size resamples to N", () => {
  const small = new Float32Array(128 * 128);
  for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) small[j * 128 + i] = pattern((i - 63.5) * 2, (j - 63.5) * 2);
  const d = M.describe(small, 128);
  assert.equal(d.length, M.NR * M.A);
  assert.ok(angDiff(M.compare(M.prepare(d), ref).turn, 0) <= 1.5);
});

test("pack/unpack and base64 round trips keep the match", () => {
  const d = M.describe(render(-121), N);
  const packed = M.pack(d);
  assert.equal(packed.length, M.NR * M.A);
  const b64 = M.toB64(packed);
  const back = M.fromB64(b64);
  assert.deepEqual(Array.from(back), Array.from(packed));
  const refD = M.describe(original, N);
  const refRound = M.prepare(M.unpack(M.fromB64(M.toB64(M.pack(refD)))));
  const q = M.prepare(M.unpack(back));
  const r = M.compare(q, refRound);
  assert.ok(angDiff(r.turn, -121) <= 1.5, `turn ${r.turn}`);
  assert.ok(r.score > 0.8, `score ${r.score}`);
});

test("toB64/fromB64 handle lengths that are not multiples of 3", () => {
  for (const n of [0, 1, 2, 3, 4, 5, 100]) {
    const b = Uint8Array.from({ length: n }, (_, i) => (i * 37 + 11) & 255);
    assert.deepEqual(Array.from(M.fromB64(M.toB64(b))), Array.from(b));
  }
  assert.equal(M.toB64(Uint8Array.from([77, 97, 110])), Buffer.from("Man").toString("base64"));
});
