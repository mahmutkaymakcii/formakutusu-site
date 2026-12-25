import test from "node:test";
import assert from "node:assert/strict";
import { onRequestPost } from "../functions/api/siparis.js";
import { onRequestGet, onRequestPost as login } from "../functions/siparis/[[path]].js";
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
  const list = new TextEncoder().encode(JSON.stringify(files.map(({ label, name, size, bytes, group }) => ({ label, name, size: size ?? bytes.length, group }))));
  const head = new Uint8Array(4);
  new DataView(head.buffer).setUint32(0, list.length);
  return onRequestPost({ env, request: new Request(`${origin}/api/siparis`, { method: "POST", headers: { "CF-Connecting-IP": "203.0.113.5", ...headers }, body: new Blob([head, list, ...files.map(({ bytes }) => bytes)]) }) });
}
const open = (env, path, query = "", Cookie = "") => onRequestGet({ env, params: { path }, request: new Request(`${origin}/siparis/${path.join("/")}${query}`, { headers: { Cookie } }) });
const SIPARIS_SIFRE = "yalnizca-test-icin";
const post = (env, code, fields, ip = "203.0.113.5") => login({ env, params: { path: [code] }, request: new Request(`${origin}/siparis/${code}`, { method: "POST", headers: { "CF-Connecting-IP": ip }, body: new URLSearchParams(fields) }) });
const session = async (env, code) => (await post(env, code, { sifre: env.SIPARIS_SIFRE })).headers.get("Set-Cookie").split(";")[0];

const sample = [
  { label: "Forma önizlemesi", name: "FK-F-001-onizleme.jpg", bytes: png, group: "acik" },
  { label: "Sol göğüs <b>", name: "logo ş.svg", bytes: svg },
  ...Array.from({ length: 8 }, (_, i) => ({ label: `Dosya ${i + 1}`, name: `asil${i + 1}.png`, bytes: png })),
  { label: "Sol göğüs logosu", name: "arma-zeminsiz.png", bytes: png, group: "temiz" },
  { label: "Forma görseli", name: "FK-F-001-forma.jpg", bytes: png, group: "gorsel" },
];

test("girişsiz yalnızca filigranlı önizleme görülür", async () => {
  const env = { SIPARISLER: store(), SIPARIS_SIFRE };
  const response = await send(env, sample);
  assert.equal(response.status, 201);
  const { code } = await response.json();
  assert.match(code, CODE_PATTERN);
  for (const [key, { options }] of env.SIPARISLER.data) assert.ok(options.expirationTtl > 0, `${key} süresiz kalmamalı`);

  const html = await (await open(env, [code])).text();
  assert.ok(html.includes(`<meta property="og:image" content="${origin}/siparis/${code}/0">`), "WhatsApp kartında forma önizlemesi çıkmalı");
  assert.doesNotMatch(html, /indir|asil1|logo ş|zeminsiz|FK-F-001-forma/);
  assert.equal((await open(env, [code, "0"])).status, 200);
  assert.equal((await open(env, [code, "0"], "?indir=1")).status, 403);
  for (let i = 1; i < sample.length; i += 1) {
    const closed = await open(env, [code, String(i)]);
    assert.equal(closed.status, 403, sample[i].name);
    assert.match(closed.headers.get("Content-Type"), /text\/html/);
  }
  for (const forged of ["fk_siparis=9999999999999." + "0".repeat(64), "fk_siparis=1", "fk_siparis="]) assert.equal((await open(env, [code, "1"], "", forged)).status, 403);
});

