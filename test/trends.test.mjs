import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const T = require("../src/trends.js")();

// Made-up fixture; the numbers are not real prices.
const fixture = {
  kind: "slabplates-trends",
  issue: "Test issue",
  sections: [
    { d: "0100c", s: "George VI", c: ["MS-63", "MS-64", "MS-65"], r: [
      ["1939", ["80", "100", "300"]],
      ["1939 2 or 3XHP", ["95", "160", "600"]],
      ["1966 Lg Beads", ["10", "20", "30"]],
      ["1966 Small Beads", ["11", "21", "31"]],
    ] },
    { d: "0050c", s: "George VI 50c", c: ["MS-63", "MS-64", "MS-65"], r: [["1939", ["1", "2", "3"]]] },
    { d: "0001c", s: "Cents", c: ["MS-64 R", "MS-64 RB", "MS-64 BR"], r: [
      ["1936", ["50", "40", "30"]],
      ["1871H", ["500", "400", "300"]],
    ] },
  ],
};

test("plain date uses only the plain row", () => {
  const r = T.lookup(fixture, { denom: "0100c", year: "1939", grade: "MS-64" });
  assert.equal(r.value, "100");
  assert.equal(r.text, "$100");
  assert.equal(r.row, "1939");
});
test("variety row is chosen when named", () => {
  const r = T.lookup(fixture, { denom: "0100c", year: "1939", grade: "MS-64", variety: "2 or 3XHP" });
  assert.equal(r.value, "160");
});
test("dollar lookup never returns the 50-cent value", () => {
  for (const g of ["MS-63", "MS-64", "MS-65"]) {
    const r = T.lookup(fixture, { denom: "0100c", year: "1939", grade: g });
    assert.ok(!["1", "2", "3"].includes(r.value));
  }
  assert.equal(T.lookup(fixture, { denom: "0050c", year: "1939", grade: "MS-64" }).value, "2");
});
test("Large Beads matches Lg Beads", () => {
  assert.equal(T.lookup(fixture, { denom: "0100c", year: "1966", grade: "MS-65", variety: "Large Beads" }).value, "30");
  assert.equal(T.lookup(fixture, { denom: "0100c", year: "1966", grade: "MS-65", variety: "Small Beads" }).value, "31");
});
test("year listed only by variety with none given gives a reason, no value", () => {
  const r = T.lookup(fixture, { denom: "0100c", year: "1966", grade: "MS-65" });
  assert.equal(r.value, undefined);
  assert.match(r.reason, /by variety only/);
});
test("unknown variety gives a reason", () => {
  const r = T.lookup(fixture, { denom: "0100c", year: "1966", grade: "MS-65", variety: "Pointed Tail" });
  assert.equal(r.value, undefined);
  assert.match(r.reason, /no row for/);
});
test("missing grade column gives a reason", () => {
  const r = T.lookup(fixture, { denom: "0100c", year: "1939", grade: "MS-66" });
  assert.equal(r.value, undefined);
  assert.match(r.reason, /no MS-66 column/);
});
test("missing grade, date or denomination give reasons", () => {
  assert.match(T.lookup(fixture, { denom: "0100c", year: "1939" }).reason, /grade/);
  assert.match(T.lookup(fixture, { year: "1939", grade: "MS-64" }).reason, /date and denomination/);
  assert.match(T.lookup(fixture, { denom: "0100c", year: "1900", grade: "MS-64" }).reason, /No 1900/);
  assert.match(T.lookup(null, { denom: "0100c", year: "1939", grade: "MS-64" }).reason, /No Trends file/);
});
test("colour columns require the matching colour", () => {
  const c = (grade) => T.lookup(fixture, { denom: "0001c", year: "1936", grade });
  assert.equal(c("MS-64 RD").value, "50");
  assert.equal(c("MS-64 RED").value, "50");
  assert.equal(c("MS-64 RB").value, "40");
  assert.equal(c("MS-64 BR").value, "30");
  assert.equal(c("MS-64 BN").value, "30");
  const none = c("MS-64");
  assert.equal(none.value, undefined);
  assert.match(none.reason, /no colour/);
  // a colour the section doesn't list is never priced from another colour's column
  const data = { kind: "slabplates-trends", sections: [{ d: "0001c", s: "x", c: ["MS-64 R", "MS-64 RB"], r: [["1936", ["50", "40"]]] }] };
  assert.equal(T.lookup(data, { denom: "0001c", year: "1936", grade: "MS-64 BN" }).value, undefined);
});
test("plain column is used when the section has no colour columns", () => {
  assert.equal(T.lookup(fixture, { denom: "0100c", year: "1939", grade: "MS-64 RD" }).value, "100");
});
test("a plus grade is not priced from the plain column", () => {
  const r = T.lookup(fixture, { denom: "0100c", year: "1939", grade: "MS-65+" });
  assert.equal(r.value, undefined);
  assert.match(r.reason, /no MS-65\+ column/);
  const data = { kind: "slabplates-trends", sections: [{ d: "0100c", s: "x", c: ["MS-65", "MS-65+"], r: [["1939", ["300", "350"]]] }] };
  assert.equal(T.lookup(data, { denom: "0100c", year: "1939", grade: "MS-65+" }).value, "350");
  assert.equal(T.lookup(data, { denom: "0100c", year: "1939", grade: "MS-65" }).value, "300");
});
test("a comment that isn't a variety uses the plain row only when the date has no variety rows", () => {
  const r = T.lookup(fixture, { denom: "0050c", year: "1939", grade: "MS-64", variety: "Toned" });
  assert.equal(r.value, "2");
  assert.match(r.row, /comment "Toned" isn't a Trends variety/);
  const v = T.lookup(fixture, { denom: "0100c", year: "1939", grade: "MS-64", variety: "Toned" });
  assert.equal(v.value, undefined);
  assert.match(v.reason, /no row for/);
  const only = T.lookup(fixture, { denom: "0100c", year: "1966", grade: "MS-65", variety: "Toned" });
  assert.equal(only.value, undefined);
});
test("colour columns, one grade per colour column set", () => {
  const data = { kind: "slabplates-trends", sections: [{ d: "0001c", s: "x", c: ["MS-64 RB"], r: [["1936", ["40"]]] }] };
  assert.equal(T.lookup(data, { denom: "0001c", year: "1936", grade: "MS-64 RB" }).value, "40");
  assert.equal(T.lookup(data, { denom: "0001c", year: "1936", grade: "MS-64 RD" }).value, undefined);
});
test("mint-mark row needs the mint mark", () => {
  assert.equal(T.lookup(fixture, { denom: "0001c", year: "1871", mint: "H", grade: "MS-64 RD" }).value, "500");
  assert.match(T.lookup(fixture, { denom: "0001c", year: "1871", grade: "MS-64 RD" }).reason, /No 1871/);
});
test("valid() accepts the fixture and rejects junk", () => {
  assert.equal(T.valid(fixture), true);
  for (const bad of [null, undefined, {}, { kind: "other", sections: [] }, { kind: "slabplates-trends" },
    { kind: "slabplates-trends", sections: [{ d: "x", c: [] }] },
    { kind: "slabplates-trends", sections: [{ d: "x", c: [5], r: [] }] },
    { kind: "slabplates-trends", sections: [{ d: "x", c: ["MS-64"], r: [["1939"]] }] },
    { kind: "slabplates-trends", sections: [{ d: "x", c: ["MS-64"], r: [[1939, ["1"]]] }] }, "text", 5]) assert.equal(T.valid(bad), false);
});
