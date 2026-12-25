const fs = require("node:fs");
const path = require("node:path");
const { assetUrl } = require("./asset-version.cjs");
const { COMMERCE } = require("../assets/js/site.js");
const tl = n => `${n.toLocaleString("tr-TR")}₺`;
const kitPrice = COMMERCE.shirt + COMMERCE.shorts;
const fullPrice = kitPrice + COMMERCE.socks;

// Adet ve ödeme kuralları tek yerde: sayfalardaki tüm minimum metinleri buradan gelir.
const MIN_SHORT = `Set ${COMMERCE.minSet}, tek üst ${COMMERCE.minSingle} adetten`;
const MIN_TEXT = `Futbol ve basketbolda forma + şort veya forma + şort + çorap setleri en az ${COMMERCE.minSet}, yalnızca üst forma veya yalnızca şort en az ${COMMERCE.minSingle} adetten başlar. Voleybolda en az ${COMMERCE.minVolleyball} adet yeterlidir.`;
const MIXED_TEXT = "Aynı branşta karışık sipariş verebilirsin; örneğin 4 forma + şort ve 3 tek üst forma birlikte hazırlanır.";
const SOCKS_TEXT = "Çorap tek başına satılmaz, forma veya set siparişine eklenir. Çorap adedi forma adedinden az, eşit veya fazla olabilir.";
const PAYMENT_TEXT = "Ödeme Havale / EFT ile yapılır.";
const minimumLabel = (sport) => (sport === "voleybol" ? `En az ${COMMERCE.minVolleyball} adet` : `Set ${COMMERCE.minSet}, tek üst ${COMMERCE.minSingle} adet`);

const root = path.resolve(__dirname, "..");
const models = JSON.parse(
  fs.readFileSync(path.join(root, "assets", "data", "models.json"), "utf8"),
);

const site = {
  name: "Forma Kutusu",
  origin: "https://formakutusu.com",
  phoneDisplay: "0543 232 18 53",
  phoneHref: "+905432321853",
  whatsapp: "905432321853",
  instagram: "https://www.instagram.com/formakutusu/",
  tiktok: "https://www.tiktok.com/@formakutusunora",
  facebook: "https://www.facebook.com/share/198st7XEzE/",
  email: "formakutusu@gmail.com",
  // Açık adres yazılmaz (Google profili hizmet bölgesi işletmesi): sadece şehir + hizmet bölgesi.
  locality: "İstanbul",
  serviceArea: "Türkiye geneli gönderim",
  hoursDisplay: "Hafta içi 09:00–18:00",
  foundingDate: "2017-04",
  // Model sayfalarındaki Offer şeması: tek üst forma fiyatı (TRY).
  priceFrom: COMMERCE.shirt,
};

const routes = [];
const curatedRoutes = new Set(["/", "/hali-saha-formasi/"]);

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function whatsappUrl(message) {
  return `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(message)}`;
}

function breadcrumbSchema(items) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: `${site.origin}${item.path}`,
    })),
  };
}

function faqSchema(items) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map(([question, answer]) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };
}

function organizationSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: site.name,
    url: `${site.origin}/`,
    logo: `${site.origin}/assets/brand/formakutusu.webp`,
    email: site.email,
    foundingDate: site.foundingDate,
    address: {
      "@type": "PostalAddress",
      addressLocality: site.locality,
      addressCountry: "TR",
    },
    areaServed: { "@type": "Country", name: "Türkiye" },
    contactPoint: [site.phoneHref].map((telephone) => ({
      "@type": "ContactPoint",
      telephone,
      email: site.email,
      contactType: "sales",
      availableLanguage: "Turkish",
      hoursAvailable: {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        opens: "09:00",
        closes: "18:00",
      },
    })),
    sameAs: [site.instagram, site.tiktok, site.facebook],
  };
}

function schemaTags(schemas = []) {
  return schemas
    .map(
      (schema) =>
        `<script type="application/ld+json">${JSON.stringify(schema)}</script>`,
    )
    .join("\n");
}

const headerLinks = [
  { name: "Anasayfa", path: "/" },
  {
    name: "Formalar",
    path: "/modeller/",
    section: "/modeller/",
    aliases: ["/futbol/", "/basketbol/", "/voleybol/", "/hali-saha-formasi/", "/tek-ust-forma/"],
    children: [
      { name: "Futbol", path: "/futbol/" },
      { name: "Basketbol", path: "/basketbol/" },
      { name: "Voleybol", path: "/voleybol/" },
      { name: "Halı Saha", path: "/hali-saha-formasi/" },
      { name: "Tüm Modeller", path: "/modeller/" },
      { name: "Tek Üst Forma", path: "/tek-ust-forma/" },
    ],
  },
  { name: "Formanı Tasarla", path: "/forma-tasarla/" },
  { name: "Nasıl Sipariş Verilir?", path: "/nasil-siparis-verilir/" },
  { name: "Hakkımızda", path: "/hakkimizda/" },
  { name: "İletişim", path: "/iletisim/" },
];

function headerLink(item, routePath) {
  const isCurrent =
    routePath === item.path ||
    (item.section && routePath.startsWith(item.section)) ||
    item.aliases?.includes(routePath);
  const link = `<a href="${item.path}"${isCurrent ? ' aria-current="page"' : ""}>${item.name}</a>`;
  if (!item.children) return link;
  const children = item.children
    .map((child) => `<a href="${child.path}"${routePath === child.path ? ' aria-current="page"' : ""}>${child.name}</a>`)
    .join("");
  return `<div class="site-nav__group" data-nav-group>${link}<button class="site-nav__toggle" type="button" aria-expanded="false" aria-controls="nav-sports" aria-label="${item.name} alt menüsünü aç"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg></button><div class="site-nav__submenu" id="nav-sports">${children}</div></div>`;
}

function header(routePath) {
  return `
  <a class="skip-link" href="#main-content">Ana içeriğe geç</a>
  <section class="service-strip" aria-label="Hizmet özeti">
    <div class="container service-strip__inner">
      <span>Türkiye geneli gönderim</span>
      <span>${MIN_SHORT}</span>
      <span>Ücretsiz tasarım desteği</span>
      <span>İsim, numara ve logo uygulaması</span>
    </div>
  </section>
  <header class="site-header" data-site-header>
    <div class="container site-header__inner">
      <a class="brand" href="/" aria-label="Forma Kutusu ana sayfa">
        <img src="/assets/brand/formakutusu.webp" alt="Forma Kutusu" width="640" height="88">
      </a>
      <nav class="site-nav" id="site-nav" aria-label="Ana menü" data-site-nav>
        ${headerLinks.map((item) => headerLink(item, routePath)).join("\n        ")}
        <a class="site-nav__mobile-action" href="/modeller/">
          <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg> Model Ara
        </a>
        <a class="button button--small site-nav__mobile-action site-nav__mobile-quote" href="/teklif/"${routePath === "/teklif/" ? ' aria-current="page"' : ""}>Fiyatlar</a>
      </nav>
      <div class="header-actions" aria-label="Hızlı bağlantılar">
        <a class="header-action header-search" href="/modeller/" aria-label="Model ara">
          <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>
          <span class="header-action__label">Model Ara</span>
        </a>
        <a class="header-action header-favorites" href="/modeller/?filtre=favoriler" aria-label="Favorilerim">
          <span class="header-favorites__icon"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/></svg><b data-favorite-count>0</b></span>
          <span class="header-action__label">Favoriler</span>
        </a>
        <a class="button button--small header-quote" href="/teklif/"${routePath === "/teklif/" ? ' aria-current="page"' : ""}>Fiyatlar</a>
        <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav" data-nav-toggle>
          <span class="sr-only">Menüyü aç</span>
          <span aria-hidden="true"></span><span aria-hidden="true"></span><span aria-hidden="true"></span>
        </button>
      </div>
    </div>
  </header>`;
}

// Mobil sabit çubuk: her sayfada biri tasarıma, biri WhatsApp destek hattına gider. Satış sayfalarında
// üstteki butonlar görünürken gizlenir (site.js initSalesCta).
function mobileCtaBar(message, hideOnHero) {
  return `<nav class="mobile-cta mobile-cta--pair mobile-cta--wa" aria-label="Hızlı işlemler"${hideOnHero ? " data-sales-cta" : ""}><a class="mobile-cta__primary" href="/forma-tasarla/">Formanı Tasarla <span aria-hidden="true">✎</span></a><a class="mobile-cta__secondary" href="${whatsappUrl(message || "Merhaba, takımımız için forma teklifi almak istiyorum.")}" target="_blank" rel="noopener noreferrer"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3Z"/><path d="M8.5 8.5c.3 2.9 2.1 5 5 6.3l1.3-1.3 2 1-.5 1.6c-4.2.2-8.3-3.9-8-8.1l1.6-.5 1 2-1.4 1"/></svg> WhatsApp</a></nav>`;
}

function footer(ctaMessage, hideCtaOnHero) {
  return `
  <footer class="site-footer">
    <div class="container site-footer__grid">
      <div>
        <img class="site-footer__logo" src="/assets/brand/formakutusu.webp" alt="Forma Kutusu" width="640" height="88" loading="lazy">
        <p>Takımlar için özel forma tasarımı ve süblimasyon üretim süreci.</p>
        <p class="site-footer__producer">Üretim gücü <img src="/assets/brand/nora.webp" alt="NORA" width="420" height="245" loading="lazy"></p>
      </div>
      <div>
        <h2>Modeller</h2>
        <a href="/futbol/">Futbol formalari</a>
        <a href="/basketbol/">Basketbol formalari</a>
        <a href="/voleybol/">Voleybol formalari</a>
        <a href="/modeller/">Tüm modeller</a>
        <a href="/forma-tasarla/">Forma tasarla</a>
        <a href="/forma-sort-takimi/">Forma şort takımı</a>
        <a href="/tek-ust-forma/">Tek üst forma</a>
        <a href="/takima-ozel-forma/">Takıma özel forma</a>
        <a href="/kaleci-formasi/">Kaleci forması</a>
        <a href="/cocuk-formasi/">Çocuk forması</a>
        <a href="/sublimasyon-forma/">Süblimasyon forma</a>
        <a href="/okul-turnuva-formasi/">Okul ve turnuva forması</a>
        <a href="/forma-yaptirma-istanbul/">Forma yaptırma İstanbul</a>
      </div>
      <div>
        <h2>Bilgi</h2>
        <a href="/kumas-ve-uretim/">Kumaş ve üretim</a>
        <a href="/beden-tablosu/">Beden planlama</a>
        <a href="/sik-sorulan-sorular/">Sık sorulanlar</a>
        <a href="/teslimat-ve-iade/">Teslimat ve iade</a>
        <a href="/hakkimizda/">Hakkımızda</a>
      </div>
      <div>
        <h2>İletişim</h2>
        <a href="${whatsappUrl("Merhaba, takımımız için özel tasarım forma siparişi vermek istiyorum.")}" target="_blank" rel="noopener noreferrer">WhatsApp</a>
        <a href="tel:${site.phoneHref}">${site.phoneDisplay.split(" ").join("&nbsp;")}</a>
        <a href="${site.instagram}" target="_blank" rel="noopener noreferrer">Instagram</a>
        <a href="${site.facebook}" target="_blank" rel="noopener noreferrer">Facebook</a>
        <a href="${site.tiktok}" target="_blank" rel="noopener noreferrer">TikTok</a>
        <a href="/kvkk-ve-gizlilik/">Gizlilik notu</a>
      </div>
    </div>
    <div class="container site-footer__bottom">
      <p>© ${new Date().getFullYear()} Forma Kutusu. Tüm hakları saklıdır.</p>
      <a href="/iletisim/">İletişim</a>
    </div>
  </footer>
  ${mobileCtaBar(ctaMessage, hideCtaOnHero)}`;
}

function pageShell({
  title,
  description,
  path: routePath,
  body,
  schemas = [],
  pageClass = "",
  preloadImage = "",
  scripts = [],
  ctaMessage = "",
  hideCtaOnHero = false,
}) {
  const canonical = `${site.origin}${routePath}`;
  const fullTitle = title.includes("Forma Kutusu")
    ? title
    : `${title} | Forma Kutusu`;
  const preload = preloadImage
    ? preloadImage === "/assets/models/fk-007.webp"
      ? `<link rel="preload" href="/assets/models/fk-007-640.webp" as="image" imagesrcset="/assets/models/fk-007-640.webp 640w, /assets/models/fk-007.webp 1000w" imagesizes="(max-width: 52rem) 92vw, 38vw" fetchpriority="high">`
      : `<link rel="preload" href="${preloadImage}" as="image" fetchpriority="high">`
    : "";
  return `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="theme-color" content="#080a0e">
  <meta name="color-scheme" content="dark">
  <title>${escapeHtml(fullTitle)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <meta name="robots" content="index,follow,max-image-preview:large">
  <link rel="canonical" href="${canonical}">
  <link rel="icon" href="/favicon.ico" sizes="48x48">
  <link rel="icon" href="/favicon-96.png" type="image/png" sizes="96x96">
  <link rel="icon" href="/favicon-192.png" type="image/png" sizes="192x192">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">
  <link rel="manifest" href="/site.webmanifest">
  ${preload}
  <meta property="og:locale" content="tr_TR">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Forma Kutusu">
  <meta property="og:title" content="${escapeHtml(fullTitle)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:url" content="${canonical}">
  <meta property="og:image" content="${site.origin}/assets/brand/forma-kutusu-og-neon.jpg">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(fullTitle)}">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  <meta name="twitter:image" content="${site.origin}/assets/brand/forma-kutusu-og-neon.jpg">
  <link rel="preload" href="/assets/fonts/unbounded-variable.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="/assets/fonts/manrope-variable.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="${assetUrl("assets/css/site.css")}">
  <link rel="stylesheet" href="/assets/css/neon-sport.css?v=20261120p">
  ${schemaTags(schemas)}
  <script src="${assetUrl("assets/js/site.js")}" defer></script>${scripts.map((src) => `
  <script src="${src}" defer></script>`).join("")}
</head>
<body class="${escapeHtml(pageClass)}">
  ${header(routePath)}
  <main id="main-content">
    ${body}
  </main>
  ${footer(ctaMessage, hideCtaOnHero)}
</body>
</html>
`;
}

function breadcrumbs(items) {
  return `<nav class="breadcrumbs container" aria-label="İçerik yolu">
    ${items
      .map((item, index) =>
        index === items.length - 1
          ? `<span aria-current="page">${escapeHtml(item.name)}</span>`
          : `<a href="${item.path}">${escapeHtml(item.name)}</a><span aria-hidden="true">/</span>`,
      )
      .join("")}
  </nav>`;
}

function sectionIntro(eyebrow, title, copy = "") {
  return `<div class="section-intro">
    <p class="eyebrow">${escapeHtml(eyebrow)}</p>
    <h2>${escapeHtml(title)}</h2>
    ${copy ? `<p>${escapeHtml(copy)}</p>` : ""}
  </div>`;
}

function modelUrl(model) {
  return `/modeller/${model.id.toLowerCase()}/`;
}

function modelImageAttributes(model, sizes) {
  const responsive =
    model.id === "FK-007"
      ? ` srcset="/assets/models/fk-007-640.webp 640w, /assets/models/fk-007.webp 1000w" sizes="${sizes}"`
      : "";
  const width = model.id === "FK-007" ? 1000 : 640;
  const height = model.id === "FK-007" ? 1250 : 800;
  return { responsive, width, height };
}

function modelCard(model, eager = false) {
  const message = `Merhaba, ${model.id} kodlu modeli takımımıza özel hazırlatmak için sipariş vermek istiyorum.`;
  const detailUrl = modelUrl(model);
  const sportLabels = {
    futbol: "Futbol",
    basketbol: "Basketbol",
    voleybol: "Voleybol",
  };
  const sportCopy = {
    futbol: "Takım renkleri, logo, isim ve numara detaylarıyla sahaya hazırla.",
    basketbol: "Forma ve şort tasarımını takım kimliğine göre birlikte planla.",
    voleybol: "Renk, logo, isim ve numara uygulamalarıyla takımına uyarla.",
  };
  const sportLabel = sportLabels[model.sport] || model.category;
  const cardCopy = sportCopy[model.sport] || "Renk ve baskı detaylarını takımına göre kişiselleştir.";
  const badge = model.featured ? "Öne çıkan" : "Takıma özel";
  const image = modelImageAttributes(
    model,
    "(max-width: 35rem) calc(100vw - 2rem), (max-width: 52rem) 50vw, (max-width: 68rem) 33vw, 25vw",
  );
  return `<article class="model-card" data-model-card data-sport="${model.sport}" data-model-id="${model.id}" aria-labelledby="model-title-${model.id}">
    <div class="model-card__media">
      <a class="model-card__image-link" href="${detailUrl}" aria-label="${model.id} modelinin ayrıntılarını incele">
        <img src="${model.image}"${image.responsive} alt="${escapeHtml(model.alt)}" width="${image.width}" height="${image.height}" ${eager ? 'loading="eager" fetchpriority="high"' : 'loading="lazy"'}>
      </a>
      <div class="model-card__badges" aria-label="Model özellikleri">
        <span class="model-card__badge model-card__badge--signal">${badge}</span>
        <span class="model-card__badge">${escapeHtml(sportLabel)}</span>
      </div>
      <button class="favorite-button" type="button" data-favorite="${model.id}" aria-label="${model.id} modelini favorilere ekle" aria-pressed="false">
        <span aria-hidden="true">♡</span>
      </button>
    </div>
    <div class="model-card__body">
      <div class="model-card__heading">
        <div>
        <p>${escapeHtml(model.category)}</p>
          <h3 id="model-title-${model.id}"><a href="${detailUrl}">${model.id}</a></h3>
        </div>
        <span aria-hidden="true">FK</span>
      </div>
      <p class="model-card__summary">${escapeHtml(cardCopy)}</p>
      <ul class="model-card__features" aria-label="Kişiselleştirme seçenekleri">
        <li>Renk uyarlama</li>
        <li>Logo · isim · numara</li>
      </ul>
      <div class="model-card__actions">
        <a class="model-card__primary" href="${detailUrl}" aria-label="${model.id} modelinin ürün sayfasını aç">Ürünü incele <span aria-hidden="true">→</span></a>
        <a class="model-card__secondary" href="${whatsappUrl(message)}" target="_blank" rel="noopener noreferrer" aria-label="${model.id} modeli için WhatsApp üzerinden bilgi al">WhatsApp <span aria-hidden="true">↗</span></a>
      </div>
    </div>
  </article>`;
}

function modelGrid(items, eagerFirst = false) {
  return `<div class="model-grid" data-model-grid>${items
    .map((model, index) => modelCard(model, eagerFirst && index === 0))
    .join("")}</div>`;
}

// HTML cevabı yapısal veri için düz metne çevirir
function plainText(html) {
  return html.replace(/<li>/g, " ").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
}

// Anasayfadaki "Kısa Sorulara Net Cevaplar" düzeni: solda başlık, sağda açılır sorular
function guideFaqSection({ title, accent, items }) {
  return `<section class="guide-faq"><div class="container guide-faq__grid">
        <div class="guide-faq__heading">
          <h2>${escapeHtml(title)}<br><em>${escapeHtml(accent)}</em></h2>
          <span>Burada olmayan ayrıntıları WhatsApp üzerinden iletebilirsin.</span>
        </div>
        <div class="guide-faq__list">${items.map(([question, answer], index) => `<details${index === 0 ? " open" : ""}><summary><b>${index + 1}.</b> ${escapeHtml(question)}</summary><div>${answer}</div></details>`).join("")}</div>
      </div></section>`;
}

function faqBlock(items) {
  return `<div class="faq-list">
    ${items
      .map(
        ([question, answer], index) => `<details ${index === 0 ? "open" : ""}>
      <summary>${escapeHtml(question)}</summary>
      <div><p>${escapeHtml(answer)}</p></div>
    </details>`,
      )
      .join("")}
  </div>`;
}

// İç sayfalarda kompakt başlık: görsel ve butonlar yok, içerik ilk ekrana gelir.
function innerHero({ eyebrow, title, copy }) {
  return `<section class="inner-hero">
    <div class="container inner-hero__grid">
      <div>
        <p class="eyebrow">${escapeHtml(eyebrow)}</p>
        <h1>${escapeHtml(title)}</h1>
        <p class="lead">${escapeHtml(copy)}</p>
      </div>
    </div>
  </section>`;
}

function finalCta(title = "Takımına yakışan formayı birlikte hazırlayalım.") {
  return `<section class="final-cta">
    <div class="container final-cta__inner">
      <div><p class="eyebrow">Bir sonraki adım</p><h2>${escapeHtml(title)}</h2></div>
      <div class="button-row"><a class="button" href="/forma-tasarla/">Tasarla →</a><a class="button button--ghost" href="/teklif/">Fiyatları Gör</a></div>
    </div>
  </section>`;
}

// ---- SEO satış sayfası ortak bloğu ----
// Sıra: satış girişi (H1 + 4 forma görseli + butonlar) → fiyat kartları → popüler modeller
// → teslim edilen takımlar → [ekstra] → "Devamını oku" SEO metni → SSS → son çağrı.
// Mobildeki sabit çubuk hero butonları görünürken gizlenir: pageShell({ hideCtaOnHero: true }).
const salesPrices = [
  ["Tek Üst Forma", tl(COMMERCE.shirt), `En az ${COMMERCE.minSingle} adet`],
  ["Forma + Şort", tl(kitPrice), `En az ${COMMERCE.minSet} adet`],
  ["Forma + Şort + Çorap", tl(fullPrice), `En az ${COMMERCE.minSet} adet`],
  ["Tek Şort", tl(COMMERCE.shorts), `En az ${COMMERCE.minSingle} adet`, "extra"],
  ["Tek Çorap", tl(COMMERCE.socks), "Forma siparişine eklenir", "extra"],
];

const salesDeliveredItems = [
  ["/assets/references/uretim-kirmizi-hali-saha-takimi.webp", "Kırmızı beyaz özel tasarım halı saha formalarıyla takım fotoğrafı", 1200, 800],
  ["/assets/references/uretim-mavi-siyah-cizgili-forma.webp", "Mavi siyah çizgili, isim numara baskılı takım formaları", 1200, 900],
  ["/assets/references/uretim-beyaz-mavi-desenli-forma.webp", "Beyaz mavi desenli, isim numara baskılı süblimasyon forma", 900, 1200],
  ["/assets/references/uretim-siyah-sari-futbol-takimi.webp", "Siyah sarı süblimasyon futbol formalarıyla sahada takım fotoğrafı", 1200, 900],
  ["/assets/references/uretim-yesil-beyaz-cizgili-forma.webp", "Sponsor baskılı yeşil beyaz çizgili takım forması", 900, 1200],
  ["/assets/references/uretim-lacivert-forma-sort-takimi.webp", "Numara baskılı lacivert beyaz forma ve şort takımı", 900, 1200],
];

// Tek üst sayfası: aynı kadro için şortsuz ve şortlu siparişin toplam tutarı
function shirtKitComparison() {
  const rows = [5, 7, 10, 14]
    .map((players) => `<tr><th scope="row">${players} kişi</th><td>${players < COMMERCE.minSingle ? `En az ${COMMERCE.minSingle} adet` : tl(players * COMMERCE.shirt)}</td><td>${tl(players * kitPrice)}</td></tr>`)
    .join("");
  return `<section class="sales-compare" aria-labelledby="sales-compare-title"><div class="container">
        <div class="section-intro"><p class="eyebrow">Karşılaştırma</p><h2 id="sales-compare-title">Tek üst mü, forma + şort seti mi?</h2><p>Şortun hazırsa tek üst yeterli. Kadron 5 veya 6 kişiyse set seç; setler ${COMMERCE.minSet} adetten başlar.</p></div>
        <table class="sales-compare__table"><thead><tr><th scope="col">Kadro</th><th scope="col">Tek üst forma</th><th scope="col">Forma + şort</th></tr></thead><tbody>${rows}</tbody></table>
        <p class="sales-prices__note">Futbol ve basketbol için geçerlidir. Voleybolda tek üst forma da ${COMMERCE.minVolleyball} adetten başlar: ${COMMERCE.minVolleyball} forma ${tl(COMMERCE.minVolleyball * COMMERCE.shirt)}. Kargo hariçtir.</p>
        <a class="button button--ghost" href="/teklif/#pricing-calc-title">Kendi adedinle hesapla</a>
      </div></section>`;
}

function modelsById(ids) {
  return ids.map((id) => models.find((model) => model.id === id)).filter(Boolean);
}

