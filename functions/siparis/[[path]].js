// GET /siparis/<kod>: siparişin dosyaları. GET /siparis/<kod>/<sıra>: tek dosya (?indir=1 indirir).
import { CODE_PATTERN, KEEP_SECONDS, isPhoto } from "../_orders.js";

const BASE = {
  "X-Robots-Tag": "noindex, nofollow, noarchive",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "no-referrer",
  "Cache-Control": "private, no-store",
};
const escape = (text) => String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const size = (bytes) => (bytes < 1048576 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1048576).toLocaleString("tr-TR", { maximumFractionDigits: 1 })} MB`);

function page(status, title, body, head = "") {
  return new Response(
    `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${escape(title)} | Forma Kutusu</title>${head}<style>
*{box-sizing:border-box}body{margin:0;background:#080a0e;color:#f3f1ea;font:16px/1.5 system-ui,sans-serif}main{width:min(62rem,100% - 2rem);margin:2rem auto}img.logo{width:200px;height:auto;filter:brightness(0) invert(1)}h1{margin:1.2rem 0 .3rem;font-size:1.5rem;overflow-wrap:anywhere}p{margin:.3rem 0;color:#b9b7af}a{color:#c7ff2f}
ul{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,17rem),1fr));gap:1rem;margin:1.5rem 0;padding:0;list-style:none}li{display:grid;gap:.6rem;align-content:start;padding:1rem;border:1px solid #2a2d34;border-radius:.8rem;background:#11151c}li strong,li small{display:block;overflow-wrap:anywhere}li small{color:#b9b7af}
.shot{display:grid;height:15rem;place-items:center;border-radius:.5rem;background:repeating-conic-gradient(#a3a7ae 0 25%,#b9bdc4 0 50%) 0/20px 20px;color:#111;font-weight:700}.shot img{max-width:100%;max-height:15rem;object-fit:contain}
section{margin-top:2rem}.head{display:flex;flex-wrap:wrap;gap:.6rem 1rem;align-items:center;justify-content:space-between}h2{margin:0;font-size:1.2rem}section ul{margin:1rem 0 0}
.button{display:block;border:0;font:inherit;cursor:pointer;padding:.7rem;border-radius:.6rem;background:#c7ff2f;color:#16130b;font-weight:700;text-align:center;text-decoration:none}</style></head><body><main><a href="/"><img class="logo" src="/assets/brand/formakutusu.webp" alt="Forma Kutusu" width="640" height="88"></a>${body}</main></body></html>`,
    { status, headers: { ...BASE, "Content-Type": "text/html; charset=utf-8", "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; script-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'" } },
  );
}
const missing = () =>
  page(404, "Sipariş bulunamadı", "<h1>Bu sipariş kodu bulunamadı.</h1><p>Kod yanlış yazılmış olabilir ya da 180 günlük saklama süresi dolmuştur.</p>");

// WhatsApp bağlantı kartı: forma önizlemesi mesajın içinde görsel olarak çıkar
function linkCard(url, code, files) {
  const index = files.findIndex((file) => isPhoto(file.type));
  const tags = {
    "og:type": "website",
    "og:site_name": "Forma Kutusu",
    "og:title": `Sipariş ${code}`,
    "og:description": "Forma görseli ve logolar",
    "og:url": url,
    ...(index >= 0 && { "og:image": `${url}/${index}`, "og:image:type": files[index].type, "og:image:alt": files[index].label }),
  };
  return Object.entries(tags).map(([name, content]) => `<meta property="${name}" content="${escape(content)}">`).join("") + '<meta name="twitter:card" content="summary_large_image">';
}

export async function onRequestGet({ params, request, env }) {
  const [code = "", index, ...rest] = [params.path || []].flat();
  if (!env.SIPARISLER || !CODE_PATTERN.test(code) || rest.length) return missing();
  const order = await env.SIPARISLER.get(`o:${code}`, "json");
  if (!order) return missing();

  if (index === undefined || index === "") {
    const date = (time) => new Date(time).toLocaleDateString("tr-TR", { timeZone: "Europe/Istanbul", day: "numeric", month: "long", year: "numeric" });
    const item = ([file, i]) => {
        const href = `/siparis/${code}/${i}`;
        const shot = isPhoto(file.type) ? `<a class="shot" href="${href}"><img src="${href}" alt="${escape(file.label)}" loading="lazy"></a>` : `<div class="shot">${file.type === "application/pdf" ? "PDF" : "SVG"}</div>`;
        return `<li>${shot}<div><strong>${escape(file.label)}</strong><small>${escape(file.name)} · ${size(file.size)}</small></div><a class="button" href="${href}?indir=1" data-file="${escape(`${i + 1} ${file.label} - ${file.name}`)}">İndir</a></li>`;
    };
    // Önizleme tek başına, müşterinin dosyaları ve zemini temizlenmiş logolar ayrı bölümlerde
    const section = (title, name, note, files) => files.length ? `<section><div class="head"><div><h2>${title}</h2><p>${note}</p></div>${files.length > 1 ? `<button class="button" type="button" data-zip="${title}" data-name="${code}-${name}.zip" hidden>Hepsini indir (ZIP)</button>` : ""}</div><ul>${files.map(item).join("")}</ul></section>` : "";
    const all = order.files.map((file, i) => [file, i]);
    const isPreview = ([file]) => file.label === "Forma önizlemesi";
    const items = section("Forma önizlemesi", "onizleme", "Sipariş verilirken ekranda görülen tasarım.", all.filter(isPreview))
      + section("Orijinal dosyalar", "orijinal-dosyalar", "Yüklenen dosyalar, hiç değiştirilmedi.", all.filter((entry) => !isPreview(entry) && !entry[0].clean))
      + section("Temizlenmiş logolar", "temizlenmis-logolar", "Zeminsiz PNG, otomatik temizlendi. Baskıdan önce kenarları kontrol edilir.", all.filter(([file]) => file.clean));
    return page(200, `Sipariş ${code}`, `<h1>Sipariş ${code}</h1><p>${date(order.createdAt)} tarihinde kaydedildi, ${date(order.createdAt + KEEP_SECONDS * 1000)} tarihinde silinir.</p>${items}<script src="/assets/js/siparis-indir.js"></script>`, linkCard(`${new URL(request.url).origin}/siparis/${code}`, code, order.files));
  }

  const file = /^\d{1,2}$/.test(index) ? order.files[Number(index)] : null;
  if (!file) return missing();
  const content = await env.SIPARISLER.get(`f:${code}:${index}`, "stream");
  if (!content) return missing();
  // SVG ve PDF tarayıcıda açılmaz, yalnızca indirilir: içindeki kod site adresinde çalışamaz
  const download = !isPhoto(file.type) || new URL(request.url).searchParams.has("indir");
  return new Response(content, {
    headers: {
      ...BASE,
      "Content-Type": file.type,
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename*=UTF-8''${encodeURIComponent(`${code} ${file.name}`).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)}`,
    },
  });
}

// Bağlantı kartı hazırlayan servisler önce HEAD ile sorabilir
export const onRequestHead = onRequestGet;
