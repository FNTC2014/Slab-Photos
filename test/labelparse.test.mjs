import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const P = require("../src/labelparse.js")();

test("ICCS label", () => {
  const r = P.parse(["INTERNATIONAL COIN CERTIFICATION SERVICE", "CAN 1939 $1 MS64", "— COMMENTS —", "— CERTIFICATION NO. —", "XBP 562"]);
  assert.equal(r.service, "ICCS");
  assert.equal(r.date, "1939");
  assert.equal(r.denomination, "$1");
  assert.equal(r.grade, "MS-64");
  assert.equal(r.cert, "XBP 562");
  assert.equal(r.variety, "");
});
test("ICCS label with comments and OCR slips", () => {
  const r = P.parse(["CAN I936 Dot 1c MS-64 RD", "— COMMENTS —", "DOT ON REVERSE", "— CERTIFICATION NO. —", "XCU 758"]);
  assert.equal(r.service, "ICCS");
  assert.equal(r.date, "1936 Dot");
  assert.equal(r.denomination, "1¢");
  assert.equal(r.grade, "MS-64 RD");
  assert.equal(r.variety, "DOT ON REVERSE");
  assert.equal(r.cert, "XCU 758");
});
test("ICCS cert on the same line as the heading", () => {
  const r = P.parse(["CAN 1950 $1 MS66", "— COMMENTS —", "— CERTIFICATION NO. XCU 758"]);
  assert.equal(r.cert, "XCU 758");
});
test("certOf", () => {
  assert.equal(P.certOf("xbp 562"), "XBP 562");
  assert.equal(P.certOf("hello world"), "");
});
test("detectService", () => {
  assert.equal(P.detectService(["PCGS", "MS64RD"]), "PCGS");
  assert.equal(P.detectService(["NGC", "x"]), "NGC");
  assert.equal(P.detectService(["nothing"]), "");
});
test("PCGS label", () => {
  const r = P.parse(["1906 1C", "PCGS MS64RD", "Canada Belzberg", "30141.64/90035307"]);
  assert.equal(r.service, "PCGS");
  assert.equal(r.date, "1906");
  assert.equal(r.denomination, "1¢");
  assert.equal(r.grade, "MS-64 RD"); // the parser spaces the colour out
  assert.equal(r.cert, "90035307");
  assert.match(r.variety, /Belzberg/);
});