function salesLandingBody({ crumbs, eyebrow, h1, lead, heroModels, gridModels, whatsappMessage, afterPrices = "", afterModels = "", seoTitle, seoHtml, faqHtml, titles = {} }) {
  const wa = whatsappUrl(whatsappMessage);
  const heroImages = heroModels
    .map((model, index) => {
      const image = modelImageAttributes(model, "(max-width: 52rem) 46vw, 22vw");
      const loading = index === 0 ? 'loading="eager" fetchpriority="high"' : index < 2 ? 'loading="eager"' : 'loading="lazy"';
      return `<a class="sales-hero__shot" href="${modelUrl(model)}" aria-label="${model.id} modelini incele"><img src="${model.image}"${image.responsive} alt="${escapeHtml(model.alt)}" width="${image.width}" height="${image.height}" ${loading}><span>${model.id}</span></a>`;
    })
    .join("");
  return `
      ${breadcrumbs(crumbs)}
      <section class="sales-hero">
        <div class="container sales-hero__grid">
          <div class="sales-hero__content">
            <p class="eyebrow">${escapeHtml(eyebrow)}</p>
            <h1>${escapeHtml(h1)}</h1>
            <p class="lead">${escapeHtml(lead)}</p>
            <ul class="sales-hero__facts" aria-label="Öne çıkanlar"><li>Ücretsiz tasarım</li><li>5–7 iş günü üretim</li><li>${MIN_SHORT}</li></ul>
            <div class="button-row" data-sales-hero-actions>
              <a class="button sales-hero__wa" href="${wa}" target="_blank" rel="noopener noreferrer">WhatsApp’tan Teklif Al</a>
              <a class="button button--ghost" href="#modeller">Modelleri Gör</a>
            </div>
          </div>
          <div class="sales-hero__gallery" aria-label="Örnek forma modelleri">${heroImages}</div>
        </div>
      </section>
      <section class="sales-prices" aria-labelledby="sales-prices-title"><div class="container">
        <div class="section-intro"><p class="eyebrow">Fiyatlar</p><h2 id="sales-prices-title">${escapeHtml(titles.prices || "Adet başı net fiyat.")}</h2></div>
        <div class="pricing-grid sales-prices__grid">${salesPrices
          .map(([label, price, note, kind]) => `<article class="price-card${kind ? ` price-card--${kind}` : ""}"><p>${escapeHtml(label.toLocaleUpperCase("tr-TR"))}</p><strong>${price}</strong><small>${escapeHtml(note)}</small></article>`)
          .join("")}</div>
        <p class="sales-prices__note">Voleybolda her ürün en az ${COMMERCE.minVolleyball} adet · Aynı branşta karışık sipariş verilebilir · Kaleci forması +50₺ · Ödeme: Havale / EFT · Tasarımı görmeden üretime geçmiyoruz · <a href="/teklif/">Tüm fiyat detayları</a></p>
      </div></section>
      ${afterPrices}
      <section class="models-section sales-models" id="modeller"><div class="container">
        ${sectionIntro("Popüler modeller", titles.models || "Takımların en çok seçtiği modeller.", "Renkleri, logo, isim ve numarayı takımına göre uyarlıyoruz.")}
        ${modelGrid(gridModels)}
        <div class="section-action"><a class="button button--ghost" href="/modeller/">Tüm Modeller</a></div>
      </div></section>
      <section class="sales-delivered" aria-labelledby="sales-delivered-title"><div class="container">
        <div class="section-intro"><p class="eyebrow">Teslim edilen takımlar</p><h2 id="sales-delivered-title">${escapeHtml(titles.delivered || "Tasarımdan sahaya.")}</h2><p>Forma Kutusu ile hazırlanıp teslim edilen gerçek takım formaları.</p></div>
        <div class="sales-delivered__grid">${salesDeliveredItems
          .map(([src, alt, width, height]) => `<button class="sales-delivered__item" type="button" data-gallery-item="${src}" data-gallery-alt="${escapeHtml(alt)}"><img src="${src}" alt="${escapeHtml(alt)}" width="${width}" height="${height}" loading="lazy"></button>`)
          .join("")}</div>
        <p class="sales-delivered__more"><a href="/uretim-ornekleri/">Üretim galerisini incele →</a></p>
      </div></section>
      <dialog class="gallery-dialog" data-gallery-dialog aria-label="Üretim görseli">
        <button type="button" class="dialog-close" data-dialog-close aria-label="Görseli kapat">×</button>
        <img src="/assets/references/uretim-kirmizi-hali-saha-takimi.webp" alt="" width="1200" height="800" data-gallery-image>
        <p data-gallery-caption></p>
      </dialog>
      ${afterModels}
      <section class="seo-fold-section"><div class="container">
        <details class="seo-fold">
          <summary><span>${escapeHtml(seoTitle)}</span><b>Devamını oku</b></summary>
          <div class="seo-fold__body prose">${seoHtml}</div>
        </details>
      </div></section>
      ${faqHtml}
      ${finalCta()}`;
}

function writePage(routePath, options) {
  const relative = routePath === "/" ? "index.html" : `${routePath.replace(/^\/|\/$/g, "")}/index.html`;
  const filePath = path.join(root, relative);

  if (curatedRoutes.has(routePath)) {
    if (!fs.existsSync(filePath)) {
      throw new Error(`Curated page is missing and will not be generated: ${relative}`);
    }
    routes.push(routePath);
    return;
  }

  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const output = pageShell({ ...options, path: routePath }).replace(/[ \t]+$/gm, "");
  fs.writeFileSync(filePath, output, "utf8");
  routes.push(routePath);
}

const homeFaq = [
  [
    "Minimum kaç adet sipariş verebilirim?",
    `${MIN_TEXT} ${MIXED_TEXT}`,
  ],
  [
    "Modelin renkleri değiştirilebilir mi?",
    "Evet. Seçilen model takım renklerine göre düzenlenebilir; logo, sponsor, isim ve numara detayları tasarım aşamasında eklenebilir.",
  ],
  [
    "Tasarımı üretimden önce görebilir miyim?",
    "Evet. Tasarım onayı alınmadan üretime geçilmez. Revizyon ihtiyacı tasarım aşamasında konuşulur.",
  ],
  [
    "Teslimat süresi nedir?",
    "İmalat süremiz, tasarım onayından sonra 5–7 iş günüdür; kargo süresi buna dahil değildir.",
  ],
  [
    "Çocuk ve yetişkin bedenleri birlikte hazırlanabilir mi?",
    "Beden dağılımı takım listesiyle planlanır. Uygun beden seçenekleri sipariş öncesinde teyit edilir.",
  ],
];

const featuredModels = models.filter((model) => model.featured).slice(0, 6);

writePage("/", {
  title: "Forma Kutusu | Takımına Özel Forma Tasarımı ve Üretimi",
  description:
    "Futbol, basketbol ve voleybol takımları için özel forma tasarımı ve süblimasyon üretimi. Model seçin, fiyatları inceleyin, siparişinizi başlatın.",
  pageClass: "home-page",
  preloadImage: "/assets/models/fk-007.webp",
  schemas: [organizationSchema(), faqSchema(homeFaq)],
  body: `
    <section class="hero">
      <div class="container hero__grid">
        <div class="hero__content">
          <p class="eyebrow">Takımına özel forma üretimi</p>
          <h1>Formanı seç.<br><span>Takım kimliğine dönüştürelim.</span></h1>
          <p class="lead">Futbol, basketbol ve voleybol takımları için model seçimi, tasarım desteği ve süblimasyon üretimini tek, anlaşılır süreçte buluşturuyoruz.</p>
          <div class="button-row">
            <a class="button" href="/modeller/">Forma Modellerini İncele</a>
            <a class="button button--ghost" href="/teklif/">Fiyatları Gör</a>
          </div>
          <ul class="hero__proof" aria-label="Hizmet özellikleri">
            <li><strong>5+</strong><span>adet set üretimi</span></li>
            <li><strong>Ücretsiz</strong><span>tasarım desteği</span></li>
            <li><strong>Onaylı</strong><span>üretim başlangıcı</span></li>
          </ul>
        </div>
        <div class="hero__visual">
          <div class="hero__image-frame">
            <img src="/assets/models/fk-007.webp" srcset="/assets/models/fk-007-640.webp 640w, /assets/models/fk-007.webp 1000w" sizes="(max-width: 52rem) 92vw, 38vw" alt="FK-007 mor, sarı ve turuncu özel forma ve şort modeli" width="1000" height="1250" loading="eager" fetchpriority="high">
            <span class="hero__model-code">FK-007</span>
          </div>
          <div class="hero__note"><span>01</span><p>Modeli seç</p><strong>Renklerini ve takım detaylarını birlikte uyarlayalım.</strong></div>
        </div>
      </div>
    </section>

    <section class="choice-section">
      <div class="container">
        ${sectionIntro("Takım türünü seç", "Nereden başlayacağını sen belirle.", "Halı saha ekibinden okul takımına kadar sipariş hazırlığını kullanım amacına göre sadeleştirdik.")}
        <div class="choice-grid">
          <a href="/hali-saha-formasi/"><span>01</span><h3>Halı saha takımı</h3><p>Model, renk, isim ve numara planını hızlıca oluştur.</p><strong>İncele ↗</strong></a>
          <a href="/okul-turnuva-formasi/"><span>02</span><h3>Okul ve turnuva</h3><p>Farklı bedenleri ve takım listesini tek dosyada hazırla.</p><strong>İncele ↗</strong></a>
          <a href="/takima-ozel-forma/"><span>03</span><h3>Spor kulübü</h3><p>Takım kimliğine uygun tasarım ve üretim kapsamını netleştir.</p><strong>İncele ↗</strong></a>
          <a href="/forma-sort-takimi/"><span>04</span><h3>Forma + şort</h3><p>Forma ve şort detaylarını aynı sipariş içinde planla.</p><strong>İncele ↗</strong></a>
        </div>
      </div>
    </section>

    <section class="models-section">
      <div class="container">
        ${sectionIntro("Öne çıkan modeller", "Bir model kodu seç. Gerisini birlikte netleştirelim.", "Kartları favorilerine ekleyebilir, seçtiklerini tek WhatsApp mesajında paylaşabilirsin.")}
        ${modelGrid(featuredModels, false)}
        <div class="section-action"><a class="text-link" href="/modeller/">Tüm forma modellerini gör <span aria-hidden="true">→</span></a></div>
      </div>
    </section>

    <section class="process-section">
      <div class="container">
        ${sectionIntro("Şeffaf sipariş süreci", "Fikirden sahaya dört net adım.", "Fiyatları incele, sipariş ayrıntılarını WhatsApp görüşmesinde netleştir.")}
        <ol class="process-grid">
          <li><span>01</span><h3>Modeli belirle</h3><p>Katalogdan model kodunu seç veya aradığın tasarım yönünü anlat.</p></li>
          <li><span>02</span><h3>Takım detaylarını gönder</h3><p>Renk, logo, sponsor, isim-numara ve beden listesini paylaş.</p></li>
          <li><span>03</span><h3>Tasarımı onayla</h3><p>Hazırlanan görseli kontrol et; onayından önce üretime başlanmaz.</p></li>
          <li><span>04</span><h3>Üretim ve gönderim</h3><p>Onaylanan kapsam üretime alınır; güncel gönderim bilgisi paylaşılır.</p></li>
        </ol>
      </div>
    </section>

    <section class="production-section">
      <div class="container">
        ${sectionIntro("Gerçek üretimler", "Ekrandaki tasarımın sahadaki karşılığı.", "Yalnızca hâlihazırda yayınlanmış üretim görsellerini kullanıyoruz; müşteri adı veya özel sipariş verisi göstermiyoruz.")}
        <div class="production-grid">
          ${[
            ["uretim-kirmizi-hali-saha-takimi.webp", "Kırmızı beyaz özel tasarım halı saha formalarıyla takım fotoğrafı", 1200, 800],
            ["uretim-mavi-siyah-cizgili-forma.webp", "Mavi siyah çizgili, isim numara baskılı takım formaları", 1200, 900],
            ["uretim-beyaz-mavi-desenli-forma.webp", "Beyaz mavi desenli, isim numara baskılı süblimasyon forma", 900, 1200],
            ["uretim-siyah-sari-futbol-takimi.webp", "Siyah sarı süblimasyon futbol formalarıyla sahada takım fotoğrafı", 1200, 900],
            ["uretim-yesil-beyaz-cizgili-forma.webp", "Sponsor baskılı yeşil beyaz çizgili takım forması", 900, 1200],
            ["uretim-lacivert-forma-sort-takimi.webp", "Numara baskılı lacivert beyaz forma ve şort takımı", 900, 1200],
          ]
            .map(
              ([file, alt, width, height]) =>
                `<button class="production-card" type="button" data-gallery-item="/assets/references/${file}" data-gallery-alt="${escapeHtml(alt)}"><img src="/assets/references/${file}" alt="${escapeHtml(alt)}" width="${width}" height="${height}" loading="lazy"><span>Yakından gör</span></button>`,
            )
            .join("")}
        </div>
      </div>
    </section>

    <section class="faq-section">
      <div class="container faq-section__grid">
        ${sectionIntro("Sipariş öncesi", "Kısa sorulara net cevaplar.", "Burada olmayan bir ayrıntı için fiyatları inceleyebilir veya WhatsApp’tan yazabilirsin.")}
        ${faqBlock(homeFaq)}
      </div>
    </section>
    ${finalCta()}

    <dialog class="gallery-dialog" data-gallery-dialog aria-label="Üretim görseli">
      <button type="button" class="dialog-close" data-dialog-close aria-label="Görseli kapat">×</button>
      <img src="/assets/references/uretim-kirmizi-hali-saha-takimi.webp" alt="" width="1200" height="800" data-gallery-image>
      <p data-gallery-caption></p>
    </dialog>`,
});

const modelPageSchemas = [
  breadcrumbSchema([
    { name: "Ana Sayfa", path: "/" },
    { name: "Forma Modelleri", path: "/modeller/" },
  ]),
  {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Forma Kutusu Forma Modelleri",
    url: `${site.origin}/modeller/`,
    description:
      "Futbol, basketbol ve voleybol için filtrelenebilir özel forma modeli koleksiyonu.",
  },
];

writePage("/modeller/", {
  title: "Forma Modelleri | Futbol, Basketbol ve Voleybol",
  description:
    "Takıma özel futbol, basketbol ve voleybol forma modellerini kodla arayın, branşa göre filtreleyin ve favorilerinizi WhatsApp üzerinden paylaşın.",
  pageClass: "models-page",
  schemas: modelPageSchemas,
  body: `
    ${breadcrumbs([
      { name: "Ana Sayfa", path: "/" },
      { name: "Forma Modelleri", path: "/modeller/" },
    ])}
    ${innerHero({
      eyebrow: "Model kataloğu",
      title: "Takımına uygun modeli bul.",
      copy: "Model koduyla ara, branşa göre filtrele, favorilerini tek listede topla. Her model takım renklerine göre yeniden ele alınabilir.",
      image: { src: "/assets/models/fk-031.webp", alt: "FK-031 özel futbol forma modeli", width: 640, height: 800 },
    })}
    <section class="catalog-section">
      <div class="container">
        <div class="catalog-toolbar" data-catalog-toolbar>
          <label class="search-field">
            <span>Model kodu ara</span>
            <input type="search" placeholder="Örn. FK-007" autocomplete="off" data-model-search>
          </label>
          <div class="filter-group" role="group" aria-label="Branşa göre filtrele">
            <button type="button" class="filter-button is-active" data-model-filter="all" aria-pressed="true">Tümü</button>
            <button type="button" class="filter-button" data-model-filter="futbol" aria-pressed="false">Futbol</button>
            <button type="button" class="filter-button" data-model-filter="basketbol" aria-pressed="false">Basketbol</button>
            <button type="button" class="filter-button" data-model-filter="voleybol" aria-pressed="false">Voleybol</button>
            <button type="button" class="filter-button" data-model-filter="favorites" aria-pressed="false">Favoriler <span data-favorite-count>0</span></button>
          </div>
          <button type="button" class="button button--small" data-share-favorites disabled>Favorileri WhatsApp’tan Gönder</button>
        </div>
        <p class="catalog-result" role="status" aria-live="polite" data-model-result>${models.length} model gösteriliyor.</p>
        ${modelGrid(models)}
        <div class="empty-state" data-model-empty hidden>
          <h2>Eşleşen model bulunamadı.</h2>
          <p>Model kodunu kontrol et veya farklı bir branş filtresi seç.</p>
        </div>
      </div>
    </section>
    ${finalCta("Favorilerini seçtiysen siparişini birlikte tamamlayalım.")}`,
});

const categoryConfig = {
  futbol: {
    route: "/futbol/",
    title: "Futbol Forması Yaptırma ve Forma Modelleri",
    description:
      "Futbol forması yaptır: modelini seç ya da kendi desenini getir; renk, logo, isim ve numara takımına göre. Ücretsiz tasarım, 5–7 iş gününde üretim.",
    eyebrow: "Futbol formaları",
    heading: "Futbol forması yaptırma: takımına özel modeller.",
    copy: "Halı saha ekipleri, okul takımları, turnuva kadroları ve kulüpler için modelden siparişe uzanan sade bir akış.",
    image: { src: "/assets/models/fk-007.webp", alt: "FK-007 özel futbol forma ve şort modeli", width: 1000, height: 1250 },
    faq: [
      ["Futbol forması en az kaç adet yaptırılır?", `Forma + şort veya forma + şort + çorap setleri en az ${COMMERCE.minSet}, tek üst forma en az ${COMMERCE.minSingle} adetten başlar. ${MIXED_TEXT}`],
      ["Futbol formalarına isim ve numara eklenebilir mi?", "İsim, numara, logo ve sponsor bilgileri tasarım aşamasında modele uygulanabilir."],
      ["Kaleci forması da hazırlanabilir mi?", "Kaleciler için 50₺ uzun kollu fiyat farkı bulunmakta; ihtiyacı WhatsApp mesajında belirt."],
      ["Forma ve şort birlikte planlanabilir mi?", "Evet. Forma + şort fiyatı 450₺’dir."],
    ],
  },
  basketbol: {
    route: "/basketbol/",
    title: "Basketbol Forması Yaptırma ve Takım Modelleri",
    description:
      "Basketbol forması yaptır: forma ve şortu takım renklerinle, logo, isim ve numarayla tasarlayalım. Ücretsiz tasarım, 5–7 iş gününde üretim.",
    eyebrow: "Basketbol formaları",
    heading: "Basketbol forması yaptırma: parkeye uygun takım modelleri.",
    copy: "Basketbol forma ve şort modellerini kodla seç; takım renklerini, logoyu ve oyuncu listesini sipariş görüşmesine ekle.",
    image: { src: "/assets/models/fk-b-004.webp", alt: "FK-B-004 özel basketbol forma ve şort modeli", width: 640, height: 800 },
    faq: [
      ["Basketbol forması en az kaç adet yaptırılır?", `Forma + şort setleri en az ${COMMERCE.minSet}, tek üst forma en az ${COMMERCE.minSingle} adetten başlar; 5 kişilik bir kadro set olarak sipariş verebilir.`],
      ["Basketbol forması ve şortu birlikte hazırlanır mı?", "Evet. Forma + şort fiyatı 450₺’dir; adet ve beden dağılımı WhatsApp görüşmesinde belirtilir."],
      ["Oyuncu isim ve numaraları nasıl iletilir?", "Takım listesi CSV veya Excel dosyasıyla hazırlanabilir ve WhatsApp görüşmesine eklenebilir."],
      ["Çocuk ve yetişkin bedenleri aynı siparişte olabilir mi?", "Beden dağılımı sipariş öncesinde teyit edilerek takım listesine işlenir."],
    ],
  },
  voleybol: {
    route: "/voleybol/",
    title: "Voleybol Forması Yaptırma ve Takım Modelleri",
    description:
      "Voleybol forması yaptır: modelini seç ya da kendi desenini getir; renk, logo, isim ve numara takımına göre. Ücretsiz tasarım, 5–7 iş gününde üretim.",
    eyebrow: "Voleybol formaları",
    heading: "Voleybol forması yaptırma: takımına özel modeller.",
    copy: "Okul, turnuva ve kulüp takımları için voleybol modellerini incele; beden dağılımını ve oyuncu bilgilerini düzenli biçimde paylaş.",
    image: { src: "/assets/models/fk-v-002.webp", alt: "FK-V-002 özel voleybol forma modeli", width: 640, height: 800 },
    faq: [
      ["Voleybol forması en az kaç adet yaptırılır?", `Voleybolda en az ${COMMERCE.minVolleyball} adet sipariş verebilirsin.`],
      ["Voleybol modellerinin renkleri değiştirilebilir mi?", "Seçilen model takım renkleri ve kimlik öğelerine göre tasarım aşamasında düzenlenebilir."],
      ["Takım listesini dosya olarak gönderebilir miyim?", "Evet. Oyuncu adı, numarası ve bedeni için hazırlanan şablonu kullanabilirsin."],
      ["Üretimden önce tasarım onayı alınır mı?", "Onaylanan tasarım olmadan üretime başlanmaz."],
    ],
  },
};

for (const [sport, config] of Object.entries(categoryConfig)) {
  const categoryModels = models.filter((model) => model.sport === sport);
  writePage(config.route, {
    title: config.title,
    description: config.description,
    pageClass: "category-page",
    schemas: [
      breadcrumbSchema([
        { name: "Ana Sayfa", path: "/" },
        { name: config.eyebrow, path: config.route },
      ]),
      faqSchema(config.faq),
    ],
    body: `
      ${breadcrumbs([
        { name: "Ana Sayfa", path: "/" },
        { name: config.eyebrow, path: config.route },
      ])}
      ${innerHero({
        eyebrow: config.eyebrow,
        title: config.heading,
        copy: config.copy,
        image: config.image,
      })}
      <section class="models-section">
        <div class="container">
          ${modelGrid(categoryModels)}
        </div>
      </section>
      <section class="content-band">
        <div class="container content-band__grid">
          <div><p class="eyebrow">Kişiselleştirme</p><h2>Takım detaylarını tek yerde topla.</h2></div>
          <ul class="check-list"><li>Takım renkleri</li><li>Logo ve sponsor</li><li>Oyuncu isimleri ve numaraları</li><li>Beden dağılımı</li><li>Forma ve şort kapsamı</li><li>Kaleci ürünü ihtiyacı</li></ul>
        </div>
      </section>
      <section class="faq-section"><div class="container faq-section__grid">${sectionIntro("Sık sorulanlar", `${config.eyebrow} hakkında`, "Sipariş öncesinde en çok ihtiyaç duyulan bilgiler.")}${faqBlock(config.faq)}</div></section>
      ${finalCta()}`,
  });
}

const productDetailConfig = {
  futbol: {
    label: "Futbol",
    singular: "Futbol Forması",
    categoryRoute: "/futbol/",
    intro:
      "Halı saha, okul, turnuva ve kulüp takımları için renk, logo, sponsor, isim ve numara ayrıntılarıyla kişiselleştirilebilir.",
    scope: "Forma veya forma + şort",
  },
  basketbol: {
    label: "Basketbol",
    singular: "Basketbol Forma Modeli",
    categoryRoute: "/basketbol/",
    intro:
      "Basketbol takımları için forma ve şort görünümü; takım renkleri, logo, isim ve numara ayrıntılarıyla planlanabilir.",
    scope: "Forma + şort",
  },
  voleybol: {
    label: "Voleybol",
    singular: "Voleybol Forma Modeli",
    categoryRoute: "/voleybol/",
    intro:
      "Okul, turnuva ve kulüp takımları için renk, logo, isim, numara ve beden dağılımına göre kişiselleştirilebilir.",
    scope: "Takım ihtiyacına göre",
  },
};

function orderUpload(name, label, noneLabel, altLabel = "", textLabel = "") {
  const alt = altLabel
    ? `<label class="order-check"><input type="checkbox" name="${name}-alt" data-upload-alt="${altLabel}"> ${altLabel}</label>`
    : "";
  return `<div class="order-upload" data-upload>
                    <label class="order-upload__field"><span>${label}</span><input type="file" name="${name}" accept="image/png,image/jpeg,image/webp,image/svg+xml,application/pdf" data-upload-input></label>
                    <p class="order-upload__preview" data-upload-preview hidden></p>${textLabel ? `
                    <label class="order-field"><span>${textLabel} <small>(logo dosyan yoksa)</small></span><input type="text" name="${name}-text" maxlength="20" autocomplete="off" placeholder="ÖRN. FİRMA ADI" data-uppercase data-upload-text></label>` : ""}
                    <div class="order-checks">${alt}<label class="order-check"><input type="checkbox" name="${name}-none" data-upload-none> ${noneLabel}</label></div>
                  </div>`;
}

function orderSelect(name, label, options, placeholder = "") {
  const empty = placeholder ? `<option value="">${placeholder}</option>` : "";
  const items = options.map(([value, text]) => `<option value="${value}">${text}</option>`).join("");
  return `<label class="order-field"><span>${label}</span><select name="${name}" required>${empty}${items}</select></label>`;
}

// Önizlemeli formların "Desen Seç" galerisi: assets/data/desenler.json (branş + model kodu).
// Dosyalar /assets/onizleme/desen/<kod>.jpg (1650 px yükseklik) ve <kod>-k.jpg (180 px küçük kopya).
// Galeri seçilen branşın desenlerini gösterir; liste futbol, basketbol, voleybol sırasıyla.
const sportOrder = { futbol: 0, basketbol: 1, voleybol: 2 };
const previewPatterns = JSON.parse(fs.readFileSync(path.join(root, "assets", "data", "desenler.json"), "utf8"))
  .sort((a, b) => sportOrder[a.sport] - sportOrder[b.sport] || a.code.localeCompare(b.code))
  .map(({ sport, code }) => {
    const file = `/assets/onizleme/desen/${code.toLowerCase()}`;
    return { sport, code, src: `${file}.jpg`, thumb: `${file}-k.jpg` };
  });

// Beyaz ve siyaha ek yazı/numara renkleri (önizleme ve sipariş mesajı)
const textColors = [["#d4af37", "Gold"], ["#c8102e", "Kırmızı"], ["#14254f", "Lacivert"], ["#ffd400", "Sarı"]];

const shortsColors = [["#111111", "Siyah"], ["#ffffff", "Beyaz"], ["#14254f", "Lacivert"], ["#c8102e", "Kırmızı"]];

// three: Forma tasarla sihirbazında isteğe bağlı 3D önizleme düğmesi (forma-3d.js açar)
function previewStage({ three = false } = {}) {
  return `<div class="order-studio__stage" data-preview-stage>
              <canvas class="order-studio__canvas" width="1848" height="1888" role="img" aria-label="Seçimlerinize göre forma ve şort önizlemesi"></canvas>
              <span class="order-studio__status" data-preview-status aria-live="polite">Önizleme yükleniyor…</span>
              <button type="button" class="order-studio__save" data-preview-save hidden><span aria-hidden="true">↓</span> Görseli kaydet</button>${three ? `
              <button type="button" class="order-studio__3d" data-forma3d-toggle aria-pressed="false" hidden>3D önizleme</button>` : ""}
            </div>`;
}

