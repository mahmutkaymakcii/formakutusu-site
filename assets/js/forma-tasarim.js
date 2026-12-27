/*
  Forma Kutusu – forma tasarla aracı
  Tek ekran: forma hep görünür, araçlar (Desen, Renk, Yaka, Logo, Yazı, Şort) altındaki sekmelerdedir.
  Seçimler "design" nesnesinde durur; apply() bunları formun gizli alanlarına yazar, önizleme
  (forma-onizleme.js) aynı alanları okur. Hiçbir tasarım seçimi zorunlu değildir.
  Sipariş ekranı adetleri ve isteğe bağlı oyuncu listesini alır; fiyat ve adet kuralları site.js'tedir.
*/
(() => {
  "use strict";

  const SIZES = ["116", "128", "140", "152", "164", "XS", "S", "M", "L", "XL", "2XL", "3XL", "4XL"];
  const SIZE_ALIASES = { SMALL: "S", MEDIUM: "M", LARGE: "L", XLARGE: "XL", XXL: "2XL", XXXL: "3XL", XXXXL: "4XL" };

  // Oyuncu satırlarına yapıştırılan hazır liste: her satır bir oyuncu, "10 Mehmet L" ya da "Mehmet; 10; L" gibi; sıra önemsiz.
  // Çocuk bedenleri de sayıdır (116–164): tek sayı bedense beden sayılır; iki sayının ikisi de beden
  // olabiliyorsa ilki numara kabul edilir ve satır "unclear" işaretlenir ki müşteri kontrol etsin.
  function parsePlayers(text, max = 60) {
    return String(text ?? "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean).slice(0, max).map((line) => {
      const player = { name: "", number: "", size: "", keeper: false, noShorts: false, unclear: false };
      const words = [], numbers = [];
      for (const raw of line.split(/[\s;,]+/)) {
        const token = raw.toLocaleUpperCase("tr-TR");
        const size = SIZE_ALIASES[raw.toUpperCase()] || token;
        if (!token || token === "-" || token === "–") continue;
        if (/^(KALEC[İI]|L[İI]BERO)$/.test(token)) player.keeper = true;
        else if (token === "ŞORTSUZ") player.noShorts = true;
        else if (/^\d{1,3}$/.test(token)) numbers.push(token);
        else if (!player.size && SIZES.includes(size)) player.size = size;
        else words.push(token);
      }
      if (!player.size) {
        const sizes = numbers.filter((n) => SIZES.includes(n));
        if (sizes.length) {
          player.size = sizes.at(-1);
          player.unclear = sizes.length > 1;
          numbers.splice(numbers.lastIndexOf(player.size), 1);
        }
      }
      player.number = numbers.shift() || "";
      player.name = [...words, ...numbers].join(" ");
      return player;
    });
  }
  const repeatedNumbers = (players) => {
    const seen = new Map();
    players.forEach(({ number }) => { if (number) seen.set(Number(number), (seen.get(Number(number)) || 0) + 1); });
    return [...seen].filter(([, count]) => count > 1).map(([number]) => number);
  };

  if (typeof document === "undefined") { module.exports = { parsePlayers, repeatedNumbers }; return; }

  const form = document.querySelector("[data-order-form]");
  const FM = window.FormaModeller, FK = window.FormaKutusu, LO = window.LogoOlustur;
  if (!form || !FM || !FK || !LO) return;

  const $ = (id) => document.getElementById(`ft-${id}`);
  const field = (name) => form.elements[name];
  const stage = form.querySelector("[data-preview-stage]"), canvas = stage.querySelector("canvas");
  const { COMMERCE, formatTL } = FK;
  const escape = (text) => String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const upper = (text) => text.toLocaleUpperCase("tr-TR");
  const pressed = (on) => `aria-pressed="${Boolean(on)}"`;

  // ---------------------------------------------------------------------------
  // Seçenekler
  // ---------------------------------------------------------------------------
  const SPORTS = { futbol: "Futbol", basketbol: "Basketbol", voleybol: "Voleybol" };
  const KIT = COMMERCE.shirt + COMMERCE.shorts;
  // Sipariş grupları her yerde aynı sırayla: tek üst, forma + şort, çoraplı set, tek şort, ek çorap
  const GROUPS = { single: ["Tek üst forma", COMMERCE.shirt], kit: ["Forma + şort", KIT], full: ["Forma + şort + çorap", KIT + COMMERCE.socks], shorts: ["Tek şort", COMMERCE.shorts], socks: ["Ek çorap", COMMERCE.socks] };
  const PRODUCTS = { ust: ["single", "Tek üst"], takim: ["kit", "+ Şort"], komple: ["full", "+ Şort + çorap"] };
  const SHORTS_COLORS = [["", "Formayla uyumlu"], ["#111111", "Siyah"], ["#ffffff", "Beyaz"], ["#14254f", "Lacivert"], ["#c8102e", "Kırmızı"]];
  const SOCK_COLORS = [["siyah", "Siyah", "#111111"], ["beyaz", "Beyaz", "#ffffff"], ["mavi", "Mavi", "#1f4fbf"], ["kirmizi", "Kırmızı", "#c8102e"], ["yesil", "Yeşil", "#1f8a4c"]];
  const TEXT_COLORS = [["#ffffff", "Beyaz"], ["#111111", "Siyah"], ["#d4af37", "Gold"], ["#c8102e", "Kırmızı"], ["#14254f", "Lacivert"], ["#ffd400", "Sarı"]];
  const KEEPER_COLORS = [["#1f8a4c", "Yeşil"], ["#111111", "Siyah"], ["#5b2a86", "Mor"], ["#ff7a00", "Turuncu"], ["#ffd400", "Sarı"], ["#00a6a6", "Turkuaz"], ["#c8102e", "Kırmızı"], ["#ff4f9a", "Pembe"]];
  const COLLARS = ["Sıfır yaka", "V yaka", "Polo yaka"];
  const LOGOS = [["logo-left", "Sol göğüs logosu"], ["logo-right", "Sağ göğüs logosu"], ["sponsor", "Forma önü reklam"]];
  const colorName = (list, value) => list.find(([v]) => v === value)?.[1] || "";

  // Hazır desen kodları branşa göre (FK-B basketbol, FK-V voleybol); futbolda bunların yerini hazır modeller alır
  const patterns = { futbol: [], basketbol: [], voleybol: [] };
  const patternSport = (code) => ({ B: "basketbol", V: "voleybol" })[code.split("-")[1]?.[0]] || "futbol";
  form.dataset.patterns.split(",").forEach((code) => patterns[patternSport(code)].push(code));
  const knownPattern = (code) => patterns[patternSport(code)].includes(code);

  // Katalog modelleri ("Bu modelle tasarla"). Kodları hazır desen kodlarıyla karışır (FK-B-001 iki listede de var,
  // görselleri farklı), o yüzden ayrı tutulur. Düz deseni olan model forma üstünde tasarlanır; olmayanın
  // fotoğrafı gösterilir, logo ve yazılar siparişe eklenir.
  const catalog = form.dataset.models.split(",");
  const CATALOG_PANELS = { "FK-B-003": "FK-B-023", "FK-B-010": "FK-V-026" };
  const modelPath = (code) => `/modeller/${code.toLowerCase()}/`;
  // Futbolun hazır modelleri: baskısız ön + arka görselleri vardır; kod ve yaka: "FK-101:V yaka|…"
  const COLLAR_OF = Object.fromEntries(form.dataset.designs.split("|").filter(Boolean).map((item) => item.split(":")));
  const DESIGNS = Object.keys(COLLAR_OF);
  const designed = (d = design) => d.kind === "catalog" && Boolean(COLLAR_OF[d.ref]);
  const photoOnly = (d = design) => d.kind === "catalog" && !designed(d) && !CATALOG_PANELS[d.ref];

  const newDesign = () => ({
    sport: "futbol", collar: "Sıfır yaka", kind: "color", model: "FK-R-02", pattern: "", main: "#14254f", accent: "#d4af37",
    product: "takim", shorts: "", shortsLogo: true, shortsNumber: true, socks: "siyah",
    text: "#ffffff", club: "", sponsor: "", flag: false, names: true, numbers: true, ref: "", files: {}, looks: {},
    crest: null, logoWish: "", // sitede oluşturulan logo (logo-olustur.js seçimleri) ya da tasarımcıya yazılan logo isteği
  });
  let design = newDesign(), applied = null, tool = "desen", colorTarget = "main", logoEdit = "";
  const history_ = [];
  const order = { counts: { single: 0, kit: 0, full: 0, shorts: 0, socks: 0, keepers: 0 }, mixed: false, roster: false, players: [], keeperColor: KEEPER_COLORS[0][0] };

  // Yarım kalan tasarım bu cihazda saklanır; dosyalar, oyuncu listesi ve adetler saklanmaz
  const DRAFT = "forma-kutusu-tasarim-v1";
  const saveDraft = () => { try { localStorage.setItem(DRAFT, JSON.stringify({ ...design, files: undefined, looks: undefined })); } catch { /* gizli pencere */ } };
  function loadDraft() {
    let saved;
    try { saved = JSON.parse(localStorage.getItem(DRAFT)); } catch { return; }
    if (!saved || typeof saved !== "object") return;
    const base = newDesign();
    for (const key of Object.keys(base)) if (key !== "files" && key !== "looks" && typeof saved[key] === typeof base[key]) base[key] = saved[key];
    if (!catalog.includes(base.ref)) base.ref = "";
    if (base.sport === "futbol") base.pattern = "";
    if (base.kind === "upload" || (base.kind === "catalog" && !base.ref) || (base.kind === "gallery" && !base.pattern)) base.kind = "color";
    // Oluşturulan logo seçimlerinden yeniden çizilir; yüklenen dosyalar saklanmaz
    if (LO.valid(base.crest)) base.files = { "logo-left": crestFile(base.crest) }; else base.crest = null;
    if (SPORTS[base.sport] && FM.isModel(base.model) && PRODUCTS[base.product] && (base.sport === "futbol" || patterns[base.sport].includes(base.pattern))) design = base;
  }

  // Oluşturulan logo, yüklenen bir dosya gibi sol göğse konur: yazıları eğriye çevrili vektör (SVG)
  function crestFile(crest) {
    const slug = LO.clean(crest.name).toLocaleLowerCase("tr-TR").replace(/[çğıöşüâîû]/g, (c) => "cgiosuaiu"["çğıöşüâîû".indexOf(c)]).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    return new File([LO.svg(crest)], `${slug || "takim"}-logo.svg`, { type: "image/svg+xml" });
  }

  let noticeTimer;
  function notify(text) {
    $("notice").textContent = text;
    $("notice").hidden = false;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => { $("notice").hidden = true; }, 6000);
  }

  // ---------------------------------------------------------------------------
  // Seçimleri forma ve önizlemeye aktar
  // ---------------------------------------------------------------------------
  function writeFiles(name, files) {
    const transfer = new DataTransfer();
    files.forEach((file) => transfer.items.add(file));
    field(name).files = transfer.files;
    field(name).dispatchEvent(new Event("change", { bubbles: true }));
  }
  const fileList = (name, from = design) => [from.files[name] || []].flat();

  function apply() {
    const d = design, changed = (...keys) => !applied || keys.some((key) => applied[key] !== d[key]);
    const values = {
      sport: d.sport, collar: d.sport === "futbol" ? d.collar : "V yaka", scope: d.product, socks: d.product === "komple" ? d.socks : "yok",
      "pattern-code": d.kind === "catalog" ? CATALOG_PANELS[d.ref] || d.ref : d.kind === "gallery" ? d.pattern : d.model, "main-color": d.main, "accent-color": d.accent,
      "shorts-color": d.shorts, "text-color": d.text, "back-text": d.club, "sponsor-text": d.sponsor,
    };
    const checks = {
      "logo-left-none": !d.files["logo-left"], "logo-left-alt": d.flag, "sponsor-none": !d.files.sponsor && !d.sponsor,
      "has-name": d.names, "has-number": d.numbers, "shorts-logo": d.shortsLogo, "shorts-number": d.shortsNumber,
    };
    for (const [name, value] of Object.entries(values)) field(name).value = value;
    for (const [name, on] of Object.entries(checks)) field(name).checked = on;
    form.dataset.preview = photoOnly(d) ? "photo" : designed(d) ? "model" : d.kind === "catalog" ? "gallery" : d.kind;
    stage.toggleAttribute("data-photo", photoOnly(d));
    form.logoLooks = d.looks;
    for (const name of ["logo-left", "logo-right", "sponsor", "design"]) if (applied?.files[name] !== d.files[name] && (applied || d.files[name])) writeFiles(name, fileList(name));
    form.dispatchEvent(new Event(changed("sport", "collar", "kind", "model", "pattern", "ref", "main", "accent") ? "design-change" : "design-detail"));
    applied = snapshot();
    saveDraft();
    draw();
  }
  const snapshot = () => ({ ...design, files: { ...design.files } });
  const remember = () => { history_.push(snapshot()); if (history_.length > 40) history_.shift(); };
  function change(next) {
    remember();
    // Desensiz beyaz formada beyaz yazı okunmaz: kendi desenine geçerken siyaha, dönerken beyaza çevrilir
    if (next.kind && next.kind !== design.kind && !fileList("design").length) {
      if (next.kind === "upload" && design.text === "#ffffff") next.text = "#111111";
      else if (design.kind === "upload" && design.text === "#111111") next.text = "#ffffff";
    }
    Object.assign(design, next);
    apply();
  }
  // Branş değişince o branşın deseni gelir; voleybolda sipariş tek üst üzerinden yapılır
  const sportDefaults = (sport) => ({
    sport,
    ...(patternSport(design.pattern) === sport ? {} : { pattern: patterns[sport][0] || "" }),
    ...(design.sport === sport ? {} : sport === "voleybol" ? { product: "ust" } : design.sport === "voleybol" && design.product === "ust" ? { product: "takim" } : {}),
  });
  function changeSport(sport) {
    const ready = design.kind === "catalog" || design.kind === "gallery";
    change({ ...sportDefaults(sport), ref: "", ...(!ready ? {} : sport === "futbol" ? { kind: "catalog", ref: DESIGNS[0] } : { kind: "gallery" }) });
    if (tool === "yaka" && sport !== "futbol") openTool("desen");
  }

  const MAX_FILE = 10 * 1024 * 1024, MAX_DESIGNS = 5;
  function acceptFiles(files) {
    const good = files.filter((file) => {
      if (!/\.(png|jpe?g|webp|svg|pdf)$/i.test(file.name)) notify(`${file.name}: PNG, JPG, WEBP, SVG veya PDF yükle.`);
      else if (file.size > MAX_FILE) notify(`${file.name}: dosya 10 MB'tan küçük olmalı.`);
      else return true;
      return false;
    });
    return good;
  }

  // ---------------------------------------------------------------------------
  // Araç panelleri
  // ---------------------------------------------------------------------------
  const TOOLS = {
    desen: ["Desen", '<path d="M8 4 3 7l2 5 2-1v9h10v-9l2 1 2-5-5-3c-1 3-7 3-8 0zM7 14h10M7 17h10"/>', "takim"],
    renk: ["Renk", '<path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z"/>', "takim"],
    yaka: ["Yaka", '<path d="M7 4 4 6v14h16V6l-3-2-5 8z"/>', "gogus"],
    logo: ["Logo", '<path d="M12 3 5 5.500v6c0 5 3.500 8 7 9.500 3.500-1.500 7-4.500 7-9.500v-6zM12 8v6M9 11h6"/>', "gogus"],
    yazi: ["Yazı", '<path d="M5 7V5h14v2M12 5v14M9 19h6"/>', "arka"],
    sort: ["Şort", '<path d="M5 4h14l2 15h-7l-2-8-2 8H3zM5 8h14"/>', "takim"],
  };
  const chip = (key, value, label, on, icon = "") => `<button type="button" class="ft-chip" data-set="${key}" data-value="${value}" ${pressed(on)}>${icon}${label}</button>`;
  const toggle = (key, label) => `<button type="button" class="ft-chip" data-toggle="${key}" ${pressed(design[key])}>${label}</button>`;
  const swatches = (list, key, value = design[key]) => list.map(([v, name, color]) => `<button type="button" class="ft-swatch" data-set="${key}" data-value="${v}" ${pressed(value === v)} aria-label="${name}" title="${name}"><i style="background:${color || v || `linear-gradient(135deg,${design.main} 50%,${design.accent} 50%)`}"></i></button>`).join("");
  const urls = new Map();
  const thumb = (file) => {
    if (!file.type.startsWith("image/")) return `<b class="ft-file">${escape(file.name.split(".").pop().toUpperCase())}</b>`;
    if (!urls.has(file)) urls.set(file, URL.createObjectURL(file));
    return `<img src="${urls.get(file)}" alt="">`;
  };
  const ACCEPT = 'accept="image/png,image/jpeg,image/webp,image/svg+xml,application/pdf"';

  // Yüklenen logonun zemini ve (tek renkse) rengi. Orijinal dosya her durumda siparişe eklenir.
  const sameColor = (hex, rgb) => rgb.match(/\d+/g).every((v, n) => Math.abs(v - parseInt(hex.slice(1 + n * 2, 3 + n * 2), 16)) < 16);
  const logoLook = (name) => design.looks[name] || {};
  function logoOptions() {
    const info = design.files[logoEdit] && form.formaLogo?.(logoEdit);
    if (!info) return "";
    const look = logoLook(logoEdit), clean = info.kind === "clear" || (info.kind === "flat" && look.bg !== false);
    const option = (key, value, label, on) => `<button type="button" class="ft-chip" data-look="${key}" data-value="${value}" ${pressed(on)}>${label}</button>`;
    const done = '<button type="button" class="ft-link ft-done" data-logo="">Tamam</button>';
    if (info.kind === "busy") return `<div class="ft-row ft-look"><p class="ft-hint">Zemini karışık olduğu için burada temizlenmedi. Üretimden önce biz temizleriz.</p>${done}</div>`;
    return `<div class="ft-row ft-look">${info.kind === "clear" ? '<p class="ft-hint">Zemini zaten yok.</p>' : option("bg", "1", "Zeminsiz", clean) + option("bg", "", "Orijinal", !clean)}${clean && info.holes ? option("holes", (look.holes ?? Boolean(info.mono)) ? "" : "1", "İçi boş", look.holes ?? Boolean(info.mono)) : ""}${done}</div>
      ${clean && info.mono ? `<div class="ft-row" data-scroll><small>Renk</small>${[["", "Kendi rengi", info.mono], ...TEXT_COLORS.filter(([value]) => !sameColor(value, info.mono))].map(([value, name, color]) => `<button type="button" class="ft-swatch" data-look="color" data-value="${value}" ${pressed((look.color || "") === value)} aria-label="Logo rengi: ${name}" title="${name}"><i style="background:${color || value}"></i></button>`).join("")}</div>` : ""}`;
  }

  const PANELS = {
    desen() {
      const kinds = [...(design.ref && !COLLAR_OF[design.ref] ? [["catalog", design.ref]] : []), ["color", "Renkli"], ["gallery", "Hazır desen"], ["upload", "Kendi desenim"]];
      const cards = {
        catalog: () => `<span class="ft-card" aria-pressed="true"><img src="/assets/models/${design.ref.toLowerCase()}.webp" alt="" width="640" height="800"></span><small class="ft-hint">${photoOnly() ? "Logonu, takım adını ve yazı rengini ekle. Bu modele biz yerleştirir, üretimden önce onayına göndeririz." : "Seçtiğin model formada. Logonu ve yazılarını ekleyebilirsin."}</small>`,
        color: () => FM.MODELS.map((m) => `<button type="button" class="ft-card" data-set="model" data-value="${m.code}" ${pressed(m.code === design.model)} aria-label="${escape(m.name)}" title="${escape(m.name)}"><canvas width="132" height="160" data-thumb="${m.code}"></canvas></button>`).join(""),
        gallery: () => (design.sport === "futbol" ? DESIGNS : []).map((code) => `<button type="button" class="ft-card" data-model="${code}" ${pressed(designed() && code === design.ref)} aria-label="${code}" title="${code}"><img src="/assets/models/${code.toLowerCase()}-240.webp" alt="" loading="lazy" width="240" height="288"></button>`).join("") + patterns[design.sport].map((code) => `<button type="button" class="ft-card" data-set="pattern" data-value="${code}" ${pressed(design.kind === "gallery" && code === design.pattern)} aria-label="${code}" title="${code}"><img src="/assets/onizleme/desen/${code.toLowerCase()}-k.jpg" alt="" loading="lazy" width="131" height="180"></button>`).join(""),
        upload: () => fileList("design").map((file, i) => `<div class="ft-upload">${thumb(file)}<button type="button" class="ft-remove" data-remove="design" data-index="${i}" aria-label="${escape(file.name)} dosyasını kaldır">×</button></div>`).join("")
          + (fileList("design").length < MAX_DESIGNS ? `<label class="ft-upload"><b>+</b><span>Desen yükle</span><input type="file" data-upload="design" multiple ${ACCEPT}></label>` : "")
          + (fileList("design").length ? "" : '<small class="ft-hint">Desenin ya da tasarım görselin formaya giydirilir. En fazla 5 dosya, ilki formada görünür.</small>'),
      };
      const shown = designed() ? "gallery" : design.kind;
      return `<div class="ft-row" data-scroll>${kinds.map(([value, label]) => chip("kind", value, label, shown === value)).join("")}</div><div class="ft-row ft-cards" data-scroll>${cards[shown]()}</div>`;
    },
    renk() {
      if (design.kind !== "color") return `<p class="ft-hint">Bu desenin renkleri sabit. Başka renkte istersen sipariş notuna yaz, tasarımcımız hazırlasın.</p><div class="ft-row">${chip("kind", "color", "Renkleri değişen desenler", false)}</div>`;
      return `<div class="ft-row">${[["main", "Ana renk"], ["accent", "Desen rengi"]].map(([key, label]) => `<button type="button" class="ft-chip" data-target="${key}" ${pressed(colorTarget === key)}><i style="background:${design[key]}"></i>${label}</button>`).join("")}<small class="ft-color-name">${FM.colorName(design[colorTarget])}</small></div>
        <div class="ft-palette" data-scroll>${swatches(FM.PALETTE, colorTarget)}<label class="ft-swatch ft-swatch--custom" title="Başka renk"><i></i><input type="color" data-custom-color aria-label="Başka renk seç" value="${design[colorTarget]}"></label></div>`;
    },
    yaka: () => `<div class="ft-row">${COLLARS.map((collar) => chip("collar", collar, collar, design.collar === collar)).join("")}</div>`,
    logo: () => `<div class="ft-logos"><button type="button" class="ft-upload ft-make" data-make><svg viewBox="0 0 24 24" aria-hidden="true">${design.logoWish ? '<path d="m5 12 5 5 9-10"/>' : '<path d="M12 3 5 5.500v6c0 5 3.500 8 7 9.500 3.500-1.500 7-4.500 7-9.500v-6zM12 8.500v6M9 11.500h6"/>'}</svg><span>${design.logoWish ? "Logo isteğin" : design.crest ? "Logoyu düzenle" : "Logo<br>oluştur"}</span></button>${LOGOS.map(([name, label]) => {
      const file = design.files[name], info = file && form.formaLogo?.(name);
      if (!file) return `<div class="ft-upload"><label><b>+</b><span>${label}</span><input type="file" data-upload="${name}" ${ACCEPT}></label></div>`;
      const picture = info ? `<img src="${info.thumb}" alt="">` : thumb(file);
      return `<div class="ft-upload ft-upload--full">${info ? `<button type="button" class="ft-logo-pick" ${name === "logo-left" && design.crest ? `data-make aria-label="${label}: düzenle"` : `data-logo="${name}" ${pressed(logoEdit === name)} aria-label="${label}: zemin ve renk seçenekleri"`}>${picture}<span>${label}</span></button>` : `${picture}<span>${label}</span>`}<button type="button" class="ft-remove" data-remove="${name}" aria-label="${label}: kaldır">×</button></div>`;
    }).join("")}</div>
      ${logoOptions() || `<div class="ft-row">${toggle("flag", "Türk bayrağı")}<input class="ft-input" data-text="sponsor" maxlength="20" autocomplete="off" enterkeyhint="done" aria-label="Reklam yazısı" placeholder="ya da reklam yazısı" value="${escape(design.sponsor)}"></div>`}`,
    yazi: () => `<div class="ft-row"><input class="ft-input" data-text="club" maxlength="24" autocomplete="off" enterkeyhint="done" aria-label="Sırttaki takım adı" placeholder="Takım adı" value="${escape(design.club)}"></div>
      <div class="ft-row" data-scroll><small>Renk</small>${swatches(TEXT_COLORS, "text")}</div>
      <div class="ft-row">${toggle("names", "Oyuncu ismi")}${toggle("numbers", "Numara")}<small class="ft-aside">İsimleri siparişte yazarsın.</small></div>`,
    sort: () => `<div class="ft-products">${Object.entries(PRODUCTS).map(([value, [group, label]]) => chip("product", value, `${label}<small>${formatTL(GROUPS[group][1])}</small>`, design.product === value)).join("")}</div>
      ${design.product === "ust" ? "" : `<div class="ft-row" data-scroll><small>Şort</small>${designed() ? "" : swatches(SHORTS_COLORS, "shorts")}${design.sport === "voleybol" ? "" : toggle("shortsLogo", "Logo") + toggle("shortsNumber", "Numara")}</div>`}
      ${design.product === "komple" ? `<div class="ft-row"><small>Çorap</small>${swatches(SOCK_COLORS, "socks")}</div>` : ""}`,
  };

  // Renkli model kartları: düz panel sade bir forma silüetine giydirilir
  const thumbCache = new Map();
  function drawThumbs() {
    form.querySelectorAll("[data-thumb]").forEach((card) => {
      const w = card.width, h = card.height, g = card.getContext("2d"), shirt = new Path2D();
      [[.34, .04], [.2, .09], [.02, .32], [.17, .42], [.23, .34], [.23, .96], [.77, .96], [.77, .34], [.83, .42], [.98, .32], [.8, .09], [.66, .04]].forEach(([x, y], i) => (i ? shirt.lineTo(x * w, y * h) : shirt.moveTo(x * w, y * h)));
      shirt.quadraticCurveTo(w / 2, h * .17, .34 * w, .04 * h);
      const key = `${card.dataset.thumb}${design.main}${design.accent}`;
      if (!thumbCache.has(key)) {
        if (thumbCache.size > 60) thumbCache.clear();
        thumbCache.set(key, FM.draw(card.dataset.thumb, design.main, design.accent, 264, 352));
      }
      g.clip(shirt);
      g.drawImage(thumbCache.get(key), 0, 0, w, h);
      const light = g.createLinearGradient(0, 0, w, 0);
      light.addColorStop(0, "#0004"); light.addColorStop(.45, "#fff2"); light.addColorStop(1, "#0005");
      g.fillStyle = light; g.fillRect(0, 0, w, h);
    });
  }

  let drawnPanel = "";
  function drawPanel() {
    const panel = $("panel"), html = PANELS[tool](), key = html + design.main + design.accent;
    if (key === drawnPanel) return;
    // Yazı yazılırken alan yeniden kurulmaz
    if (document.activeElement?.dataset.text && panel.contains(document.activeElement)) { drawnPanel = ""; return; }
    const view = tool + design.kind + design.sport, same = panel.dataset.view === view;
    const scroll = same ? [...panel.querySelectorAll("[data-scroll]")].map((row) => row.scrollLeft) : [];
    // Dokunulan düğme yeniden çizilince klavye odağı aynı düğmede kalsın
    const focused = panel.contains(document.activeElement) ? { ...document.activeElement.dataset } : null;
    panel.innerHTML = html;
    panel.dataset.view = view;
    panel.querySelectorAll("[data-scroll]").forEach((row, i) => { if (scroll[i]) row.scrollLeft = scroll[i]; });
    if (focused) [...panel.querySelectorAll("button, input")].find((item) => Object.entries(focused).every(([k, v]) => item.dataset[k] === v))?.focus({ preventScroll: true });
    if (!same) {
      const selected = panel.querySelector('.ft-cards [aria-pressed="true"]'), row = selected?.parentElement;
      if (row) row.scrollLeft = selected.offsetLeft - row.offsetLeft - (row.clientWidth - selected.offsetWidth) / 2;
    }
    drawnPanel = key;
    drawThumbs();
  }
  function draw() {
    $("sport").value = design.sport;
    // Modelin deseni, rengi ve yakası sabittir; o araçlar gösterilmez
    const tools = Object.entries(TOOLS).filter(([name]) => (designed() ? !["renk", "yaka"].includes(name) : name !== "yaka" || design.sport === "futbol"));
    if (!tools.some(([name]) => name === tool)) tool = "desen";
    drawPanel();
    if ($("tools").childElementCount !== tools.length || !$("tools").querySelector(`[data-tool="${tools[1][0]}"]`)) $("tools").innerHTML = tools.map(([name, [label, icon]]) => `<button type="button" data-tool="${name}"><svg viewBox="0 0 24 24" aria-hidden="true">${icon}</svg>${label}</button>`).join("");
    $("tools").querySelectorAll("button").forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.tool === tool)));
    const [label, price] = GROUPS[PRODUCTS[design.product][0]];
    $("price").textContent = `${formatTL(price)} / adet`;
    $("product").textContent = label;
    $("undo").disabled = !history_.length;
    drawView();
  }
  // Zemini olmayan, çok renkli logoda seçilecek bir şey yok: seçenek satırı açılmaz
  form.addEventListener("logo-ready", ({ detail }) => {
    const info = form.formaLogo(detail);
    if (logoEdit === detail && (!info || (info.kind === "clear" && !info.mono))) logoEdit = "";
    draw();
  });
  // Model fotoğrafında logo ve yazı görünmez: ilk seçimde bir kez söylenir
  let photoNoted = "";
  function openTool(name) {
    tool = name; logoEdit = ""; setView(TOOLS[name][2]); draw();
    if (photoOnly() && photoNoted !== design.ref && !["desen", "renk"].includes(name)) {
      photoNoted = design.ref;
      notify(`Seçimlerin siparişe eklenir, ${design.ref} modeline biz yerleştiririz.`);
    }
  }
  function setView(name) { form.formaView?.(name); stage.dataset.view = name; drawView(); }
  function drawView() {
    const current = stage.dataset.view === "gogus" ? "on" : stage.dataset.view;
    form.querySelectorAll("[data-view-pick]").forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.viewPick === current)));
    drawSpots();
  }

  // Formanın üstündeki + işaretleri: dokununca o bölümün aracı açılır
  function drawSpots() {
    const zones = form.formaZones?.();
    if (!zones) { $("spots").replaceChildren(); return; }
    const match = canvas.style.transform.match(/translate\((.+?)%, (.+?)%\) scale\((.+?)\)/);
    const [tx, ty, scale] = match ? match.slice(1).map(Number) : [0, 0, 1];
    const w = canvas.offsetWidth, h = canvas.offsetHeight;
    const crest = design.files["logo-left"] || design.flag;
    const spots = [["logoLeft", "logo", "Sol göğse logo ekle", crest], ["sponsor", "logo", "Göğüs reklamı ekle", design.files.sponsor || design.sponsor], ["club", "yazi", "Takım adını yaz", design.club]];
    if (design.product !== "ust" && design.sport !== "voleybol") spots.push(["shortsLogo", "sort", "Şortu düzenle", crest]);
    // Model görselinde Ön ve Arka seçiliyken yalnız o yüz görünür, işaretler de öyle
    const view = stage.dataset.view, hidden = (zone) => designed() && view !== "takim" && (zone === "club") !== (view === "arka");
    $("spots").innerHTML = spots.filter(([zone, , , done]) => zones[zone] && !done && !hidden(zone)).map(([zone, target, label]) => {
      const [x0, y0, x1, y1] = zones[zone], club = zone === "club"; // takım adında işaret yazının üstünde, harfleri örtmez
      const x = canvas.offsetLeft + w * (tx / 100 + scale * (x0 + x1) / 2), y = canvas.offsetTop + h * (ty / 100 + scale * (club ? y0 : (y0 + y1) / 2)) - (club ? 22 : 0);
      const outside = x < 12 || x > stage.clientWidth - 12 || y < 12 || y > stage.clientHeight - 12;
      return outside ? "" : `<button type="button" class="ft-spot" data-tool="${target}" aria-label="${label}" style="left:${x}px;top:${y}px"><i>+</i></button>`;
    }).join("");
  }
  form.addEventListener("forma-render", () => { drawSpots(); if ($("order").open) drawSummaryImage(); });
  new ResizeObserver(drawSpots).observe(stage);

  // ---------------------------------------------------------------------------
  // Tasarım olayları
  // ---------------------------------------------------------------------------
  form.addEventListener("submit", (event) => event.preventDefault());
  form.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    const { set, value, toggle: key, tool: name, viewPick, target, remove, index, logo, look, model } = button.dataset;
    if (name) openTool(name);
    else if ("make" in button.dataset) openLogo();
    else if (logo !== undefined) { logoEdit = logo === logoEdit ? "" : logo; draw(); }
    else if (look) change({ looks: { ...design.looks, [logoEdit]: { ...logoLook(logoEdit), [look]: look === "color" ? value : Boolean(value) } } });
    else if (viewPick) setView(viewPick);
    else if (target) { colorTarget = target; draw(); }
    else if (key) change({ [key]: !design[key] });
    else if (set === "keeperColor") { order.keeperColor = value; drawOrder(); }
    else if (model) { if (!designed() || design.ref !== model) change({ kind: "catalog", ref: model }); }
    // Futbolda "Hazır desen" yeni modellerle açılır
    else if (set === "kind" && value === "gallery" && design.sport === "futbol") { if (!designed()) change({ kind: "catalog", ref: DESIGNS[0] }); }
    else if (set === "pattern") { if (design.kind !== "gallery" || design.pattern !== value) change({ kind: "gallery", pattern: value }); }
    else if (set && design[set] !== value) change({ [set]: value });
    else if (remove) {
      const files = { ...design.files };
      const rest = remove === "design" ? files.design.filter((_, i) => i !== Number(index)) : [];
      if (rest.length) files.design = rest; else delete files[remove];
      change({ files, ...(remove === "logo-left" && { crest: null }) });
    }
  });
  $("sport").addEventListener("change", (event) => changeSport(event.target.value));
  $("undo").addEventListener("click", () => { design = history_.pop(); if (tool === "yaka" && design.sport !== "futbol") tool = "desen"; apply(); });
  $("reset").addEventListener("click", () => { remember(); design = newDesign(); apply(); openTool("desen"); notify("Yeni tasarım açıldı. Eskisine dönmek için geri al düğmesine dokun."); });

  let colorTimer, pickingColor = false;
  $("panel").addEventListener("input", (event) => {
    const input = event.target;
    if ("customColor" in input.dataset) {
      if (!pickingColor) { remember(); pickingColor = true; }
      design[colorTarget] = input.value;
      clearTimeout(colorTimer);
      colorTimer = setTimeout(() => { field(colorTarget === "main" ? "main-color" : "accent-color").value = input.value; form.dispatchEvent(new Event("design-change")); }, 60);
    } else if (input.dataset.text) {
      if (!input.dataset.started) { remember(); input.dataset.started = "1"; }
      design[input.dataset.text] = upper(input.value);
      apply();
    }
  });
  $("panel").addEventListener("change", (event) => {
    const input = event.target, name = input.dataset.upload;
    if ("customColor" in input.dataset) { pickingColor = false; clearTimeout(colorTimer); applied = null; apply(); }
    else if (name) {
      const files = acceptFiles([...input.files]);
      input.value = "";
      if (!files.length) return;
      if (!photoOnly()) $("notice").hidden = true;
      if (name === "design") {
        const all = [...fileList("design"), ...files];
        if (all.length > MAX_DESIGNS) notify(`En fazla ${MAX_DESIGNS} tasarım görseli yükleyebilirsin; ilk ${MAX_DESIGNS} dosya alındı.`);
        change({ files: { ...design.files, design: all.slice(0, MAX_DESIGNS) } });
      } else {
        logoEdit = name;
        change({ files: { ...design.files, [name]: files[0] }, looks: { ...design.looks, [name]: {} }, ...(name === "logo-left" && { crest: null, logoWish: "" }) });
      }
    }
  });
  $("panel").addEventListener("keydown", (event) => { if (event.key === "Enter" && event.target.dataset.text) event.target.blur(); });
  $("panel").addEventListener("focusout", (event) => { if (event.target.dataset.text) setTimeout(draw, 0); });

  // ---------------------------------------------------------------------------
  // Logo oluştur penceresi: takım adını yazan müşteri hazır armalardan birini seçer (çizim: logo-olustur.js)
  // ya da aklındakini tasarımcıya yazar. Seçimler "Formaya ekle"ye dokununca tasarıma geçer.
  // ---------------------------------------------------------------------------
  const CREST_COLORS = [["#14254f", "#d4af37"], ["#111111", "#d4af37"], ["#c8102e", "#ffffff"], ["#1f4fbf", "#ffffff"], ["#0f5132", "#ffffff"], ["#111111", "#ffffff"], ["#ffd400", "#111111"], ["#c8102e", "#ffd400"], ["#14254f", "#ffd400"], ["#6d1a2b", "#5aaee8"], ["#ff7a00", "#111111"], ["#5b2a86", "#ffffff"]];
  let crest = null, logoWish = false, logoFrame = 0;
  const crestShown = () => ({ ...crest, name: LO.clean(crest.name) || "Takım adı" });
  const crestSvg = (spec) => LO.svg(spec).replace(/ width="\d+" height="\d+"/, ' aria-hidden="true"');
  function drawLogo() {
    const spec = crestShown(), letters = LO.clean(crest.letters).replace(/ /g, "") || LO.initials(spec.name);
    $("logo-view").innerHTML = crestSvg(spec);
    const card = (key, value, label, art) => `<button type="button" class="ft-card" data-crest="${key}" data-to="${value}" ${pressed(crest[key] === value)} aria-label="${label}" title="${label}">${art}</button>`;
    const rows = {
      "logo-templates": Object.entries(LO.TEMPLATES).map(([id, [label]]) => card("template", id, label, crestSvg({ ...spec, template: id }))).join(""),
      // Topların yalnızca seçili branşınki gösterilir
      "logo-symbols": [design.sport, ...Object.keys(LO.SYMBOLS).filter((id) => !SPORTS[id])].map((id) => card("symbol", id, LO.SYMBOLS[id][0], LO.symbolSvg(id, letters, "#ffffff", "#202a3a"))).join(""),
      "logo-colors": [...(design.kind === "color" && !CREST_COLORS.some(([a, b]) => a === design.main && b === design.accent) ? [[design.main, design.accent]] : []), ...CREST_COLORS]
        .map(([a, b]) => `<button type="button" class="ft-swatch" data-crest-main="${a}" data-crest-second="${b}" ${pressed(crest.main === a && crest.second === b)} aria-label="${FM.colorName(a)} ve ${FM.colorName(b)}" title="${FM.colorName(a)} / ${FM.colorName(b)}"><i style="background:linear-gradient(135deg,${a} 50%,${b} 50%)"></i></button>`).join(""),
    };
    for (const [id, html] of Object.entries(rows)) {
      const row = $(id), left = row.scrollLeft, held = row.contains(document.activeElement) ? [...row.children].indexOf(document.activeElement) : -1;
      row.innerHTML = html;
      row.scrollLeft = left;
      row.children[held]?.focus({ preventScroll: true });
    }
    $("logo-main").value = crest.main; $("logo-second").value = crest.second;
    $("logo-main").previousElementSibling.style.background = crest.main; $("logo-second").previousElementSibling.style.background = crest.second;
    $("logo-letters-row").hidden = crest.symbol !== "harf" && crest.template !== "kolej";
    $("logo-letters").placeholder = LO.initials(spec.name);
  }
  function showLogoMode(wish) {
    logoWish = wish;
    form.querySelectorAll("[data-logo-mode]").forEach((button) => button.setAttribute("aria-pressed", String((button.dataset.logoMode === "istek") === wish)));
    $("logo-make").hidden = wish; $("logo-view").hidden = wish; $("logo-wish-box").hidden = !wish;
    $("logo-add").textContent = wish ? "İsteği ekle" : "Formaya ekle";
    $("logo-issue").hidden = true;
  }
  function openLogo() {
    const colors = design.kind === "color" ? { main: design.main, second: design.accent } : { main: CREST_COLORS[0][0], second: CREST_COLORS[0][1] };
    crest = { template: "kalkan", symbol: design.sport, name: design.club, year: "", letters: "", ...colors, ...design.crest };
    if (SPORTS[crest.symbol]) crest.symbol = design.sport;
    for (const key of ["name", "year", "letters"]) $(`logo-${key}`).value = crest[key];
    $("logo-wish").value = design.logoWish;
    showLogoMode(Boolean(design.logoWish));
    $("logo").showModal();
    drawLogo();
    $("logo-title").focus();
    $("logo-scroll").scrollTop = 0;
    for (const id of ["logo-templates", "logo-symbols"]) {
      const row = $(id), on = row.querySelector('[aria-pressed="true"]');
      row.scrollLeft = on ? on.offsetLeft - row.offsetLeft - (row.clientWidth - on.offsetWidth) / 2 : 0;
    }
    history.pushState({ logo: true }, "");
  }
  function closeLogo() {
    $("logo").close();
    draw();
    $("panel").querySelector(".ft-make")?.focus({ preventScroll: true });
  }
  $("logo-back").addEventListener("click", () => history.back());
  $("logo").addEventListener("cancel", (event) => { event.preventDefault(); history.back(); });
  $("logo").addEventListener("click", (event) => {
    if (event.target === $("logo")) { history.back(); return; } // bilgisayarda pencerenin dışı
    const { crest: key, to, crestMain, crestSecond, logoMode } = event.target.closest("button")?.dataset || {};
    if (key) crest[key] = to;
    else if (crestMain) Object.assign(crest, { main: crestMain, second: crestSecond });
    else { if (logoMode) showLogoMode(logoMode === "istek"); return; }
    drawLogo();
  });
  $("logo").addEventListener("input", (event) => {
    const key = event.target.dataset.crestText;
    if (!key) return;
    if (key === "year") event.target.value = event.target.value.replace(/\D/g, "");
    crest[key] = event.target.type === "color" ? event.target.value : upper(event.target.value);
    $("logo-issue").hidden = true;
    cancelAnimationFrame(logoFrame);
    logoFrame = requestAnimationFrame(drawLogo);
  });
  $("logo").addEventListener("keydown", (event) => { if (event.key === "Enter" && event.target.matches("input")) event.target.blur(); });
  $("logo-add").addEventListener("click", () => {
    const wish = $("logo-wish").value.trim(), missing = logoWish ? !wish && !design.logoWish : !LO.clean(crest.name);
    if (missing) {
      $("logo-issue").textContent = logoWish ? "Nasıl bir logo istediğini kısaca yaz." : "Önce takım adını yaz.";
      $("logo-issue").hidden = false;
      $(logoWish ? "logo-wish" : "logo-name").focus();
      return;
    }
    const files = { ...design.files };
    if (logoWish) {
      // İstek yazılınca sitede oluşturulmuş logo kalkar; müşterinin yüklediği dosya örnek olarak kalır
      if (design.crest) delete files["logo-left"];
      change({ logoWish: wish, crest: null, files });
      if (wish) notify("Logo isteğin siparişine eklendi.");
    } else {
      const spec = { ...crest, name: LO.clean(crest.name) };
      files["logo-left"] = crestFile(spec);
      logoEdit = "";
      change({ crest: spec, logoWish: "", files, looks: { ...design.looks, "logo-left": {} } });
      if (photoOnly()) notify("Logon siparişe eklendi, modele biz yerleştiririz.");
    }
    history.back();
  });

  // ---------------------------------------------------------------------------
  // Sipariş ekranı
  // ---------------------------------------------------------------------------
  const counts = order.counts;
  const keeperName = () => (design.sport === "voleybol" ? "Libero" : "Kaleci");
  const currentOrder = () => ({ ...counts, sport: design.sport, keepers: design.sport === "futbol" ? counts.keepers : 0 });
  const shirtCount = () => counts.single + counts.kit + counts.full;
  const issue = () => FK.orderIssue(currentOrder()) || (currentOrder().keepers > shirtCount() ? "Kaleci sayısı forma sayısından fazla olamaz." : "");
  const quote = () => { const o = currentOrder(); return FK.quoteOrder({ ...o, keepers: Math.min(o.keepers, shirtCount()) }); };
  const hasKeeper = () => design.sport !== "basketbol";
  const filled = (p) => Boolean(p.name.trim() || p.number || p.size || p.keeper);
  // Boş satırlar sipariş mesajına girmez
  const players = () => (order.roster ? order.players.filter(filled).map((p) => ({ ...p, name: upper(p.name.trim().replace(/\s+/g, " ")), keeper: p.keeper && hasKeeper(), noShorts: p.noShorts && mixedShorts() })) : []);
  const mixedShorts = () => counts.single > 0 && counts.kit + counts.full > 0;
  const limit = (key) => (key === "socks" ? COMMERCE.maxSocks : COMMERCE.maxQty);
  const setCount = (key, value) => { counts[key] = Math.max(0, Math.min(limit(key), Math.floor(Number(value) || 0))); };

  const stepper = (key, label, price, main) => `<div class="ft-count${main ? " ft-count--main" : ""}"><span>${label}<small>${key === "keepers" ? "+" : ""}${formatTL(price)}</small></span><div class="ft-stepper"><button type="button" data-count="${key}" data-by="-1" aria-label="${label}: azalt">−</button><input type="number" inputmode="numeric" min="0" max="${limit(key)}" data-count-input="${key}" value="${counts[key]}" aria-label="${label} adedi"><button type="button" data-count="${key}" data-by="1" aria-label="${label}: artır">+</button></div></div>`;
  function drawCounts() {
    const main = PRODUCTS[design.product][0], football = design.sport === "futbol";
    const others = Object.keys(GROUPS).filter((key) => key !== main);
    $("counts").innerHTML = stepper(main, ...GROUPS[main], true)
      + (football ? stepper("keepers", "Bunların kaçı kaleci?", COMMERCE.goalkeeper) : "")
      + (football && counts.keepers ? `<div class="ft-row"><small>Kaleci rengi</small>${swatches(KEEPER_COLORS, "keeperColor", order.keeperColor)}</div>` : "")
      + (order.mixed ? others.map((key) => stepper(key, ...GROUPS[key])).join("") : '<button type="button" class="ft-link" data-mixed>+ Farklı ürün ekle</button>');
  }
  // keepCounts: adet alanına yazılırken alan yeniden kurulmaz
  function drawOrder(keepCounts = false) {
    if (!keepCounts) drawCounts();
    const problem = issue(), { total, parts } = quote(), o = currentOrder();
    // Karışık siparişte alt çubukta yalnızca toplam adetler yazar; fiyatlar yukarıdaki satırlarda
    const amounts = [[shirtCount(), "forma"], [o.shorts, "tek şort"], [o.socks, "ek çorap"], [o.keepers, "kaleci"]];
    $("issue").textContent = problem;
    $("issue").hidden = !problem;
    $("total").textContent = formatTL(total);
    $("total-detail").textContent = parts.length > 1 ? amounts.filter(([n]) => n).map(([n, name]) => `${n} ${name}`).join(", ") : parts[0] || "Adet gir";
    $("send").setAttribute("aria-disabled", String(Boolean(problem)));
    form.querySelectorAll("[data-roster]").forEach((button) => button.setAttribute("aria-pressed", String((button.dataset.roster === "now") === order.roster)));
    $("roster-box").hidden = !order.roster;
    $("roster-later").hidden = order.roster;
    if (order.roster) drawPlayers();

    const list = players(), rows = order.players.length, target = playerCount(), noSize = list.filter((p) => !p.size).length, twice = repeatedNumbers(list);
    const keepers = list.filter((p) => p.keeper).length;
    $("roster-status").replaceChildren(...[
      list.length && `${list.length > target ? `${list.length} oyuncu yazıldı, adet ${target}` : `${target} oyuncudan ${list.length} tanesi yazıldı`}${noSize ? `, ${noSize} beden eksik` : ""}. `,
      twice.length && `${twice.join(", ")} numara birden fazla oyuncuda. `,
      keepers > 0 && o.keepers !== keepers && design.sport === "futbol" && `${o.keepers} kaleci seçtin, listede ${keepers} kaleci işaretli. `,
      rows > target && Object.assign(document.createElement("button"), { type: "button", className: "ft-link", textContent: `Adedi ${rows} yap`, onclick: () => { setPlayerCount(rows); drawOrder(); } }),
    ].filter(Boolean));
  }

  // Oyuncu satırları: adet kadar satır açılır. Adet azalınca yalnızca boş satırlar kapanır, yazılanlar kalır.
  const newPlayer = () => ({ name: "", number: "", size: "", keeper: false, noShorts: false, unclear: false });
  const playerCount = () => shirtCount() || counts.shorts;
  function setPlayerCount(total) {
    const main = PRODUCTS[design.product][0], change = total - playerCount();
    const key = shirtCount() ? [main, "single", "kit", "full"].find((k) => counts[k] + change >= 0 && counts[k]) || main : counts.shorts ? "shorts" : main;
    setCount(key, counts[key] + change);
  }
  let playersDrawn = "";
  function drawPlayers(force = false) {
    const list = order.players, target = playerCount();
    while (list.length < target) list.push(newPlayer());
    for (let i = list.length - 1; i >= 0 && list.length > target; i--) if (!filled(list[i])) list.splice(i, 1);
    // Yazarken satırlar yeniden kurulmaz; yoksa klavye kapanır
    const shape = [list.length, design.sport, mixedShorts()].join();
    if (shape === playersDrawn && !force) return;
    playersDrawn = shape;
    const keeper = hasKeeper() && keeperName();
    const sizes = (from, to) => SIZES.slice(from, to).map((size) => `<option>${size}</option>`).join("");
    const options = `<option value="">Seç</option><optgroup label="Yetişkin">${sizes(5)}</optgroup><optgroup label="Çocuk">${sizes(0, 5)}</optgroup>`;
    $("players").classList.toggle("ft-players--no-keeper", !keeper);
    $("players").innerHTML = list.length ? `<div class="ft-players__head" aria-hidden="true"><span>İsim</span><span>No</span><span>Beden</span>${keeper ? `<span>${keeper}</span>` : ""}</div>${list.map((_, i) => {
      const who = `${i + 1}. oyuncu`;
      return `<div class="ft-player" data-row="${i}" role="group" aria-label="${who}"><input type="text" data-player="name" maxlength="40" placeholder="${who}" aria-label="${who}: isim" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="next"><input type="text" inputmode="numeric" data-player="number" maxlength="3" placeholder="–" aria-label="${who}: numara" autocomplete="off" enterkeyhint="next"><select data-player="size" aria-label="${who}: beden">${options}</select>${keeper ? `<label class="ft-keeper"><input type="checkbox" data-player="keeper" aria-label="${who}: ${keeper.toLocaleLowerCase("tr-TR")}"><i></i></label>` : ""}<button type="button" class="ft-player__remove" data-remove-player="${i}" aria-label="${who}: satırı sil">×</button>${mixedShorts() ? `<button type="button" class="ft-chip" data-toggle data-no-shorts="${i}" aria-label="${who}: yalnızca üst forma">Şortsuz</button>` : ""}</div>`;
    }).join("")}` : '<p class="ft-hint">Önce yukarıdan adet gir.</p>';
    list.forEach((player, i) => {
      const row = $("players").querySelector(`[data-row="${i}"]`);
      for (const input of row.querySelectorAll("[data-player]")) {
        if (input.type === "checkbox") input.checked = player.keeper;
        else input.value = player[input.dataset.player];
      }
      markPlayer(row, player);
    });
  }
  function markPlayer(row, player) {
    row.querySelector("select").classList.toggle("is-missing", filled(player) && (!player.size || player.unclear));
    row.querySelector("[data-no-shorts]")?.setAttribute("aria-pressed", String(player.noShorts));
  }
  // Listede işaretlenen kaleci sayısı fiyata da yansır
  const countKeepers = () => { if (design.sport === "futbol") counts.keepers = players().filter((p) => p.keeper).length; };
  $("players").addEventListener("input", (event) => {
    const input = event.target, key = input.dataset.player, row = input.closest("[data-row]");
    if (!key) return;
    const i = Number(row.dataset.row), value = key === "keeper" ? input.checked : key === "number" ? input.value.replace(/\D/g, "") : input.value;
    if (key === "number" && input.value !== value) input.value = value;
    order.players[i] = { ...order.players[i], [key]: value, ...(key === "size" && { unclear: false }) };
    markPlayer(row, order.players[i]);
    if (key === "keeper") countKeepers();
    drawOrder(key !== "keeper");
  });
  $("players").addEventListener("keydown", (event) => {
    if (event.key !== "Enter" || !event.target.matches("input[type=text]")) return;
    event.preventDefault();
    const inputs = [...$("players").querySelectorAll("input[type=text]")], next = inputs[inputs.indexOf(event.target) + 1];
    if (next) next.focus(); else event.target.blur();
  });
  // Hazır liste (WhatsApp, Excel) bir satıra yapıştırılınca o satırdan başlayarak dağıtılır
  $("players").addEventListener("paste", (event) => {
    const text = event.clipboardData?.getData("text") || "", row = event.target.closest("[data-row]");
    if (!row || !/\n/.test(text.trim())) return;
    event.preventDefault();
    parsePlayers(text, COMMERCE.maxQty - Number(row.dataset.row)).forEach((player, i) => { order.players[Number(row.dataset.row) + i] = player; });
    countKeepers();
    drawPlayers(true);
    drawOrder();
  });
  $("players").addEventListener("click", (event) => {
    const { removePlayer, noShorts } = event.target.closest("button")?.dataset || {};
    if (noShorts !== undefined) {
      const i = Number(noShorts), player = { ...order.players[i], noShorts: !order.players[i].noShorts };
      order.players[i] = player;
      markPlayer(event.target.closest("[data-row]"), player);
    } else if (removePlayer !== undefined) {
      const hadKeeper = order.players[removePlayer].keeper, before = { ...counts }, fine = !issue();
      order.players.splice(Number(removePlayer), 1);
      if (order.players.length < playerCount()) setPlayerCount(order.players.length);
      if (hadKeeper) countKeepers();
      // En az adedin altına inilecekse adet korunur, silinen satırın yerine boş satır gelir
      if (fine && issue()) Object.assign(counts, before, hadKeeper && { keepers: counts.keepers });
      drawPlayers(true);
      drawOrder();
    }
  });
  $("add-player").addEventListener("click", () => {
    if (order.players.length >= COMMERCE.maxQty) return;
    order.players.push(newPlayer());
    setPlayerCount(order.players.length);
    drawOrder();
    $("players").querySelector(".ft-player:last-child input")?.focus();
  });

  const modelName = () => {
    if (design.kind === "upload") return "Kendi desenim";
    if (design.kind === "gallery") return `Hazır desen ${design.pattern}`;
    if (design.kind === "catalog") return `Katalog modeli ${design.ref}`;
    return `${FM.MODELS.find((m) => m.code === design.model).name} (${design.model})`;
  };
  const hasShorts = () => counts.kit + counts.full + counts.shorts > 0;
  const summary = () => [
    SPORTS[design.sport],
    design.kind === "color" && `${FM.colorName(design.main)} / ${FM.colorName(design.accent)}`,
    design.sport === "futbol" && (designed() ? COLLAR_OF[design.ref] : design.collar), design.club && `Takım adı: ${design.club}`, design.sponsor && !design.files.sponsor && `Reklam: ${design.sponsor}`,
    ...LOGOS.filter(([name]) => design.files[name]).map(([, label]) => label), design.flag && "Türk bayrağı", design.logoWish && "Logo tasarımı isteği",
  ].filter(Boolean).join(", ");
  function drawSummaryImage() {
    const target = $("summary-image"), g = target.getContext("2d"), size = target.width;
    const back = g.createLinearGradient(0, 0, 0, size);
    back.addColorStop(0, "#f3f4f6"); back.addColorStop(1, "#c9cdd4");
    g.fillStyle = back; g.fillRect(0, 0, size, size);
    g.drawImage(canvas, 0, 0, size, size);
  }

  // Sipariş ekranı açıkken geri tuşu tasarıma döner
  function openOrder() {
    const main = PRODUCTS[design.product][0];
    if (!order.mixed) for (const key of Object.keys(GROUPS)) if (key !== main) counts[key] = 0;
    if (!counts[main] && !(order.mixed && shirtCount())) counts[main] = main === "single" && design.sport !== "voleybol" ? COMMERCE.minSingle : COMMERCE.minSet;
    form.dataset.final = "";
    form.dispatchEvent(new Event("design-detail"));
    $("summary-model").textContent = modelName();
    $("summary-detail").textContent = summary();
    showResult(false);
    drawOrder();
    drawSummaryImage();
    $("order").showModal();
    $("order-title").focus();
    $("order-scroll").scrollTop = 0;
    history.pushState({ order: true }, "");
  }
  function closeOrder() {
    $("order").close();
    delete form.dataset.final;
    form.dispatchEvent(new Event("design-detail"));
    draw();
    $("open-order").focus({ preventScroll: true });
  }
  const back = () => history.back();
  window.addEventListener("popstate", () => { if ($("order").open) closeOrder(); else if ($("logo").open) closeLogo(); });
  $("open-order").addEventListener("click", openOrder);
  $("back").addEventListener("click", back);
  $("edit").addEventListener("click", back);
  $("order").addEventListener("cancel", (event) => { event.preventDefault(); if (!sending) back(); });
  $("order").addEventListener("click", (event) => {
    if (event.target === $("order") && !sending) { back(); return; } // bilgisayarda pencerenin dışı
    const { count, by, roster } = event.target.closest("button")?.dataset || {};
    if (count) { setCount(count, counts[count] + Number(by)); drawOrder(); $("counts").querySelector(`[data-count="${count}"][data-by="${by}"]`)?.focus({ preventScroll: true }); }
    else if (roster) { order.roster = roster === "now"; drawOrder(); }
    else if (event.target.closest("[data-mixed]")) { order.mixed = true; drawOrder(); }
  });
  $("counts").addEventListener("input", (event) => { const key = event.target.dataset.countInput; if (key) { setCount(key, event.target.value); drawOrder(true); } });
  $("counts").addEventListener("change", () => drawOrder());

  $("summary-image").addEventListener("contextmenu", (event) => event.preventDefault());

  // ---------------------------------------------------------------------------
  // WhatsApp mesajı ve gönderim
  // ---------------------------------------------------------------------------
  function buildMessage(saved) {
    const d = design, q = quote(), list = players(), yes = (on) => (on ? "Var" : "Yok");
    const logoNote = (name) => {
      if (name === "logo-left" && d.crest) return `, sitede oluşturuldu: ${LO.TEMPLATES[d.crest.template][0]}, ${FM.colorName(d.crest.main)} / ${FM.colorName(d.crest.second)}`;
      const info = form.formaLogo?.(name), look = logoLook(name);
      if (!info) return "";
      if (info.kind === "busy") return ", zemini temizlenecek";
      if (info.kind === "flat" && look.bg === false) return ", zeminiyle kalacak";
      return `${info.kind === "flat" ? ", zeminsiz basılacak" : ""}${info.kind === "flat" && look.holes && !info.mono ? ", içi de boş" : ""}${info.mono && look.color ? `, logo rengi: ${colorName(TEXT_COLORS, look.color)}` : ""}`;
    };
    const logoLine = ([name, label]) => {
      const file = d.files[name];
      if (name === "logo-left" && d.flag) return `${label}: Türk bayrağı${file ? ` (yüklenen logo sağ göğse geçer, dosya: ${file.name}${logoNote(name)})` : ""}`;
      if (file) return `${label}: Var (dosya: ${file.name}${logoNote(name)})${name === "logo-right" ? ", NORA logosu iki logonun ortasında" : ""}`;
      return name === "sponsor" && d.sponsor ? `${label}: Yazı – ${d.sponsor}` : `${label}: Yok`;
    };
    const lines = [
      "Merhaba, sipariş vermek istiyorum.",
      ...(saved ? [`Sipariş kodu: ${saved.code}`] : []),
      ...(saved?.url ? [`Logo ve tasarım dosyaları: ${saved.url}`] : []),
      "",
      `Model: ${modelName()}`,
      `Branş: ${SPORTS[d.sport]}`,
      ...(d.kind === "catalog" ? [`Model sayfası: ${FK.SITE_URL}${modelPath(d.ref)}`] : []),
      ...(d.kind === "color" ? [`Ana renk: ${FM.colorName(d.main)}`, `Desen rengi: ${FM.colorName(d.accent)}`] : []),
      ...(d.kind === "upload" ? [`Tasarım görselleri: ${fileList("design").map((file) => file.name).join(", ") || "Buradan göndereceğim"}`] : []),
      `Yaka: ${designed() ? COLLAR_OF[d.ref] : d.sport === "futbol" ? d.collar : "V yaka"}`,
      "Kumaş: Poly Mesh",
      "",
      "ÜRÜNLER",
      ...q.parts.map((part) => `- ${part}`),
      `TOPLAM TUTAR: ${formatTL(q.total)}`,
      "",
      "FORMA ÖNÜ",
      ...LOGOS.map(logoLine),
      "",
      ...(d.logoWish ? ["LOGO TASARIMI İSTEĞİ", d.logoWish, ""] : []),
      "FORMA ARKASI",
      `Takım adı: ${d.club || "Yok"}`,
      `Numara: ${yes(d.numbers)}`,
      `İsim: ${yes(d.names)}`,
      `Yazı ve numara rengi: ${colorName(TEXT_COLORS, d.text)}`,
    ];
    if (hasShorts()) {
      lines.push("", "ŞORT", `Şort rengi: ${designed() ? "Modeldeki gibi" : colorName(SHORTS_COLORS, d.shorts)}`);
      if (d.sport !== "voleybol") lines.push(`Sağ paça logo: ${yes(d.shortsLogo)}`, `Sol paça numara: ${yes(d.shortsNumber)}`);
    }
    if (q.full + q.socks) lines.push("", `Çorap rengi: ${colorName(SOCK_COLORS, d.socks)}`);
    if (q.keepers) lines.push("", `Kaleci forması: ${q.keepers} adet, uzun kol, ${colorName(KEEPER_COLORS, order.keeperColor)}`);
    const note = $("note").value.trim();
    if (note) lines.push("", "SİPARİŞ NOTU", note);
    if (list.length) {
      lines.push("", "LİSTE (NUMARA - İSİM - BEDEN)", ...list.map((p, i) => {
        const extras = [p.keeper && keeperName(), p.noShorts && "Şortsuz", p.unclear && "beden kontrol edilecek"].filter(Boolean).join(", ");
        return `${i + 1}. ${p.number || "-"} - ${p.name || "-"} - ${p.size || "beden yok"}${extras ? ` (${extras})` : ""}`;
      }));
      if (list.length !== playerCount()) lines.push(`Not: ${playerCount()} ${q.shirts ? "forma" : "şort"} için ${list.length} oyuncu yazıldı${list.length < playerCount() ? ", kalanını buradan göndereceğim" : ""}.`);
    } else lines.push("", "İsim, numara ve beden listesini buradan göndereceğim.");
    return lines.join("\n");
  }

  // Dosyaları tek istekte sipariş koduyla kaydeder (functions/api/siparis.js). Gövde: 4 bayt liste
  // uzunluğu + JSON dosya listesi + dosyalar arka arkaya. Başarısızsa null döner.
  // Canlı sitede bağlantı her zaman formakutusu.com adresiyle yazılır. Önizleme adreslerinde kayıt ayrı bir
  // depoda durduğu için o adres kullanılır; adında "claude" geçen adres müşteriye hiçbir zaman gönderilmez.
  const linkBase = /^((www\.)?formakutusu\.com|formakutusu-site\.pages\.dev)$/.test(location.hostname) ? FK.SITE_URL
    : /claude/i.test(location.hostname) ? "" : location.origin;
  const MAX_ORDER_UPLOAD = 40 * 1024 * 1024;
  async function saveOrderFiles(files) {
    const total = (list) => list.reduce((sum, { file }) => sum + file.size, 0);
    // Sınır aşılırsa önce temizlenmiş kopyalardan vazgeçilir; müşterinin dosyaları her zaman önceliklidir
    if (total(files) > MAX_ORDER_UPLOAD) files = files.filter(({ group }) => group !== "temiz");
    if (total(files) > MAX_ORDER_UPLOAD) return null;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 60000);
    try {
      const list = new TextEncoder().encode(JSON.stringify(files.map(({ label, file, group }) => ({ label, name: file.name, size: file.size, group }))));
      const head = new DataView(new ArrayBuffer(4));
      head.setUint32(0, list.length);
      const response = await fetch("/api/siparis", {
        method: "POST",
        headers: { "Content-Type": "application/octet-stream" },
        body: new Blob([head, list, ...files.map(({ file }) => file)]),
        signal: controller.signal,
      });
      if (!response.ok) return null;
      const { code } = await response.json();
      return code ? { code, path: `/siparis/${code}`, url: linkBase && `${linkBase}/siparis/${code}` } : null;
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }
  // Siparişle birlikte gidecek dosyalar. Orijinaller hiç değişmez; temizlenemeyen logo siparişi durdurmaz.
  // group: "acik" = müşterinin de gördüğü küçük forma görseli, "temiz" = zemini temizlenmiş logolar,
  // "gorsel" = tam boyutlu forma görseli, boş = yüklenen dosya. "acik" dışındakiler şifreyle açılır.
  async function crestPng(file) {
    const url = URL.createObjectURL(file), img = new Image();
    try {
      img.src = url;
      await img.decode();
      const k = 2000 / Math.max(img.naturalWidth, img.naturalHeight), c = Object.assign(document.createElement("canvas"), { width: Math.round(img.naturalWidth * k), height: Math.round(img.naturalHeight * k) });
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      const blob = await new Promise((resolve) => c.toBlob(resolve, "image/png"));
      return blob && new File([blob], file.name.replace(/\.svg$/, ".png"), { type: "image/png" });
    } finally { URL.revokeObjectURL(url); }
  }
  async function orderFiles() {
    const make = (work) => Promise.resolve(work).catch(() => null);
    const [preview, full] = [await make(form.formaPreview?.()), await make(form.formaPreview?.({ full: true }))];
    const cleaned = [];
    for (const [name, label] of LOGOS) {
      const file = await make(form.formaCleanLogo?.(name));
      const color = colorName(TEXT_COLORS, logoLook(name).color);
      // Sitede oluşturulan logonun vektörü yanında, hemen kullanılabilecek PNG'si de gider
      const png = name === "logo-left" && design.crest ? await make(crestPng(design.files[name])) : null;
      if (png) cleaned.push({ label: `${label} (PNG)`, file: png, group: "temiz" });
      if (file) cleaned.push({ label: color ? `${label} (${color})` : label, file, group: "temiz" });
    }
    return [
      preview && { label: "Forma önizlemesi", file: preview, group: "acik" },
      ...LOGOS.filter(([name]) => design.files[name]).map(([name, label]) => ({ label, file: design.files[name] })),
      ...(design.kind === "upload" ? fileList("design").map((file, i) => ({ label: `Tasarım görseli ${i + 1}`, file })) : []),
      ...cleaned,
      full && { label: "Forma görseli", file: full, group: "gorsel" },
    ].filter(Boolean);
  }

  let sending = false;
  $("send").addEventListener("click", async () => {
    if (sending) return;
    if (issue()) { $("issue").scrollIntoView({ behavior: "smooth", block: "center" }); return; }
    sending = true;
    const label = $("send").textContent;
    $("send").disabled = true;
    $("send").textContent = "Kaydediliyor…";
    try {
      // Dosyalar önce sipariş koduyla kaydedilir, bağlantısı mesaja yazılır. Kayıt yapılamazsa
      // sipariş yine WhatsApp'a gider; müşteri dosyaları tek dokunuşla paylaşır ya da indirir.
      const files = await orderFiles();
      const saved = files.length ? await saveOrderFiles(files) : null;
      const message = buildMessage(saved);
      navigator.clipboard?.writeText(message).catch(() => {});
      const messageOpened = drawResult(files, saved, message);
      showResult(true);
      if (FK.openWhatsApp(message, { stay: true })) messageOpened();
    } finally {
      sending = false;
      $("send").disabled = false;
      $("send").textContent = label;
    }
  });

  function showResult(on) {
    $("order-form").hidden = on;
    $("order-bar").hidden = on;
    $("result").hidden = !on;
    $("order-title").textContent = on ? "Son adım" : "Siparişin";
    if (on) { $("order-scroll").scrollTop = 0; $("order-title").focus(); }
  }
  $("result-back").addEventListener("click", () => showResult(false));

  // wa.me bağlantısı dosya taşıyamaz: forma görseli telefonun paylaşma menüsünden ayrıca gönderilir.
  // Mesaj açılınca öne ikinci adım çıkar; WhatsApp'tan dönen müşteri görselin sırada olduğunu görür.
  function drawResult(files, saved, message) {
    const node = (tag, props, ...children) => { const item = Object.assign(document.createElement(tag), props); item.append(...children); return item; };
    const preview = files.find(({ label }) => label === "Forma önizlemesi")?.file;
    const photo = preview && new File([preview], `${saved?.code || "forma-kutusu"}-forma.jpg`, { type: preview.type });
    // Mesajda dosya bağlantısı varsa logolar oradan açılır; yoksa hepsi görselle birlikte gönderilir
    const others = saved?.url ? [] : files.filter(({ group }) => !group).map(({ file }) => file);
    const all = [photo, ...others].filter(Boolean);
    const what = others.length ? "görselini ve dosyalarını" : "görselini";

    const first = node("a", { className: "ft-button", href: FK.whatsappUrl(message), target: "_blank", rel: "noopener noreferrer", textContent: "1. WhatsApp mesajını gönder" });
    const title = node("strong", { textContent: `2. Forma ${what} gönder` });
    const hint = node("p", { textContent: "Mesajı gönderdikten sonra bu sayfaya dön." });
    const content = [];
    if (saved) content.push(node("p", { className: "ft-code" }, "Sipariş kodun ", node("strong", { textContent: saved.code })));
    content.push(first);

    let messageOpened = () => {};
    if (all.length) {
      const canShare = navigator.canShare?.({ files: all });
      const send = canShare
        ? node("button", { type: "button", className: "ft-button ft-button--quiet", textContent: "WhatsApp'a gönder" })
        : node("a", { className: "ft-button ft-button--quiet", href: URL.createObjectURL(all[0]), download: all[0].name, textContent: "Forma görselini indir" });
      const how = canShare ? "Açılan menüden WhatsApp'ı, sonra mesajı yazdığın sohbeti seç." : "Görseli indir, WhatsApp'ta aynı sohbete ekle.";
      const step = node("section", { className: "ft-step" },
        ...(photo ? [node("img", { src: URL.createObjectURL(photo), alt: "Gönderilecek forma görseli" })] : []),
        node("div", {}, title, hint), send);
      messageOpened = () => {
        if (step.classList.contains("is-now")) return;
        step.classList.add("is-now");
        first.textContent = "1. Mesajı yeniden aç";
        first.classList.add("ft-button--quiet");
        send.classList.remove("ft-button--quiet");
        hint.textContent = `Sıra görselde. ${how}`;
      };
      if (canShare) send.addEventListener("click", () => navigator.share({ files: all }).then(() => {
        title.textContent = "Görsel paylaşıldı";
        hint.textContent = "WhatsApp'ta gitmediyse yeniden gönderebilirsin.";
        send.textContent = "Yeniden gönder";
        send.classList.add("ft-button--quiet");
      }, () => {}));
      first.addEventListener("click", () => messageOpened());
      content.push(step);
      if (!canShare) content.push(...files.filter(({ file }) => others.includes(file)).map(({ label, file }) => node("p", {}, node("a", { className: "ft-link", href: URL.createObjectURL(file), download: file.name, textContent: `${label}: indir` }))));
    }
    if (saved) content.push(node("a", { className: "ft-link", href: saved.path, target: "_blank", rel: "noopener noreferrer", textContent: "Sipariş sayfanı aç" }));
    $("result-content").replaceChildren(...content);
    return () => messageOpened();
  }

  // ---------------------------------------------------------------------------
  // Açılış: kayıtlı taslak, sonra bağlantıyla gelen seçimler
  // ?model=KOD katalog modelini (model sayfalarındaki düğme) ya da hazır deseni seçer. ?desen=kendi yükleme bölümünü açar. ?from=price hesaplayıcıdaki adetleri getirir.
  // ---------------------------------------------------------------------------
  loadDraft();
  const params = new URLSearchParams(location.search);
  const code = upper(params.get("model") || "").replace(/İ/g, "I").replace(/[^A-Z0-9-]/g, "").slice(0, 16);
  const price = FK.parsePriceSelection(params);
  const goSport = (sport) => { if (SPORTS[sport]) Object.assign(design, sportDefaults(sport)); };
  if (catalog.includes(code)) { goSport(patternSport(code)); Object.assign(design, { kind: "catalog", ref: code }); }
  else if (/^[A-Z]+-/.test(code) && knownPattern(code)) { goSport(patternSport(code)); Object.assign(design, { kind: "gallery", pattern: code, ref: "" }); } else if (params.get("desen") === "kendi") Object.assign(design, { kind: "upload", text: design.text === "#ffffff" ? "#111111" : design.text });
  else if (price) {
    const { sport, ...amounts } = price, { single, kit, full } = price;
    goSport(sport);
    design.product = single && !kit && !full ? "ust" : full && full >= kit ? "komple" : "takim";
    Object.assign(counts, amounts);
    order.mixed = Object.keys(GROUPS).filter((key) => counts[key]).length > 1;
    notify("Hesaplayıcıdaki adetlerin aktarıldı. Tasarımını yap, siparişte hazır duruyor.");
  }
  stage.dataset.view = "takim";
  apply();

  // Araç ekrandayken alttaki yüzen WhatsApp düğmesi "Sipariş ver"in üstüne binmesin
  new IntersectionObserver(([entry]) => document.body.classList.toggle("design-in-view", entry.isIntersecting), { rootMargin: "0px 0px -80px 0px" }).observe(form);
})();
