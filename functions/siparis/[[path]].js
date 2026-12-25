// GET /siparis/<kod>: sipariş sayfası. GET /siparis/<kod>/<sıra>: tek dosya (?indir=1 indirir).
// Bağlantıyı bilen herkes yalnızca filigranlı forma görselini görür. Yüklenen dosyalar, temizlenmiş logolar,
// filigransız forma görseli ve indirme, Forma Kutusu şifresiyle giriş ister; denetim burada, sunucuda yapılır.
import { CODE_PATTERN, KEEP_SECONDS, fileKeys, isLoggedIn, isPhoto, listKeys, loginCookie, logoutCookie, passwordMatches, passwordReady, readFirst, visitorKey } from "../_orders.js";

const WRONG_LIMIT = 10; // aynı adresten bir saatte yanlış şifre denemesi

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
section{margin-top:2rem}h2{margin:0;font-size:1.2rem}section ul{margin:1rem 0 0}li>a:not(.shot){padding:.4rem 0;font-weight:700}
.preview{margin:1.2rem 0;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}.preview img{display:block;width:100%;max-width:34rem;border-radius:.8rem;pointer-events:none;-webkit-touch-callout:none}
details{margin-top:2rem}summary{padding:.6rem 0;color:#b9b7af;cursor:pointer}form{display:grid;gap:.6rem;max-width:22rem}input{width:100%;padding:.75rem;border:1px solid #4a4f5a;border-radius:.6rem;background:#11151c;color:inherit;font:inherit}.error{color:#ffb4a8}
.link{justify-self:start;margin-top:2rem;padding:.6rem 0;border:0;background:none;color:#b9b7af;font:inherit;text-decoration:underline;cursor:pointer}.all{width:100%;max-width:22rem;margin-top:1.2rem}[hidden]{display:none!important}@media print{.preview{display:none}}
.button{display:block;border:0;font:inherit;cursor:pointer;padding:.8rem 1rem;border-radius:.6rem;background:#c7ff2f;color:#16130b;font-weight:700;text-align:center;text-decoration:none}</style></head><body><main><a href="/"><img class="logo" src="/assets/brand/formakutusu.webp" alt="Forma Kutusu" width="640" height="88"></a>${body}</main></body></html>`,
    { status, headers: { ...BASE, "Content-Type": "text/html; charset=utf-8", "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; script-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'self'" } },
  );
}
const missing = () =>
  page(404, "Sipariş bulunamadı", "<h1>Bu sipariş kodu bulunamadı.</h1><p>Kod yanlış yazılmış olabilir ya da 180 günlük saklama süresi dolmuştur.</p>");

// Eski siparişlerde grup yoktur; oradaki forma önizlemesi adından tanınır
const isOpen = (file) => isPhoto(file.type) && (file.group ? file.group === "acik" : file.label === "Forma önizlemesi");

// WhatsApp bağlantı kartı: forma önizlemesi mesajın içinde görsel olarak çıkar
function linkCard(url, code, files) {
  const index = files.findIndex(isOpen);
  const tags = {
    "og:type": "website",
    "og:site_name": "Forma Kutusu",
    "og:title": `Sipariş ${code}`,
    "og:description": "Forma tasarımı",
    "og:url": url,
    ...(index >= 0 && { "og:image": `${url}/${index}`, "og:image:type": files[index].type, "og:image:alt": files[index].label }),
  };
  return Object.entries(tags).map(([name, content]) => `<meta property="${name}" content="${escape(content)}">`).join("") + '<meta name="twitter:card" content="summary_large_image">';
}

const saved = (order) => {
  const date = (time) => new Date(time).toLocaleDateString("tr-TR", { timeZone: "Europe/Istanbul", day: "numeric", month: "long", year: "numeric" });
  return `${date(order.createdAt)} tarihinde kaydedildi, ${date(order.createdAt + KEEP_SECONDS * 1000)} tarihinde silinir.`;
};
const head = (request, code, order) => linkCard(`${new URL(request.url).origin}/siparis/${code}`, code, order.files);

// Müşterinin gördüğü sayfa: yalnızca filigranlı forma görseli, indirme düğmesi yok.
// Ekran görüntüsü engellenemez; bu yüzden koruma filigrandır, basılı tutma ve sağ tık yalnızca zorlaştırır
function customerPage(request, env, code, order, { status = 200, error = "" } = {}) {
  const previews = order.files.map((file, i) => isOpen(file) ? `<div class="preview"><img src="/siparis/${code}/${i}" alt="${escape(file.label)}"></div>` : "").join("");
  const login = passwordReady(env)
    ? `<form method="post" action="/siparis/${code}"><label for="sifre">Şifre</label><input id="sifre" name="sifre" type="password" autocomplete="current-password" required${error ? ' autofocus aria-describedby="hata"' : ""}>${error ? `<p class="error" id="hata" role="alert">${error}</p>` : ""}<button class="button" type="submit">Giriş yap</button></form>`
    : "<p>Giriş şifresi henüz ayarlanmadı.</p>";
  return page(status, `Sipariş ${code}`, `<h1>Sipariş ${code}</h1><p>${saved(order)}</p>${previews}<p>Logo ve tasarım dosyaları güvenle saklanır, yalnızca Forma Kutusu açabilir.</p><details${error ? " open" : ""}><summary>Forma Kutusu girişi</summary>${login}</details>`, head(request, code, order));
}

// Giriş yapılınca görülen sayfa: bütün dosyalar ve klasörlere ayrılmış tek ZIP
function ownerPage(request, code, order) {
  const all = order.files.map((file, i) => [file, i]);
  const section = (title, note, files) => {
    const items = files.map(([file, i]) => {
      const href = `/siparis/${code}/${i}`;
      const shot = isPhoto(file.type) ? `<a class="shot" href="${href}"><img src="${href}" alt="${escape(file.label)}" loading="lazy"></a>` : `<div class="shot">${file.type === "application/pdf" ? "PDF" : "SVG"}</div>`;
      return `<li>${shot}<div><strong>${escape(file.label)}</strong><small>${escape(file.name)} · ${size(file.size)}</small></div><a href="${href}?indir=1" data-file="${escape(`${title}/${i + 1} ${file.label} - ${file.name}`)}">Bunu indir</a></li>`;
    });
    return items.length ? `<section><h2>${title}</h2><p>${note}</p><ul>${items.join("")}</ul></section>` : "";
  };
  return page(200, `Sipariş ${code}`, `<h1>Sipariş ${code}</h1><p>${saved(order)}</p>
<button class="button all" type="button" data-zip="${code}.zip" hidden>Hepsini indir (ZIP)</button>${
    section("Temizlenmiş logolar", "Zeminsiz PNG, otomatik temizlendi. Baskıdan önce kenarlarını kontrol et.", all.filter(([file]) => file.group === "temiz"))
    + section("Orijinal dosyalar", "Müşterinin yüklediği dosyalar, hiç değiştirilmedi.", all.filter(([file]) => !file.group && !isOpen(file)))
    + section("Forma görseli", "Müşterinin tasarımı, filigransız.", all.filter(([file]) => file.group === "gorsel"))
  }<form method="post" action="/siparis/${code}"><button class="link" type="submit" name="cikis" value="1">Bu cihazdan çıkış yap</button></form><script src="/assets/js/siparis-indir.js"></script>`, head(request, code, order));
}

async function findOrder(params, env) {
  const [code = "", index, ...rest] = [params.path || []].flat();
  if (!env.SIPARISLER || !CODE_PATTERN.test(code) || rest.length) return {};
  return { code, index, order: await readFirst(env.SIPARISLER, listKeys(code), "json") };
}

export async function onRequestGet({ params, request, env }) {
  const { code, index, order } = await findOrder(params, env);
  if (!order) return missing();
  if (index === undefined || index === "") return (await isLoggedIn(request, env)) ? ownerPage(request, code, order) : customerPage(request, env, code, order);

  const file = /^\d{1,2}$/.test(index) ? order.files[Number(index)] : null;
  if (!file) return missing();
  const wantsDownload = new URL(request.url).searchParams.has("indir");
  if ((!isOpen(file) || wantsDownload) && !(await isLoggedIn(request, env))) return customerPage(request, env, code, order, { status: 403, error: "Bu dosya için giriş yapmalısın." });
  const content = await readFirst(env.SIPARISLER, fileKeys(code, index), "stream");
  if (!content) return missing();
  // SVG ve PDF tarayıcıda açılmaz, yalnızca indirilir: içindeki kod site adresinde çalışamaz
  const download = !isPhoto(file.type) || wantsDownload;
  return new Response(content, {
    headers: {
      ...BASE,
      "Content-Type": file.type,
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename*=UTF-8''${encodeURIComponent(`${code} ${file.name}`).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)}`,
    },
  });
}

// POST /siparis/<kod>: giriş (sifre) ya da çıkış (cikis)
export async function onRequestPost({ params, request, env }) {
  const { code, index, order } = await findOrder(params, env);
  if (!order || index) return missing();
  if (Number(request.headers.get("Content-Length")) > 4096) return missing();
  const fields = await request.formData().catch(() => new FormData());
  const enter = (value) => new Response(null, { status: 303, headers: { ...BASE, Location: `/siparis/${code}`, "Set-Cookie": value } });
  if (fields.has("cikis")) return enter(logoutCookie());

  const key = await visitorKey("g", request), wrong = Number(await env.SIPARISLER.get(key)) || 0;
  if (wrong >= WRONG_LIMIT) return customerPage(request, env, code, order, { status: 429, error: "Çok fazla yanlış deneme yapıldı. Bir saat sonra tekrar dene." });
  if (await passwordMatches(env, fields.get("sifre"))) return enter(await loginCookie(env));
  await env.SIPARISLER.put(key, String(wrong + 1), { expirationTtl: 3600 }).catch(() => {});
  return customerPage(request, env, code, order, { status: 403, error: "Şifre yanlış." });
}

// Bağlantı kartı hazırlayan servisler önce HEAD ile sorabilir
export const onRequestHead = onRequestGet;
