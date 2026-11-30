import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const L = require("../src/listing.js")();

test("postal formats and rejects", () => {
  assert.equal(L.postal("n3r7x3"), "N3R 7X3");
  assert.equal(L.postal(" n3r-7x3 "), "N3R 7X3");
  assert.equal(L.postal("12345"), "");
  assert.equal(L.postal(""), "");
  assert.equal(L.postal(undefined), "");
  assert.equal(L.postal("D3R7X3"), ""); // D is not a valid first letter
});

const base = { title: "T", description: "Hello\n\nWorld", categoryId: "123", price: 12.5, postalCode: "n3r7x3",
  shippingPolicy: "1", returnPolicy: "2", paymentPolicy: "3", specifics: [["Year", "1939"], ["", "x"]] };

test("addItemXml with pack includes postal code and package weight", () => {
  const x = L.addItemXml({ ...base, pack: { grams: 1250, l: 20, w: 15, h: 2 } });
  assert.match(x, /<PostalCode>N3R 7X3<\/PostalCode>/);
  assert.match(x, /<ShippingPackageDetails>/);
  assert.match(x, /<WeightMajor unit="kg">1<\/WeightMajor><WeightMinor unit="gr">250<\/WeightMinor>/);
  assert.match(x, /<PackageLength unit="cm">20<\/PackageLength>/);
  assert.match(x, /<AddFixedPriceItemRequest /);
  assert.match(x, /<StartPrice currencyID="CAD">12\.50<\/StartPrice>/);
  assert.match(x, /<Name>Year<\/Name><Value>1939<\/Value>/);
  assert.ok(!x.includes("<Name></Name>"));
});
test("addItemXml without pack omits ShippingPackageDetails", () => {
  assert.ok(!L.addItemXml(base).includes("ShippingPackageDetails"));
  assert.ok(!L.addItemXml({ ...base, pack: { grams: 0 } }).includes("ShippingPackageDetails"));
});
test("addItemXml verify uses the Verify call and escapes text", () => {
  const x = L.addItemXml({ ...base, title: "A & B <c>" }, true);
  assert.match(x, /<VerifyAddFixedPriceItemRequest /);
  assert.match(x, /<Title>A &amp; B &lt;c&gt;<\/Title>/);
});
test("addItemXml best offer prices", () => {
  const x = L.addItemXml({ ...base, bestOffer: true, autoAccept: 10, autoDecline: 5 });
  assert.match(x, /BestOfferAutoAcceptPrice currencyID="CAD">10\.00/);
  assert.match(x, /MinimumBestOfferPrice currencyID="CAD">5\.00/);
});
test("centsOf", () => {
  assert.equal(L.centsOf("$1"), 100);
  assert.equal(L.centsOf("10¢"), 10);
  assert.equal(L.centsOf("10c"), 10);
  assert.equal(L.centsOf("50 cents"), 50);
  assert.equal(L.centsOf("$2"), 200);
  assert.equal(L.centsOf(""), null);
});
test("gradeOf", () => {
  const g = L.gradeOf("PCGS MS64RD");
  assert.equal(g.prefix, "MS");
  assert.equal(g.num, "64");
  assert.equal(g.compact, "MS64RD");
  assert.equal(g.specific, "MS 64");
  assert.equal(L.gradeOf("AU-55+").compact, "AU55+");
  assert.equal(L.gradeOf("junk").prefix, "");
});
test("dateOf", () => {
  assert.deepEqual(L.dateOf("1936 Dot"), { year: "1936", suffix: "Dot" });
  assert.deepEqual(L.dateOf("none"), { year: "", suffix: "none" });
});
test("coinInfo", () => {
  assert.equal(L.coinInfo(1950, 100).metal, "Silver");
  assert.equal(L.coinInfo(1950, 100).fineness, "0.8");
  assert.equal(L.coinInfo(1990, 100).type, "Loonie");
  assert.equal(L.coinInfo(2000, 200).type, "Toonie");
  assert.equal(L.coinInfo(1936, 1).composition, "Copper");
  assert.equal(L.coinInfo(1936, null).type, "");
});
test("buildTitle", () => {
  const t = L.buildTitle({ date: "1950", denom: "$1", grade: "MS-66", service: "iccs", notes: "ISLAND LOGS" });
  assert.equal(t, "1950 $1 *Island Logs* ICCS MS66 Canada Silver Dollar Uncirculated");
  assert.ok(t.length <= 80);
  assert.equal(L.buildTitle({}), "");
  const long = L.buildTitle({ date: "1950", denom: "$1", grade: "MS-66", service: "ICCS", notes: "x" }, "word ".repeat(40));
  assert.ok(long.length <= 80);
});
test("specificsOf and tidyVariety", () => {
  const s = Object.fromEntries(L.specificsOf({ date: "1950", denom: "$1", grade: "MS-66", service: "iccs", notes: "" }));
  assert.equal(s["Circulated/Uncirculated"], "Uncirculated");
  assert.equal(s.Denomination, "$1");
  assert.equal(s.Year, "1950");
  assert.equal(s.Grade, "MS 66");
  assert.equal(s.Certification, "ICCS");
  assert.equal(s["Country of Origin"], "Canada");
  assert.equal(L.tidyVariety("*ISLAND LOGS*"), "Island Logs");
  assert.equal(L.tidyVariety("Small beads"), "Small beads");
});
test("buildDescription and descriptionHtml", () => {
  const d = L.buildDescription({ date: "1950", denom: "$1", grade: "MS-66", service: "ICCS", cert: "XBP 562", notes: "" }, "");
  assert.match(d, /^1950 Canada Silver Dollar ICCS Graded MS66/);
  assert.match(d, /ICCS certificate number XBP 562\./);
  assert.equal(L.buildDescription({}), "");
  assert.equal(L.descriptionHtml("a & b\nc\n\nd"), "<p>a &amp; b<br>c</p>\n<p>d</p>");
});
test("tradingResult reads a reply", () => {
  const doc = { getElementsByTagName: (n) => ({ Ack: [{ textContent: "Success" }], ItemID: [{ textContent: "99" }] }[n] || []) };
  const r = L.tradingResult(doc);
  assert.equal(r.ok, true);
  assert.equal(r.itemId, "99");
  assert.deepEqual(r.errors, []);
});
test("categoryFor and storeCategoryFor", () => {
  assert.equal(L.categoryFor(100, [{ name: "Dollars", id: "7" }]), "7");
  assert.equal(L.categoryFor(100, []), "");
  assert.equal(L.storeCategoryFor("iccs", [{ name: "Canada", id: "1" }, { name: "ICCS Graded", id: "2" }]), "2");
});

test("parseMoney reads thousands commas and decimal commas", () => {
  assert.equal(L.parseMoney("1,250"), 1250);
  assert.equal(L.parseMoney("1,250.00"), 1250);
  assert.equal(L.parseMoney("12,5"), 12.5);
  assert.equal(L.parseMoney("$40"), 40);
  assert.equal(L.parseMoney("1,250,000"), 1250000);
  assert.ok(Number.isNaN(L.parseMoney("")));
});