// studio: "gallery" ya da "upload" verilirse form, Desen bölümünde "Hazır desenler" ve "Kendi desenim"
// sekmeleriyle tek tasarım alanı olur; verilen değer açılıştaki sekmedir.
function orderForm({ id, sport = "", label, custom = false, preview = "", sportPick = false, studio = "" }) {
  if (studio) {
    preview = studio;
    sportPick = true;
    custom = studio === "upload";
  }
  // Basketbolda polo yaka yok; kaleci yalnızca futbolda, libero yalnızca voleybolda.
  // Özel tasarım ve Forma + şort formlarında branş müşteri tarafından seçilir; ilgili bölümleri JS gösterir.
  const pickSport = custom || sportPick;
  const collars = sport === "basketbol" ? ["Sıfır yaka", "V yaka"] : ["Sıfır yaka", "V yaka", "Polo yaka"];
  const goalkeeper =
    pickSport || sport === "futbol"
      ? `<fieldset class="order-form__section" data-sport-only="futbol"${pickSport ? " hidden" : ""}>
                <legend>Kaleci</legend>
                <label class="order-check"><input type="checkbox" name="goalkeeper"> Kaleci forması var (uzun kol)</label>
                <label class="order-field" data-goalkeeper-count hidden><span>Kaleci forması adedi</span><input type="number" name="goalkeeper-count" min="1" max="60" value="1" inputmode="numeric"></label>
                <p class="order-form__warning" data-goalkeeper-note hidden>Kaleci formalarında uzun kol için adet başı +50₺ fiyat farkı uygulanır.</p>
              </fieldset>`
      : "";
  const libero =
    pickSport || sport === "voleybol"
      ? `<fieldset class="order-form__section" data-sport-only="voleybol"${pickSport ? " hidden" : ""}>
                <legend>Libero</legend>
                <label class="order-check"><input type="checkbox" name="libero"> Libero forması var</label>
                <label class="order-field" data-libero-count hidden><span>Libero forması adedi</span><input type="number" name="libero-count" min="1" max="60" value="1" inputmode="numeric"></label>
                <p class="order-form__hint" data-libero-note hidden>Libero formaları için fiyat farkı yoktur.</p>
              </fieldset>`
      : "";
  const design = custom && !studio
    ? `<fieldset class="order-form__section">
                <legend>Kendi tasarımını yükle</legend>
                <label class="order-field"><span>Branş</span><select name="sport" required data-order-sport><option value="">Seçin</option><option value="futbol">Futbol</option><option value="basketbol">Basketbol</option><option value="voleybol">Voleybol</option></select></label>
                <div class="order-upload">
                  <label class="order-upload__field"><span>Desen veya tasarım görselleri <small>(en fazla 5 dosya)</small></span><input type="file" name="design" multiple accept="image/png,image/jpeg,image/webp,image/svg+xml,application/pdf" data-design-input></label>
                  <ul class="order-design-list" data-design-preview hidden></ul>
                  <p class="order-form__hint">İlk görsel önizlemede formaya uygulanır. Branşı seçtiğinizde önizleme o branşın modeline geçer.</p>
                </div>
              </fieldset>`
    : "";
  const reel = `<div class="reel" data-pattern-reel data-patterns="${escapeHtml(JSON.stringify(previewPatterns))}">
                  <span class="reel__label">Desen Seç</span>
                  <div class="reel__row">
                    <button type="button" class="reel__nav" data-reel-prev aria-label="Önceki desenler">‹</button>
                    <div class="reel__track" data-reel-track role="listbox" aria-label="Desenler"></div>
                    <button type="button" class="reel__nav" data-reel-next aria-label="Sonraki desenler">›</button>
                  </div>
                  <p class="reel__meta"><strong data-reel-name>${escapeHtml(previewPatterns[0].code)}</strong><span data-reel-page></span></p>
                </div>
                <input type="hidden" name="pattern-code" value="${escapeHtml(previewPatterns[0].code)}">`;
  const studioPick = studio
    ? `<fieldset class="order-form__section">
                <legend>Desen</legend>
                <div class="pattern-tabs" role="tablist" aria-label="Desen kaynağı">
                  <button type="button" role="tab" data-pattern-mode="gallery" aria-selected="${studio === "gallery"}">Hazır desenler</button>
                  <button type="button" role="tab" data-pattern-mode="upload" aria-selected="${studio === "upload"}">Kendi desenim</button>
                </div>
                <input type="hidden" name="pattern-mode" value="${studio}">
                <div data-mode-panel="gallery"${studio === "gallery" ? "" : " hidden"}>
                ${reel}
                </div>
                <div class="order-upload" data-mode-panel="upload"${studio === "upload" ? "" : " hidden"}>
                  <label class="order-upload__field"><span>Desen veya tasarım görselleri <small>(en fazla 5 dosya)</small></span><input type="file" name="design" multiple accept="image/png,image/jpeg,image/webp,image/svg+xml,application/pdf" data-design-input></label>
                  <ul class="order-design-list" data-design-preview hidden></ul>
                  <p class="order-form__hint">İlk PNG, JPG veya WEBP görseli önizlemeye uygulanır. SVG ve PDF dosyalarını sipariş görüşmesinde paylaşabilirsin; önizlemede gösterilmez. Her dosya en fazla 10 MB olabilir.</p>
                </div>
              </fieldset>`
    : "";
  const patternPick =
    preview === "gallery" && !studio
      ? `<fieldset class="order-form__section">
                <legend>Desen</legend>
                ${reel}
              </fieldset>`
      : "";
  const textColor = preview
    ? `<div class="order-field" role="radiogroup" aria-label="Yazı ve numara rengi">
                  <span>Yazı ve numara rengi</span>
                  <div class="order-colors">
                    <label class="order-color"><input type="radio" name="text-color" value="#ffffff" data-label="Beyaz"${preview === "upload" ? "" : " checked"}><i style="background:#ffffff"></i> Beyaz</label>
                    <label class="order-color"><input type="radio" name="text-color" value="#111111" data-label="Siyah"${preview === "upload" ? " checked" : ""}><i style="background:#111111"></i> Siyah</label>
                    ${textColors.map(([value, name]) => `<label class="order-color"><input type="radio" name="text-color" value="${value}" data-label="${name}"><i style="background:${value}"></i> ${name}</label>`).join("")}
                  </div>
                </div>`
    : "";
  return `<form class="order-form" data-order-form data-model="${escapeHtml(id)}" data-sport-label="${escapeHtml(label)}"${sport ? ` data-sport="${escapeHtml(sport)}"` : ""}${custom ? " data-custom" : ""}${preview ? ` data-preview="${preview}"` : ""} novalidate>
              <h2 class="order-form__title">${custom && !studio ? "Özel tasarım siparişini oluştur" : "Siparişini oluştur"}</h2>
              ${design}
              <fieldset class="order-form__section">
                <legend>Sipariş bilgileri</legend>
                ${sportPick && !custom ? `<label class="order-field"><span>Branş</span><select name="sport" required data-order-sport><option value="">Seçin</option><option value="futbol">Futbol</option><option value="basketbol">Basketbol</option><option value="voleybol">Voleybol</option></select></label>
                ` : ""}<label class="order-field"><span>Adet <small>(en az 5)</small></span><input type="number" name="quantity" min="5" max="60" value="5" inputmode="numeric" required data-order-quantity></label>
                <div class="order-selects">
                  ${orderSelect("scope", "Ürün", [["takim", "Forma + şort"], ["ust", "Tek üst forma"]])}
                  ${orderSelect("collar", "Yaka tipi", collars.map((collar) => [collar, collar]), "Seçin")}
                  ${orderSelect("socks", "Çorap", [["yok", "Çorap yok"], ["siyah", "Siyah çorap"], ["beyaz", "Beyaz çorap"], ["mavi", "Mavi çorap"], ["kirmizi", "Kırmızı çorap"], ["yesil", "Yeşil çorap"]])}
                </div>${preview ? `
                <p class="order-form__hint">${pickSport ? "Futbolda önizleme seçtiğiniz yaka tipiyle, basketbol ve voleybolda V yaka ile gösterilir." : "Yaka tipini seçtiğinizde önizleme o yakayla gösterilir."}</p>` : ""}
              </fieldset>
              ${patternPick}${studioPick}
              <fieldset class="order-form__section">
                <legend>Forma önünü tasarla</legend>
                ${orderUpload("logo-left", "Sol göğüs logosu", "Sol göğüste logo yok", "TR Arma")}
                ${orderUpload("logo-right", "Sağ göğüs logosu", "Sağ göğüste logo yok")}
                ${orderUpload("sponsor", "Forma önü reklam", "Forma önünde reklam yok", "", "Ya da reklam yazısı")}
              </fieldset>
              <fieldset class="order-form__section">
                <legend>Forma arkasını tasarla</legend>
                <label class="order-field"><span>${preview ? "Kulüp ismi" : "Sırt yazısı"}</span><input type="text" name="back-text" maxlength="24" autocomplete="off" placeholder="ÖRN. KULÜP İSMİ" data-uppercase></label>
                <div class="order-checks">
                  <label class="order-check"><input type="checkbox" name="has-number" checked data-roster-toggle="number"> Numara var</label>
                  <label class="order-check"><input type="checkbox" name="has-name" checked data-roster-toggle="name"> İsim var</label>
                </div>
                ${textColor}${preview ? `
                <p class="order-form__hint">Önizlemede “10” ve “OYUNCU” örnek olarak gösterilir; her formaya listedeki isim ve numara yazılır.</p>` : ""}
              </fieldset>
              <fieldset class="order-form__section">
                <legend>İsim, numara ve beden listesi</legend>
                <p class="order-form__hint">Forma üzerine yazılacak bilgiler. Satır sayısı adet kadar oluşur.</p>
                <div class="order-roster" data-order-roster></div>
                <noscript><p class="order-form__hint">Listeyi oluşturmak için tarayıcında JavaScript açık olmalı; dilersen listeyi WhatsApp'tan gönderebilirsin.</p></noscript>
              </fieldset>
              <fieldset class="order-form__section" data-order-shorts>
                <legend>Şort</legend>${preview ? `
                <div class="order-field" role="radiogroup" aria-label="Şort rengi">
                  <span>Şort rengi</span>
                  <div class="order-colors">
                    <label class="order-color"><input type="radio" name="shorts-color" value="" data-label="Desenle uyumlu" checked><i class="order-color__auto"></i> Desenle uyumlu</label>
                    ${shortsColors.map(([value, name]) => `<label class="order-color"><input type="radio" name="shorts-color" value="${value}" data-label="${name}"><i style="background:${value}"></i> ${name}</label>`).join("")}
                  </div>
                </div>` : ""}
                <div class="order-checks">
                  <label class="order-check"><input type="checkbox" name="shorts-logo"${preview ? " checked" : ""}> Sağ paçaya logo ekle</label>
                  <label class="order-check"><input type="checkbox" name="shorts-number"${preview ? " checked" : ""}> Sol paçaya numara ekle</label>
                </div>
              </fieldset>
              ${goalkeeper}
              ${libero}
              <fieldset class="order-form__section">
                <legend>Sipariş notu</legend>
                <label class="order-field"><span>Eklemek istedikleriniz <small>(isteğe bağlı)</small></span><textarea name="order-note" rows="3" maxlength="500" placeholder="Teslim tarihi, renk tercihi, özel istekler…"></textarea></label>
              </fieldset>
              <div class="order-form__summary">
                <div class="order-total" aria-live="polite">
                  <span class="order-total__label">Toplam tutar</span>
                  <strong class="order-total__value" data-order-total></strong>
                  <span class="order-total__detail" data-order-total-detail></span>
                  <span class="order-total__fabric">Kumaş: <strong>Poly Mesh</strong></span>
                </div>
                <ul class="order-trust">
                  <li>Ücretsiz tasarım desteği</li>
                  <li>Onayın olmadan üretime geçilmez</li>
                  <li>Onaydan sonra 5–7 iş günü üretim</li>
                </ul>
                <p class="order-form__errors" data-order-errors role="alert" hidden></p>
                <button class="button order-form__submit" type="submit"><span aria-hidden="true">◉</span> Siparişi WhatsApp'a gönder</button>
                <p class="order-form__hint" data-order-status aria-live="polite">Sipariş mesajı doğrudan WhatsApp sohbetimize gelir. ${custom || studio ? "Tasarım görsellerini ve logoları" : "Logoları"} mesajı gönderdikten sonra sohbete eklemen yeterli. Dosyalar bu siteye yüklenmez.</p>
                <a class="order-form__prices" href="/teklif/#fiyatlar">Fiyatları ve teslimat koşullarını gör</a>
              </div>
            </form>`;
}

// Forma tasarla sihirbazı: Yaka → Model → Forma düzenleme → Oyuncu bilgileri → Sipariş.
// Alan adları sipariş formuyla aynıdır; site.js (liste, tutar, WhatsApp) ve forma-onizleme.js
// (önizleme) aynı formu okur. forma-sihirbaz.js adımları, model kartlarını ve renk paletlerini yönetir.
// Tasarım aracına yönlendiren bant: hizmet sayfalarında ayrı form yerine tek tasarım alanına gider
function designCta({ href, title, copy }) {
  return `<section class="download-band design-cta"><div class="container download-band__inner"><div><p class="eyebrow">Online forma tasarımı</p><h2>${escapeHtml(title)}</h2><p>${escapeHtml(copy)}</p></div><a class="button" href="${href}">Formanı Tasarla →</a></div></section>`;
}

function designWizard() {
  const steps = ["Yaka Seçimi", "Model Seçimi", "Forma Düzenleme", "Oyuncu Bilgileri", "Sipariş"];
  const card = (name, value, title, sub, checked, extra = "") =>
    `<label class="wizard-card"${extra}><input type="radio" name="${name}" value="${value}" data-label="${escapeHtml(title)}"${checked ? " checked" : ""}><span class="wizard-card__icon" aria-hidden="true">${collarIcon(value)}</span><strong>${escapeHtml(title)}</strong>${sub ? `<small>${escapeHtml(sub)}</small>` : ""}</label>`;
  const nav = (n) => `<div class="wizard__nav">${n > 1 ? `<button type="button" class="button button--ghost wizard__back" data-wizard-back>← Geri</button>` : "<span></span>"}${n < 5 ? `<button type="button" class="button wizard__next" data-wizard-next>Devam Et →</button>` : ""}</div>`;
  const section = (title, body, attrs = "") => `<details class="wizard-acc"${attrs}><summary>${title}</summary><div class="wizard-acc__body">${body}</div></details>`;
  const swatchGroup = (name, label, list, first) => `<div class="order-colors" role="radiogroup" aria-label="${label}">${list.map(([value, text], i) => `<label class="order-color"><input type="radio" name="${name}" value="${value}" data-label="${text}"${(first === undefined ? i === 0 : value === first) ? " checked" : ""}><i style="background:${value}"></i> ${text}</label>`).join("")}</div>`;
  const keeperColors = [["#1f8a4c", "Yeşil"], ["#111111", "Siyah"], ["#5b2a86", "Mor"], ["#ff7a00", "Turuncu"], ["#ffd400", "Sarı"], ["#00a6a6", "Turkuaz"], ["#c8102e", "Kırmızı"], ["#ff4f9a", "Pembe"]];
  return `<form class="order-form wizard" data-order-form data-wizard data-model="Forma tasarla" data-sport-label="Forma tasarla" data-preview="color" novalidate>
          <nav class="wizard__tabs" aria-label="Tasarım adımları">${steps.map((s, i) => `<button type="button" class="wizard__tab" data-wizard-go="${i + 1}"${i === 0 ? ' aria-current="step"' : ""}><span>${i + 1}.</span> ${s}</button>`).join("")}</nav>
          <input type="hidden" name="quantity" value="5" data-order-quantity>
          <input type="hidden" name="ref-model" value="">

          <section class="wizard__step" data-step="1" aria-label="Yaka seçimi">
            <h2 class="wizard__title">Branşını ve yakanı seç</h2>
            <p class="wizard__lead">Önce branşı, sonra yaka tipini seç. Önizleme bu seçime göre hazırlanır.</p>
            <div class="wizard-cards wizard-cards--sport" role="radiogroup" aria-label="Branş">
              ${[["futbol", "Futbol", "Halı saha dahil"], ["basketbol", "Basketbol", "Atlet forma"], ["voleybol", "Voleybol", "Kısa kollu forma"]].map(([v, t, sub], i) => `<label class="wizard-card wizard-card--sport"><input type="radio" name="sport" value="${v}" data-label="${t}" data-order-sport${i === 0 ? " checked" : ""}><strong>${t}</strong><small>${sub}</small></label>`).join("")}
            </div>
            <h3 class="wizard__sub">Yaka tipi</h3>
            <div class="wizard-cards" role="radiogroup" aria-label="Yaka tipi">
              ${card("collar", "Sıfır yaka", "Sıfır yaka", "Bisiklet yaka", true)}
              ${card("collar", "V yaka", "V yaka", "", false)}
              ${card("collar", "Polo yaka", "Polo yaka", "Düğmeli yaka", false, ' data-collar-card="Polo yaka"')}
            </div>
            <p class="order-form__hint">Basketbol ve voleybolda önizleme V yaka ile gösterilir; basketbolda polo yaka yoktur.</p>
            ${nav(1)}
          </section>

          <section class="wizard__step" data-step="2" aria-label="Model seçimi" hidden>
            <h2 class="wizard__title">Modelini seç</h2>
            <p class="wizard__lead">Fiyat 300₺'den başlar · <span data-min-rule>${MIN_SHORT}</span> · Kumaş: Poly Mesh</p>
            <p class="order-form__hint" data-ref-note hidden></p>
            <div class="pattern-tabs" role="tablist" aria-label="Model türü">
              <button type="button" role="tab" data-pattern-mode="color" aria-selected="true">Renkli modeller</button>
              <button type="button" role="tab" data-pattern-mode="gallery" aria-selected="false">Hazır desenler</button>
              <button type="button" role="tab" data-pattern-mode="upload" aria-selected="false">Kendi desenim</button>
            </div>
            <input type="hidden" name="pattern-mode" value="color">
            <input type="hidden" name="main-color" value="#14254f" data-label="Lacivert">
            <input type="hidden" name="accent-color" value="#d4af37" data-label="Gold">
            <div data-mode-panel="color">
              <p class="order-form__hint">Renkli modellerde ana rengi ve desen rengini bir sonraki adımda istediğin gibi değiştirebilirsin.</p>
              <div class="wizard-models" data-color-models role="radiogroup" aria-label="Renkli modeller"></div>
            </div>
            <div data-mode-panel="gallery" hidden>
              <p class="order-form__hint">Hazır desenler tasarımcılarımızın hazırladığı sabit renkli desenlerdir.</p>
              <div class="reel" data-pattern-reel data-patterns="${escapeHtml(JSON.stringify(previewPatterns))}">
                <span class="reel__label">Hazır desenler</span>
                <div class="reel__row">
                  <button type="button" class="reel__nav" data-reel-prev aria-label="Önceki desenler">‹</button>
                  <div class="reel__track" data-reel-track role="listbox" aria-label="Desenler"></div>
                  <button type="button" class="reel__nav" data-reel-next aria-label="Sonraki desenler">›</button>
                </div>
                <p class="reel__meta"><strong data-reel-name>${escapeHtml(previewPatterns[0].code)}</strong><span data-reel-page></span></p>
              </div>
            </div>
            <input type="hidden" name="pattern-code" value="FK-R-01">
            <div class="order-upload" data-mode-panel="upload" hidden>
              <label class="order-upload__field"><span>Desen veya tasarım görselleri <small>(en fazla 5 dosya)</small></span><input type="file" name="design" multiple accept="image/png,image/jpeg,image/webp,image/svg+xml,application/pdf" data-design-input></label>
              <ul class="order-design-list" data-design-preview hidden></ul>
              <p class="order-form__hint">İlk görsel önizlemede formaya uygulanır. Desen yükleyene kadar forma beyaz görünür.</p>
            </div>
            <p class="order-form__errors" data-step-errors role="alert" hidden></p>
            ${nav(2)}
          </section>

          <section class="wizard__step wizard__edit" data-step="3" aria-label="Forma düzenleme" hidden>
            <div class="wizard__preview">
              ${previewStage({ three: true })}
              <div class="wizard__views" role="tablist" aria-label="Görünüm">
                <button type="button" role="tab" data-view="takim" aria-selected="true">Takım</button>
                <button type="button" role="tab" data-view="on" aria-selected="false">Ön</button>
                <button type="button" role="tab" data-view="arka" aria-selected="false">Arka</button>
              </div>
              <div class="forma3d" data-forma3d hidden>
                <div class="forma3d__controls" data-forma3d-controls>
                  <button type="button" data-forma3d-turn="-1" aria-label="Sola döndür">↺</button>
                  <button type="button" data-forma3d-turn="1" aria-label="Sağa döndür">↻</button>
                  <button type="button" data-forma3d-reset>Sıfırla</button>
                  <select data-forma3d-collar aria-label="Yaka tipi">${["Sıfır yaka", "V yaka", "Polo yaka"].map((c) => `<option value="${c}">${c}</option>`).join("")}</select>
                </div>
                <p class="forma3d__note" data-forma3d-note aria-live="polite"></p>
              </div>
            </div>
            <div class="wizard__panel">
              <h2 class="wizard__title">Formanı düzenle</h2>
              ${section("Ana renk", `<div data-palette="main-color"></div>`, ' data-color-only data-focus="takim" open')}
              ${section("Desen rengi", `<div data-palette="accent-color"></div>`, ' data-color-only data-focus="takim"')}
              <p class="order-form__hint wizard__fixed-note" data-gallery-note hidden>Hazır desenlerin renkleri sabittir. Renkleri değiştirmek için 2. adımda <strong>Renkli modeller</strong>den seç.</p>
              ${section("Ürün ve şort", `${orderSelect("scope", "Ürün", [["ust", "Tek üst forma"], ["takim", "Forma + şort"], ["komple", "Forma + şort + çorap"]]).replace('value="takim"', 'value="takim" selected')}
                <p class="order-form__hint" data-min-rule>${MIN_SHORT}</p>
                <div data-order-shorts>
                  <div class="order-field" role="radiogroup" aria-label="Şort rengi">
                    <span>Şort rengi</span>
                    <div class="order-colors">
                      <label class="order-color"><input type="radio" name="shorts-color" value="" data-label="Formayla uyumlu" checked><i class="order-color__auto"></i> Formayla uyumlu</label>
                      ${shortsColors.map(([value, name]) => `<label class="order-color"><input type="radio" name="shorts-color" value="${value}" data-label="${name}"><i style="background:${value}"></i> ${name}</label>`).join("")}
                    </div>
                  </div>
                  <div class="order-checks">
                    <label class="order-check"><input type="checkbox" name="shorts-logo" checked> Sağ paçaya logo ekle</label>
                    <label class="order-check"><input type="checkbox" name="shorts-number" checked> Sol paçaya numara ekle</label>
                  </div>
                </div>`, ' data-focus="on"')}
              ${section("Çorap", `<label class="order-check wizard-switch"><input type="checkbox" name="socks-on" data-socks-toggle> Çorap istiyorum <small>(+50₺)</small></label>
                <div data-socks-colors hidden><div class="order-colors" role="radiogroup" aria-label="Çorap rengi">${[["yok", "Yok", "transparent"], ["siyah", "Siyah", "#111111"], ["beyaz", "Beyaz", "#ffffff"], ["mavi", "Mavi", "#1f4fbf"], ["kirmizi", "Kırmızı", "#c8102e"], ["yesil", "Yeşil", "#1f8a4c"]].map(([v, t, c]) => `<label class="order-color"><input type="radio" name="socks" value="${v}" data-label="${t}"${v === "yok" ? " checked" : ""}><i style="background:${c}"></i> ${t}</label>`).join("")}</div></div>`, ' data-focus="takim"')}
              ${section("Kumaş", `<div class="wizard-fabric"><strong>Poly Mesh</strong><p>Tüm formalarımız piyasadaki en kaliteli forma kumaşlarından Poly Mesh ile üretilir. Nefes alır, hafiftir ve süblimasyon baskıda renkler canlı kalır. Fiyat farkı yoktur.</p></div>`)}
              ${section("Göğüs logoları", `${orderUpload("logo-left", "Sol göğüs logosu", "Sol göğüste logo yok", "TR Arma")}
                ${orderUpload("logo-right", "Sağ göğüs logosu", "Sağ göğüste logo yok")}`, ' data-focus="on"')}
              ${section("Sponsor", orderUpload("sponsor", "Forma önü reklam", "Forma önünde reklam yok", "", "Ya da reklam yazısı"), ' data-focus="on"')}
              ${section("Sırt yazısı ve numara", `<label class="order-field"><span>Kulüp ismi</span><input type="text" name="back-text" maxlength="24" autocomplete="off" placeholder="ÖRN. KULÜP İSMİ" data-uppercase></label>
                <div class="order-checks">
                  <label class="order-check"><input type="checkbox" name="has-number" checked data-roster-toggle="number"> Numara var</label>
                  <label class="order-check"><input type="checkbox" name="has-name" checked data-roster-toggle="name"> İsim var</label>
                </div>
                <div class="order-field" role="radiogroup" aria-label="Yazı ve numara rengi">
                  <span>Yazı ve numara rengi</span>
                  ${swatchGroup("text-color", "Yazı ve numara rengi", [["#ffffff", "Beyaz"], ["#111111", "Siyah"], ...textColors])}
                </div>
                <p class="order-form__hint">Önizlemede “10” ve “OYUNCU” örnek olarak gösterilir; her formaya oyuncu listesindeki isim ve numara yazılır.</p>`, ' data-focus="arka"')}
              ${section("Kaleci forması", `<p class="order-form__hint">Kaleciyi 4. adımda oyuncu listesinde işaretle. Kaleci forması uzun kollu hazırlanır, kaleci başına +50₺.</p>
                <div class="order-field"><span>Kaleci forması rengi</span>${swatchGroup("keeper-color", "Kaleci forması rengi", keeperColors)}</div>`, ' data-sport-only="futbol" data-focus="takim"')}
              <p class="order-form__errors" data-step-errors role="alert" hidden></p>
              ${nav(3)}
            </div>
          </section>

          <section class="wizard__step" data-step="4" aria-label="Oyuncu bilgileri" hidden>
            <div class="wizard__players">
              <div>
                <h2 class="wizard__title">Oyuncu bilgileri</h2>
                <p class="wizard__lead">Her oyuncu için isim, numara ve beden gir. Kaleci, şort ve çorap oyuncu bazında seçilir; aynı siparişte setli ve yalnızca üst forma alan oyuncular birlikte olabilir.</p>
                <div class="order-roster wizard-roster" data-order-roster></div>
                <div class="wizard-roster__foot">
                  <p class="wizard-roster__count" data-roster-count></p>
                  <button type="button" class="button wizard-roster__add" data-roster-add>+ Oyuncu ekle</button>
                </div>
                <fieldset class="wizard-extras">
                  <legend>Ek ürünler <small>(isteğe bağlı)</small></legend>
                  <label class="order-field"><span>Ek tek şort <small>(adet, +150₺)</small></span><input type="number" name="extra-shorts" min="0" max="${COMMERCE.maxQty}" step="1" value="0" inputmode="numeric"></label>
                  <label class="order-field"><span>Ek çorap <small>(çift, +50₺)</small></span><input type="number" name="extra-socks" min="0" max="${COMMERCE.maxSocks}" step="1" value="0" inputmode="numeric"></label>
                  <p class="order-form__hint">Listedeki oyunculara ek olarak hazırlanır. Ek şortların bedenlerini sipariş notuna yaz.</p>
                </fieldset>
              </div>
              <aside class="wizard-side">
                <h3>Sipariş özeti</h3>
                <div class="order-total" aria-live="polite">
                  <span class="order-total__label">Toplam tutar</span>
                  <strong class="order-total__value" data-order-total></strong>
                  <span class="order-total__detail" data-order-total-detail></span>
                  <span class="order-total__fabric">Kumaş: <strong>Poly Mesh</strong></span>
                </div>
                <p class="order-form__errors" data-step-errors role="alert" hidden></p>
                <button type="button" class="button wizard__next" data-wizard-next>Siparişi tamamla →</button>
              </aside>
            </div>
            ${nav(4)}
          </section>

          <section class="wizard__step" data-step="5" aria-label="Sipariş" hidden>
            <h2 class="wizard__title">Sipariş özeti</h2>
            <p class="wizard__lead">Siparişi gönderdiğinde logoların ve tasarım görselin bir sipariş koduyla kaydedilir; özet ve dosya bağlantısı WhatsApp mesajına eklenir.</p>
            <div class="wizard-review" data-wizard-review></div>
            <label class="order-field"><span>Sipariş notu <small>(isteğe bağlı)</small></span><textarea name="order-note" rows="3" maxlength="500" placeholder="Teslim tarihi, özel istekler…"></textarea></label>
            <div class="order-form__summary">
              <ul class="order-trust">
                <li>Ücretsiz tasarım desteği</li>
                <li>Onayın olmadan üretime geçilmez</li>
                <li>Onaydan sonra 5–7 iş günü üretim</li>
                <li>Ödeme: Havale / EFT</li>
              </ul>
              <p class="order-form__errors" data-order-errors role="alert" hidden></p>
              <div class="wizard__actions">
                <button type="button" class="button button--ghost" data-wizard-download><span aria-hidden="true">↓</span> Tasarımı indir</button>
                <button class="button order-form__submit" type="submit"><span aria-hidden="true">◉</span> Siparişi WhatsApp'tan gönder</button>
              </div>
              <p class="order-form__hint" data-order-status aria-live="polite">Gönderdiğinde logoların ve tasarım görselin 180 gün saklanır, sonra silinir; yalnızca sipariş bağlantısını bilen açabilir. Oyuncu listesi siteye kaydedilmez, WhatsApp mesajında kalır. <a href="/kvkk-ve-gizlilik/">Gizlilik notu</a></p>
              <a class="order-form__prices" href="/teklif/#fiyatlar">Fiyatları ve teslimat koşullarını gör</a>
            </div>
            ${nav(5)}
          </section>
        </form>`;
}

