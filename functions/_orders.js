// Sipariş dosyaları için ortak kurallar (functions/api/siparis.js ve functions/siparis/[[path]].js).
// Kayıt yeri: Cloudflare KV, bağlama adı SIPARISLER. Anahtarlar: "o:<kod>" dosya listesi, "f:<kod>:<sıra>" dosya.
export const KEEP_SECONDS = 180 * 24 * 60 * 60;
export const MAX_FILE = 10 * 1024 * 1024;
export const MAX_TOTAL = 40 * 1024 * 1024;
// Önizleme 1 + logo 3 + müşterinin deseni 5 + temizlenmiş logo 3
export const MAX_FILES = 12;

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
