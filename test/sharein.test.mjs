import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const S = require("../src/sharein.js")();

const json = JSON.stringify({ source: "nummaria", v: 1, coinId: "c1", stockNo: "FN-26L-0001-2", name: "1950 SWL $1", grade: "MS-62",
  grader: "ICCS", cert: "XYK 995", variety: "Short Water Line", price: 195.0, photos: [{ role: "obverse" }, { role: "reverse" }, { role: "cert" }] });

test("parseShare reads Nummaria JSON", () => {
  const i = S.parseShare(json);
  assert.equal(i.coinId, "c1");
  assert.equal(i.stockNo, "FN-26L-0001-2");
  assert.equal(i.price, 195);
  assert.deepEqual(i.roles, ["obverse", "reverse", "cert"]);
});

test("parseShare ignores other text", () => {
  assert.equal(S.parseShare("hello"), null);
  assert.equal(S.parseShare(""), null);
  assert.equal(S.parseShare(undefined), null);
  assert.equal(S.parseShare('{"source":"other"}'), null);
  assert.equal(S.parseShare("[1]"), null);
});

test("null or bad price becomes null", () => {
  assert.equal(S.parseShare(JSON.stringify({ source: "nummaria", price: null })).price, null);
  assert.equal(S.parseShare(JSON.stringify({ source: "nummaria", price: "x" })).price, null);
});

test("slotsFor maps roles in order", () => {
  assert.deepEqual(S.slotsFor(S.parseShare(json), 3), ["obv", "rev", "cert"]);
  assert.deepEqual(S.slotsFor(S.parseShare(json), 2), ["obv", "rev"]);
  const odd = S.parseShare(JSON.stringify({ source: "nummaria", photos: [{ role: "reverse" }, { role: "reverse" }, { role: "weird" }] }));
  assert.deepEqual(S.slotsFor(odd, 4), ["rev", null, null, null]);
  assert.deepEqual(S.slotsFor(null, 2), [null, null]);
});

test("returnUrl encodes and formats price", () => {
  const u = S.returnUrl({ coinId: "c 1", stockNo: "FN-26L-0001-2", itemId: "123456", price: 195, title: "1950 $1 ICCS MS-62 & more" });
  assert.equal(u, "nummaria://listed?coin=c%201&stock=FN-26L-0001-2&item=123456&price=195&title=1950%20%241%20ICCS%20MS-62%20%26%20more");
  assert.match(S.returnUrl({ price: 12.5 }), /price=12\.50/);
});

test("bannerText", () => {
  assert.equal(S.bannerText({ name: "1950 SWL $1", stockNo: "FN-1" }), "From Nummaria: 1950 SWL $1 · FN-1");
});