// Yaka kartı ikonları (sade çizgi)
function collarIcon(value) {
  const neck = {
    "Sıfır yaka": '<path d="M24 10c3 5 13 5 16 0"/>',
    "V yaka": '<path d="M24 10l8 10 8-10"/>',
    "Polo yaka": '<path d="M24 10l8 8 8-8M24 10l-3 7 7 3M40 10l3 7-7 3M32 18v10"/>',
  }[value] || "";
  return `<svg viewBox="0 0 64 56" width="64" height="56" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"><path d="M24 10L12 14 4 26l8 5 4-5v26h32V26l4 5 8-5-8-12-12-4"/>${neck}</svg>`;
}

for (const model of models) {
  const config = productDetailConfig[model.sport];
  const route = modelUrl(model);
  const image = modelImageAttributes(
    model,
    "(max-width: 68rem) calc(100vw - 2rem), 48vw",
  );
  const related = models
    .filter((candidate) => candidate.sport === model.sport && candidate.id !== model.id)
    .slice(0, 3);
  // Aranabilir ad: kod + renk/desen + branş (ör. "FK-001 Turkuaz Dalga Desenli Futbol Forması")
  const heading = `${model.id} ${model.label} ${config.label} Forması`;
  const minimum = minimumLabel(model.sport);
  const isVolleyball = model.sport === "voleybol";
  const description = `${model.id} ${`${model.label} ${config.label} Forması`.toLocaleLowerCase("tr-TR")}: ${isVolleyball ? `${COMMERCE.minVolleyball} adetten` : `şortlu set ${COMMERCE.minSet}, tek üst ${COMMERCE.minSingle} adetten`}. Renk, logo, isim ve numara takımına göre; ücretsiz tasarım.`;
  const offerMessage = `Merhaba, ${model.id} (${config.label}) modeli için teklif almak istiyorum.\nÜrün: ${isVolleyball ? "tek üst forma" : "forma + şort"}\nAdet: ${COMMERCE.minSet}`;

  writePage(route, {
    title: heading,
    description,
    pageClass: "product-page",
    ctaMessage: offerMessage,
    preloadImage: model.image,
    schemas: [
      breadcrumbSchema([
        { name: "Ana Sayfa", path: "/" },
        { name: "Forma Modelleri", path: "/modeller/" },
        { name: model.id, path: route },
      ]),
      {
        "@context": "https://schema.org",
        "@type": "Product",
        name: model.name,
        sku: model.id,
        category: model.category,
        image: `${site.origin}${model.image}`,
        description,
        url: `${site.origin}${route}`,
        brand: { "@type": "Brand", name: site.name },
        additionalProperty: [
          { "@type": "PropertyValue", name: "Minimum sipariş", value: minimum },
          {
            "@type": "PropertyValue",
            name: "Kişiselleştirme",
            value: "Renk, logo, sponsor, isim ve numara",
          },
        ],
        offers: {
          "@type": "Offer",
          url: `${site.origin}${route}`,
          price: String(site.priceFrom),
          priceCurrency: "TRY",
          availability: "https://schema.org/InStock",
          eligibleQuantity: { "@type": "QuantitativeValue", minValue: 5, unitCode: "C62" },
          seller: { "@type": "Organization", name: site.name },
          hasMerchantReturnPolicy: {
            "@type": "MerchantReturnPolicy",
            applicableCountry: "TR",
            returnPolicyCategory: "https://schema.org/MerchantReturnNotPermitted",
          },
        },
      },
    ],
    body: `
      ${breadcrumbs([
        { name: "Ana Sayfa", path: "/" },
        { name: "Forma Modelleri", path: "/modeller/" },
        { name: model.id, path: route },
      ])}
      <section class="product-detail">
        <div class="container product-detail__grid">
          <div class="product-detail__gallery" data-product-gallery data-product-mode="full">
            <div class="product-detail__thumbs" role="group" aria-label="Ürün görseli görünümü">
              <button class="is-active" type="button" data-product-view="full" aria-pressed="true" aria-label="${model.id} tam ürün görünümünü göster">
                <span class="product-detail__thumb-frame"><img src="${model.image}" alt="" width="${image.width}" height="${image.height}" loading="lazy"></span>
                <span>Tam</span>
              </button>
              <button type="button" data-product-view="detail" aria-pressed="false" aria-label="${model.id} ürün detayını yakın göster">
                <span class="product-detail__thumb-frame product-detail__thumb-frame--detail"><img src="${model.image}" alt="" width="${image.width}" height="${image.height}" loading="lazy"></span>
                <span>Detay</span>
              </button>
            </div>
            <div class="product-detail__visual">
              <a href="${model.image}" target="_blank" rel="noopener" aria-label="${model.id} ürün görselini tam boy aç">
                <img src="${model.image}"${image.responsive} alt="${escapeHtml(model.alt)}" width="${image.width}" height="${image.height}" loading="eager" fetchpriority="high" data-product-image>
                <span>Görseli tam boy aç ↗</span>
              </a>
              <div class="product-detail__badges" aria-label="Ürün özellikleri">
                <span>${model.featured ? "Öne çıkan" : "Takıma özel"}</span>
                <span>${escapeHtml(config.label)}</span>
              </div>
              <button class="favorite-button" type="button" data-favorite="${model.id}" aria-label="${model.id} modelini favorilere ekle" aria-pressed="false"><span aria-hidden="true">♡</span></button>
            </div>
          </div>
          <div class="product-detail__info">
            <p class="eyebrow">${escapeHtml(model.category)} · ${model.id}</p>
            <h1>${escapeHtml(heading)}</h1>
            <p class="lead">${escapeHtml(model.summary)}</p>
            <p class="product-detail__story">${escapeHtml(model.story)}</p>
            <div class="product-detail__pricing"><span>Fiyatlandırma</span><strong>Üst forma 300₺</strong><small>Forma + şort 450₺ · Forma + şort + çorap 500₺ · Tek şort 150₺ · Tek çorap 50₺ · Ödeme: Havale / EFT</small></div>
            <dl class="product-detail__facts">
              <div><dt>Model kodu</dt><dd>${model.id}</dd></div>
              <div><dt>Branş</dt><dd>${escapeHtml(config.label)}</dd></div>
              <div><dt>Minimum sipariş</dt><dd>${minimum}</dd></div>
              <div><dt>Ürün kapsamı</dt><dd>${escapeHtml(config.scope)}</dd></div>
            </dl>
            <div class="product-detail__design"><div class="button-row"><a class="button sales-hero__wa" href="${whatsappUrl(offerMessage)}" target="_blank" rel="noopener noreferrer">Bu model için teklif al</a><a class="button button--ghost" href="/forma-tasarla/?model=${model.id}&brans=${model.sport}">Bu modelle tasarla →</a></div><p><strong>Tasarımı görmeden üretime geçmiyoruz.</strong> Renkleri, logonu, isim-numarayı ve oyuncu listesini tasarım aracında 5 adımda tamamla. Model kodu siparişine eklenir.</p></div>
            <p class="product-detail__note">Kaleciler için 50₺ uzun kollu fiyat farkı bulunmakta. İmalat süresi tasarım onayından sonra 5–7 iş günüdür.</p>
            <div class="product-detail__accordions">
              <details open><summary>Model ve ürün bilgileri</summary><div><ul><li>Model kodu: ${model.id}</li><li>Branş: ${escapeHtml(config.label)}</li><li>Ürün kapsamı: ${escapeHtml(config.scope)}</li><li>Minimum sipariş: ${minimum}</li></ul></div></details>
              <details><summary>Kişiselleştirme seçenekleri</summary><div><ul><li>Takım renkleri</li><li>Logo ve sponsor</li><li>Oyuncu ismi ve forma numarası</li><li>Beden dağılımı</li></ul></div></details>
              <details><summary>Üretim ve teslimat süreci</summary><div><p>Tasarım onaylandıktan sonra imalat 5–7 iş günü sürer. Ardından sipariş kargoyla Türkiye geneline gönderilir; kargo süresi buna dahil değildir.</p></div></details>
              <details><summary>Beden ve bakım bilgisi</summary><div><p>Çocuk ve yetişkin beden seçenekleri ile kullanılacak ürüne uygun bakım talimatları sipariş öncesinde doğrulanır.</p></div></details>
              <details><summary>Ürün açıklaması</summary><div><p>${escapeHtml(model.summary)} Görseldeki model takım renklerine ve kimlik öğelerine göre yeniden ele alınabilir.</p></div></details>
            </div>
            <div class="product-detail__trust" aria-label="Sipariş avantajları"><span>${minimum}</span><span>Ücretsiz tasarım desteği</span><span>Tasarım onayı</span></div>
          </div>
        </div>
      </section>
      <section class="content-band">
        <div class="container content-band__grid">
          <div><p class="eyebrow">Adet ve ödeme</p><h2>Bu modelle kaç adetten sipariş verilir?</h2></div>
          <ul class="check-list">${(isVolleyball
            ? [`Voleybol formaları en az ${COMMERCE.minVolleyball} adet`]
            : [`Tek üst forma en az ${COMMERCE.minSingle} adet`, `Forma + şort en az ${COMMERCE.minSet} adet`, `Forma + şort + çorap en az ${COMMERCE.minSet} adet`]
          ).concat("Aynı branşta karışık sipariş verilebilir", "Çorap, siparişe istediğin adette eklenir", "Ödeme: Havale / EFT").map((item) => `<li>${item}</li>`).join("")}</ul>
        </div>
      </section>
      <section class="product-information">
        <div class="container">
          ${sectionIntro("Ürün bilgileri", `${model.id} modelini takım renklerine uyarla`, "Görseldeki tasarım başlangıç noktasıdır; uygulama ayrıntıları sipariş ve tasarım onayı sırasında netleşir.")}
          <div class="product-information__grid">
            <article><span>01</span><h3>Renk uyarlama</h3><p>Model, takımının ana ve yardımcı renklerine göre yeniden düzenlenebilir.</p></article>
            <article><span>02</span><h3>Takım kimliği</h3><p>Arma, sponsor, oyuncu ismi ve forma numarası tasarıma eklenebilir.</p></article>
            <article><span>03</span><h3>Beden planı</h3><p>Oyuncu listesi ve beden dağılımı üretim onayından önce birlikte kontrol edilir.</p></article>
            <article><span>04</span><h3>Tasarım onayı</h3><p>Hazırlanan takım görünümü onaylanmadan üretime başlanmaz.</p></article>
          </div>
        </div>
      </section>
      <section class="product-order">
        <div class="container product-order__grid">
          <div><p class="eyebrow">Nasıl sipariş verilir?</p><h2>${model.id} nasıl sipariş edilir?</h2><p>Model kodu hazır olduğu için sipariş görüşmesi daha hızlı ve anlaşılır ilerler.</p></div>
          <ol>
            <li><span>1</span><div><strong>Modeli seç</strong><p>${model.id} kodunu WhatsApp mesajına ekle.</p></div></li>
            <li><span>2</span><div><strong>Takım detaylarını paylaş</strong><p>Renk, logo, sponsor, isim, numara ve beden bilgilerini hazırla.</p></div></li>
            <li><span>3</span><div><strong>Tasarımı kontrol et</strong><p>Takımına özel hazırlanan görseli üretim öncesinde incele.</p></div></li>
            <li><span>4</span><div><strong>Onayla ve planla</strong><p>Fiyatı ve teslim planını netleştir; onaydan sonra üretim başlar.</p></div></li>
          </ol>
        </div>
      </section>
      <section class="product-faq">
        <div class="container product-faq__grid">
          ${sectionIntro("Sık sorulanlar", `${model.id} hakkında merak edilenler`, "Ürüne ve güncel üretim planına göre değişebilecek bilgiler sipariş görüşmesinde doğrulanır.")}
          <div class="faq-list">
            <details open><summary>Bu modelin renkleri değiştirilebilir mi?</summary><div><p>Evet. Model takımının ana ve yardımcı renklerine göre tasarım aşamasında yeniden düzenlenebilir.</p></div></details>
            <details><summary>İsim, numara, logo ve sponsor eklenebilir mi?</summary><div><p>Evet. Oyuncu ismi, forma numarası, takım arması ve sponsor görselleri tasarım onayına eklenebilir.</p></div></details>
            <details><summary>Güncel forma fiyatları nerede?</summary><div><p>Üst forma, forma + şort ve çorap fiyatlarını Fiyatlar sayfasında görebilirsin.</p></div></details>
          </div>
        </div>
      </section>
      <section class="product-related">
        <div class="container">
          ${sectionIntro("Daha fazla model", `Benzer ${config.label.toLocaleLowerCase("tr-TR")} forması modelleri`, "Aynı branştaki farklı çizgileri karşılaştır ve takımına en uygun başlangıç modelini seç.")}
          ${modelGrid(related)}
          <div class="section-action"><a class="button button--ghost" href="${config.categoryRoute}">Tüm ${escapeHtml(config.label)} Modelleri</a></div>
        </div>
      </section>`,
  });
}

const salesFootballModels = modelsById(["FK-031", "FK-007", "FK-001", "FK-002", "FK-005", "FK-027", "FK-019", "FK-009"]);
const salesMixedModels = modelsById(["FK-031", "FK-007", "FK-001", "FK-002", "FK-005", "FK-B-001", "FK-B-004", "FK-V-001"]);
const salesHeroModels = modelsById(["FK-031", "FK-007", "FK-027", "FK-019"]);

