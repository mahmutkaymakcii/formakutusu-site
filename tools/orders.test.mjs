import test from "node:test";
import assert from "node:assert/strict";
import { onRequestPost } from "../functions/api/siparis.js";
import { onRequestGet } from "../functions/siparis/[[path]].js";
import { CODE_PATTERN } from "../functions/_orders.js";

const origin = "https://example.test";
function store() {
  const data = new Map();
  return {
    data,
    async put(key, value, options) { data.set(key, { value, options }); },
    async get(key, type) {
      const item = data.get(key);
      if (!item) return null;
      return type === "json" ? JSON.parse(item.value) : type === "stream" ? new Response(item.value).body : item.value;
    },
  };
}
const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10, 1, 2, 3]);
const svg = new TextEncoder().encode("<svg xmlns='http://www.w3.org/2000/svg'><script>alert(1)</script></svg>");
function send(env, files, headers = { Origin: origin }) {
  const list = new TextEncoder().encode(JSON.stringify(files.map(({ label, name, size, bytes, clean }) => ({ label, name, size: size ?? bytes.length, clean }))));
  const head = new Uint8Array(4);
  new DataView(head.buffer).setUint32(0, list.length);
  return onRequestPost({ env, request: new Request(`${origin}/api/siparis`, { method: "POST", headers: { "CF-Connecting-IP": "203.0.113.5", ...headers }, body: new Blob([head, list, ...files.map(({ bytes }) => bytes)]) }) });
}
const open = (env, path, query = "") => onRequestGet({ env, params: { path }, request: new Request(`${origin}/siparis/${path.join("/")}${query}`) });

test("dosyalar tek kodla kaydedilir ve değişmeden geri alınır", async () => {
  const env = { SIPARISLER: store() };
  const response = await send(env, [{ label: "Forma önizlemesi", name: "FK-F-001-onizleme.jpg", bytes: png }, { label: "Sol göğüs <b>", name: "logo ş.svg", bytes: svg }]);
  assert.equal(response.status, 201);
  const { code } = await response.json();
  assert.match(code, CODE_PATTERN);
  for (const [key, { options }] of env.SIPARISLER.data) assert.ok(options.expirationTtl > 0, `${key} süresiz kalmamalı`);

  const html = await (await open(env, [code])).text();
  assert.match(html, /FK-F-001-onizleme\.jpg/);
  assert.doesNotMatch(html, /<b>/);
  assert.ok(html.includes(`<meta property="og:image" content="${origin}/siparis/${code}/0">`), "WhatsApp kartında forma önizlemesi çıkmalı");
  const image = await open(env, [code, "0"]);
  assert.equal(image.headers.get("Content-Type"), "image/png");
  assert.deepEqual(new Uint8Array(await image.arrayBuffer()), png);
  const vector = await open(env, [code, "1"]);
  assert.match(vector.headers.get("Content-Disposition"), /^attachment/);
  assert.match(vector.headers.get("X-Robots-Tag"), /noindex/);
});

test("temizlenmiş logolar ayrı bölümde listelenir, 10. dosya da açılır", async () => {
  const env = { SIPARISLER: store() };
  const files = [{ label: "Forma önizlemesi", name: "onizleme.png", bytes: png }, ...Array.from({ length: 8 }, (_, i) => ({ label: `Dosya ${i + 1}`, name: `asil${i + 1}.png`, bytes: png })),
    { label: "Sol göğüs logosu", name: "arma-zeminsiz.png", bytes: png, clean: true }, { label: "Forma önü reklam", name: "yazi-zeminsiz.png", bytes: svg, clean: true }];
  const { code } = await (await send(env, files)).json();
  const response = await open(env, [code]);
  const [, preview, originals, cleaned] = (await response.text()).split("<section>");
  assert.match(preview, /onizleme\.png/);
  assert.match(originals, /Orijinal dosyalar/);
  assert.match(originals, /asil8\.png/);
  assert.doesNotMatch(originals, /zeminsiz\.png/);
  assert.match(cleaned, /Temizlenmiş logolar/);
  assert.match(cleaned, /arma-zeminsiz\.png/);
  assert.match(cleaned, /data-zip="Temizlenmiş logolar"/);
  assert.match(response.headers.get("Content-Security-Policy"), /script-src 'self'/);
  const tenth = await open(env, [code, "10"]);
  assert.deepEqual(new Uint8Array(await tenth.arrayBuffer()), svg);
});

test("depolama yoksa site dosyaları elle ekletebilsin diye 503 döner", async () => {
  assert.equal((await send({}, [{ label: "a", name: "a.png", bytes: png }])).status, 503);
  const broken = { SIPARISLER: { ...store(), put: async () => { throw new Error("kota"); } } };
  assert.equal((await send(broken, [{ label: "a", name: "a.png", bytes: png }])).status, 503);
});

test("izinsiz istekler kaydedilmez", async () => {
  const env = { SIPARISLER: store() };
  const file = { label: "a", name: "a.png", bytes: png };
  assert.equal((await send(env, [file], { Origin: "https://baska.test" })).status, 403);
  assert.equal((await send(env, [{ ...file, bytes: new TextEncoder().encode("<html>") }])).status, 415);
  assert.equal((await send(env, [{ ...file, size: 5 }])).status, 400);
  assert.equal((await send(env, [{ ...file, size: 500 }])).status, 400);
  assert.equal((await send(env, [])).status, 400);
  assert.equal((await send(env, Array(13).fill(file))).status, 400);
  assert.equal(env.SIPARISLER.data.size, 0);
  for (let i = 0; i < 10; i += 1) assert.equal((await send(env, [file])).status, 201);
  assert.equal((await send(env, [file])).status, 429);
});

test("bilinmeyen kod ve dosya 404 döner", async () => {
  const env = { SIPARISLER: store() };
  for (const path of [[], ["SP-AAAAA-AAAAA"], ["../x"], ["SP-AAAAA-AAAAA", "0", "x"]]) assert.equal((await open(env, path)).status, 404);
});
