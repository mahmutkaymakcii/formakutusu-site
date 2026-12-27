const test = require("node:test");
const assert = require("node:assert/strict");
const { TEMPLATES, SYMBOLS, svg, initials, valid } = require("../assets/js/logo-olustur.js");

const base = { template: "kalkan", symbol: "futbol", name: "Yıldızspor", year: "1987", letters: "", main: "#14254f", second: "#d4af37" };

test("her şablon ve sembol yalnızca dolgulu yollarla çizilir", () => {
  for (const template of Object.keys(TEMPLATES)) for (const symbol of Object.keys(SYMBOLS)) for (const [name, year] of [["Yıldızspor", "1987"], ["75. Yıl Cumhuriyet Ortaokulu Spor", ""], ["A", "5"]]) {
    const out = svg({ ...base, template, symbol, name, year });
    assert.doesNotMatch(out, /NaN|undefined|Infinity|<text|stroke|url\(/, `${template} ${symbol} ${name}`);
    assert.ok(out.length < 60000);
  }
});

test("yıl boşsa ve doluysa çizim değişir, her şablonda görünür", () => {
  for (const template of Object.keys(TEMPLATES)) for (const symbol of ["harf", "kitap"]) assert.notEqual(svg({ ...base, template, symbol }), svg({ ...base, template, symbol, year: "" }), template);
});

test("baş harfler Türkçe büyür, sayılar atlanır", () => {
  assert.equal(initials("atatürk anadolu lisesi"), "AAL");
  assert.equal(initials("75. Yıl Cumhuriyet Ortaokulu"), "YCO");
  assert.equal(initials("ıhlamur ilkokulu"), "Iİ");
});

test("ikinci renk ana renge çok yakınsa çizgiler kaybolmaz", () => {
  assert.match(svg({ ...base, main: "#111111", second: "#141414" }), /#ffffff/);
  assert.doesNotMatch(svg({ ...base, main: "#111111", second: "#141414" }), /#141414/);
});

test("bozuk kayıt ve tanınmayan karakter çizime girmez", () => {
  assert.equal(valid(base), true);
  for (const bad of [null, {}, { ...base, template: "toString" }, { ...base, main: '"><script>' }, { ...base, name: "★" }]) assert.equal(valid(bad), false);
  assert.doesNotMatch(svg({ ...base, name: 'A<b>"é' }), /<b>/);
});