const servicePages = [
  {
    route: "/hali-saha-formasi/",
    title: "Halı Saha Forması Yaptırma",
    description: "Takımınıza özel halı saha forması yaptırın. Model, renk, logo, isim, numara, şort ve beden listesini sipariş öncesinde planlayın.",
    eyebrow: "Halı saha takımları",
    heading: "Maç saati belli. Forman da net olsun.",
    copy: "Model kodunu seç, takım renklerini belirle, oyuncu listesini hazırla. Sipariş için gereken bilgileri tek akışta topla.",
    image: { src: "/assets/models/fk-027.webp", alt: "FK-027 lacivert ve bordo halı saha forma modeli", width: 640, height: 800 },
    cards: [
      ["Model ve renk", "Hazır model üzerinden takım renkleri ve tasarım yönü belirlenir."],
      ["İsim ve numara", "Oyuncu bilgileri düzenli takım listesiyle paylaşılır."],
      ["Logo ve sponsor", "Uygun dosyalar tasarım görüşmesine eklenir."],
      ["Forma ve şort", "Ürün kapsamı ve adetler sipariş öncesinde netleştirilir."],
    ],
    faq: [
      ["Halı saha forması için minimum sipariş kaç adet?", `Forma + şort setleri en az ${COMMERCE.minSet}, tek üst forma en az ${COMMERCE.minSingle} adetten başlar.`],
      ["Kendi logomuzu kullanabilir miyiz?", "Logo dosyanı WhatsApp görüşmesine ekleyebilirsin; kullanılabilirliği tasarım aşamasında kontrol edilir."],
      ["Forma listesi nasıl hazırlanmalı?", "Oyuncu adı, numarası ve beden sütunlarını içeren takım listesi şablonunu kullanabilirsin."],
    ],
    models: models.filter((model) => model.sport === "futbol").slice(0, 6),
  },
  {
    route: "/takima-ozel-forma/",
    seoIntro: [
      "Takıma özel formada hazır modele bağlı kalmazsın: kendi desenini yükleyebilir, katalogdaki bir modeli takım renklerine göre yeniden düzenletebilir ya da aklındaki fikri anlatıp sıfırdan tasarlatabilirsin. Tasarım desteği ücretsizdir ve onay vermeden üretime geçilmez.",
      "Tasarım onaylandıktan sonra imalat 5–7 iş günü sürer; formalar Türkiye geneline kargoyla gönderilir. Arma, sponsor, isim ve numara tasarım aşamasında formaya yerleştirilir.",
    ],
    title: "Takıma Özel Forma Yaptırma",
    metaTitle: "Takım Forması Yaptırma | Takıma Özel Forma – Forma Kutusu",
    h1: "Takım Forması Yaptırma: Takımına Özel Tasarım",
    description: "Takım forması yaptır: kendi desenini getir ya da modelini seç; renk, arma, sponsor, isim ve numara takımına göre. Ücretsiz tasarım, 5–7 iş gününde üretim.",
    eyebrow: "Özel tasarım",
    heading: "Takıma özel forma: kendi deseninle tasarla.",
    copy: "Hazır model seçmek zorunda değilsin. Forma tasarla aracında desenini yükle, formanın üzerinde anında gör; logo ve oyuncu listesiyle birlikte siparişini oluştur.",
    designLink: { href: "/forma-tasarla/?desen=kendi", title: "Kendi desenini formanın üzerinde gör.", copy: "Forma tasarla aracı \"Kendi desenim\" sekmesiyle açılır. Desenini yükle; logo, sponsor, isim, numara ve oyuncu listesini 5 adımda tamamla." },
    image: { src: "/assets/models/fk-019.webp", alt: "FK-019 beyaz ve yeşil özel futbol forma modeli", width: 640, height: 800 },
    cards: [
      ["Takım renkleri", "Ana ve yardımcı renkleri görünür bir hiyerarşiyle belirle."],
      ["Arma ve sponsor", "Logo dosyalarını mümkün olan en temiz hâliyle paylaş."],
      ["İsim ve numara", "Okunabilirliği tasarımın parçası olarak ele al."],
      ["Onaylı üretim", "Son görseli kontrol etmeden üretime geçme."],
    ],
    faq: [
      ["Sıfırdan tasarım isteyebilir miyim?", "Evet. Forma tasarla aracındaki \"Kendi desenim\" sekmesinden kendi desenini veya görselini yükleyebilirsin; tasarım onaylanmadan üretime geçilmez."],
      ["Renkleri tamamen değiştirebilir miyim?", "Modelin uygulanabilirliği korunarak takım renklerine göre düzenleme yapılabilir."],
      ["Tasarım revizesi yapılır mı?", "Gerekli düzenlemeler tasarım onayı aşamasında konuşulur."],
    ],
  },
  {
    route: "/forma-sort-takimi/",
    seoIntro: [
      "Forma şort takımında üst ve alt aynı tasarım dilinde hazırlanır: şort rengi, paça logosu ve numarası formanla uyumlu olacak şekilde serbestçe düzenlenir. Hazır modelden başlayabilir ya da kendi desenini kullanabilirsin.",
      "Forma + şort takımı adet başına 450₺, çorapla birlikte 500₺’dir. Tasarım onayından sonra imalat 5–7 iş günü sürer.",
    ],
    title: "Forma Şort Takımı Yaptırma",
    metaTitle: "Forma Şort Takımı Yaptırma | 5 Adetten – Forma Kutusu",
    description: "Forma + şort veya forma + şort + çorap takımını 5 adetten yaptır. Renk, logo, isim ve numara takımına göre; ücretsiz tasarım, 5–7 iş gününde üretim.",
    titles: { prices: "5 adetten forma + şort + çorap seti", models: "Takımların en çok seçtiği modeller", delivered: "Teslim ettiğimiz takımlar" },
    faqTitle: "Forma şort takımı hakkında sık sorulanlar",
    guide: [
      ["Set fiyatına neler dahil?", "Takımına özel süblimasyon baskı, ücretsiz tasarım, isim, numara, arma ve sponsor yerleşimi set fiyatının içindedir. Hazırlanan görseli onaylamadan üretime geçilmez. Kargo ücreti alıcıya aittir, ödeme Havale / EFT ile yapılır."],
      ["5, 7 ve 10 kişilik takım için örnek hesap", `5 forma + şort ${tl(5 * kitPrice)}, 7 forma + şort ${tl(7 * kitPrice)}, 10 forma + şort ${tl(10 * kitPrice)} tutar. Çorapla birlikte aynı kadrolar için toplam ${tl(5 * fullPrice)}, ${tl(7 * fullPrice)} ve ${tl(10 * fullPrice)} olur. Bazı oyuncular yalnızca üst forma istiyorsa aynı siparişe eklenebilir: 4 forma + şort ve 3 tek üst forma ${tl(4 * kitPrice + 3 * COMMERCE.shirt)} eder. Takımın tamamı şortsuz istiyorsa <a href="/tek-ust-forma/">tek üst forma</a> sayfasına bak.`],
      ["Çorap adedi forma adediyle aynı mı olmalı?", "Hayır. Çorap, forma veya set siparişine istediğin adette eklenir. Örneğin 10 forma + şort yanında 1 çift de 14 çift de çorap alabilirsin."],
    ],
    eyebrow: "Forma + şort",
    heading: "Forma şort takımı yaptırma: üst ve alt aynı takım dilinde.",
    copy: "Deseni seç; logonu, kulüp ismini ve yaka tipini forma tasarla aracında forma ve şort üzerinde anında gör, siparişini oluştur.",
    designLink: { href: "/forma-tasarla/", title: "Forma ve şortu birlikte tasarla.", copy: "Desenini seç, şort rengini ve paça logo-numarasını belirle; forma ve şortu aynı önizlemede gör, siparişini 5 adımda tamamla." },
    image: { src: "/assets/models/fk-007.webp", alt: "FK-007 özel forma ve şort takımı", width: 1000, height: 1250 },
    cards: [
      ["Tek tasarım dili", "Forma ve şort renklerini birbiriyle uyumlu ele al."],
      ["Adet planı", "Forma ve şort adetlerini ayrı ayrı teyit et."],
      ["Şort numarası", "Gerekiyorsa şort numarası uygulamasını WhatsApp mesajına ekle."],
      ["Beden dağılımı", "Takım listesini siparişten önce son kez kontrol et."],
    ],
    faq: [
      ["Forma ve şort birlikte sipariş edilebilir mi?", "Evet. Forma + şort fiyatını Fiyatlar sayfasında görebilir, siparişi WhatsApp’tan başlatabilirsin."],
      ["Şorta numara eklenebilir mi?", "İhtiyacı WhatsApp mesajında belirt; uygulama tasarım görüşmesinde netleştirilir."],
      ["Forma ve şort fiyatı nedir?", "Forma + şort fiyatı 450₺, forma + şort + çorap fiyatı 500₺’dir."],
      ["En az kaç set sipariş verebilirim?", `Futbol ve basketbolda setler en az ${COMMERCE.minSet} adetten başlar. ${MIXED_TEXT}`],
    ],
    models,
  },
  {
    route: "/tek-ust-forma/",
    title: "Tek Üst Forma Yaptırma",
    metaTitle: "Tek Üst Forma Yaptırma | 7 Adetten – Forma Kutusu",
    description: "Şortsuz, sadece üst forma yaptır: 7 adetten başlar. Renk, logo, isim ve numara takımına göre; ücretsiz tasarım, onaydan sonra 5–7 iş gününde üretim.",
    eyebrow: "Yalnızca üst forma",
    copy: `Şortun hazırsa yalnızca üst forma yaptırabilirsin. Tek üst forma ${tl(COMMERCE.shirt)}, futbol ve basketbolda en az ${COMMERCE.minSingle}, voleybolda en az ${COMMERCE.minVolleyball} adet. Tasarım, isim ve numara fiyata dahil.`,
    waTopic: "tek üst forma siparişi",
    titles: { prices: "Tek üst forma fiyatı ve diğer seçenekler", models: "Tek üst sipariş edilebilen modeller", delivered: "Teslim ettiğimiz takımlar" },
    compare: true,
    heroModels: modelsById(["FK-009", "FK-001", "FK-005", "FK-002"]),
    gridModels: modelsById(["FK-009", "FK-001", "FK-005", "FK-002", "FK-031", "FK-007", "FK-010", "FK-011"]),
    seoTitle: "Tek üst forma yaptırma hakkında",
    faqTitle: "Tek üst forma hakkında sık sorulanlar",
    seoIntro: [
      "Tek üst forma, şort ve çorap olmadan yalnızca formanın üretildiği sipariştir. Elinde kullandığı şort olan <a href=\"/hali-saha-formasi/\">halı saha</a> ekipleri, şirket takımları ve etkinlik kadroları için uygundur. Formanın önü, arkası ve kolları takımına göre tasarlanır.",
      "Modeli <a href=\"/modeller/\">katalogdan</a> seçip renklerini değiştirebilir ya da <a href=\"/forma-tasarla/?desen=kendi\">kendi desenini yükleyebilirsin</a>. Hazırlanan görseli onaylamadan üretime geçilmez; imalat onaydan sonra 5–7 iş günü sürer.",
    ],
    guide: [
      ["Fiyata neler dahil?", `${tl(COMMERCE.shirt)} fiyatın içinde süblimasyon baskılı üst forma, ücretsiz tasarım, isim, numara, arma ve sponsor yerleşimi var. Uzun kollu kaleci forması için ${tl(COMMERCE.goalkeeper)} fark eklenir. Kargo ücreti alıcıya aittir, ödeme Havale / EFT ile yapılır.`],
      ["Takımın bir kısmı şort da istiyorsa", `Aynı branştaki ürünler tek siparişte birleşir. Örneğin 3 tek üst forma ve 4 forma + şort birlikte ${tl(3 * COMMERCE.shirt + 4 * kitPrice)} tutar. Herkes şort istiyorsa <a href="/forma-sort-takimi/">forma şort takımı</a> ${COMMERCE.minSet} adetten başlar.`],
      ["Mevcut şortla renk uyumu", "Şortunun rengini WhatsApp’tan bir fotoğrafla gönder; formanın renklerini ona göre seçelim. Ekrandaki renk ile kumaştaki renk arasında küçük ton farkı olabilir."],
    ],
    designLink: { href: `/forma-tasarla/?from=price&sport=futbol&ust=${COMMERCE.minSingle}`, title: `${COMMERCE.minSingle} tek üst formayla tasarlamaya başla.`, copy: "Forma tasarla aracı tek üst seçiliyken açılır. Desenini, renklerini, logonu ve oyuncu listeni ekle; adedi istediğin gibi artır." },
    cards: [
      ["Adet", `Futbol ve basketbolda en az ${COMMERCE.minSingle}, voleybolda en az ${COMMERCE.minVolleyball} forma.`],
      ["Renkler", "Kullanacağın şortun rengini baştan paylaş."],
      ["İsim ve numara", "Her oyuncunun adı, numarası ve bedeni tek listede."],
      ["Tasarım onayı", "Son görsel onaylanmadan üretime geçilmez."],
    ],
    faq: [
      ["Tek üst formada en az kaç adet sipariş verebilirim?", `Futbol ve basketbolda en az ${COMMERCE.minSingle}, voleybolda en az ${COMMERCE.minVolleyball} adet. Çocuk ve yetişkin bedenleri birlikte sayılır.`],
      ["1 adet forma yaptırabilir miyim?", `Hayır, 1 adet üretim yapmıyoruz. Tek üst formada en az ${COMMERCE.minSingle}, forma + şort setinde en az ${COMMERCE.minSet} adet gerekir.`],
      ["5 veya 6 kişiyiz, ne yapabiliriz?", `Forma + şort seti seçebilirsin; setler ${COMMERCE.minSet} adetten başlar. ${COMMERCE.minSet} set ${tl(COMMERCE.minSet * kitPrice)} tutar.`],
      ["Tek üst forma fiyatı ne kadar?", `Adet başı ${tl(COMMERCE.shirt)}. ${COMMERCE.minSingle} forma ${tl(COMMERCE.minSingle * COMMERCE.shirt)}, 10 forma ${tl(10 * COMMERCE.shirt)} tutar. Kargo hariçtir.`],
      ["Tek üst forma siparişine çorap ekleyebilir miyim?", `Evet, çorabı istediğin adette ekleyebilirsin. Bir çift ${tl(COMMERCE.socks)}.`],
    ],
  },
  {
    route: "/forma-tasarla/",
    title: "Forma Tasarla: Online Forma Tasarım Aracı",
    description: "Takımının formasını online tasarla: deseni seç, branş ve yaka tipini belirle, logo, sponsor, isim ve numarayı forma ve şort üzerinde anında gör.",
    eyebrow: "Online forma tasarımı",
    heading: "Forma tasarla: takımının formasını anında gör.",
    copy: "Deseni seç, branşı ve yaka tipini belirle; logonu, sponsorunu, kulüp ismini ve numaranı forma ve şort üzerinde canlı önizle. Beğendiğin tasarımı aynı sayfada siparişe çevir.",
    previewForm: true,
    wizard: true,
    image: { src: "/assets/models/fk-007.webp", alt: "Forma tasarla aracıyla hazırlanan forma ve şort", width: 1000, height: 1250 },
    cards: [
      ["Deseni seç", "Branşa göre desen galerisinden takımına uygun modeli bul."],
      ["Takım kimliği", "Logo, sponsor, kulüp ismi ve numarayı formanın üzerinde gör."],
      ["Adet ve beden", "Oyuncu listesini ve beden dağılımını aynı formda tamamla."],
      ["Tasarım onayı", "Son görsel onaylanmadan üretime geçilmez."],
    ],
    // Tasarım rehberi: cevaplar HTML'dir (liste içerir); yapısal veriye düz metin olarak girer
    guideFaq: {
      title: "Kısa Sorulara",
      accent: "Formanı Nasıl Tasarlarsın?",
      items: [
        ["Tasarım bölümü nasıl çalışır?", `<p>Forma Kutusu’nun online tasarım alanında forma oluşturma işlemi 5 kolay adımda tamamlanır.</p><ul>
          <li><strong>Branş ve Yaka Seçimi:</strong> Spor branşı ve forma yaka tipi belirlenir.</li>
          <li><strong>Takımını Yansıtan Forma Modeli:</strong> Sizin için hazırladığımız hazır modeller, renklerini ve desenlerini özelleştirebileceğiniz şablonlar veya takımınıza özel oluşturduğunuz kendi tasarımlarınız arasından seçim yapılır.</li>
          <li><strong>Forma Kişiselleştirme:</strong> Formanın renkleri, desenleri, takım logosu, sponsor alanları ve diğer detayları tercihlere göre özelleştirilir.</li>
          <li><strong>Oyuncu Bilgileri:</strong> Oyuncu isimleri, forma numaraları, bedenleri ve diğer tercihler belirlenir.</li>
          <li><strong>Sipariş Özeti:</strong> Tasarım ve oyuncu bilgileri kontrol edilerek sipariş detayları WhatsApp üzerinden iletilebilir.</li></ul>`],
        ["Formanı nasıl tasarlarsın?", `<p>Öncelikle spor branşı ve yaka tipi seçilir. Ardından forma modeli belirlenerek tasarım kişiselleştirilebilir.</p>`],
        ["Model seçimindeki seçenekler ne anlama gelir?", `<ul>
          <li><strong>Renkli Modeller:</strong> Düz zeminli, sade ve geometrik desenlerden oluşan, renkleri kişiselleştirilebilen forma modelleridir.</li>
          <li><strong>Hazır Desenler:</strong> Daha hareketli, detaylı ve tasarım odaklı hazır desen seçenekleridir.</li>
          <li><strong>Kendi Desenim:</strong> Takıma özel hazırlanan desen veya tasarım görsellerinin yüklenebildiği alandır. En fazla 5 dosya yüklenebilir.</li></ul>`],
        ["Forma nasıl düzenlenir?", `<p>Forma düzenleme bölümünde seçilen model, takımın tercihlerine göre kişiselleştirilir. Tasarım alanında aşağıdaki düzenlemeler yapılabilir:</p><ul>
          <li><strong>Ana Renk:</strong> Formanın temel rengi belirlenir.</li>
          <li><strong>Desen Rengi:</strong> Model üzerindeki desenlerin renkleri değiştirilir.</li>
          <li><strong>Şort:</strong> Şort tasarımı ve renkleri düzenlenir.</li>
          <li><strong>Çorap:</strong> Formaya uygun çorap seçimi yapılır.</li>
          <li><strong>Kumaş:</strong> Kumaş seçenekleri görüntülenir.</li>
          <li><strong>Göğüs Logoları:</strong> Takım arması ve diğer göğüs logoları yüklenir.</li>
          <li><strong>Sponsor:</strong> Sponsor görselleri eklenir.</li>
          <li><strong>Sırt Yazısı ve Numara:</strong> Sırt yazısı ve numara detayları özelleştirilir.</li>
          <li><strong>Kaleci Forması:</strong> Kaleci forması seçenekleri düzenlenir.</li></ul>
          <p>Yapılan değişiklikler Takım, Ön ve Arka görünümlerinden kontrol edilebilir. Tasarım görseli ayrıca indirilebilir.</p>`],
        ["Oyuncu bilgileri nasıl eklenir?", `<p>Oyuncu bilgileri bölümünde, takımdaki her oyuncunun forma detayları ayrı ayrı belirlenir. Bu alanda aşağıdaki işlemler yapılabilir:</p><ul>
          <li><strong>Sırt İsmi:</strong> Oyuncunun formasında yer alacak isim girilir.</li>
          <li><strong>Sırt Numarası:</strong> Oyuncuya özel forma numarası belirlenir.</li>
          <li><strong>Kaleci:</strong> Kaleci olan oyuncular işaretlenir.</li>
          <li><strong>Beden:</strong> Her oyuncunun forma bedeni seçilir.</li>
          <li><strong>Şort:</strong> Oyuncu bazında şort tercihi belirlenir.</li>
          <li><strong>Çorap:</strong> Oyuncu bazında çorap tercihi yapılır.</li></ul>
          <p>Oyuncu Ekle seçeneğiyle listeye yeni oyuncular eklenebilir, Sil seçeneğiyle oyuncular listeden çıkarılabilir. Girilen bilgiler doğrultusunda toplam oyuncu ve kaleci sayısı görüntülenir. Sipariş özeti alanında ise toplam tutar takip edilebilir.</p>`],
        ["Sipariş nasıl tamamlanır?", `<p>Sipariş bölümünde hazırlanan forma tasarımı, oyuncu bilgileri ve sipariş detayları son kez kontrol edilir. Bu alanda aşağıdaki işlemler yapılabilir:</p><ul>
          <li><strong>Oyuncu Listesi:</strong> Oyuncu isimleri, sırt numaraları, bedenleri, kaleci, şort ve çorap tercihleri görüntülenir.</li>
          <li><strong>Sipariş Detayları:</strong> Seçilen branş, model, yaka tipi, kumaş, logo, sponsor ve diğer tasarım özellikleri özetlenir.</li>
          <li><strong>Toplam Tutar:</strong> Forma adedi ve seçilen ürünlere göre hesaplanan toplam tutar görüntülenir.</li>
          <li><strong>Sipariş Notu:</strong> Teslim tarihi talepleri ve özel istekler belirtilebilir.</li>
          <li><strong>Tasarımı İndir:</strong> Hazırlanan forma tasarımının görseli indirilebilir.</li>
          <li><strong>Siparişi WhatsApp'tan Gönder:</strong> Sipariş bilgileri WhatsApp üzerinden Forma Kutusu ekibine iletilir.</li></ul>
          <p>Sipariş gönderildiğinde yüklenen logolar ve tasarım görseli bir sipariş koduyla kaydedilir, bağlantısı WhatsApp mesajına eklenir. Sipariş detayları ekip tarafından değerlendirilerek süreç devam ettirilir.</p>`],
      ],
    },
    models,
  },
  {
    route: "/kaleci-formasi/",
    gridModels: salesFootballModels,
    seoIntro: [
      "Kaleci formasını takımınla aynı siparişte, istediğin renk ve desenle hazırlıyoruz. Takım formasıyla uyumlu ya da tamamen ayrı bir tasarım seçebilirsin; tasarım desteği ücretsizdir.",
    ],
    title: "Kaleci Forması Yaptırma",
    description: "Takımına özel uzun kollu kaleci forması yaptır; takım siparişine eklenir, isim, numara ve logo uygulanır. Ücretsiz tasarım, 5–7 iş gününde üretim.",
    eyebrow: "Kaleci forması",
    heading: "Kaleci forması yaptırma: takımınla aynı siparişte.",
    copy: "Kaleci formasını takım formalarıyla aynı siparişe ekle. Uzun kollu hazırlanır; isim, numara, arma ve sponsor bilgileri tasarım aşamasında uygulanır.",
    guide: [
      ["Kaleci forması nasıl sipariş edilir?", "Kaleci forması ayrı bir sipariş gerektirmez. Sipariş formunda kaleci seçeneğini işaretleyip kaç kaleci olduğunu yazman yeterli; kaleci formaları takımın diğer formalarıyla birlikte hazırlanır. Kaleci sayısı toplam forma adedinin içinde sayılır."],
      ["Kaleci forması fiyatı", "Kaleci forması uzun kollu hazırlandığı için kaleci başına 50₺ fiyat farkı eklenir. Örneğin 10 forma + şort siparişinde 1 kaleci varsa toplam 4.500₺ + 50₺ = 4.550₺ olur. Güncel fiyatlar için <a href=\"/teklif/\">Fiyatlar</a> sayfasına bakabilirsin."],
      ["Kaleci formasının tasarımı", "Kaleci formasının renk ve desen tercihini sipariş notuna yazabilirsin; tasarım aşamasında takım formasıyla birlikte netleşir ve son görsel onayına sunulur. İsim, numara, arma ve sponsor kaleci formasına da uygulanır."],
      ["Hangi takımlar için?", "<a href=\"/futbol/\">Futbol</a> ve <a href=\"/hali-saha-formasi/\">halı saha</a> takımlarının kaleci formaları bu şekilde hazırlanır. Tasarımı önizlemek için <a href=\"/forma-tasarla/\">Forma tasarla</a> sayfasını kullanabilirsin."],
    ],
    image: { src: "/assets/models/fk-027.webp", alt: "Takıma özel futbol ve kaleci forması", width: 640, height: 800 },
    cards: [
      ["Uzun kol", "Kaleci forması uzun kollu hazırlanır."],
      ["+50₺ fark", "Kaleci başına 50₺ fiyat farkı eklenir."],
      ["Aynı sipariş", "Takım formalarıyla birlikte planlanır ve gönderilir."],
      ["İsim ve numara", "Kaleciye de isim, numara ve logo uygulanır."],
    ],
    faq: [
      ["Kaleci forması fiyatı ne kadar?", "Kaleci forması, seçtiğin ürünün fiyatına kaleci başına 50₺ uzun kol farkı eklenerek hesaplanır."],
      ["Sadece kaleci forması sipariş edebilir miyim?", `Kaleci formaları genelde takım siparişine eklenir. Yalnızca üst forma siparişi en az ${COMMERCE.minSingle}, forma + şort seti en az ${COMMERCE.minSet} adetten başlar. Farklı bir ihtiyacın varsa WhatsApp'tan yaz.`],
      ["Kaleci formasının rengi farklı olabilir mi?", "Renk ve desen tercihini sipariş notunda belirtebilirsin; tasarım aşamasında netleşir ve onayına sunulur."],
      ["Kaleci şortu da hazırlanır mı?", "Forma + şort seçeneğinde kalecinin şortu da takımla birlikte hazırlanır."],
    ],
    models: models.filter((model) => model.sport === "futbol").slice(0, 6),
  },
  {
    route: "/cocuk-formasi/",
    seoIntro: [
      "Çocuk formalarında da tasarım tamamen size kalır: okulun ya da kulübün renkleri, arması, isim ve numaralar istediğiniz gibi uygulanır. Tasarım onayından sonra imalat 5–7 iş günü sürer.",
    ],
    title: "Çocuk Forması Yaptırma",
    description: "Okul, kulüp ve futbol okulu takımları için isimli numaralı çocuk forması yaptır. 116–164 çocuk bedenleri yetişkinlerle aynı siparişte, 5–7 iş gününde üretim.",
    eyebrow: "Çocuk forması",
    heading: "Çocuk forması yaptırma: isimli, numaralı takım formaları.",
    copy: "Futbol okulları, okul takımları ve kulüplerin alt yaş grupları için çocuk bedenlerinde takıma özel forma. Çocuk ve yetişkin bedenleri aynı siparişte planlanır.",
    guide: [
      ["Çocuk bedenleri", "Sipariş formunda 116, 128, 140, 152 ve 164 çocuk bedenleri ile XS'den 4XL'e yetişkin bedenleri aynı listede seçilebilir. Bu sayede antrenörlerin ve yetişkin oyuncuların formaları da çocuk formalarıyla birlikte hazırlanır. Beden seçerken çocuğun kullandığı benzer bir spor ürününü referans almak en güvenli yoldur; ayrıntılar için <a href=\"/beden-tablosu/\">beden planlama</a> sayfasına bakabilirsin."],
      ["İsim ve numara", "Her oyuncunun adı, numarası ve bedeni takım listesinde tek satırda toplanır. Listeyi sipariş formunda doldurabilir ya da CSV şablonunu indirip hazırlayabilirsin. İsim ve numara, arma ve sponsorla birlikte tasarım aşamasında formaya uygulanır."],
      ["Fiyat ve minimum adet", `${MIN_TEXT} Çocuk bedenlerinde fiyat farkı yoktur; yetişkin bedenleriyle aynı fiyatlar geçerlidir: tek üst forma 300₺, forma + şort 450₺, forma + şort + çorap 500₺, tek şort 150₺, tek çorap 50₺. Sipariş formu toplam tutarı otomatik hesaplar.`],
      ["Okul ve turnuva takımları", "Kalabalık okul kadroları ve turnuvalar için <a href=\"/okul-turnuva-formasi/\">okul ve turnuva forması</a> sayfasındaki planlama önerilerine göz atabilir, tasarımı <a href=\"/forma-tasarla/\">Forma tasarla</a> sayfasında önizleyebilirsin."],
    ],
    image: { src: "/assets/models/fk-001.webp", alt: "Çocuk takımları için özel forma modeli", width: 640, height: 800 },
    cards: [
      ["Çocuk bedenleri", "116, 128, 140, 152 ve 164 bedenleri seçilebilir."],
      ["Karma liste", "Çocuk ve yetişkin bedenleri aynı siparişte."],
      ["İsim ve numara", "Her oyuncu için isim, numara ve beden tek listede."],
      ["Tasarım onayı", "Son görsel onaylanmadan üretime geçilmez."],
    ],
    faq: [
      ["Çocuk forması bedenleri nelerdir?", "Sipariş formunda 116, 128, 140, 152 ve 164 çocuk bedenleri bulunur; yetişkin bedenleri de aynı listede seçilebilir."],
      ["Çocuk forması fiyatı farklı mı?", "Hayır. Çocuk bedenlerinde fiyat farkı yoktur; yetişkin bedenleriyle aynı fiyatlar geçerlidir."],
      ["Minimum kaç adet çocuk forması sipariş edebilirim?", `${MIN_TEXT} Çocuk ve yetişkin bedenleri bu adede birlikte sayılır.`],
      ["Futbol okulu için toplu sipariş verebilir miyim?", "Evet. Oyuncu listesini isim, numara ve bedenle hazırlayıp sipariş formuna ekleyebilir ya da WhatsApp'tan iletebilirsin."],
    ],
  },
  {
    route: "/okul-turnuva-formasi/",
    seoIntro: [
      "Okul takımları, şirket turnuvaları ve organizasyonlar için forma tasarımını kurumun renklerine, logosuna ve sponsorlarına göre serbestçe hazırlıyoruz. Tasarım desteği ücretsizdir.",
      "Turnuva tarihi yaklaşan ekipler için hızlı teslim önemlidir: tasarım onayından sonra imalat 5–7 iş günü sürer. Hedef tarihini ilk mesajda paylaşman planlamayı kolaylaştırır.",
    ],
    title: "Okul Takımı ve Turnuva Forması Yaptırma",
    description: "Okul takımı, şirket turnuvası ve organizasyonlar için forma yaptır. Kurum renkleri ve logosuyla ücretsiz tasarım, çocuk ve yetişkin bedenleri, 5–7 iş gününde üretim.",
    eyebrow: "Okul ve turnuva",
    heading: "Okul takımı ve turnuva forması: kalabalık kadrolar için düzenli sipariş.",
    copy: "Öğrenci, çalışan veya turnuva kadrolarında farklı bedenleri, isimleri ve numaraları tek listede toplayarak hata riskini azalt.",
    image: { src: "/assets/models/fk-001.webp", alt: "FK-001 okul ve turnuva takımları için özel forma modeli", width: 640, height: 800 },
    cards: [
      ["Tek takım listesi", "Oyuncu adı, numarası ve bedeni aynı dosyada tutulur."],
      ["Farklı bedenler", "Çocuk ve yetişkin beden ihtiyacı sipariş öncesinde teyit edilir."],
      ["Organizasyon tarihi", "Hedef tarih ilk görüşmede paylaşılır; uygunluk sipariş öncesinde doğrulanır."],
      ["Tek sorumlu kişi", "Onay ve liste değişiklikleri tek takım yöneticisi üzerinden ilerler."],
    ],
    faq: [
      ["Turnuva tarihini nasıl bildirmeliyim?", "Hedef tarihi WhatsApp mesajına ekle; güncel üretim uygunluğu ayrıca teyit edilir."],
      ["Takım listesini sonradan değiştirebilir miyim?", "Üretim onayından önce değişiklikleri tek listede güncellemek gerekir; üretim başladıktan sonraki durum ayrıca değerlendirilir."],
      ["CSV şablonu var mı?", "Evet. Beden planlama sayfasından takım listesi şablonunu indirebilirsin."],
    ],
  },
  {
    route: "/sublimasyon-forma/",
    title: "Süblimasyon Forma Yaptırma",
    metaTitle: "Süblimasyon Forma Yaptırma | Takıma Özel – Forma Kutusu",
    description: "Süblimasyon forma yaptır: desen, renk, isim, numara ve logo kumaşa işlenir, formanın tamamı takımına özel tasarlanır. Ücretsiz tasarım, 5–7 iş gününde üretim.",
    eyebrow: "Süblimasyon baskı",
    copy: "Desen, arma, sponsor, isim ve numara kumaşın içine işlenir; renk sınırı olmadan formanın tamamını takımına göre tasarlarız. Onaydan sonra 5–7 iş gününde üretim.",
    waTopic: "süblimasyon forma yaptırmak",
    seoTitle: "Süblimasyon forma yaptırma hakkında",
    faqTitle: "Süblimasyon forma siparişi",
    seoIntro: [
      "Süblimasyon formada desen kumaşın üzerine yapıştırılmaz, ısıyla polyester liflerin içine işlenir. Bu yüzden formanın önü, arkası, kolları ve şortu tek bir tasarım dilinde, renk sınırı olmadan hazırlanabilir; baskı kalınlık yapmaz ve kumaşın nefes almasını kapatmaz. Yöntemin ayrıntılarını <a href=\"/rehber/sublimasyon-forma-nedir/\">Süblimasyon forma nedir?</a> rehberinde anlattık.",
      "Forma Kutusu’nda tasarım tamamen sana kalır: <a href=\"/modeller/\">model kataloğundan</a> bir deseni takım renklerine uyarlatabilir, <a href=\"/forma-tasarla/?desen=kendi\">kendi desenini yükleyebilir</a> ya da fikrini anlatıp sıfırdan tasarlatabilirsin. Tasarım desteği ücretsizdir, onay vermeden üretime geçilmez ve imalat onaydan sonra 5–7 iş günü sürer.",
    ],
    guide: [
      ["Hangi branşlar için?", "<a href=\"/futbol/\">Futbol</a>, <a href=\"/hali-saha-formasi/\">halı saha</a>, <a href=\"/basketbol/\">basketbol</a> ve <a href=\"/voleybol/\">voleybol</a> takımları için süblimasyon forma hazırlıyoruz. <a href=\"/kaleci-formasi/\">Kaleci forması</a> ve <a href=\"/cocuk-formasi/\">çocuk bedenleri</a> aynı siparişe eklenebilir."],
      ["İsim, numara ve logo", "Her oyuncunun ismi ve numarası, arma ve sponsor logolarıyla birlikte aynı baskı sürecinde formaya işlenir. Oyuncu listesini <a href=\"/rehber/takim-listesi-hazirlama/\">takım listesi rehberine</a> göre hazırlayabilirsin."],
      ["Sipariş nasıl ilerler?", "Model veya deseni seç, adet ve ürün kapsamını belirle, oyuncu listesini paylaş. Hazırlanan tasarımı onayladıktan sonra üretim başlar; formalar Türkiye geneline kargoyla gönderilir. Adım adım kontrol listesi için <a href=\"/rehber/forma-yaptirma-rehberi/\">forma yaptırma rehberine</a> bakabilirsin."],
    ],
    cards: [
      ["Desen", "Hazır model, renk uyarlaması ya da kendi desenin."],
      ["Takım kimliği", "Arma, sponsor, isim ve numara kumaşa işlenir."],
      ["Adet ve beden", "Oyuncu listesi ve beden dağılımı tek dosyada."],
      ["Tasarım onayı", "Son görsel onaylanmadan üretime geçilmez."],
    ],
    faq: [
      ["Süblimasyon forma solar mı, baskısı çatlar mı?", "Desen kumaşın içine işlendiği için yüzeyde soyulacak ya da çatlayacak ayrı bir baskı katmanı oluşmaz. Formayı ters çevirerek düşük-orta sıcaklıkta yıkamak renklerin uzun süre canlı kalmasına yardımcı olur."],
      ["Kendi desenimizle süblimasyon forma yaptırabilir miyiz?", "Evet. Desenini Forma tasarla aracında yükleyip formanın üzerinde görebilir ya da WhatsApp’tan gönderebilirsin; tasarım ücretsiz hazırlanır ve onayına sunulur."],
      ["Minimum kaç adet sipariş verebilirim?", `${MIN_TEXT} Çocuk ve yetişkin bedenleri aynı siparişte birlikte sayılır.`],
      ["Ne kadar sürede teslim edilir?", "İmalat, tasarım onayından sonra 5–7 iş günü sürer; kargo süresi buna dahil değildir."],
    ],
  },
  {
    route: "/forma-yaptirma-istanbul/",
    title: "Forma Yaptırma İstanbul",
    metaTitle: "Forma Yaptırma İstanbul | Ücretsiz Tasarım – Forma Kutusu",
    h1: "İstanbul’da Forma Yaptırma",
    description: "İstanbul'da forma yaptır: kendi desenini yükle ya da modelini seç; renk, logo, isim ve numara tamamen sana kalsın. Ücretsiz tasarım, 5–7 iş gününde üretim.",
    eyebrow: "İstanbul'daki takımlar için",
    copy: "Futbol, halı saha, basketbol ve voleybol takımlarına özel forma. Renk, logo, isim ve numara tamamen sana kalsın; onaydan sonra 5–7 iş gününde üretim.",
    organization: true,
    waTopic: "İstanbul’da forma yaptırmak",
    seoTitle: "İstanbul’da forma yaptırma hakkında",
    faqTitle: "İstanbul forma siparişi hakkında",
    seoIntro: [
      "İstanbul merkezli Forma Kutusu, 2017’den beri takımlara özel forma tasarlıyor; formalar NORA markasıyla üretiliyor. Halı saha ekipleri, amatör kulüpler, şirket takımları, okul ve turnuva kadroları için futbol, basketbol ve voleybol formalarını takımın renkleri, arması ve sponsorlarıyla hazırlıyoruz.",
      "<a href=\"/\">Forma yaptırma</a> sürecinde tasarım tamamen sana kalır: model kataloğundan beğendiğin desenin kodunu seç ya da kendi deseninle başla, adet ve ürün kapsamını belirle, oyuncu listesini hazırla. Tasarım desteği ücretsiz; hazırlanan görseli onaylamadan üretime geçmiyoruz. İmalat, onaydan sonra 5–7 iş günü sürüyor ve siparişler kargoyla gönderiliyor.",
    ],
    guide: [
      ["İstanbul’da forma fiyatları", "Fiyatlar adet başına: tek üst forma 300₺, forma + şort 450₺, forma + şort + çorap 500₺, tek şort 150₺, tek çorap 50₺. Kaleci forması için 50₺ uzun kollu fiyat farkı eklenir. Forma + şort setleri 5, tek üst forma 7 adetten başlar; voleybolda en az 5 adet yeterlidir. Ayrıntılar ve örnek hesaplar için <a href=\"/teklif/\">Fiyatlar</a> sayfasına, model seçmek için <a href=\"/modeller/\">Modeller</a> sayfasına bakabilirsin."],
      ["Hangi takımlar için?", "<a href=\"/hali-saha-formasi/\">Halı saha forması</a>, <a href=\"/futbol/\">futbol forması</a>, <a href=\"/basketbol/\">basketbol forması</a>, <a href=\"/voleybol/\">voleybol forması</a> ve <a href=\"/okul-turnuva-formasi/\">okul ve turnuva forması</a> siparişlerinde isim, numara, logo ve sponsor bilgileri tasarım aşamasında formaya uygulanır. Kendi desenini kullanmak istersen <a href=\"/forma-tasarla/?desen=kendi\">Formanı Tasarla</a> aracında yükleyip formanın üzerinde anında görebilirsin; ayrıntılar <a href=\"/takima-ozel-forma/\">takıma özel forma</a> sayfasında."],
    ],
    cards: [
      ["Model ve branş", "Futbol, basketbol veya voleybol model kodunu seç."],
      ["Takım kimliği", "Renk, arma, sponsor, isim ve numara bilgilerini hazırla."],
      ["Adet ve beden", "Oyuncu listesini kontrol ederek beden dağılımını netleştir."],
      ["Tasarım onayı", "Hazırlanan görsel onaylanmadan üretime geçilmez."],
    ],
    faq: [
      ["İstanbul için minimum forma siparişi kaç adettir?", `${MIN_TEXT} Ürün fiyatlarını Fiyatlar sayfasında inceleyebilirsin.`],
      ["İstanbul dışındaki takımlar da sipariş verebilir mi?", "Evet. Siparişler Türkiye genelinde planlanabilir. İmalat tasarım onayından sonra 5–7 iş günü sürer; kargo süresi buna dahil değildir."],
      ["Tasarımı üretimden önce görebilir miyim?", "Evet. Renk, logo, sponsor, isim ve numara detayları kontrol edilip tasarım onayı alınmadan üretime geçilmez."],
    ],
  },
];


