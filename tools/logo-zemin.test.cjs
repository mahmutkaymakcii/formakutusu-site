const test = require("node:test");
const assert = require("node:assert/strict");
const { analyse, render } = require("../assets/js/logo-zemin.js");

// 60×60 test görseli: paint(x, y) → [r, g, b, a?]
const SIZE = 60;
function picture(paint) {
  const d = new Uint8ClampedArray(SIZE * SIZE * 4);
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const [r, g, b, a = 255] = paint(x, y), p = (y * SIZE + x) * 4;
    d.set([r, g, b, a], p);
  }
  return analyse(d, SIZE, SIZE);
}
const pixel = (out, x, y) => [...out.slice((y * SIZE + x) * 4, (y * SIZE + x) * 4 + 4)];
const radius = (x, y) => Math.hypot(x - 30, y - 30);
const noise = (x, y) => (x * 7 + y * 13) % 9 - 4;
// Lacivert zemin, beyaz çerçeve, içi lacivert, ortası turuncu
const crest = (x, y) => { const r = radius(x, y), n = noise(x, y); return r > 22 ? [15 + n, 26 + n, 44 + n] : r > 18 ? [255, 255, 255] : r > 8 ? [15, 26, 44] : [240, 110, 20]; };
// Siyah zeminde beyaz halka (harf içi boşluğu gibi)
const ring = (x, y) => { const r = radius(x, y); return r < 20 && r > 10 ? [255, 255, 255] : [0, 0, 0]; };

test("düz zemin kalkar, logonun içindeki aynı renk kalır", () => {
  const a = picture(crest), out = render(a);
  assert.equal(a.kind, "flat");
  assert.equal(a.mono, null);
  assert.equal(pixel(out, 2, 2)[3], 0);
  assert.deepEqual(pixel(out, 30, 17), [15, 26, 44, 255]);
  assert.deepEqual(pixel(out, 30, 30), [240, 110, 20, 255]);
  assert.equal(pixel(render(a, { holes: true }), 30, 17)[3], 0);
});

test("Orijinal seçilince görsel hiç değişmez", () => {
  const a = picture(crest);
  assert.deepEqual(render(a, { bg: false }), a.d);
});

test("tek renk logoda harf içi de boşalır ve renk değişir", () => {
  const a = picture(ring), out = render(a), red = render(a, { color: [200, 16, 46] });
  assert.deepEqual(a.mono, [255, 255, 255]);
  assert.equal(pixel(out, 30, 30)[3], 0);
  assert.deepEqual(pixel(out, 30, 15), [255, 255, 255, 255]);
  assert.deepEqual(pixel(red, 30, 15), [200, 16, 46, 255]);
  assert.equal(pixel(red, 1, 1)[3], 0);
});

test("fotoğraf gibi karışık zemine dokunulmaz", () => {
  const a = picture((x, y) => [x * 4, y * 4, (x * y) % 255]);
  assert.equal(a.kind, "busy");
  assert.deepEqual(render(a), a.d);
});

test("zaten saydam logo olduğu gibi kalır", () => {
  const a = picture((x, y) => (radius(x, y) < 20 ? [x * 4, 40, 200, 255] : [0, 0, 0, 0]));
  assert.equal(a.kind, "clear");
  assert.equal(a.mono, null);
  assert.deepEqual(render(a), a.d);
});

test("tamamen boş görselde logo aranmaz", () => {
  assert.equal(picture(() => [255, 255, 255]).kind, "busy");
});
