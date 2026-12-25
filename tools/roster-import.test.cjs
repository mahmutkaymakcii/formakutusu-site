const test = require("node:test"), assert = require("node:assert/strict");
const { parsePlayers, repeatedNumbers } = require("../assets/js/forma-tasarim.js");
const one = (line) => { const [{ name, number, size, keeper }] = parsePlayers(line); return [number, name, size, keeper]; };

test("satır sırası önemsiz, Türkçe harf ve baştaki sıfır korunur", () => {
  for (const line of ["07 İpek m", "ipek; 07; m", "m\tipek\t07", "İpek - 07 - M"]) assert.deepEqual(one(line), ["07", "İPEK", "M", false], line);
  assert.deepEqual(one("Ali Can Öz 9 xxl"), ["9", "ALİ CAN ÖZ", "2XL", false]);
  assert.deepEqual(one("1 Emre XL kaleci"), ["1", "EMRE", "XL", true]);
  assert.deepEqual(one("1 Ece S libero"), ["1", "ECE", "S", true]);
});

test("çocuk bedenleri numarayla karışmaz", () => {
  assert.deepEqual(one("Ali 7 128"), ["7", "ALİ", "128", false]);
  assert.deepEqual(one("128 Ali 7"), ["7", "ALİ", "128", false]);
  assert.deepEqual(one("Ali 128"), ["", "ALİ", "128", false]);
  assert.deepEqual(one("116 Ali L"), ["116", "ALİ", "L", false]);
  const [both] = parsePlayers("Ali 116 128");
  assert.equal(both.unclear, true); assert.equal(both.number, "116"); assert.equal(both.size, "128");
});

test("eksik bilgi satırı düşürmez", () => {
  assert.deepEqual(one("Mehmet"), ["", "MEHMET", "", false]);
  assert.deepEqual(one("10"), ["10", "", "", false]);
  assert.equal(parsePlayers("10 Mehmet L şortsuz")[0].noShorts, true);
});

test("boş satır atlanır, sınır uygulanır, tekrar eden numara bulunur", () => {
  assert.equal(parsePlayers("\n 7 Ali M \n\n").length, 1);
  assert.equal(parsePlayers(Array(61).fill("Ali 1 M").join("\n")).length, 60);
  assert.deepEqual(repeatedNumbers(parsePlayers("Ali 07 M\nDeniz 7 L\nCan 9 S")), [7]);
});
