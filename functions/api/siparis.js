// POST /api/siparis: logoları ve forma önizlemesini tek sipariş koduyla kaydeder.
// Gövde: 4 bayt (liste uzunluğu) + JSON [{label, name, size, clean?}] + dosyalar arka arkaya.
// KV bağlı değilse ya da kota dolduysa 503 döner; site bu durumda dosyaları WhatsApp'a elle ekletir.
import { KEEP_SECONDS, MAX_FILE, MAX_FILES, MAX_TOTAL, cleanText, detectType, newCode } from "../_orders.js";

const HOURLY_LIMIT = 10;
const reply = (status, body) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });

// Aynı adresten saatte en çok 10 kayıt. IP adresi saklanmaz, yalnızca saatlik özeti bir saat tutulur.
async function overLimit(request, store) {
  const ip = request.headers.get("CF-Connecting-IP") || "";
  const hour = Math.floor(Date.now() / 3600000);
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${hour}:${ip}`));
  const key = `r:${[...new Uint8Array(digest)].slice(0, 12).map((byte) => byte.toString(16).padStart(2, "0")).join("")}`;
  const used = Number(await store.get(key)) || 0;
  if (used >= HOURLY_LIMIT) return true;
  await store.put(key, String(used + 1), { expirationTtl: 3600 });
  return false;
}

export async function onRequestPost({ request, env }) {
  const store = env.SIPARISLER;
  if (!store) return reply(503, { error: "storage" });
  if (request.headers.get("Origin") !== new URL(request.url).origin) return reply(403, { error: "origin" });
  if (Number(request.headers.get("Content-Length")) > MAX_TOTAL + 65536) return reply(413, { error: "size" });

  const body = await request.arrayBuffer();
  if (body.byteLength < 6 || body.byteLength > MAX_TOTAL + 65536) return reply(413, { error: "size" });
  const listLength = new DataView(body).getUint32(0);
  if (listLength > 16384 || 4 + listLength > body.byteLength) return reply(400, { error: "format" });

  let list;
  try {
    list = JSON.parse(new TextDecoder().decode(new Uint8Array(body, 4, listLength)));
  } catch {
    return reply(400, { error: "format" });
  }
  if (!Array.isArray(list) || !list.length || list.length > MAX_FILES) return reply(400, { error: "format" });

  const files = [];
  let offset = 4 + listLength;
  for (const item of list) {
    const size = item?.size;
    if (!Number.isSafeInteger(size) || size < 1 || size > MAX_FILE || offset + size > body.byteLength) return reply(400, { error: "file" });
    const type = detectType(new Uint8Array(body, offset, Math.min(size, 2048)));
    if (!type) return reply(415, { error: "type" });
    files.push({ label: cleanText(item.label, 60) || "Dosya", name: cleanText(item.name, 100) || "dosya", size, type, ...(item.clean === true && { clean: true }), start: offset });
    offset += size;
  }
  if (offset !== body.byteLength) return reply(400, { error: "format" });

  try {
    if (await overLimit(request, store)) return reply(429, { error: "limit" });
    const code = newCode();
    const options = { expirationTtl: KEEP_SECONDS };
    await Promise.all(files.map(({ start, size }, index) => store.put(`f:${code}:${index}`, body.slice(start, start + size), options)));
    // Liste en son yazılır: yarım kalan kayıt hiçbir zaman sipariş olarak açılmaz
    await store.put(`o:${code}`, JSON.stringify({ createdAt: Date.now(), files: files.map(({ start, ...file }) => file) }), options);
    return reply(201, { code });
  } catch {
    return reply(503, { error: "storage" });
  }
}