function serviceSeoHtml(service) {
  const intro = (service.seoIntro || []).map((paragraph) => `<p>${paragraph}</p>`).join("");
  const guide = (service.guide || []).map(([h, p]) => `<h2>${escapeHtml(h)}</h2><p>${p}</p>`).join("");
  const cards = service.cards
    ? `<h2>Siparişten önce netleştirilecekler</h2><ul>${service.cards.map(([title, copy]) => `<li><strong>${escapeHtml(title)}:</strong> ${escapeHtml(copy)}</li>`).join("")}</ul>`
    : "";
  const list = `<p>Oyuncu adı, numara ve bedenleri hazırlamak için <a href="/assets/templates/takim-listesi.csv" download>takım listesi şablonunu (CSV)</a> indirebilirsin.</p>`;
  return `${intro}${guide}${cards}${list}`;
}

for (const service of servicePages) {
  const crumbs = [
    { name: "Ana Sayfa", path: "/" },
    { name: service.title, path: service.route },
  ];
  const schemas = [
    ...(service.organization ? [organizationSchema()] : []),
    breadcrumbSchema(crumbs),
    faqSchema(service.guideFaq ? service.guideFaq.items.map(([q, a]) => [q, plainText(a)]) : service.faq),
  ];

  if (service.wizard) {
    writePage(service.route, {
      title: service.title,
      description: service.description,
      pageClass: "service-page",
      scripts: ["/assets/js/forma-modeller.js?v=20261030b", "/assets/js/forma-onizleme.js?v=20261107a", "/assets/js/forma-sihirbaz.js?v=20261224a", "/assets/js/forma-3d.js?v=20261107a"],
      schemas,
      body: `
      ${breadcrumbs(crumbs)}
      ${innerHero({ eyebrow: service.eyebrow, title: service.heading, copy: service.copy })}
      <section class="custom-order-section"><div class="container">
        ${designWizard()}
      </div></section>
      ${guideFaqSection(service.guideFaq)}
      ${finalCta()}`,
    });
    continue;
  }

  writePage(service.route, {
    title: service.metaTitle || service.title,
    description: service.description,
    pageClass: `service-page sales-page${service.pageClass ? ` ${service.pageClass}` : ""}`,
    preloadImage: (service.heroModels || salesHeroModels)[0].image,
    hideCtaOnHero: true,
    schemas,
    body: salesLandingBody({
      crumbs,
      eyebrow: service.eyebrow,
      h1: service.h1 || service.title,
      lead: service.copy,
      heroModels: service.heroModels || salesHeroModels,
      gridModels: service.gridModels || salesMixedModels,
      whatsappMessage: `Merhaba, ${service.waTopic || service.title.toLocaleLowerCase("tr-TR")} için teklif almak istiyorum.`,
      afterPrices: service.compare ? shirtKitComparison() : "",
      afterModels: service.designLink ? designCta(service.designLink) : "",
      titles: service.titles,
      seoTitle: service.seoTitle || `${service.title} hakkında`,
      seoHtml: serviceSeoHtml(service),
      faqHtml: `<section class="faq-section"><div class="container faq-section__grid">${sectionIntro("Sık sorulanlar", service.faqTitle || service.title, "Sipariş öncesinde en çok ihtiyaç duyulan bilgiler.")}${faqBlock(service.faq)}</div></section>`,
    }),
  });
}

writePage("/nasil-siparis-verilir/", {
  title: "Forma Siparişi Nasıl Verilir?",
  description: "Takıma özel forma siparişini model seçiminden takım listesine, tasarım onayından üretime kadar adım adım planlayın.",
  pageClass: "process-page",
  schemas: [
    breadcrumbSchema([
      { name: "Ana Sayfa", path: "/" },
      { name: "Nasıl Sipariş Verilir?", path: "/nasil-siparis-verilir/" },
    ]),
  ],
  body: `
    ${breadcrumbs([{ name: "Ana Sayfa", path: "/" }, { name: "Nasıl Sipariş Verilir?", path: "/nasil-siparis-verilir/" }])}
    ${innerHero({ eyebrow: "Sipariş rehberi", title: "Forma siparişi nasıl verilir? Sırayla ilerle.", copy: "Model, takım bilgisi, tasarım onayı ve üretim adımlarını tek kontrol listesinde takip et.", image: { src: "/assets/models/fk-009.webp", alt: "FK-009 özel futbol forma modeli", width: 640, height: 800 } })}
    <section class="timeline-section"><div class="container">
      <ol class="timeline">
        <li><span>01</span><div><h2>Branşı ve modeli seç</h2><p>Futbol, basketbol veya voleybol kataloğundan beğendiğin model kodunu not al. Hazır model seçmek zorunlu değil; tasarım yönünü de anlatabilirsin.</p></div></li>
        <li><span>02</span><div><h2>Ürün kapsamını belirle</h2><p>Tek üst forma mı, forma + şort mu, çoraplı set mi istediğini belirt. ${MIN_TEXT} Aynı branşta karışık sipariş verilebilir.</p></div></li>
        <li><span>03</span><div><h2>Takım listesini hazırla</h2><p>Oyuncu adı, numarası ve bedeni için tek, güncel bir liste kullan. Değişiklikleri farklı mesajlara bölme.</p></div></li>
        <li><span>04</span><div><h2>Logo ve renkleri paylaş</h2><p>Logo, sponsor ve örnek görselleri mümkün olan en temiz dosyalarla ilet. Mobil kameradan çekilmiş dosya da ön değerlendirme için seçilebilir.</p></div></li>
        <li><span>05</span><div><h2>Tasarımı kontrol et ve onayla</h2><p>İsim, numara, logo, renk ve beden listesini son kez karşılaştır. Tasarım onayından sonra üretim planı netleşir. ${PAYMENT_TEXT}</p></div></li>
      </ol>
    </div></section>
    <section class="download-band"><div class="container download-band__inner"><div><p class="eyebrow">Hazırlık aracı</p><h2>Takım listesi şablonunu kullan.</h2><p>Dosya yalnızca cihazına indirilir; doldurduktan sonra WhatsApp görüşmesine kendin eklersin.</p></div><a class="button" href="/assets/templates/takim-listesi.csv" download>Şablonu İndir</a></div></section>
    <section class="content-section"><div class="container"><h2>Onay öncesi üretim örneklerine bak</h2><p>Renk, isim, numara ve takım detaylarını mevcut galeriden incele.</p><a class="button button--ghost" href="/uretim-ornekleri/">Üretim örneklerini incele</a></div></section>
    ${finalCta("Hazırlık listen tamamsa siparişini başlatalım.")}`,
});

writePage("/beden-tablosu/", {
  title: "Forma Beden Planlama ve Takım Listesi",
  description: "Takım forması siparişinde beden dağılımını planlayın, oyuncu adı ve numaralarını düzenleyin, ücretsiz CSV takım listesi şablonunu indirin.",
  pageClass: "content-page",
  schemas: [
    breadcrumbSchema([
      { name: "Ana Sayfa", path: "/" },
      { name: "Beden Planlama", path: "/beden-tablosu/" },
    ]),
  ],
  body: `
    ${breadcrumbs([{ name: "Ana Sayfa", path: "/" }, { name: "Beden Planlama", path: "/beden-tablosu/" }])}
    ${innerHero({ eyebrow: "Beden ve kadro", title: "Forma beden planlama ve takım listesi.", copy: "Doğrulanmamış ölçü tablosu yayınlamak yerine, güncel ürün kalıbını sipariş öncesinde teyit ediyor ve takım listesini düzenli biçimde topluyoruz.", cta: false })}
    <section class="content-section"><div class="container content-columns">
      <article><h2>Bedenleri nasıl planlamalısın?</h2><ol><li>Her oyuncunun kullandığı benzer bir spor ürününü referans al.</li><li>Çocuk ve yetişkin beden ihtiyacını ayrı belirt.</li><li>Kaleci ürününü ve farklı kalıp ihtiyacını not düş.</li><li>Üretim onayından önce son listeyi tek dosyada paylaş.</li></ol></article>
      <aside class="info-card"><p class="eyebrow">Önemli not</p><h2>Ölçüler ürüne göre teyit edilir.</h2><p>Bu sayfada santimetre tablosu vermiyoruz; mevcut arşivde doğrulanmış kalıp ölçüleri bulunmuyor. Güncel ölçü bilgisini sipariş görüşmesinde istemelisin.</p></aside>
    </div></section>
    <section class="download-band"><div class="container download-band__inner"><div><p class="eyebrow">Ücretsiz şablon</p><h2>Takım listesini CSV olarak indir.</h2><p>Oyuncu adı, forma numarası, beden, kaleci bilgisi ve not sütunları hazır.</p></div><a class="button" href="/assets/templates/takim-listesi.csv" download>CSV Şablonunu İndir</a></div></section>
    ${finalCta()}`,
});

const productionFaq = [
  ["Süblimasyon baskı nedir?", "Tasarımın üretim sürecinde kumaşa uygulanmasına dayanan bir baskı yöntemidir. Kullanılacak kumaş ve teknik kapsam siparişe göre teyit edilir."],
  ["Kumaş türünü nasıl seçerim?", "Takımın branşı, kullanım amacı ve ürün kapsamı görüşmede paylaşılır; uygun seçenekler güncel üretim bilgisine göre önerilir."],
  ["Numara ve isim sonradan eklenir mi?", "Uygulama yöntemi tasarım ve üretim kapsamının parçası olarak sipariş öncesinde netleştirilir."],
];

writePage("/kumas-ve-uretim/", {
  title: "Forma Kumaşı, Baskı ve Üretim Süreci",
  description: "Süblimasyon forma üretiminde kumaş, baskı, tasarım onayı ve kalite kontrol adımlarını öğrenin. Güncel üretim bilgilerini sipariş öncesinde teyit edin.",
  pageClass: "content-page",
  schemas: [
    breadcrumbSchema([
      { name: "Ana Sayfa", path: "/" },
      { name: "Kumaş ve Üretim", path: "/kumas-ve-uretim/" },
    ]),
    faqSchema(productionFaq),
  ],
  body: `
    ${breadcrumbs([{ name: "Ana Sayfa", path: "/" }, { name: "Kumaş ve Üretim", path: "/kumas-ve-uretim/" }])}
    ${innerHero({ eyebrow: "Üretim bilgisi", title: "Süblimasyon forma: kumaş, baskı ve üretim süreci.", copy: "Kumaş, baskı ve dikim kararlarını doğrulanmış güncel üretim bilgisiyle ele al. Teknik ayrıntıları sipariş görüşmesinde açıkça sor.", image: { src: "/assets/references/uretim-mavi-siyah-cizgili-forma.webp", alt: "Süblimasyon baskılı mavi siyah çizgili, isim numaralı takım formaları", width: 1200, height: 900 } })}
    <section class="feature-section"><div class="container">
      ${sectionIntro("Kontrol noktaları", "Üretime geçmeden önce dört doğrulama.", "Havalı teknik terimler yerine siparişini doğrudan etkileyen sorulara odaklan.")}
      <div class="feature-grid"><article><span>01</span><h3>Kullanım amacı</h3><p>Branş, maç veya antrenman kullanımı ve oyuncu profili.</p></article><article><span>02</span><h3>Kumaş seçimi</h3><p>Mevcut seçenekler ve uygunluk güncel üretim bilgisiyle teyit edilir.</p></article><article><span>03</span><h3>Tasarım onayı</h3><p>Renk, logo, isim ve numara üretimden önce kontrol edilir.</p></article><article><span>04</span><h3>Son liste</h3><p>Adet, beden ve oyuncu bilgileri tek dosyada kesinleştirilir.</p></article></div>
    </div></section>
    <section class="faq-section"><div class="container faq-section__grid">${sectionIntro("Teknik sorular", "Kumaş ve üretim hakkında", "Doğrulanamayan marka, sertifika veya garanti ifadeleri kullanmıyoruz.")}${faqBlock(productionFaq)}</div></section>
    <section class="content-section"><div class="container"><h2>Forma baskı örnekleri</h2><p>Renk, arma, isim ve numara yerleşimleri için mevcut üretim galerisini incele.</p><a class="button button--ghost" href="/uretim-ornekleri/">Galeriyi gör</a></div></section>
    ${finalCta()}`,
});

const allFaq = [
  ...homeFaq,
  ["Farklı ürünleri aynı siparişte karıştırabilir miyim?", `Evet, tüm ürünler aynı branştan olduğu sürece. Örneğin 4 forma + şort ve 3 tek üst forma birlikte hazırlanır.`],
  ["Çorabı tek başına sipariş edebilir miyim?", SOCKS_TEXT],
  ["Ödeme nasıl yapılıyor?", PAYMENT_TEXT],
  ["Logo için hangi dosya türünü göndermeliyim?", "PNG, JPG veya PDF dosyası ön değerlendirme için seçilebilir. Baskıya uygunluk tasarım görüşmesinde kontrol edilir."],
  ["Takım listesini Excel veya CSV olarak gönderebilir miyim?", "Evet. Dosyayı WhatsApp görüşmesine kendin ekleyebilirsin."],
  ["Dosyalarımı nasıl gönderebilirim?", "Forma tasarla aracında yüklediğin logolar ve tasarım görselin siparişle birlikte bir sipariş koduyla kaydedilir, bağlantısı WhatsApp mesajına eklenir. Araç dışında hazırladığın dosyaları WhatsApp görüşmesine kendin ekleyebilirsin."],
  ["Güncel forma fiyatları nedir?", "Tek üst forma 300₺, forma + şort 450₺, forma + şort + çorap 500₺. Ayrı olarak tek şort 150₺, siparişe eklenen tek çorap 50₺’dir."],
];

writePage("/sik-sorulan-sorular/", {
  title: "Forma Yaptırma Sık Sorulan Sorular",
  description: "Minimum sipariş, tasarım onayı, isim ve numara, takım listesi, dosya türleri, teslim planı ve forma fiyatları hakkında net yanıtlar.",
  pageClass: "faq-page",
  schemas: [
    breadcrumbSchema([
      { name: "Ana Sayfa", path: "/" },
      { name: "Sık Sorulan Sorular", path: "/sik-sorulan-sorular/" },
    ]),
    faqSchema(allFaq),
  ],
  body: `
    ${breadcrumbs([{ name: "Ana Sayfa", path: "/" }, { name: "Sık Sorulan Sorular", path: "/sik-sorulan-sorular/" }])}
    ${innerHero({ eyebrow: "Sık sorulanlar", title: "Forma yaptırma hakkında sık sorulan sorular.", copy: "Minimum adet, ödeme, tasarım, dosya, beden ve teslim planıyla ilgili yanıtları tek yerde topladık.", cta: false })}
    <section class="faq-section"><div class="container faq-section__grid">${sectionIntro("Yanıtlar", "Kısa ve doğrulanabilir bilgi.", "Kargo ve özel tarih talepleri sipariş görüşmesinde netleştirilir.")}${faqBlock(allFaq)}</div></section>
    ${finalCta()}`,
});

const pricingFaq = [
  ["Minimum kaç adet forma sipariş edebilirim?", `${MIN_TEXT} Tüm fiyatlar adet başınadır.`],
  ["Karışık sipariş verebilir miyim?", `${MIXED_TEXT} Siparişteki tüm ürünlerin branşı aynı olmalıdır.`],
  ["Çorap siparişi nasıl hesaplanır?", `${SOCKS_TEXT} Çorabın çifti ${tl(COMMERCE.socks)}.`],
  ["Ödeme nasıl yapılıyor?", PAYMENT_TEXT],
  ["Kaleci forması fiyatı farklı mı?", `Kaleci forması uzun kollu hazırlanır ve kaleci başına ${tl(COMMERCE.goalkeeper)} fiyat farkı eklenir.`],
  ["Tasarım için ayrıca ücret ödüyor muyum?", "Hayır. Tasarım desteği ücretsizdir; hazırlanan görseli onaylamadan üretime geçilmez."],
  ["Kargo ücreti fiyata dahil mi?", "Hayır. Sipariş Türkiye geneline kargoyla gönderilir ve kargo ücreti alıcıya aittir."],
  ["Sipariş ne kadar sürede hazır olur?", "İmalat, tasarım onayından sonra 5–7 iş günü sürer; kargo süresi buna dahil değildir."],
];

