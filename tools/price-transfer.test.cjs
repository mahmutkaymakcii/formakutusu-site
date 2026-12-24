const test = require("node:test"), assert = require("node:assert/strict");
const { parsePriceSelection, createPriceDesignUrl } = require("../assets/js/site.js");
const parse = (url) => parsePriceSelection(new URL(url, "https://example.test").searchParams);

test("hesaplayıcı seçimi tasarım aracına aynen aktarılır", () => {
  for (const order of [
    { sport: "futbol", single: 3, kit: 4, full: 0, shorts: 2, socks: 1, keepers: 1 },
    { sport: "basketbol", single: 7, kit: 0, full: 0, shorts: 0, socks: 0, keepers: 0 },
    { sport: "voleybol", single: 5, kit: 0, full: 0, shorts: 0, socks: 14, keepers: 0 },
  ]) assert.deepEqual(parse(createPriceDesignUrl(order)), order);
});

test("kurala uymayan seçim aktarılmaz", () => {
  for (const order of [
    { sport: "futbol", kit: 4 }, { sport: "basketbol", single: 5 }, { sport: "futbol", kit: 61 }, { sport: "futbol", kit: 5.5 },
    { sport: "futbol", shorts: 7 }, { sport: "futbol", socks: 5 }, { sport: "voleybol", single: 10, keepers: 1 }, { sport: "futbol", kit: 10, keepers: 11 }, { sport: "bad", kit: 10 },
  ]) assert.equal(createPriceDesignUrl(order), null);
  assert.equal(parsePriceSelection(new URLSearchParams("sport=futbol&takim=5")), null);
  assert.equal(parsePriceSelection(new URLSearchParams("from=price&sport=futbol&takim=-5")), null);
});
