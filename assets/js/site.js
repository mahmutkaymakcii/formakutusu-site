(() => {
  "use strict";

  const WHATSAPP_NUMBER = "905432321853";
  // Sayısal fiyatlar: forma tasarla aracı, hızlı hesaplayıcı ve statik fiyat sayfası.
  // Minimumlar (24.12.2026): futbol ve basketbolda setler 5, tek üst / tek şort 7; voleybolda her ürün 5.
  const COMMERCE = Object.freeze({ shirt: 300, shorts: 150, socks: 50, goalkeeper: 50, minSet: 5, minSingle: 7, minVolleyball: 5, maxQty: 60, maxSocks: 120 });
  const SPORTS = ["futbol", "basketbol", "voleybol"];
  const formatTL = value => `${value.toLocaleString("tr-TR")}₺`;

  // Bir siparişteki ürün grupları, sitede her yerde kullanılan sırayla:
  // tek üst (single) → forma + şort (kit) → forma + şort + çorap (full) → tek şort (shorts) → çorap (socks).
  function quoteOrder({ sport, single = 0, kit = 0, full = 0, shorts = 0, socks = 0, keepers = 0 }) {
    if (sport !== "futbol") keepers = 0;
    const shirts = single + kit + full;
    if (![single, kit, full, shorts, socks, keepers].every((n) => Number.isSafeInteger(n) && n >= 0)) throw new RangeError("Geçersiz adet.");
    if (keepers > shirts) throw new RangeError("Kaleci adedi forma adedinden fazla olamaz.");
    const kitPrice = COMMERCE.shirt + COMMERCE.shorts;
    const fullPrice = kitPrice + COMMERCE.socks;
    const groups = [
      [single, "tek üst forma", COMMERCE.shirt],
      [kit, "forma + şort", kitPrice],
      [full, "forma + şort + çorap", fullPrice],
      [shorts, "tek şort", COMMERCE.shorts],
      [socks, "çorap", COMMERCE.socks],
      [keepers, "kaleci uzun kol farkı", COMMERCE.goalkeeper],
    ].filter(([count]) => count);
    return {
      single, kit, full, shorts, socks, keepers, shirts,
      qty: shirts + shorts,
      total: groups.reduce((sum, [count, , price]) => sum + count * price, 0),
      parts: groups.map(([count, name, price]) => `${count} × ${name} (${formatTL(price)})`),
    };
  }

  // Karışık siparişte en az adet: 5 set varsa tamam; yoksa forma ve şortların toplamı 7'ye ulaşmalı.
  function minimumFor({ sport, kit = 0, full = 0 }) {
    if (sport === "voleybol") return COMMERCE.minVolleyball;
    return kit + full >= COMMERCE.minSet ? COMMERCE.minSet : COMMERCE.minSingle;
  }

  // Sipariş kuralına uymayan durumun müşteriye gösterilecek açıklaması; sorun yoksa boş metin.
  function orderIssue(order) {
    const { sport, single = 0, kit = 0, full = 0, shorts = 0, socks = 0 } = order;
    const shirts = single + kit + full, pieces = shirts + shorts, sets = kit + full;
    if (!pieces) return socks ? "Tek başına çorap siparişi alınmıyor; çorabı forma veya set siparişine ekleyebilirsin." : "En az bir ürün için adet gir.";
    if (pieces > COMMERCE.maxQty) return `${COMMERCE.maxQty} adetten fazlası için WhatsApp'tan yaz.`;
    if (socks + full > COMMERCE.maxSocks) return `${COMMERCE.maxSocks} çiftten fazla çorap için WhatsApp'tan yaz.`;
    const min = minimumFor(order);
    if (pieces < min) {
      const missing = min - pieces;
      if (sport === "voleybol") return `Voleybolda en az ${min} adet gerekir; ${missing} adet daha ekle.`;
      if (sets === pieces) return `Setlerde en az ${COMMERCE.minSet} adet gerekir; ${COMMERCE.minSet - pieces} set daha ekle.`;
      if (sets) return `Karışık siparişte en az ${COMMERCE.minSet} set ya da toplam ${min} adet gerekir; ${missing} adet daha ekle.`;
      const set = !shorts && single >= COMMERCE.minSet ? ` Forma + şort setini seçersen ${single} adetle de başlayabilirsin.` : "";
      return `${!shorts ? "Tek üst formada" : !shirts ? "Tek şortta" : "Tek üst ve tek şortta"} en az ${min} adet gerekir; ${missing} adet daha ekle.${set}`;
    }
    if (socks && !shirts) return "Çorap yalnızca forma veya set siparişine eklenir; tek şort siparişine çorap eklenemez.";
    return "";
  }

  // Yalnızca kişisel olmayan, sınırlandırılmış fiyat tercihleri URL ile aktarılır.
  const PRICE_KEYS = { single: "ust", kit: "takim", full: "komple", shorts: "sort", socks: "corap", keepers: "kaleci" };
  // Müşteriye giden her bağlantı bu adresle yazılır; sayfanın açıldığı adres (ör. önizleme) kullanılmaz
  const SITE_URL = "https://formakutusu.com";

  function parsePriceSelection(params) {
    if (params.get("from") !== "price") return null;
    const order = { sport: params.get("sport") };
    if (!SPORTS.includes(order.sport)) return null;
    for (const [key, name] of Object.entries(PRICE_KEYS)) {
      const text = params.get(name) ?? "0";
      if (!/^\d{1,3}$/.test(text)) return null;
      order[key] = Number(text);
    }
    const shirts = order.single + order.kit + order.full;
    // Tasarım aracı forma üzerinden çalışır: formasız (yalnızca şort) sipariş aktarılmaz
    if (!shirts || order.keepers > shirts || (order.sport !== "futbol" && order.keepers) || orderIssue(order)) return null;
    return order;
  }
  function createPriceDesignUrl(order) {
    const params = new URLSearchParams({ from: "price", sport: order.sport });
    for (const [key, name] of Object.entries(PRICE_KEYS)) if (order[key]) params.set(name, String(order[key]));
    return parsePriceSelection(params) ? "/forma-tasarla/?" + params.toString() : null;
  }

  function initPriceCalculator() {
    const form = document.querySelector("[data-price-calculator]");
    if (!form) return;
    const result = form.querySelector("[data-price-result]");
    const details = form.querySelector("[data-price-details]");
    const rule = form.querySelector("[data-price-rule]");
    const keeperField = form.querySelector("[data-price-keeper]");
    const link = form.querySelector("[data-price-whatsapp]");
    const design = form.querySelector("[data-price-design]");
    const fields = Object.keys(PRICE_KEYS);
    const count = (name) => {
      const text = form.elements[name].value.trim();
      return text === "" && !form.elements[name].validity.badInput ? 0 : Number(text || NaN);
    };
    const update = () => {
      const sport = form.elements.sport.value;
      keeperField.hidden = sport !== "futbol";
      form.elements.keepers.disabled = sport !== "futbol";
      rule.textContent = sport === "voleybol"
        ? `Voleybolda en az ${COMMERCE.minVolleyball} adet.`
        : `Setlerde en az ${COMMERCE.minSet}, tek üst veya tek şortta en az ${COMMERCE.minSingle} adet.`;
      link.hidden = design.hidden = true;
      link.removeAttribute("href");
      design.removeAttribute("href");
      const order = { sport };
      fields.forEach((name) => { order[name] = name === "keepers" && sport !== "futbol" ? 0 : count(name); });
      const fail = (message) => {
        result.textContent = "—";
        details.textContent = message;
      };
      if (!fields.every((name) => Number.isSafeInteger(order[name]) && order[name] >= 0)) return fail("Adetleri sıfır veya daha büyük tam sayı olarak gir.");
      const issue = orderIssue(order);
      if (issue) return fail(issue);
      if (order.keepers > order.single + order.kit + order.full) return fail("Kaleci adedi forma adedinden fazla olamaz.");
      const quote = quoteOrder(order);
      result.textContent = formatTL(quote.total);
      details.textContent = quote.parts.join(" + ");
      const sportName = form.elements.sport.selectedOptions[0].textContent;
      const message = `Merhaba, ${sportName} takımı için teklif almak istiyorum.\n${quote.parts.join("\n")}\nTahmini toplam: ${formatTL(quote.total)}\nKargo ve kesin tutarı teyit edebilir miyiz?`;
      link.href = whatsappUrl(message);
      link.hidden = false;
      const url = createPriceDesignUrl(order);
      if (url) { design.href = url; design.hidden = false; }
    };
    form.addEventListener("click", (event) => {
      const button = event.target.closest("[data-step-by]");
      if (!button) return;
      const input = button.parentElement.querySelector("input");
      const next = (Number(input.value) || 0) + Number(button.dataset.stepBy);
      input.value = Math.min(Math.max(next, 0), Number(input.max));
      update();
    });
    form.addEventListener("input", update);
    form.addEventListener("change", update);
    form.addEventListener("submit", event => event.preventDefault());
    update();
  }

  const FAVORITES_KEY = "forma-kutusu-favorites-v1";
  const CONSENT_KEY = "forma-kutusu-consent-v1";
  const MOBILE_NAV_QUERY = "(max-width: 1179px)";

  const safeStorage = {
    get(key, fallback) {
      try {
        const value = localStorage.getItem(key);
        return value ? JSON.parse(value) : fallback;
      } catch {
        return fallback;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch {
        // Depolama kapalı olsa da temel site işlevleri çalışmaya devam eder.
      }
    },
  };

  // Dönüşüm ölçümü: GTM/GA4'te "whatsapp_click" ve "phone_click" olayları olarak görünür.
  function trackContact(event, source) {
    try {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event, contact_source: source, page_path: location.pathname });
    } catch {
      // Ölçüm hatası sipariş akışını engellemez.
    }
  }

  function initContactTracking() {
    document.addEventListener(
      "click",
      (event) => {
        const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
        if (!link) return;
        const href = link.getAttribute("href") || "";
        if (href.includes("wa.me/")) trackContact("whatsapp_click", "link");
        else if (href.startsWith("tel:")) trackContact("phone_click", "link");
      },
      { capture: true },
    );
  }

  const whatsappUrl = (message) => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

  // stay: tarayıcı yeni sekmeyi engellerse sayfadan ayrılmaz (sipariş sonucundaki adımlar kaybolmasın).
  function openWhatsApp(message, { stay = false } = {}) {
    trackContact("whatsapp_click", "form");
    const url = whatsappUrl(message);
    // "noopener" ile window.open her zaman null döner ve sayfa da yönlenirdi; opener elle kesilir
    const popup = window.open(url, "_blank");
    if (popup) popup.opener = null;
    else if (!stay) window.location.assign(url);
    return Boolean(popup);
  }

  function initNavigation() {
    const toggle = document.querySelector("[data-nav-toggle]");
    const nav = document.querySelector("[data-site-nav]");
    if (!toggle || !nav) return;

    const label = toggle.querySelector(".sr-only");

    const close = ({ restoreFocus = false } = {}) => {
      toggle.setAttribute("aria-expanded", "false");
      if (label) label.textContent = "Menüyü aç";
      nav.classList.remove("is-open");
      document.body.classList.remove("nav-open");
      if (restoreFocus) toggle.focus();
    };

    const open = () => {
      toggle.setAttribute("aria-expanded", "true");
      if (label) label.textContent = "Menüyü kapat";
      nav.classList.add("is-open");
      document.body.classList.add("nav-open");
      nav.querySelector("a")?.focus();
    };

    toggle.addEventListener("click", () => {
      if (toggle.getAttribute("aria-expanded") === "true") {
        close({ restoreFocus: true });
      } else {
        open();
      }
    });

    nav.addEventListener("click", (event) => {
      if (event.target.closest("a")) close();
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && nav.classList.contains("is-open")) {
        close({ restoreFocus: true });
      }
    });

    const desktopQuery = window.matchMedia(`not ${MOBILE_NAV_QUERY}`);
    const handleBreakpoint = (event) => {
      if (event.matches && nav.classList.contains("is-open")) close();
    };

    if (typeof desktopQuery.addEventListener === "function") {
      desktopQuery.addEventListener("change", handleBreakpoint);
    } else {
      desktopQuery.addListener(handleBreakpoint);
    }
  }

  function initNavGroups() {
    document.querySelectorAll("[data-nav-group]").forEach((group) => {
      const toggle = group.querySelector(".site-nav__toggle");
      const label = group.querySelector("a")?.textContent || "";
      if (!toggle) return;

      const setOpen = (open) => {
        group.classList.toggle("is-open", open);
        toggle.setAttribute("aria-expanded", String(open));
        toggle.setAttribute("aria-label", `${label} alt menüsünü ${open ? "kapat" : "aç"}`);
      };

      toggle.addEventListener("click", () => {
        group.classList.remove("is-dismissed");
        setOpen(!group.classList.contains("is-open"));
      });

      group.addEventListener("keydown", (event) => {
        if (event.key !== "Escape") return;
        const visible = group.classList.contains("is-open") || group.matches(":focus-within");
        if (!visible) return;
        event.stopPropagation();
        setOpen(false);
        group.classList.add("is-dismissed");
        toggle.focus();
      });

      group.addEventListener("focusout", (event) => {
        if (group.contains(event.relatedTarget)) return;
        setOpen(false);
        group.classList.remove("is-dismissed");
      });

      group.addEventListener("mouseleave", () => group.classList.remove("is-dismissed"));

      document.addEventListener("click", (event) => {
        if (!group.contains(event.target)) setOpen(false);
      });
    });
  }

  function initCatalog() {
    const cards = [...document.querySelectorAll("[data-model-card]")];
    const favoriteButtons = [...document.querySelectorAll("[data-favorite]")];
    const countLabels = [...document.querySelectorAll("[data-favorite-count]")];

    let favorites = new Set(
      safeStorage
        .get(FAVORITES_KEY, [])
        .filter((item) => typeof item === "string")
        .map((item) => item.toUpperCase()),
    );

    const params = new URLSearchParams(window.location.search);
    const sharedFavorites = params
      .get("favoriler")
      ?.split(",")
      .map((item) => item.trim().toUpperCase())
      .filter(Boolean);

    if (sharedFavorites?.length) {
      favorites = new Set([...favorites, ...sharedFavorites]);
      safeStorage.set(FAVORITES_KEY, [...favorites]);
    }

    const syncFavorites = () => {
      favoriteButtons.forEach((button) => {
        const id = (button.dataset.favorite || "").toUpperCase();
        const isFavorite = favorites.has(id);
        button.setAttribute("aria-pressed", String(isFavorite));
        button.setAttribute(
          "aria-label",
          `${id} modelini favoriler${isFavorite ? "den çıkar" : "e ekle"}`,
        );
        const icon = button.querySelector("span");
        if (icon) icon.textContent = isFavorite ? "♥" : "♡";
      });

      countLabels.forEach((label) => {
        label.textContent = String(favorites.size);
      });
    };

    syncFavorites();
    if (!cards.length) return;

    const search = document.querySelector("[data-model-search]");
    const filterButtons = [...document.querySelectorAll("[data-model-filter]")];
    const result = document.querySelector("[data-model-result]");
    const empty = document.querySelector("[data-model-empty]");
    const share = document.querySelector("[data-share-favorites]");

    const requestedFilter = (params.get("filtre") || "").toLowerCase();
    let activeFilter =
      requestedFilter === "favoriler" || requestedFilter === "favorites" || sharedFavorites?.length
        ? "favorites"
        : "all";

    const syncFilterButtons = () => {
      filterButtons.forEach((button) => {
        const selected = button.dataset.modelFilter === activeFilter;
        button.classList.toggle("is-active", selected);
        button.setAttribute("aria-pressed", String(selected));
      });
    };

    const applyFilters = () => {
      const query = (search?.value || "").trim().toLocaleUpperCase("tr-TR");
      let visibleCount = 0;

      cards.forEach((card) => {
        const id = (card.dataset.modelId || "").toUpperCase();
        const sport = card.dataset.sport || "";
        const filterMatches =
          activeFilter === "all" ||
          sport === activeFilter ||
          (activeFilter === "favorites" && favorites.has(id));
        const visible = filterMatches && (!query || id.includes(query));
        card.hidden = !visible;
        if (visible) visibleCount += 1;
      });

      if (result) result.textContent = `${visibleCount} model gösteriliyor.`;
      if (empty) empty.hidden = visibleCount !== 0;
      if (share) share.disabled = favorites.size === 0;
    };

    document.addEventListener("click", (event) => {
      const button = event.target.closest("[data-favorite]");
      if (!button) return;

      const id = (button.dataset.favorite || "").toUpperCase();
      if (!id) return;

      if (favorites.has(id)) favorites.delete(id);
      else favorites.add(id);

      safeStorage.set(FAVORITES_KEY, [...favorites]);
      syncFavorites();
      applyFilters();
    });

    filterButtons.forEach((button) => {
      button.addEventListener("click", () => {
        activeFilter = button.dataset.modelFilter || "all";
        syncFilterButtons();
        applyFilters();
      });
    });

    search?.addEventListener("input", applyFilters);

    share?.addEventListener("click", () => {
      const selected = [...favorites].sort();
      if (!selected.length) return;

      const shareUrl = `${SITE_URL}/modeller/?favoriler=${encodeURIComponent(selected.join(","))}`;
      openWhatsApp(
        `Merhaba, Forma Kutusu kataloğunda şu modelleri favorilerime ekledim: ${selected.join(", ")}\n\nPaylaşılabilir liste: ${shareUrl}\n\nBu modeller için takımımıza özel sipariş vermek istiyorum.`,
      );
    });

    syncFilterButtons();
    applyFilters();
  }

  function initGallery() {
    const dialog = document.querySelector("[data-gallery-dialog]");
    const image = dialog?.querySelector("[data-gallery-image]");
    const caption = dialog?.querySelector("[data-gallery-caption]");
    if (!dialog || !image || !caption) return;

    document.querySelectorAll("[data-gallery-item]").forEach((button) => {
      button.addEventListener("click", () => {
        image.src = button.dataset.galleryItem || "";
        image.alt = button.dataset.galleryAlt || "";
        caption.textContent = button.dataset.galleryAlt || "";
        if (typeof dialog.showModal === "function") dialog.showModal();
      });
    });

    dialog.querySelector("[data-dialog-close]")?.addEventListener("click", () => {
      if (dialog.open) dialog.close();
    });

    dialog.addEventListener("click", (event) => {
      if (event.target === dialog && dialog.open) dialog.close();
    });
  }

  function initProductGallery() {
    const gallery = document.querySelector("[data-product-gallery]");
    const image = gallery?.querySelector("[data-product-image]");
    const controls = [...(gallery?.querySelectorAll("[data-product-view]") || [])];
    if (!gallery || !image || !controls.length) return;

    controls.forEach((button) => {
      button.addEventListener("click", () => {
        const mode = button.dataset.productView === "detail" ? "detail" : "full";
        gallery.dataset.productMode = mode;
        controls.forEach((control) => {
          const selected = control === button;
          control.classList.toggle("is-active", selected);
          control.setAttribute("aria-pressed", String(selected));
        });
      });
    });
  }

  function initConsent() {
    let banner = null;

    const updateConsent = (state) => {
      window.dataLayer = window.dataLayer || [];
      const gtag =
        typeof window.gtag === "function"
          ? window.gtag
          : function () {
              window.dataLayer.push(arguments);
            };
      gtag("consent", "update", {
        ad_storage: state,
        ad_user_data: state,
        ad_personalization: state,
        analytics_storage: state,
      });
    };

    const hide = () => {
      banner?.remove();
      banner = null;
      document.body.classList.remove("has-consent-banner");
    };

    const show = () => {
      if (banner) {
        banner.querySelector("button")?.focus();
        return;
      }

      banner = document.createElement("section");
      banner.className = "consent-banner";
      banner.setAttribute("aria-label", "Çerez tercihleri");
      banner.innerHTML = `
        <p>Siteyi geliştirmek için analiz çerezleri kullanmak istiyoruz. Onay vermezsen yalnızca sitenin çalışması için gerekli olanlar kullanılır. <a href="/kvkk-ve-gizlilik/">Gizlilik notu</a></p>
        <div class="consent-banner__actions">
          <button class="consent-banner__button" type="button" data-consent="denied">Reddet</button>
          <button class="consent-banner__button" type="button" data-consent="granted">Kabul et</button>
        </div>`;

      banner.addEventListener("click", (event) => {
        const button = event.target.closest("[data-consent]");
        if (!button) return;
        const state = button.dataset.consent === "granted" ? "granted" : "denied";
        safeStorage.set(CONSENT_KEY, state);
        updateConsent(state);
        hide();
      });

      document.body.append(banner);
      document.body.classList.add("has-consent-banner");
    };

    const footerBottom = document.querySelector(".site-footer__bottom");
    if (footerBottom) {
      const settings = document.createElement("button");
      settings.className = "consent-link";
      settings.type = "button";
      settings.textContent = "Çerez tercihleri";
      settings.addEventListener("click", show);
      footerBottom.append(settings);
    }

    const stored = safeStorage.get(CONSENT_KEY, null);
    if (stored !== "granted" && stored !== "denied") show();
  }

  if (typeof module !== "undefined" && module.exports && typeof document === "undefined") { module.exports = { COMMERCE, quoteOrder, orderIssue, parsePriceSelection, createPriceDesignUrl }; return; }
  // Forma tasarla aracı (forma-tasarim.js) aynı fiyat, adet ve WhatsApp kurallarını kullanır
  window.FormaKutusu = { SITE_URL, COMMERCE, formatTL, quoteOrder, orderIssue, parsePriceSelection, whatsappUrl, openWhatsApp };
  initContactTracking();
  initNavigation();
  initNavGroups();
  initPriceCalculator();
  initConsent();
  initCatalog();
  initGallery();
  initProductGallery();
  initSalesCta();
  initSupportLine();

  // Sabit WhatsApp destek hattı: her sayfada sağ altta. Mobil çubukta zaten WhatsApp varsa
  // telefonda gizlenir (site.css), model sayfasında mesaj model koduyla başlar.
  function initSupportLine() {
    const code = location.pathname.match(/^\/modeller\/([^/]+)\/?$/)?.[1]?.toUpperCase();
    const message = code ? `Merhaba, ${code} modeli hakkında bilgi almak istiyorum.` : "Merhaba, forma siparişi hakkında bilgi almak istiyorum.";
    const link = Object.assign(document.createElement("a"), {
      className: "support-line",
      href: whatsappUrl(message),
      target: "_blank",
      rel: "noopener noreferrer",
    });
    link.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3Z"/><path d="M8.5 8.5c.3 2.9 2.1 5 5 6.3l1.3-1.3 2 1-.5 1.6c-4.2.2-8.3-3.9-8-8.1l1.6-.5 1 2-1.4 1"/></svg><span>Destek hattı</span>';
    link.setAttribute("aria-label", "WhatsApp destek hattı");
    document.body.append(link);
  }

  // Satış sayfaları: sayfa başındaki butonlar ekrandayken alttaki sabit çubuk gizlenir (çakışma ve tekrar olmasın).
  function initSalesCta() {
    const bar = document.querySelector("[data-sales-cta]");
    const actions = document.querySelector("[data-sales-hero-actions]");
    if (!bar || !actions || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        bar.classList.toggle("is-off", entry.isIntersecting || entry.boundingClientRect.top > 0);
      });
    });
    observer.observe(actions);
  }
})();

