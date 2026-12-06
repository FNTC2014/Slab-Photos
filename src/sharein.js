// Link with the Nummaria app: reading what it shares in, and building the link back.
// Pure functions only, so they can be checked without a phone.
function shareinModule() {
  "use strict";

  const SLOT = { obverse: "obv", reverse: "rev", cert: "cert", certificate: "cert" };
  const clean = (s) => String(s == null ? "" : s).replace(/\s+/g, " ").trim();

  // The text that came with the photos: Nummaria's JSON, or null for anything else.
  function parseShare(text) {
    if (typeof text !== "string" || !text.trim()) return null;
    let j;
    try { j = JSON.parse(text); } catch (e) { return null; }
    if (!j || typeof j !== "object" || j.source !== "nummaria") return null;
    const price = typeof j.price === "number" && Number.isFinite(j.price) && j.price > 0 ? j.price : null;
    return {
      coinId: clean(j.coinId), stockNo: clean(j.stockNo), name: clean(j.name),
      grade: clean(j.grade), grader: clean(j.grader), cert: clean(j.cert), variety: clean(j.variety),
      price,
      roles: Array.isArray(j.photos) ? j.photos.map((p) => clean(p && p.role).toLowerCase()) : [],
    };
  }

  // Which slot ("obv" | "rev" | "cert") each of n photos goes in; null where the role is unknown
  // or the slot is already taken by an earlier photo.
  function slotsFor(info, n) {
    const used = new Set(), out = [];
    for (let i = 0; i < n; i++) {
      const k = info && SLOT[info.roles[i]] || null;
      if (k && !used.has(k)) { used.add(k); out.push(k); } else out.push(null);
    }
    return out;
  }

  const dollars = (n) => (Number.isFinite(n) ? n : 0).toFixed(2).replace(/\.00$/, "");

  // nummaria://listed?coin=…&stock=…&item=…&price=…&title=…
  function returnUrl(o) {
    const q = (v) => encodeURIComponent(String(v == null ? "" : v));
    return "nummaria://listed?coin=" + q(o.coinId) + "&stock=" + q(o.stockNo) + "&item=" + q(o.itemId) +
      "&price=" + q(dollars(Number(o.price))) + "&title=" + q(o.title);
  }

  const bannerText = (c) => "From Nummaria: " + [c.name, c.stockNo].filter(Boolean).join(" · ");

  return { parseShare, slotsFor, returnUrl, bannerText, dollars };
}

if (typeof module !== "undefined") module.exports = shareinModule;