test("şifreyle girince bütün dosyalar değişmeden açılır", async () => {
  const env = { SIPARISLER: store(), SIPARIS_SIFRE };
  const { code } = await (await send(env, sample)).json();
  const entered = await post(env, code, { sifre: SIPARIS_SIFRE });
  assert.equal(entered.status, 303);
  assert.match(entered.headers.get("Set-Cookie"), /HttpOnly; Secure; SameSite=Lax/);
  assert.ok(!entered.headers.get("Set-Cookie").includes(SIPARIS_SIFRE));
  const cookie = entered.headers.get("Set-Cookie").split(";")[0];

  const html = await (await open(env, [code], "", cookie)).text();
  assert.equal(html.match(/data-zip=/g).length, 1);
  for (const path of ["Temizlenmiş logolar/11 Sol göğüs logosu - arma-zeminsiz.png", "Orijinal dosyalar/3 Dosya 1 - asil1.png", "Forma görseli/12 Forma görseli - FK-F-001-forma.jpg"]) assert.ok(html.includes(`data-file="${path}"`), path);
  assert.doesNotMatch(html, /<b>/);
  const logo = await open(env, [code, "10"], "", cookie);
  assert.equal(logo.headers.get("Content-Type"), "image/png");
  assert.deepEqual(new Uint8Array(await logo.arrayBuffer()), png);
  const vector = await open(env, [code, "1"], "", cookie);
  assert.match(vector.headers.get("Content-Disposition"), /^attachment/);
  assert.match(vector.headers.get("X-Robots-Tag"), /noindex/);
  // Şifre değişince eski girişler kapanır
  assert.equal((await open({ ...env, SIPARIS_SIFRE: "baska-bir-sifre" }, [code, "1"], "", cookie)).status, 403);
  assert.match((await post(env, code, { cikis: "1" })).headers.get("Set-Cookie"), /Max-Age=0/);
});

test("yanlış şifre girmez, denemeler sınırlanır, şifre ayarlı değilse kapalı kalır", async () => {
  const env = { SIPARISLER: store(), SIPARIS_SIFRE };
  const { code } = await (await send(env, sample)).json();
  for (let i = 0; i < 10; i += 1) assert.equal((await post(env, code, { sifre: `yanlis${i}` })).status, 403);
  assert.equal((await post(env, code, { sifre: SIPARIS_SIFRE })).status, 429);
  assert.equal((await post(env, code, { sifre: SIPARIS_SIFRE }, "203.0.113.9")).status, 303);
  for (const secret of [undefined, "", "kisa"]) {
    const closed = { SIPARISLER: env.SIPARISLER, SIPARIS_SIFRE: secret };
    assert.equal((await post(closed, code, { sifre: secret ?? "" }, "203.0.113.10")).status, 403);
    assert.equal((await open(closed, [code, "1"])).status, 403);
  }
});

test("grubu olmayan eski siparişte önizleme açık, logolar kapalıdır", async () => {
  const env = { SIPARISLER: store(), SIPARIS_SIFRE };
  const { code } = await (await send(env, [{ label: "Forma önizlemesi", name: "eski.jpg", bytes: png }, { label: "Sol göğüs logosu", name: "eski-logo.png", bytes: png }])).json();
  // Eski siparişler eski anahtarlarla durur
  for (const [key, item] of [...env.SIPARISLER.data]) { env.SIPARISLER.data.delete(key); env.SIPARISLER.data.set(key.replace("liste:", "o:").replace("dosya:", "f:"), item); }
  assert.ok(env.SIPARISLER.data.has(`o:${code}`));
  assert.equal((await open(env, [code, "0"])).status, 200);
  assert.equal((await open(env, [code, "1"])).status, 403);
  assert.equal((await open(env, [code, "1"], "", await session(env, code))).status, 200);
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
  assert.equal((await send(env, Array(14).fill(file))).status, 400);
  assert.equal(env.SIPARISLER.data.size, 0);
  for (let i = 0; i < 10; i += 1) assert.equal((await send(env, [file])).status, 201);
  assert.equal((await send(env, [file])).status, 429);
});

test("bilinmeyen kod ve dosya 404 döner", async () => {
  const env = { SIPARISLER: store() };
  for (const path of [[], ["SP-AAAAA-AAAAA"], ["../x"], ["SP-AAAAA-AAAAA", "0", "x"]]) assert.equal((await open(env, path)).status, 404);
});