writePage("/teklif/", {
  title: "Özel Tasarım Forma Fiyatları",
  description: "Özel tasarım forma fiyatları: tek forma, forma + şort ve komple takım seçeneklerini adet başına net gör. Setler 5, tek üst 7 adetten; ücretsiz tasarım.",
  pageClass: "pricing-page",
  schemas: [
    breadcrumbSchema([
      { name: "Ana Sayfa", path: "/" },
      { name: "Fiyatlar", path: "/teklif/" },
    ]),
    faqSchema(pricingFaq),
  ],
  body: `
    ${breadcrumbs([{ name: "Ana Sayfa", path: "/" }, { name: "Fiyatlar", path: "/teklif/" }])}
    <section class="pricing-hero"><div class="container pricing-hero__grid">
      <div><p class="eyebrow">Şeffaf fiyatlandırma</p><h1>Özel tasarım forma fiyatları</h1><p class="lead">Futbol, halı saha, basketbol ve voleybol takımları için özel tasarım forma fiyatları. Forma Kutusu ve NORA güvencesiyle fiyatları incele, siparişini doğrudan WhatsApp üzerinden başlat.</p><div class="button-row"><a class="button" href="#pricing-calc-title">Takım fiyatını hesapla ↓</a><a class="button button--ghost" href="/uretim-ornekleri/">Üretim örneklerini gör</a></div></div>    </div></section>
    <section class="pricing-section" id="fiyatlar"><div class="container">
      <div class="pricing-grid pricing-grid--six" aria-label="Özel tasarım forma fiyatları">
        <article class="price-card"><p>TEK ÜST FORMA</p><strong>${tl(COMMERCE.shirt)}</strong><small>En az ${COMMERCE.minSingle} adet</small></article>
        <article class="price-card"><p>FORMA + ŞORT</p><strong>${tl(kitPrice)}</strong><small>En az ${COMMERCE.minSet} adet</small></article>
        <article class="price-card"><p>FORMA + ŞORT + ÇORAP</p><strong>${tl(fullPrice)}</strong><small>En az ${COMMERCE.minSet} adet</small></article>
        <article class="price-card"><p>TEK ŞORT</p><strong>${tl(COMMERCE.shorts)}</strong><small>En az ${COMMERCE.minSingle} adet</small></article>
        <article class="price-card"><p>TEK ÇORAP</p><strong>${tl(COMMERCE.socks)}</strong><small>Forma siparişine eklenir</small></article>
        <article class="price-card"><p>KALECİ FARKI</p><strong>${'+'+tl(COMMERCE.goalkeeper)}</strong><small>Uzun kollu futbol forması</small></article>
      </div>
      <div class="pricing-notes"><p>Voleybolda her ürün en az ${COMMERCE.minVolleyball} adet. Aynı branşta karışık sipariş verilebilir. Ayrıntılar: <a href="/tek-ust-forma/">tek üst forma</a>, <a href="/forma-sort-takimi/">forma şort takımı</a>.</p><p>${PAYMENT_TEXT}</p><p>Tasarım onayından sonra 5–7 iş günü imalat; kargo süresi ayrıca eklenir.</p><p>Kargo ücreti alıcıya aittir. <a href="/teslimat-ve-iade/">Teslimat ve iade koşulları</a></p></div>

      <section class="pricing-calculator" aria-labelledby="pricing-calc-title">
        <div><h2 id="pricing-calc-title">Takım fiyatını hesapla</h2><p>Branşı seç, istediğin ürünlerin adetlerini gir. Farklı ürünleri aynı siparişte birleştirebilirsin.</p></div>
        <form data-price-calculator>
          <div class="pricing-calculator__sport"><label>Branş<select name="sport"><option value="futbol">Futbol / Halı saha</option><option value="basketbol">Basketbol</option><option value="voleybol">Voleybol</option></select></label><p data-price-rule>Setlerde en az ${COMMERCE.minSet}, tek üst veya tek şortta en az ${COMMERCE.minSingle} adet.</p></div>
          <div class="pricing-calculator__items">
            ${[
              ["single", "Tek üst forma", tl(COMMERCE.shirt), 0, COMMERCE.maxQty],
              ["kit", "Forma + şort", tl(kitPrice), 10, COMMERCE.maxQty],
              ["full", "Forma + şort + çorap", tl(fullPrice), 0, COMMERCE.maxQty],
              ["shorts", "Tek şort", tl(COMMERCE.shorts), 0, COMMERCE.maxQty],
              ["socks", "Tek çorap", `${tl(COMMERCE.socks)} · forma siparişine ek`, 0, COMMERCE.maxSocks],
              ["keepers", "Uzun kollu kaleci", `+${tl(COMMERCE.goalkeeper)} · formaların kaçı kaleci?`, 0, COMMERCE.maxQty, " data-price-keeper"],
            ]
              .map(([name, label, price, value, max, attrs = ""]) => `<div class="price-row"${attrs}><label for="hesap-${name}"><strong>${label}</strong><small>${price}</small></label><div class="price-row__qty"><button type="button" data-step-by="-1" aria-label="${label} adedini azalt">−</button><input id="hesap-${name}" name="${name}" type="number" min="0" max="${max}" step="1" value="${value}" inputmode="numeric"><button type="button" data-step-by="1" aria-label="${label} adedini artır">+</button></div></div>`)
              .join("\n            ")}
          </div>
          <div class="pricing-calculator__result" role="status" aria-live="polite"><span>Tahmini toplam</span><strong data-price-result>—</strong><p data-price-details></p><p>Kargo hariç, ödeme Havale / EFT. Kesin fiyat sipariş görüşmesinde teyit edilir. Tasarımı görmeden üretime geçmiyoruz.</p></div>
          <div class="button-row pricing-calculator__actions"><a class="button" data-price-design hidden>Bu adetlerle tasarla</a><a class="button button--ghost" data-price-whatsapp target="_blank" rel="noopener noreferrer" hidden>WhatsApp'tan teklif iste</a></div>
          <noscript>Hesaplayıcı için JavaScript gerekir. Yukarıdaki fiyatları inceleyebilirsin.</noscript>
        </form>
      </section>
      <div class="pricing-details">
        <article><h2>Forma fiyatına neler dahil?</h2><p>Fiyatlar adet başınadır ve takımına özel hazırlanan süblimasyon baskılı forma içindir. Tasarım desteği ücretsizdir: seçtiğin modelin renkleri takımına göre düzenlenir; arma, sponsor, isim ve numara tasarım aşamasında formaya yerleştirilir. Üretim, hazırlanan görseli onaylamandan sonra başlar.</p><p>Futbol, halı saha, basketbol ve voleybol formalarında aynı fiyatlar geçerlidir. Forma + şort takımında şort, formayla aynı tasarım dilinde hazırlanır.</p></article>
        <article><h2>Takım için örnek hesap</h2><p>Toplam tutar adet, ürün kapsamı ve kaleci sayısına göre hesaplanır:</p><ul class="check-list"><li>10 forma + şort: 10 × ${tl(kitPrice)} = ${tl(10*kitPrice)}</li><li>10 forma + şort + çorap: 10 × ${tl(fullPrice)} = ${tl(10*fullPrice)}</li><li>10 forma + şort, 1’i kaleci: ${tl(10*kitPrice)} + ${tl(COMMERCE.goalkeeper)} = ${tl(10*kitPrice+COMMERCE.goalkeeper)}</li><li>7 tek üst forma: 7 × ${tl(COMMERCE.shirt)} = ${tl(7*COMMERCE.shirt)}</li><li>Karışık: 4 forma + şort ve 3 tek üst forma = ${tl(4*kitPrice+3*COMMERCE.shirt)}</li><li>10 forma + şort ve 14 çift çorap: ${tl(10*kitPrice)} + ${tl(14*COMMERCE.socks)} = ${tl(10*kitPrice+14*COMMERCE.socks)}</li></ul><p>Yukarıdaki hesaplayıcı ve sipariş formu toplamı otomatik hesaplar; kesin tutar sipariş görüşmesinde teyit edilir.</p></article>
      </div>
      <div class="pricing-order"><div><p class="eyebrow">Sipariş</p><h2>Modelini seç, siparişini WhatsApp’tan başlat.</h2><p>Model kodunu, adedi, takım renklerini ve varsa oyuncu listesini mesajına ekleyebilirsin.</p></div><a class="button" href="${whatsappUrl("Merhaba, takımımız için özel tasarım forma siparişi vermek istiyorum.")}" target="_blank" rel="noopener noreferrer">WhatsApp’tan Sipariş Ver</a></div>
    </div></section>
    <section class="faq-section"><div class="container faq-section__grid">
      <div class="section-intro"><p class="eyebrow">Fiyat soruları</p><h2>Forma fiyatları hakkında sık sorulanlar</h2><p>Burada olmayan sorular için WhatsApp’tan yazabilirsin.</p></div>
      <div class="faq-list">${pricingFaq.map(([q, a], i) => `<details${i === 0 ? " open" : ""}><summary>${escapeHtml(q)}</summary><div><p>${escapeHtml(a)}</p></div></details>`).join("")}</div>
    </div></section>`,
});

writePage("/uretim-ornekleri/", {
  title: "Forma Üretim Örnekleri ve Tasarım Onayı",
  description: "Forma Kutusu galerisinde takım formaları, isim ve numara baskıları, renk ve forma-şort örneklerini inceleyin. Siparişten önce tasarım onayı için kontrol listesi.",
  pageClass: "content-page production-examples",
  schemas: [breadcrumbSchema([{name:"Ana Sayfa",path:"/"},{name:"Üretim Örnekleri",path:"/uretim-ornekleri/"}])],
  body: `
    ${breadcrumbs([{name:"Ana Sayfa",path:"/"},{name:"Üretim Örnekleri",path:"/uretim-ornekleri/"}])}
    ${innerHero({eyebrow:"Forma Kutusu",title:"Forma üretim örnekleri",copy:"Takım formalarında renk uyumu, isim ve numara baskısı ile arma ve sponsor yerleşimlerini galeride incele."})}
    <section class="sales-delivered"><div class="container">
      <div class="button-row production-examples__actions"><a class="button" href="/forma-tasarla/">Kendi formanı tasarla</a><a class="button button--ghost" href="/teklif/#pricing-calc-title">Takım fiyatını hesapla</a></div>
      <div class="sales-delivered__grid production-examples__grid">
        ${salesDeliveredItems.map(([src,alt,width,height])=>`<figure><button class="sales-delivered__item" type="button" aria-label="${escapeHtml(alt)} – büyüt" data-gallery-item="${src}" data-gallery-alt="${escapeHtml(alt)}"><img src="${src}" alt="${escapeHtml(alt)}" width="${width}" height="${height}" loading="lazy"></button><figcaption>${escapeHtml(alt)}</figcaption></figure>`).join("")}
      </div>
      <p>Görseller, sitenin mevcut üretim galerisinden seçilmiştir. Kendi siparişinde renk, kalıp ve baskı görünümü tasarım onayı aşamasında netleştirilir.</p>
      <a href="${site.instagram}" target="_blank" rel="noopener noreferrer">Instagram'da daha fazlasını gör →</a>
    </div></section>
    <dialog class="gallery-dialog" data-gallery-dialog aria-label="Üretim görseli">
      <button type="button" class="dialog-close" data-dialog-close aria-label="Görseli kapat">×</button>
      <img src="/assets/references/uretim-kirmizi-hali-saha-takimi.webp" alt="" width="1200" height="800" data-gallery-image loading="lazy">
      <p data-gallery-caption></p>
    </dialog>
    <section class="content-section"><div class="container content-columns">
      <article><h2>Tasarım onayından önce kontrol et</h2><ul class="check-list"><li>Ön ve arka tasarım, takım renkleri ve yaka tipi.</li><li>Arma ve sponsorların yerleşimi, yazım hataları.</li><li>Oyuncu isimleri, forma numaraları ve beden dağılımı.</li><li>Şort, çorap ve kaleci ürünü kapsamı.</li></ul></article>
      <aside class="info-card"><h2>Üretim ve teslimat</h2><p>İmalat süresi tasarım onayından sonra 5–7 iş günüdür. Kargo süresi ayrıca eklenir; kesin tutar ve özel tarih istekleri görüşmede teyit edilir.</p><p><a href="/nasil-siparis-verilir/">Sipariş sürecini incele →</a></p><p><a href="/kumas-ve-uretim/">Kumaş ve üretim bilgileri →</a></p></aside>
    </div></section>
    ${finalCta("Takımının formasını birlikte hazırlayalım.")}`,
});

writePage("/hakkimizda/", {
  title: "Hakkımızda",
  description: "Forma Kutusu'nun takım forması tasarım, model seçimi, onay ve üretim yaklaşımını; doğrulanabilir bilgi ve şeffaf süreç ilkelerini öğrenin.",
  pageClass: "about-page",
  schemas: [
    breadcrumbSchema([
      { name: "Ana Sayfa", path: "/" },
      { name: "Hakkımızda", path: "/hakkimizda/" },
    ]),
  ],
  body: `
    ${breadcrumbs([{ name: "Ana Sayfa", path: "/" }, { name: "Hakkımızda", path: "/hakkimizda/" }])}
    ${innerHero({ eyebrow: "Forma Kutusu", title: "Forma Kutusu: 2017’den beri takımlara özel forma üretimi.", copy: "Model seçimini, takım detaylarını, tasarım onayını ve üretim iletişimini tek anlaşılır süreçte birleştiriyoruz.", image: { src: "/assets/references/uretim-siyah-sari-futbol-takimi.webp", alt: "Forma Kutusu üretimi siyah sarı formalarıyla sahada futbol takımı", width: 1200, height: 900 } })}
    <section class="content-band"><div class="container content-band__grid"><div><p class="eyebrow">Hikâyemiz</p><h2>Nisan 2017'den bu yana takımlarla.</h2></div><p>Forma Kutusu, Nisan 2017'de İstanbul'da kuruldu. O günden bu yana takımlara özel forma tasarlıyoruz. Formalarımız kendi markamız NORA ile hazırlanıyor; model seçiminden tasarım onayına kadar her adımda takımınla birlikte çalışıyoruz.</p></div></section>
    <section class="feature-section"><div class="container">
      ${sectionIntro("Nasıl çalışıyoruz", "Her siparişte aynı dört ilke.", "Modelden teslimata kadar her adımı seninle birlikte netleştiriyoruz.")}
      <div class="feature-grid"><article><span>01</span><h3>Net kapsam</h3><p>Adet, ürün, beden ve kişiselleştirme detayları sipariş öncesinde yazılı hâle gelir.</p></article><article><span>02</span><h3>Görsel onay</h3><p>Takım renkleri ve kimlik öğeleri üretimden önce kontrol edilir.</p></article><article><span>03</span><h3>Güncel bilgi</h3><p>İmalat tasarım onayından sonra 5–7 iş günü sürer; kargo süresi buna dahil değildir.</p></article><article><span>04</span><h3>Gizlilik</h3><p>Müşteri listeleri ve özel sipariş dosyaları web sitesinde yayınlanmaz.</p></article></div>
    </div></section>
    <section class="brand-band"><div class="container brand-band__inner"><div><p class="eyebrow">Kendi markamız</p><h2>NORA</h2><p>NORA, Forma Kutusu'nun kendi forma markasıdır. Sipariş verdiğin formalar NORA etiketiyle hazırlanır.</p></div><img src="/assets/brand/nora.webp" alt="NORA" width="420" height="245" loading="lazy"></div></section>
    ${finalCta()}`,
});

writePage("/iletisim/", {
  title: "İletişim",
  description: "Forma Kutusu ile WhatsApp veya telefon üzerinden iletişime geçin; model kodunuzu, forma adedinizi ve takım renklerinizi paylaşın.",
  pageClass: "contact-page",
  schemas: [
    organizationSchema(),
    breadcrumbSchema([
      { name: "Ana Sayfa", path: "/" },
      { name: "İletişim", path: "/iletisim/" },
    ]),
  ],
  body: `
    ${breadcrumbs([{ name: "Ana Sayfa", path: "/" }, { name: "İletişim", path: "/iletisim/" }])}
    ${innerHero({ eyebrow: "İletişim", title: "Forma Kutusu iletişim: takımın için konuşmaya başlayalım.", copy: "En hızlı başlangıç için model kodunu, forma adedini ve takım renklerini mesajına ekle.", cta: false })}
    <section class="contact-section"><div class="container">
      <div class="contact-social" aria-label="Sosyal medya hesapları">
        <a class="social-tile" href="${site.instagram}" target="_blank" rel="noopener noreferrer"><img src="/assets/home/sosyal-instagram.webp" alt="Instagram'da takip et: @formakutusu" width="480" height="489" loading="lazy"></a>
        <a class="social-tile" href="${site.facebook}" target="_blank" rel="noopener noreferrer"><img src="/assets/home/sosyal-facebook.webp" alt="Facebook'ta takip et: @formakutusu" width="480" height="489" loading="lazy"></a>
        <a class="social-tile" href="${site.tiktok}" target="_blank" rel="noopener noreferrer"><img src="/assets/home/sosyal-tiktok.webp" alt="TikTok'ta takip et: @formakutusunora" width="480" height="489" loading="lazy"></a>
        <a class="social-tile" href="https://mail.google.com/mail/?view=cm&amp;fs=1&amp;to=${encodeURIComponent(site.email)}&amp;su=Forma%20sipari%C5%9Fi" target="_blank" rel="noopener noreferrer"><img src="/assets/home/sosyal-gmail.webp" alt="E-posta: ${site.email}" width="480" height="489" loading="lazy"></a>
      </div>
      <div class="contact-info">
        <a class="contact-info__card contact-info__card--whatsapp" href="${whatsappUrl("Merhaba, takımımız için özel tasarım forma siparişi vermek istiyorum.")}" target="_blank" rel="noopener noreferrer"><span class="contact-info__icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 20.5l1.3-4.2A8.5 8.5 0 1 1 8 19.4z"/><path d="M9 8.5c0 3.5 3 6.5 6.5 6.5l1-1.6-2-1-1 .8a5 5 0 0 1-2.2-2.2l.8-1-1-2z"/></svg></span><span class="contact-info__text"><small>WhatsApp</small><strong>Mesaj gönder</strong><span>Sipariş ve model soruları için doğrudan yaz.</span></span><b aria-hidden="true">→</b></a>
        <div class="contact-info__card"><span class="contact-info__icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z"/></svg></span><span class="contact-info__text"><small>Telefon</small><strong><a href="tel:${site.phoneHref}">${site.phoneDisplay.split(" ").join("&nbsp;")}</a></strong></span></div>
        <div class="contact-info__card"><span class="contact-info__icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg></span><span class="contact-info__text"><small>Saatler ve konum</small><strong>${site.hoursDisplay}</strong><span>${site.locality} merkezli · ${site.serviceArea}</span></span></div>
      </div>
    </div></section>
    <section class="content-band"><div class="container content-band__grid"><div><p class="eyebrow">Mesaj kontrol listesi</p><h2>İlk mesajda bunları ekle.</h2></div><ul class="check-list"><li>Branş ve kullanım amacı</li><li>Beğendiğin model kodu</li><li>Forma adedi</li><li>Forma veya forma + şort</li><li>Takım renkleri</li><li>Varsa hedef tarih</li></ul></div></section>
    ${finalCta()}`,
});

writePage("/kvkk-ve-gizlilik/", {
  title: "Gizlilik ve Dosya Kullanımı Notu",
  description: "Forma Kutusu sitesindeki WhatsApp, sosyal medya ve dosya paylaşımı bağlantılarının kullanımını öğrenin.",
  pageClass: "content-page",
  schemas: [
    breadcrumbSchema([
      { name: "Ana Sayfa", path: "/" },
      { name: "Gizlilik", path: "/kvkk-ve-gizlilik/" },
    ]),
  ],
  body: `
    ${breadcrumbs([{ name: "Ana Sayfa", path: "/" }, { name: "Gizlilik", path: "/kvkk-ve-gizlilik/" }])}
    ${innerHero({ eyebrow: "Şeffaflık", title: "Dosyaların yalnızca siparişin için saklanır.", copy: "Forma tasarla aracından sipariş gönderdiğinde logoların ve tasarım görselin sipariş koduyla kaydedilir. Diğer bilgiler WhatsApp görüşmesinde senin kontrolünde iletilir.", cta: false })}
    <section class="content-section"><div class="container prose">
      <h2>WhatsApp bağlantısı nasıl çalışır?</h2><p>Sipariş bağlantısına bastığında WhatsApp açılır. Mesajı göndermek veya vazgeçmek senin kontrolündedir.</p>
      <h2>Dosya paylaşımı</h2><p>Forma tasarla aracında “Siparişi WhatsApp'tan gönder” düğmesine bastığında yüklediğin logolar, sponsor ve desen dosyaları ile forma önizlemen Cloudflare altyapısında bir sipariş koduyla kaydedilir. Dosyalar 180 gün sonra otomatik silinir. Bu dosyaları yalnızca sipariş bağlantısını bilen kişiler açabilir; bağlantı arama motorlarına kapalıdır. Daha erken silinmesini istersen sipariş kodunla WhatsApp'tan yazman yeterli.</p>
      <h2>Oyuncu listesi</h2><p>Oyuncu isimleri, numaralar ve bedenler siteye kaydedilmez; yalnızca WhatsApp mesajının içinde bize ulaşır.</p>
      <h2>Hassas bilgiler</h2><p>Müşteri adı, telefon, adres, logo, takım listesi veya özel sipariş bilgisini web sitesinde yayınlamıyoruz. İletişim sırasında yalnızca sipariş ve üretim için gerekli bilgileri paylaşmanı öneriyoruz.</p>
      <h2>Harici hizmet</h2><p>WhatsApp, Instagram ve TikTok bağlantıları harici platformlara gider. Bu platformlardaki veri işlemleri kendi koşullarına tabidir.</p>
    </div></section>
    ${finalCta()}`,
});

writePage("/teslimat-ve-iade/", {
  title: "Teslimat, Kargo ve İade Koşulları",
  description: "Forma Kutusu teslimat, kargo ve iade koşulları: tasarım onayından sonra 5–7 iş günü üretim, Türkiye geneli gönderim ve kişiye özel ürünlerde iade şartları.",
  pageClass: "content-page",
  schemas: [
    breadcrumbSchema([
      { name: "Ana Sayfa", path: "/" },
      { name: "Teslimat ve İade", path: "/teslimat-ve-iade/" },
    ]),
  ],
  body: `
    ${breadcrumbs([{ name: "Ana Sayfa", path: "/" }, { name: "Teslimat ve İade", path: "/teslimat-ve-iade/" }])}
    ${innerHero({ eyebrow: "Teslimat ve iade", title: "Teslimat, kargo ve iade koşulları.", copy: "Sipariş vermeden önce üretim, gönderim ve iade süreçlerimizi buradan inceleyebilirsiniz.", cta: false })}
    <section class="content-section"><div class="container prose">
      <h2>Üretim ve gönderim</h2><p>Siparişler, tasarım onayının ardından 5–7 iş günü içinde üretilir ve Türkiye'nin tüm illerine kargo ile gönderilir. Gönderim ücreti alıcıya aittir.</p>
      <h2>Ödeme</h2><p>${PAYMENT_TEXT}</p>
      <h2>Teslim alırken</h2><p>Paketi kargo görevlisinin yanında kontrol etmenizi rica ederiz. Hasarlı ya da açılmış paketleri teslim almadan kargo görevlisine hasar tespit tutanağı düzenletmeniz ve durumu bize iletmeniz gerekir. Kargo sürecindeki gecikme, kayıp ve hasar durumlarında, kargo firması nezdindeki süreci sizinle birlikte takip ederiz.</p>
      <h2>İade ve değişim</h2><p>Ürünlerimiz takımınıza özel isim, numara ve logo ile üretildiğinden, Mesafeli Sözleşmeler Yönetmeliği'nin 15. maddesi uyarınca cayma hakkı kapsamı dışındadır. Onaylanan tasarıma uygun üretilen ürünlerde iade ve değişim yapılmaz. Siparişinizi vermeden önce tasarımı, beden listesini ve isim/numara bilgilerini dikkatle kontrol etmenizi rica ederiz.</p>
      <h2>Üretim hatası</h2><p>Onaylanan tasarımdan farklı baskı, hatalı isim/numara veya dikiş hatası gibi üretimden kaynaklanan durumlarda, yasal haklarınız saklı kalmak kaydıyla ürün düzeltilir ya da yeniden üretilir. Bu durumda gönderim masrafları tarafımızca karşılanır.</p>
      <h2>Alıcı kaynaklı değişiklikler</h2><p>Onay sonrasında alıcının talep ettiği değişiklikler ve bunlara bağlı gönderimlerin kargo ücreti alıcıya aittir.</p>
    </div></section>
    ${finalCta()}`,
});

const guideCards = [
  {
    path: "/rehber/forma-yaptirma-rehberi/",
    title: "Forma Yaptırma Rehberi",
    copy: "Model, adet, kumaş, takım listesi ve tasarım onayını doğru sıraya koy.",
  },
  {
    path: "/rehber/hali-saha-formasi-secimi/",
    title: "Halı Saha Forması Seçimi",
    copy: "Takım renklerinden forma ve şort kapsamına kadar karar listesini hazırla.",
  },
  {
    path: "/rehber/takim-listesi-hazirlama/",
    title: "Takım Listesi Hazırlama",
    copy: "İsim, numara ve beden bilgilerindeki yaygın sipariş hatalarını azalt.",
  },
  {
    path: "/rehber/sublimasyon-forma-nedir/",
    title: "Süblimasyon Forma Nedir?",
    copy: "Süblimasyon baskının nasıl çalıştığını ve takım formalarında neden tercih edildiğini öğren.",
  },
  {
    path: "/rehber/forma-siparis-takvimi/",
    title: "Forma Sipariş Takvimi",
    copy: "Turnuva ve sezon başına yetişmesi için siparişi hedef tarihten geriye doğru planla.",
  },
];

writePage("/rehber/", {
  title: "Forma Yaptırma Rehberi ve Bilgi Merkezi",
  description: "Forma yaptırma, halı saha forması seçimi, takım listesi, beden planlama, kumaş ve sipariş süreci hakkında özgün rehberler.",
  pageClass: "guide-index",
  schemas: [
    breadcrumbSchema([
      { name: "Ana Sayfa", path: "/" },
      { name: "Rehber", path: "/rehber/" },
    ]),
  ],
  body: `
    ${breadcrumbs([{ name: "Ana Sayfa", path: "/" }, { name: "Rehber", path: "/rehber/" }])}
    ${innerHero({ eyebrow: "Bilgi merkezi", title: "Forma siparişini daha bilinçli hazırla.", copy: "Satın alma kararı vermeden önce model, beden, dosya ve üretim sürecini açıklayan kısa rehberler.", cta: false })}
    <section class="guide-section"><div class="container guide-grid">${guideCards.map((card, index) => `<a class="guide-card" href="${card.path}"><span>0${index + 1}</span><h2>${escapeHtml(card.title)}</h2><p>${escapeHtml(card.copy)}</p><strong>Rehberi oku →</strong></a>`).join("")}</div></section>
    ${finalCta()}`,
});

