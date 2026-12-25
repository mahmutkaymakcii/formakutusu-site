// Sipariş dosyaları için ortak kurallar (functions/api/siparis.js ve functions/siparis/[[path]].js).
// Kayıt yeri: Cloudflare KV, bağlama adı SIPARISLER. Anahtarlar: "liste:<kod>" ve "dosya:<kod>:<sıra>".
// Şifreden önceki siparişler "o:" ve "f:" ile yazılmıştı. Eski dağıtım adresleri şifresiz kodla açık
// kaldığı için yeni siparişler onların okumadığı bu anahtarlarla yazılır; okurken ikisine de bakılır.
export const listKeys = (code) => [`liste:${code}`, `o:${code}`];
export const fileKeys = (code, index) => [`dosya:${code}:${index}`, `f:${code}:${index}`];
export async function readFirst(store, keys, type) {
  for (const key of keys) {
    const value = await store.get(key, type);
    if (value) return value;
  }
  return null;
}
export const KEEP_SECONDS = 180 * 24 * 60 * 60;
export const MAX_FILE = 10 * 1024 * 1024;
export const MAX_TOTAL = 40 * 1024 * 1024;
// Filigranlı önizleme 1 + logo 3 + müşterinin deseni 5 + temizlenmiş logo 3 + filigransız forma görseli 1
export const MAX_FILES = 13;
// "acik": bağlantıyı bilen görür. "temiz", "gorsel" ve grubu olmayan (yüklenen) dosyalar giriş ister.
export const GROUPS = ["acik", "temiz", "gorsel"];

// Karıştırılan karakterler (0/O, 1/I/L, U) yok; 10 karakter tahmin edilemeyecek kadar uzun.
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTVWXYZ";
export const CODE_PATTERN = /^SP-[2-9A-HJKMNP-TV-Z]{5}-[2-9A-HJKMNP-TV-Z]{5}$/;

export function newCode() {
  let code = "";
  while (code.length < 10) {
    for (const byte of crypto.getRandomValues(new Uint8Array(16))) {
      // 240, 30 karakterin tam katı: her karakter eşit olasılıkla gelir
      if (byte < 240 && code.length < 10) code += ALPHABET[byte % ALPHABET.length];
    }
  }
  return `SP-${code.slice(0, 5)}-${code.slice(5)}`;
}

// Tür, dosya adına değil içeriğin ilk baytlarına göre belirlenir; izin verilmeyen içerik null döner.
export function detectType(bytes) {
  const starts = (...values) => values.every((value, index) => bytes[index] === value);
  if (starts(0x89, 0x50, 0x4e, 0x47)) return "image/png";
  if (starts(0xff, 0xd8, 0xff)) return "image/jpeg";
  if (starts(0x25, 0x50, 0x44, 0x46)) return "application/pdf";
  if (starts(0x52, 0x49, 0x46, 0x46) && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP") return "image/webp";
  if (/<svg[\s>]/i.test(new TextDecoder().decode(bytes.slice(0, 2048)))) return "image/svg+xml";
  return null;
}

export const isPhoto = (type) => ["image/png", "image/jpeg", "image/webp"].includes(type);

export const cleanText = (value, max) =>
  String(value ?? "").replace(/[\u0000-\u001f\u007f<>"\\/]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);

// IP adresi saklanmaz; yalnızca saatle karıştırılmış özeti, en çok bir saat, sayaç adı olarak tutulur.
export async function visitorKey(prefix, request) {
  const digest = await sha256(`${Math.floor(Date.now() / 3600000)}:${request.headers.get("CF-Connecting-IP") || ""}`);
  return `${prefix}:${hex(digest.slice(0, 12))}`;
}

// ---------------------------------------------------------------------------
// Forma Kutusu girişi: şifre Cloudflare'de SIPARIS_SIFRE adlı gizli değişkendir, kodda yer almaz.
// Doğru şifre girilince tarayıcıya imzalı bir çerez verilir. İmza şifreden türetildiği için şifre
// değişince eski girişlerin hepsi kapanır. Şifre yoksa ya da kısaysa kimse giriş yapamaz.
// ---------------------------------------------------------------------------
export const LOGIN_SECONDS = 180 * 24 * 60 * 60;
const COOKIE = "fk_siparis", MIN_PASSWORD = 10;
const utf8 = (text) => new TextEncoder().encode(text);
const sha256 = async (text) => new Uint8Array(await crypto.subtle.digest("SHA-256", utf8(text)));
const hex = (bytes) => [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");
// Süre, kaç karakterin tuttuğunu ele vermesin diye özetler sonuna kadar karşılaştırılır
async function same(a, b) {
  const [x, y] = await Promise.all([sha256(a), sha256(b)]);
  return x.reduce((difference, byte, i) => difference | (byte ^ y[i]), 0) === 0;
}
async function sign(password, expires) {
  const key = await crypto.subtle.importKey("raw", await sha256(`fk-siparis:${password}`), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(new Uint8Array(await crypto.subtle.sign("HMAC", key, utf8(String(expires)))));
}
export const passwordReady = (env) => (env.SIPARIS_SIFRE || "").length >= MIN_PASSWORD;
export const passwordMatches = async (env, value) => passwordReady(env) && same(String(value ?? ""), env.SIPARIS_SIFRE);
const cookie = (value, seconds) => `${COOKIE}=${value}; Path=/siparis; Max-Age=${seconds}; HttpOnly; Secure; SameSite=Lax`;
export async function loginCookie(env) {
  const expires = Date.now() + LOGIN_SECONDS * 1000;
  return cookie(`${expires}.${await sign(env.SIPARIS_SIFRE, expires)}`, LOGIN_SECONDS);
}
export const logoutCookie = () => cookie("", 0);
export async function isLoggedIn(request, env) {
  const [, expires, signature] = (request.headers.get("Cookie") || "").match(/(?:^|;\s*)fk_siparis=(\d{13})\.([0-9a-f]{64})(?:;|$)/) || [];
  return Boolean(expires) && passwordReady(env) && Number(expires) > Date.now() && same(signature, await sign(env.SIPARIS_SIFRE, expires));
}
