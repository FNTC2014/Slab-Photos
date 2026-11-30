import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const M = require("../src/typematch.js")();
const refs = require("../src/coinrefs.js")();

test("there are reference entries", () => {
  assert.ok(Array.isArray(refs) && refs.length > 0);
});
test("every entry is well formed", () => {
  refs.forEach((e, i) => {
    const id = `entry ${i} (${e.name})`;
    assert.ok(e.s === "obv" || e.s === "rev", `${id}: s=${e.s}`);
    assert.ok(typeof e.d === "string" && e.d.length > 0, `${id}: denomination key`);
    assert.ok(Number.isInteger(e.y0) && Number.isInteger(e.y1), `${id}: years`);
    assert.ok(e.y0 <= e.y1, `${id}: y0 <= y1`);
    assert.ok(e.y0 >= 1858 && e.y1 <= 1967, `${id}: years within 1858..1967`);
    assert.ok(typeof e.name === "string" && e.name.length > 0, `${id}: name`);
    assert.equal(M.fromB64(e.b).length, M.NR * M.A, `${id}: map size`);
  });
});