const guideArticles = [
  {
    route: "/rehber/forma-yaptirma-rehberi/",
    title: "Forma Yaptırma Rehberi: Sipariş Kontrol Listesi",
    description: "Forma yaptırırken model, adet, ürün kapsamı, takım listesi, logo, beden ve tasarım onayı adımlarını doğru sırayla planlayın.",
    heading: "Forma yaptırma rehberi: siparişten önce 7 kararı netleştir.",
    intro: "İyi bir forma siparişi yalnızca güzel bir model seçmekle başlamaz. Kararları doğru sırayla vermek; yanlış beden, eksik numara ve son dakika değişikliği riskini azaltır. Bu rehber, takım formasını ilk kez yaptıranlar için adım adım bir kontrol listesi sunar.",
    sections: [
      ["1. Kullanım amacını belirle", "Formayı nerede ve ne sıklıkla kullanacağınızı en başta konuşun. Haftalık halı saha maçları, okul takımı, şirket turnuvası ya da kulüp ligi farklı ihtiyaçlar doğurur: kadro büyüklüğü, kaleci sayısı, çocuk beden ihtiyacı ve hedef tarih bu bağlamdan çıkar. Sipariş mesajının ilk satırına kullanım amacını yazmak, tasarım ekibinin doğru soruları sormasını sağlar."],
      ["2. Modeli seç ya da tasarım yönünü anlat", "Hazır bir model kodu iletişimi en çok hızlandıran bilgidir. Model kataloğundan beğendiğiniz desenin kodunu (ör. FK-001) not edin; renkler takımınıza göre yeniden düzenlenebilir. Hazır modellerden birini seçmek istemiyorsanız kendi deseninizi yükleyebilir ya da beğendiğiniz renk ve desen yönünü kısa cümlelerle anlatabilirsiniz. Forma tasarla aracıyla deseni, logoyu ve numarayı formanın üzerinde önceden görmek kararı kolaylaştırır."],
      ["3. Ürün kapsamını en başta ayır", "Sadece üst forma mı, forma ve şort mu, yoksa çorap da dahil mi? Kapsam fiyatı doğrudan etkiler: tek üst forma 300₺, forma + şort 450₺, forma + şort + çorap 500₺. Kaleci forması uzun kollu hazırlandığı için kaleci başına 50₺ fark eklenir. Kapsamı sonradan değiştirmek listeyi ve hesabı yeniden yapmayı gerektirdiğinden bu kararı ilk adımda verin."],
      ["4. Adet ve beden dağılımını tek listede topla", "Forma + şort setleri 5, tek üst forma 7 adetten başlar; voleybolda en az 5 adet yeterlidir. Her oyuncunun adını, numarasını ve bedenini tek bir güncel listede tutun; farklı mesajlara dağılmış bilgiler hataların en yaygın kaynağıdır. Çocuk ve yetişkin bedenleri aynı siparişte olabilir. Takım listesi şablonunu indirip doldurmak ya da sipariş formundaki listeyi kullanmak bu adımı hızlandırır."],
      ["5. Logo ve sponsor dosyalarını hazırla", "Takım arması ve sponsor logolarını mümkün olan en net hâliyle hazırlayın. Arka planı saydam PNG ya da vektörel dosyalar en temiz sonucu verir; telefonla çekilmiş bir fotoğraf ön değerlendirme için yeterli olsa da baskıda keskinlik kaybı yaşanabilir. Hangi logonun göğsün hangi tarafına, hangisinin forma önüne geleceğini de not edin."],
      ["6. Tasarımı satır satır kontrol et", "Tasarım görseli geldiğinde yalnızca genel görünüme değil ayrıntılara bakın: isimlerin yazımı, numaraların doğruluğu, renk tonları, logo yerleşimi ve beden listesi. Tasarım onayı alınmadan üretime geçilmez; bu yüzden onay anı, değişiklik yapmanın en kolay ve en ucuz olduğu andır. Üretim başladıktan sonraki değişiklikler zaman ve maliyet doğurabilir."],
      ["7. Fiyatı ve tarihi teyit et", "Yayınlanan fiyatları inceleyin ve toplam tutarı sipariş görüşmesinde teyit edin. İmalat, tasarım onayından sonra 5–7 iş günü sürer; kargo süresi buna dahil değildir ve kargo ücreti alıcıya aittir. Bir turnuva ya da sezon başlangıcı için forma yaptırıyorsanız hedef tarihi en başta paylaşın ki plan buna göre yapılsın."],
      ["Sık yapılan hatalar", "Forma siparişlerinde en sık karşılaşılan sorunlar birbirine benzer: listenin birden fazla kişide farklı sürümlerle dolaşması, isimlerin formadaki yazımının netleştirilmemesi, kaleci sayısının unutulması, logonun düşük çözünürlüklü bir ekran görüntüsünden gönderilmesi ve hedef tarihin son anda paylaşılması. Bu hataların hepsi siparişin başında birkaç dakika ayırarak önlenebilir: tek liste, net yazım, ayrı kaleci sütunu, temiz logo dosyası ve ilk mesajda paylaşılan tarih."],
      ["Kısa özet", "Kullanım amacını yaz, modeli seç, kapsamı belirle, listeyi tek dosyada topla, logoları hazırla, tasarımı dikkatle onayla ve fiyat ile tarihi teyit et. Bu yedi adımı sırayla izleyen bir takım, formalarını hem doğru hem de zamanında alır. Takıldığın bir adım olursa WhatsApp üzerinden sorabilirsin; tasarım desteği ücretsizdir."],
    ],
    related: [
      ["/forma-tasarla/", "Forma tasarla"],
      ["/modeller/", "Forma modelleri"],
      ["/teklif/", "Fiyatlar"],
      ["/beden-tablosu/", "Beden planlama"],
    ],
  },
  {
    route: "/rehber/hali-saha-formasi-secimi/",
    title: "Halı Saha Forması Seçimi: Takım İçin Pratik Rehber",
    description: "Halı saha forması seçerken model, renk kontrastı, isim-numara okunabilirliği, forma-şort kapsamı, beden ve takım listesini planlayın.",
    heading: "Halı saha forması seçimi: görünüm kadar düzeni de düşün.",
    intro: "Haftalık maç oynayan takımlar için en iyi halı saha forması, yalnızca dikkat çekici olan değil; kadro bilgisini doğru taşıyan, sahada kolay ayırt edilen ve siparişi kolay yönetilen formadır. Bu rehber, halı saha forması seçerken dikkat edilecek noktaları sıralar.",
    sections: [
      ["Takım renklerini sınırla", "Bir ana renk, bir yardımcı renk ve kontrollü bir vurgu rengi çoğu takım için yeterlidir. Çok sayıda rengin bir arada kullanıldığı formalar sahada karışık görünebilir ve takım kimliğini zayıflatır. Ana renk zemin, yardımcı renk desen, vurgu rengi ise yaka, kol ağzı ya da şort şeridi için kullanılabilir. Hazır modeller bu üç katmana göre takım renklerinize uyarlanabilir."],
      ["Rakip takımlarla karışmayı önle", "Halı sahada sık karşılaştığınız takımların renklerini düşünün. Aynı ligde ya da aynı sahada çoğunlukla koyu renkli takımlarla oynuyorsanız açık renkli bir forma, ya da tam tersi, maç sırasında karışıklığı azaltır. Bazı takımlar bu yüzden iki farklı renkte forma tercih eder."],
      ["İsim ve numaranın okunabilirliğini kontrol et", "Forma zemini ile isim ve numara arasında belirgin bir kontrast olmalı. Desenli zeminlerde numaranın arkası düz bırakılan modeller ya da beyaz/siyah numara seçeneği okunabilirliği artırır. Sipariş formunda yazı ve numara rengini değiştirip önizlemede kontrol edebilirsiniz."],
      ["Forma ve şortu birlikte düşün", "Forma + şort takımında şort, formayla aynı tasarım dilinde hazırlanır. Şortta logo ve numara olup olmayacağına sipariş sırasında karar verin. Forma + şort 450₺, çorap da eklendiğinde 500₺'dir. Ayrı olarak tek şort 150₺, çorap 50₺'dir."],
      ["Kaleci ihtiyacını ayrı planla", "Kaleci forması uzun kollu hazırlanır ve kaleci başına 50₺ fark eklenir. Kalecinin formasının takımdan farklı bir renkte olmasını istiyorsanız bunu sipariş notuna yazın. Kaleci sayısı toplam adedin içinde sayılır."],
      ["Bedenleri son güne bırakma", "Halı saha kadroları sık değişir; bu yüzden takım yöneticisinin tek bir güncel liste tutması ve üretim onayından önce son kontrolü yapması önemlidir. Bedenler, oyuncuların kullandığı benzer bir spor ürünü referans alınarak seçilmelidir. Forma + şort setleri 5, tek üst forma 7 adetten başlar."],
      ["Desenli mi, düz mü?", "Düz ya da ton sür ton desenli formalar sade ve kurumsal bir görünüm verir; sponsor logosu bu zeminlerde daha çok öne çıkar. Boya lekesi, fırça darbesi ya da grafiti gibi canlı desenler ise sahada daha dikkat çekicidir ve takıma enerjik bir kimlik kazandırır. Desenli bir model seçiyorsanız numaranın arkasının sade olmasına ya da numara renginin desenle yeterli kontrast oluşturmasına dikkat edin."],
      ["Bütçeyi planla", "Toplam tutar adet ve kapsama göre hesaplanır. Örneğin 10 kişilik bir halı saha kadrosu için forma + şort 10 × 450₺ = 4.500₺ eder; kadrodan biri kaleciyse 50₺ eklenir. Çorap da isteniyorsa forma + şort + çorap fiyatı 500₺'dir (10 kişi için 5.000₺). Kargo ücreti alıcıya aittir. Sipariş formu bu hesabı adet ve seçimlere göre otomatik yapar."],
      ["Sık yapılan hatalar", "Halı saha siparişlerinde en sık görülen hatalar; rakip takımlarla aynı renk seçmek, desenli zeminde okunmayan numara rengi kullanmak, kaleciyi listeye eklemeyi unutmak ve beden listesini maç günü toplamaya çalışmaktır. Seçim öncesinde birkaç dakikalık bir kontrol bu sorunların çoğunu önler."],
    ],
    related: [
      ["/hali-saha-formasi/", "Halı saha forması"],
      ["/kaleci-formasi/", "Kaleci forması"],
      ["/forma-tasarla/", "Forma tasarla"],
      ["/rehber/takim-listesi-hazirlama/", "Takım listesi hazırlama"],
    ],
  },
  {
    route: "/rehber/takim-listesi-hazirlama/",
    title: "Forma İsim, Numara ve Beden Listesi Nasıl Hazırlanır?",
    description: "Forma siparişi için oyuncu adı, numara, beden, kaleci bilgisi ve notları içeren doğru takım listesini hazırlayın; ücretsiz CSV şablonunu indirin.",
    heading: "Takım listesi hazırlama: forma isim, numara ve beden listesi.",
    intro: "Forma siparişlerindeki hataların önemli bir bölümü farklı mesajlarda kalan isim, numara ve beden değişikliklerinden doğar. Tek bir tablo ve tek bir sorumlu kişi bu riski büyük ölçüde azaltır. Aşağıdaki adımlar, takım listesini sipariş için hazır hâle getirmenize yardım eder.",
    sections: [
      ["Tek dosya, tek sorumlu", "Listeyi tek bir dosyada tutun ve bir kişiyi sorumlu belirleyin. Oyuncular değişiklikleri yalnızca bu kişiye iletsin; o da aynı dosyayı güncellesin. Farklı sürümlerin dolaşması, üretimde yanlış beden ya da eksik oyuncu riskini artırır. Sipariş onayından önce liste bu kişi tarafından son kez kontrol edilip dondurulmalıdır."],
      ["Oyuncu adını formadaki hâliyle yaz", "Formada görünmesi istenen yazımı son hâliyle girin: soyadı mı, lakap mı, yoksa ad mı yazılacak, Türkçe karakterler kullanılacak mı? Formada genellikle büyük harf kullanıldığı için Türkçe karakterlerin (İ, Ş, Ğ, Ü, Ö, Ç) doğru yazıldığından emin olun. İsim istemeyen oyuncular için hücreyi boş bırakın."],
      ["Numarayı ayrı sütunda tut", "Numarayı isimle aynı hücreye yazmayın; kendi sütununda yalnızca rakam olarak saklayın. Aynı numaranın iki oyuncuya verilmediğini kontrol edin. Basketbol ve voleybolda numara önde de yer aldığı için okunabilir, kısa numaralar seçmek iyi bir fikirdir."],
      ["Bedeni doğru seç", "Sipariş formunda 116, 128, 140, 152 ve 164 çocuk bedenleri ile XS'den 4XL'e yetişkin bedenleri bulunur. En güvenli yol, her oyuncunun rahat ettiği benzer bir spor ürününün bedenini referans almaktır. Arada kalan oyuncular için bir üst beden genellikle daha rahat kullanım sağlar; kesin kalıp bilgisini sipariş görüşmesinde sorabilirsiniz."],
      ["Kaleciyi ve özel durumları işaretle", "Kaleci formaları uzun kollu hazırlanır; kalecileri listede ayrı bir sütunla işaretleyin. Voleybolda libero için de not düşebilirsiniz. Şortta numara istenmeyen ya da farklı uygulama gereken durumları not sütununa yazın."],
      ["Listeyi sipariş formuna aktar", "Sipariş formundaki takım listesi bölümü adede göre satır açar; isim, numara ve bedeni doğrudan oraya girebilirsiniz. Alternatif olarak CSV şablonunu indirip doldurabilir ve WhatsApp görüşmesine ekleyebilirsiniz. Her iki yolda da tasarım onayından önce listeyi son kez karşılaştırın."],
      ["Örnek liste düzeni", "Basit bir liste şu sütunlardan oluşabilir: sıra, formada yazacak isim, numara, beden, kaleci (evet/hayır) ve not. Örneğin: 1 – YILMAZ – 10 – L – hayır; 2 – KAYA – 1 – XL – evet; 3 – (isimsiz) – 7 – 152 – hayır. Bu düzen hem sizin hem de tasarım ekibinin listeyi hızla kontrol etmesini sağlar."],
      ["Sık yapılan hatalar", "Takım listelerinde en sık rastlanan hatalar; aynı numaranın iki oyuncuya verilmesi, Türkçe karakterlerin yanlış yazılması, beden sütununda farklı sistemlerin karışması (ör. hem 'L' hem 'large'), kalecinin işaretlenmemesi ve listenin sonradan mesajlarla değiştirilmesidir. Son kontrolde bu beş noktaya bakmak yeterlidir."],
      ["Son kontrol listesi", "Onaydan önce şunları kontrol edin: oyuncu sayısı toplam adetle eşleşiyor mu, her satırda beden var mı, numaralar benzersiz mi, isimler formadaki hâliyle mi yazılmış, kaleciler işaretli mi? Bu sorulardan hepsine evet diyebiliyorsanız liste siparişe hazırdır."],
    ],
    related: [
      ["/beden-tablosu/", "Beden planlama"],
      ["/cocuk-formasi/", "Çocuk forması"],
      ["/kaleci-formasi/", "Kaleci forması"],
      ["/nasil-siparis-verilir/", "Nasıl sipariş verilir?"],
    ],
  },
  {
    route: "/rehber/sublimasyon-forma-nedir/",
    title: "Süblimasyon Forma Nedir? Baskı Yöntemi ve Avantajları",
    description: "Süblimasyon baskı nasıl yapılır, süblimasyon forma neden takım formalarında tercih edilir? Desen, renk, isim-numara ve bakım hakkında bilmeniz gerekenler.",
    heading: "Süblimasyon forma nedir? Baskı yöntemi ve avantajları.",
    intro: "Takım formalarında en sık duyulan terimlerden biri süblimasyondur. Bu rehber, süblimasyon baskının nasıl çalıştığını, takım formalarında neden tercih edildiğini ve sipariş verirken nelere dikkat edilmesi gerektiğini sade bir dille anlatır.",
    sections: [
      ["Süblimasyon baskı nasıl çalışır?", "Süblimasyonda desen önce özel bir kâğıda basılır. Ardından kâğıt kumaşla birlikte ısı ve basınç altında preslenir; mürekkep ısıyla gaz hâline geçerek polyester liflerin içine işler. Sonuçta desen kumaşın üzerine yapışan bir katman olmaz, kumaşın kendisinin bir parçası hâline gelir. Bu yüzden süblimasyon özellikle polyester spor kumaşlarında kullanılır."],
      ["Takım formalarında neden tercih edilir?", "Süblimasyon, formanın tamamına desen basılmasına izin verir: ön yüz, arka yüz, kollar ve şort aynı desenle kaplanabilir. Renk geçişleri, fırça darbeleri, fotoğrafik dokular gibi karmaşık desenler bu yöntemle uygulanabilir. Desen kumaşa işlendiği için baskı kalınlık yapmaz ve kumaşın nefes alma özelliğini kapatmaz."],
      ["İsim, numara ve logo", "Süblimasyonda isim, numara, arma ve sponsor logoları da desenle birlikte aynı baskı sürecinde uygulanabilir. Bu sayede her oyuncunun forması kendi ismi ve numarasıyla tek parça olarak hazırlanır. Tasarım aşamasında yazı ve numara renginin zeminle yeterli kontrast oluşturduğunu kontrol etmek önemlidir."],
      ["Renkler ekranda ve kumaşta", "Ekranda gördüğünüz renkler ile kumaştaki renkler arasında küçük ton farkları olabilir; bu, ekran ayarları ve kumaş yüzeyinden kaynaklanır. Takımınızın belirli bir kurumsal rengi varsa bunu sipariş notunda belirtin. Tasarım onayı aşamasında renk tercihlerinizi açıkça konuşmak sonucu beklentiye yaklaştırır."],
      ["Bakım önerileri", "Süblimasyon baskılı formaları uzun süre canlı tutmak için genel öneriler: ters çevirerek, düşük ya da orta sıcaklıkta yıkamak, ağartıcı kullanmamak ve doğrudan ütülememek. Kullanılan ürüne özel bakım talimatları sipariş öncesinde doğrulanır."],
      ["Sipariş verirken", "Süblimasyon formalarda tasarım tamamen size özel hazırlanır; bu yüzden tasarım onayı en önemli adımdır. Forma Kutusu'nda tasarım desteği ücretsizdir; setler 5, tek üst forma 7 adetten başlar ve imalat tasarım onayından sonra 5–7 iş günü sürer."],
      ["Süblimasyon ve diğer baskı yöntemleri", "Spor giyimde süblimasyonun yanında transfer (flex) baskı gibi yöntemler de kullanılır. Transfer baskıda yazı ya da logo ayrı bir malzemeden kesilip kumaşın üzerine yapıştırılır; bu yöntem tek renkli isim ve numaralarda yaygındır ancak kumaşın üzerinde ayrı bir katman oluşturur. Süblimasyonda ise desen kumaşın içine işlendiği için tüm formaya çok renkli desen uygulanabilir ve yüzeyde ek bir katman oluşmaz."],
      ["Hangi desenler süblimasyona uygun?", "Süblimasyon renk sınırı olmayan bir yöntem olduğu için renk geçişleri, fırça darbeleri, boya lekeleri, geometrik desenler, ebru ve çiçek motifleri gibi karmaşık tasarımlar rahatlıkla uygulanabilir. Forma Kutusu model kataloğundaki desenlerin tamamı bu yöntemle uygulanacak şekilde hazırlanmıştır. Kendi deseninizi kullanmak isterseniz takıma özel forma sayfasından yükleyip formanın üzerinde görebilirsiniz."],
      ["Kısa özet", "Süblimasyon, deseni ısıyla polyester kumaşın içine işleyen bir baskı yöntemidir. Formanın tamamına çok renkli desen, isim, numara ve logo uygulanmasını sağlar; baskı kalınlık yapmaz. Doğru sonuç için tasarım onayında renkleri, yazı kontrastını ve logo yerleşimini dikkatle kontrol etmek gerekir."],
    ],
    related: [
      ["/sublimasyon-forma/", "Süblimasyon forma yaptır"],
      ["/kumas-ve-uretim/", "Kumaş ve üretim"],
      ["/forma-tasarla/", "Forma tasarla"],
      ["/takima-ozel-forma/", "Takıma özel forma"],
      ["/teklif/", "Fiyatlar"],
    ],
  },
  {
    route: "/rehber/forma-siparis-takvimi/",
    title: "Forma Siparişi Ne Zaman Verilmeli? Sezon ve Turnuva Takvimi",
    description: "Turnuva, sezon başı ya da okul etkinliği için formayı zamanında almak üzere sipariş takvimini planlayın: tasarım, onay, 5–7 iş günü imalat ve kargo.",
    heading: "Forma siparişi ne zaman verilmeli? Geriye doğru planla.",
    intro: "Formaların turnuvaya ya da sezon başına yetişmesi, siparişin ne zaman başladığına bağlıdır. Süreç yalnızca imalattan ibaret değildir; tasarım, liste toplama ve onay da zaman alır. Bu rehber, hedef tarihten geriye doğru nasıl plan yapacağınızı gösterir.",
    sections: [
      ["Sürecin adımları", "Bir forma siparişi genel olarak beş adımdan oluşur: model ve kapsam seçimi, takım listesinin toplanması, tasarımın hazırlanması ve onaylanması, imalat ve kargo. İmalat, tasarım onayından sonra 5–7 iş günü sürer; kargo süresi buna dahil değildir. En çok zaman kaybı genellikle liste toplama ve onay aşamasında yaşanır."],
      ["Hedef tarihten geriye say", "Formaları elinizde görmek istediğiniz günü belirleyin ve geriye doğru sayın: önce kargo için birkaç gün, sonra 5–7 iş günü imalat, onun öncesinde tasarım ve onay için zaman bırakın. İş günü hesabında hafta sonları ve resmi tatiller sayılmaz. Bu hesap, siparişi en geç hangi gün onaylamanız gerektiğini gösterir."],
      ["Liste toplamaya erken başla", "Oyunculardan isim, numara ve beden bilgilerini toplamak beklenenden uzun sürebilir. Liste için takım içinde bir son tarih belirleyin ve tek bir kişinin listeyi toplamasını sağlayın. Takım listesi şablonu bu süreci hızlandırır."],
      ["Onayı geciktirme", "Tasarım görseli geldiğinde hızlı ve dikkatli bir kontrol yapın. Değişiklik isteklerini tek mesajda toplamak, birkaç tur gidip gelmeyi önler. Onay verilmeden imalat başlamadığı için onaydaki her gün teslim tarihine eklenir."],
      ["Yoğun dönemleri hesaba kat", "Sezon başları, okul turnuvaları ve büyük organizasyon öncesi dönemlerde sipariş ve kargo yoğunluğu artabilir. Bu dönemlerde planınıza biraz pay bırakmak ve hedef tarihi ilk mesajda paylaşmak, güncel üretim uygunluğunun baştan teyit edilmesini sağlar."],
      ["Ek sipariş planı", "Sezon içinde yeni oyuncu katılabileceğini düşünüyorsanız ilk siparişte bunu not edin. Aynı tasarımla ek sipariş verirken model kodu ve tasarım bilgileri işinizi kolaylaştırır; ek siparişlerin de minimum adet ve imalat süresine tabi olabileceğini göz önünde bulundurun."],
      ["Örnek plan", "Formaların bir cumartesi günü oynanacak turnuvaya yetişmesi gerektiğini düşünelim. Kargo için birkaç gün pay bırakıp imalatın en geç turnuvadan önceki hafta tamamlanmasını hedefleyin. İmalat 5–7 iş günü sürdüğüne göre tasarım onayının bundan yaklaşık bir buçuk hafta önce verilmiş olması gerekir. Tasarım hazırlığı ve liste toplama için de birkaç gün eklendiğinde, siparişe turnuvadan yaklaşık üç hafta önce başlamak rahat bir plan sunar."],
      ["Okul ve turnuva takımları için", "Okul takımları ve turnuvalarda kadrolar kalabalık, beden yelpazesi geniştir; liste toplama süreci genellikle daha uzun sürer. Öğretmen ya da organizatör gibi tek bir sorumlu belirlemek ve veliler ya da oyuncular için net bir son tarih koymak süreci hızlandırır. Çocuk ve yetişkin bedenleri aynı siparişte planlanabilir."],
      ["Kargo süresi", "Siparişler Türkiye geneline kargoyla gönderilir; teslim süresi bulunduğunuz şehre ve kargo firmasının yoğunluğuna göre değişir. Kargo ücreti alıcıya aittir. Paketi teslim alırken kargo görevlisinin yanında kontrol etmeniz önerilir."],
    ],
    related: [
      ["/nasil-siparis-verilir/", "Nasıl sipariş verilir?"],
      ["/okul-turnuva-formasi/", "Okul ve turnuva forması"],
      ["/teslimat-ve-iade/", "Teslimat ve iade"],
      ["/rehber/takim-listesi-hazirlama/", "Takım listesi hazırlama"],
    ],
  },
];

for (const article of guideArticles) {
  writePage(article.route, {
    title: article.title,
    description: article.description,
    pageClass: "article-page",
    schemas: [
      breadcrumbSchema([
        { name: "Ana Sayfa", path: "/" },
        { name: "Rehber", path: "/rehber/" },
        { name: article.heading, path: article.route },
      ]),
      {
        "@context": "https://schema.org",
        "@type": "Article",
        headline: article.title,
        description: article.description,
        author: { "@type": "Organization", name: site.name },
        publisher: { "@type": "Organization", name: site.name },
        mainEntityOfPage: `${site.origin}${article.route}`,
      },
    ],
    body: `
      ${breadcrumbs([{ name: "Ana Sayfa", path: "/" }, { name: "Rehber", path: "/rehber/" }, { name: article.heading, path: article.route }])}
      <article class="article"><header class="article__header container"><p class="eyebrow">Forma Kutusu Rehber</p><h1>${escapeHtml(article.heading)}</h1><p class="lead">${escapeHtml(article.intro)}</p></header><div class="container article__body">${article.sections.map(([title, copy]) => `<section><h2>${escapeHtml(title)}</h2><p>${escapeHtml(copy)}</p></section>`).join("")}${article.related ? `<nav class="article__related" aria-label="İlgili sayfalar"><h2>İlgili sayfalar</h2><ul>${article.related.map(([href, label]) => `<li><a href="${href}">${escapeHtml(label)}</a></li>`).join("")}</ul></nav>` : ""}<aside class="download-card"><h2>Takım listesi şablonunu indir</h2><p>Oyuncu adı, forma numarası, beden, kaleci bilgisi ve not sütunları hazır.</p><a class="button" href="/assets/templates/takim-listesi.csv" download>CSV Şablonunu İndir</a></aside></div></article>
      ${finalCta()}`,
  });
}

writePage("/404/", {
  title: "Sayfa Bulunamadı",
  description: "Aradığınız sayfa bulunamadı. Forma modellerine, fiyatlar sayfasına veya ana sayfaya geri dönün.",
  pageClass: "not-found-page",
  schemas: [],
  body: `<section class="not-found"><div class="container"><p class="eyebrow">404 · Ofsayt</p><h1>Aradığın sayfa sahaya çıkmamış olabilir.</h1><p>Bağlantı değişmiş veya sayfa kaldırılmış olabilir. Forma modellerine dönerek devam edebilirsin.</p><div class="button-row"><a class="button" href="/modeller/">Forma Modelleri</a><a class="button button--ghost" href="/">Ana Sayfa</a></div></div></section>`,
});

const redirects = [
  ["katalog.html", "/modeller/"],
  ["katalog/index.html", "/modeller/"],
  ["katalog-basketbol.html", "/basketbol/"],
  ["katalog-basketbol/index.html", "/basketbol/"],
  ["katalog-voleybol.html", "/voleybol/"],
  ["katalog-voleybol/index.html", "/voleybol/"],
  ["urun.html", "/modeller/"],
];

for (const [relative, target] of redirects) {
  const filePath = path.join(root, relative);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(
    filePath,
    `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><link rel="canonical" href="${site.origin}${target}"><meta http-equiv="refresh" content="0;url=${target}"><title>Yönlendiriliyor | Forma Kutusu</title></head><body><p>Yeni sayfaya yönlendiriliyorsunuz: <a href="${target}">${target}</a></p></body></html>\n`,
    "utf8",
  );
}

fs.copyFileSync(path.join(root, "404", "index.html"), path.join(root, "404.html"));

const sitemapUrls = routes
  .filter((route) => route !== "/404/")
  .map((route) => `${site.origin}${route}`)
  .sort((a, b) => {
    if (a === `${site.origin}/`) return -1;
    if (b === `${site.origin}/`) return 1;
    return a.localeCompare(b, "tr");
  });

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapUrls.map((url) => `  <url><loc>${url}</loc></url>`).join("\n")}
</urlset>
`;
fs.writeFileSync(path.join(root, "sitemap.xml"), sitemap, "utf8");
fs.writeFileSync(path.join(root, "sitemap.txt"), `${sitemapUrls.join("\n")}\n`, "utf8");

fs.writeFileSync(
  path.join(root, "robots.txt"),
  `User-agent: *\nAllow: /\n\nSitemap: ${site.origin}/sitemap.txt\nSitemap: ${site.origin}/sitemap.xml\n`,
  "utf8",
);

console.log(`Built ${routes.length} pages and ${redirects.length} redirects.`);

