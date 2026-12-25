/*
  Forma Kutusu – 2.5D forma önizlemesi
  Tasarım formundaki desen, yaka, logo, sırt yazısı ve şort seçimlerini boş bir forma + şort
  render'ı (mockup) üzerine kumaşın ışık ve kırışıklarıyla birlikte uygular.
  Formun data-preview değeri: "color" (renkleri değişen modeller), "gallery" (hazır desenler),
  "model" (baskısız ön + arka görseli olan katalog modeli), "photo" (yalnızca fotoğrafı olan katalog
  modeli) ya da "upload" (müşterinin deseni). Alanları forma-tasarim.js doldurur ve "design-change" olayıyla haber
  verir. Dosyalar burada yalnızca tarayıcıda işlenir; hiçbir yere yüklenmez.
*/
(() => {
  "use strict";

  const stage = document.querySelector("[data-preview-stage]");
  const form = document.querySelector("[data-order-form][data-preview]");
  if (!stage || !form) return;

  const mode = () => form.dataset.preview;
  const FM = window.FormaModeller;
  const ASSETS = "/assets/onizleme/";
  const view = stage.querySelector("canvas");
  const ctx = view.getContext("2d");
  const status = stage.querySelector("[data-preview-status]");
  // Yalnızca bir şey yüklenirken ya da yüklenemezse görünür
  const say = (text = "") => { status.textContent = text; status.hidden = !text; };

  // Mockup çerçevesi 1848 × 1888. Küçük ekranlarda ve az bellekli cihazlarda daha düşük
  // çözünürlükte çalışılır; tüm ölçüler bu çerçeveye göre ölçeklenir.
  const FW = 1848, FH = 1888;
  const SCALE = window.matchMedia("(max-width: 60rem)").matches || (navigator.deviceMemory && navigator.deviceMemory <= 4) ? 0.6 : 1;
  const W = Math.round(FW * SCALE), H = Math.round(FH * SCALE), N = W * H, k = W / FW;

  const loadImage = (src) => new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Görsel yüklenemedi"));
    img.src = src;
  });
  const fileToImage = async (file) => {
    const url = URL.createObjectURL(file);
    try { return await loadImage(url); }
    finally { URL.revokeObjectURL(url); }
  };
  async function loadFont(name, url) {
    const face = new FontFace(name, `url(${url})`);
    await face.load();
    document.fonts.add(face);
  }

  // ---------------------------------------------------------------------------
  // Yaka tipine göre mockup ve yaka bölgeleri (çokgenler 1848 × 1888 çerçevesinde ölçüldü)
  // ---------------------------------------------------------------------------
  const MOCKUPS = {
    "Sıfır yaka": { src: "mockup-sifir.webp", inner: [20, 100] },
    "V yaka": {
      src: "mockup-v.webp", inner: [0, 160], gain: [2.0, 3.6],
      front: [
        { poly: [[405, 0], [411, 15], [410, 27], [412, 39], [417, 51], [425, 63], [435, 77], [449, 96], [470, 120], [500, 139], [520, 155], [538, 162], [558, 150], [577, 137], [600, 120], [620, 100], [627, 85], [639, 73], [649, 59], [656, 45], [660, 30], [657, 19], [650, 14], [656, 0]], r: 5 },
        { poly: [[395, 0], [372, 30], [377, 41], [382, 53], [389, 65], [398, 78], [408, 90], [417, 103], [426, 122], [447, 143], [473, 163], [504, 184], [538, 203], [562, 190], [589, 170], [617, 151], [641, 132], [659, 116], [664, 104], [669, 94], [676, 80], [683, 66], [688, 52], [691, 42], [702, 30], [680, 0]], r: 4 },
      ],
      backEdge: () => 542, backX: [1250, 1535],
    },
    "Polo yaka": {
      src: "mockup-polo.webp", inner: [0, 190], gain: [1.95, 3.6],
      front: [
        { poly: [[410, 8], [418, 40], [424, 90], [458, 131], [364, 170], [351, 62]], r: 4 },
        { poly: [[666, 8], [660, 40], [653, 90], [631, 131], [717, 171], [727, 57]], r: 4 },
        { poly: [[414, 0], [664, 0], [660, 40], [653, 90], [632, 128], [540, 191], [457, 128], [424, 90], [418, 40]], r: 5 },
        { poly: [[424, 152], [457, 126], [632, 126], [659, 152], [540, 237]], r: 4 },
      ],
      backEdge: (x) => 547 + 0.00055 * (x - 1395) ** 2, backX: [1238, 1552],
    },
    // Basketbol ve voleybol: ölçüler görselin kendi pikselinde (native); görsel çerçeveye oranı
    // korunarak yerleştirilir ve ölçüler aşağıda çerçeveye çevrilir. Yaka V; kolluk bantları
    // belirtilen bölgelerde siluet kenarına yakın şerit olarak tek renge boyanır.
    "Basketbol": {
      src: "mockup-basketbol.webp", native: [1078, 1152], inner: [0, 122], gain: [1.05, 1.7],
      front: [
        { poly: [[205, 0], [209, 10], [221, 40], [226, 63], [259, 97], [299, 122], [339, 97], [372, 63], [377, 40], [389, 10], [393, 0]], r: 5 },
        { poly: [[185, 0], [190, 13], [200, 51], [217, 84], [259, 122], [299, 146], [339, 122], [381, 84], [398, 51], [408, 13], [413, 0]], r: 4 },
      ],
      backEdge: (x) => 240 + 0.00048 * (x - 837) ** 2, backX: [650, 1025],
      // Forma eteği (gölge çizgisi ölçüldü: ortada 734, kenarlarda ~725); altı şort
      hem: (x) => 734 - 0.0002 * (x - 300) ** 2,
      // Yaka açıklığı ve bant piksel bazında (zone: arama alanı, dark: açıklık eşiği, band: bant genişliği)
      neck: { zone: [170, 0, 430, 175], dark: 148, band: 22 },
      trims: { band: 26, zones: [
        [[0, 30], [135, 30], [135, 300], [0, 300]], [[465, 30], [600, 30], [600, 300], [465, 300]],
        [[575, 240], [690, 240], [690, 480], [575, 480]], [[990, 240], [1078, 240], [1078, 480], [990, 480]],
      ] },
      layout: {
        logoRight: { x: 164, y: 177, w: 66, h: 38 }, logoLeft: { x: 380, y: 155, w: 75, h: 84 },
        // Ön yüzde göğüs ortasında numara, reklam numaranın altında
        frontNumber: { x: 236, y: 262, w: 140, h: 150 }, sponsor: { x: 175, y: 440, w: 262, h: 100 },
        club: { x: 657, y: 332, w: 360, h: 51 }, number: { x: 701, y: 422, w: 272, h: 239 }, player: { x: 657, y: 697, w: 360, h: 51 },
        shortsLogo: { x: 69, y: 998, w: 82, h: 84 }, shortsNumber: { x: 430, y: 904, w: 107, h: 124 },
      },
    },
    "Voleybol": {
      // frontAnchor: desen önde etek (alt) kısmından hizalanır
      src: "mockup-voleybol.webp", native: [1168, 1160], inner: [0, 163], gain: [1.15, 1.9], noShortsItems: true, frontAnchor: "bottom",
      front: [
        // V yaka merkezi x = 313 (yakın planda yeniden ölçüldü)
        { poly: [[207, 0], [209, 7], [228, 45], [248, 84], [280, 124], [313, 163], [346, 124], [378, 84], [398, 45], [417, 7], [419, 0]], r: 5 },
        { poly: [[184, 0], [187, 22], [208, 60], [229, 99], [270, 140], [313, 182], [356, 140], [397, 99], [418, 60], [439, 22], [442, 0]], r: 4 },
      ],
      backEdge: () => 186, backX: [798, 1018],
      neck: { zone: [165, 0, 465, 215], dark: 148, band: 20 },
      // Forma eteği kavisli (ortada aşağıda); forma ile şort bu çizgiden ayrılır
      hem: (x) => 877 - 0.00047 * (x - 313) ** 2,
      trims: { band: 20, zones: [
        [[0, 60], [90, 60], [90, 310], [0, 310]], [[520, 60], [640, 60], [640, 310], [520, 310]],
        [[640, 220], [710, 220], [710, 470], [640, 470]], [[1100, 220], [1168, 220], [1168, 470], [1100, 470]],
      ] },
      layout: {
        logoRight: { x: 166, y: 215, w: 70, h: 40 }, logoLeft: { x: 398, y: 190, w: 80, h: 89 },
        frontNumber: { x: 246, y: 300, w: 134, h: 150 }, sponsor: { x: 177, y: 470, w: 272, h: 100 },
        club: { x: 738, y: 298, w: 340, h: 54 }, number: { x: 765, y: 404, w: 285, h: 251 }, player: { x: 738, y: 702, w: 340, h: 54 },
      },
    },
  };
  // Native ölçülü mockup'ları çerçeve koordinatına çevir (oran korunarak ortalanmış yerleşim)
  for (const cfg of Object.values(MOCKUPS)) {
    if (!cfg.native) continue;
    const [nw, nh] = cfg.native, fs = Math.min(FW / nw, FH / nh);
    const ox = (FW - nw * fs) / 2, oy = (FH - nh * fs) / 2;
    const pt = ([x, y]) => [x * fs + ox, y * fs + oy];
    cfg.fit = { fs, ox, oy };
    cfg.front = cfg.front.map((p) => ({ ...p, poly: p.poly.map(pt) }));
    const edge = cfg.backEdge;
    cfg.backEdge = (xf) => edge((xf - ox) / fs) * fs + oy;
    if (cfg.hem) { const hem = cfg.hem; cfg.hem = (xf) => hem((xf - ox) / fs) * fs + oy; }
    if (cfg.neck) {
      const [x0, y0, x1, y1] = cfg.neck.zone;
      cfg.neck = { ...cfg.neck, zone: [x0 * fs + ox, y0 * fs + oy, x1 * fs + ox, y1 * fs + oy], band: cfg.neck.band * fs };
    }
    cfg.backX = cfg.backX.map((x) => x * fs + ox);
    cfg.inner = cfg.inner.map((y) => y * fs + oy);
    if (cfg.trims) cfg.trims = { band: cfg.trims.band * fs, zones: cfg.trims.zones.map((z) => z.map(pt)) };
    if (cfg.layout) for (const b of Object.values(cfg.layout)) { b.x = b.x * fs + ox; b.y = b.y * fs + oy; b.w *= fs; b.h *= fs; }
  }
  const inPoly = (x, y, pts) => {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  };

  function boxBlur(src, r) {
    const tmp = new Float32Array(N), out = new Float32Array(N), d = 2 * r + 1;
    for (let y = 0; y < H; y++) {
      let s = 0; const o = y * W;
      for (let x = -r; x <= r; x++) s += src[o + Math.min(W - 1, Math.max(0, x))];
      for (let x = 0; x < W; x++) { tmp[o + x] = s / d; s += src[o + Math.min(W - 1, x + r + 1)] - src[o + Math.max(0, x - r)]; }
    }
    for (let x = 0; x < W; x++) {
      let s = 0;
      for (let y = -r; y <= r; y++) s += tmp[Math.min(H - 1, Math.max(0, y)) * W + x];
      for (let y = 0; y < H; y++) { out[y * W + x] = s / d; s += tmp[Math.min(H - 1, y + r + 1) * W + x] - tmp[Math.max(0, y - r) * W + x]; }
    }
    return out;
  }

  // Bölgeler: 0 arka plan, 1 forma ön (kollar dahil), 2 forma arka, 3 şort,
  // 4 ön yaka, 5 yakanın iç görünümü, 6 arka yaka
  function analyseMockup(img, cfg) {
    const c = Object.assign(document.createElement("canvas"), { width: W, height: H });
    const cx = c.getContext("2d", { willReadFrequently: true });
    cx.imageSmoothingQuality = "high";
    if (cfg.fit) cx.drawImage(img, cfg.fit.ox * k, cfg.fit.oy * k, cfg.native[0] * cfg.fit.fs * k, cfg.native[1] * cfg.fit.fs * k);
    else cx.drawImage(img, 0, 0, W, H);
    const data = cx.getImageData(0, 0, W, H).data;
    const lum = new Float32Array(N);
    for (let i = 0; i < N; i++) lum[i] = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];

    // 1) Arka plan: kenarlardan taşma doldurma (şeffaf ya da neredeyse beyaz pikseller)
    const bg = new Uint8Array(N);
    const isBg = (i) => data[i * 4 + 3] < 24 ||
      (lum[i] >= 244 && Math.max(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]) - Math.min(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]) < 10);
    const stack = [];
    const push = (i) => { if (!bg[i] && isBg(i)) { bg[i] = 1; stack.push(i); } };
    for (let x = 0; x < W; x++) { push(x); push((H - 1) * W + x); }
    for (let y = 0; y < H; y++) { push(y * W); push(y * W + W - 1); }
    while (stack.length) {
      const i = stack.pop(), x = i % W, y = (i - x) / W;
      if (x > 0) push(i - 1); if (x < W - 1) push(i + 1);
      if (y > 0) push(i - W); if (y < H - 1) push(i + W);
    }

    // 2) Parçalar: maske daraltılıp bileşenler bulunur, sonra tüm kumaşa geri yayılır
    const R = Math.max(3, Math.round(Math.min(W, H) * 0.006));
    const sat = new Int32Array((W + 1) * (H + 1));
    for (let y = 0; y < H; y++) {
      let row = 0;
      for (let x = 0; x < W; x++) { row += bg[y * W + x] ? 0 : 1; sat[(y + 1) * (W + 1) + x + 1] = sat[y * (W + 1) + x + 1] + row; }
    }
    const eroded = new Uint8Array(N), full = (2 * R + 1) ** 2;
    for (let y = R; y < H - R; y++) for (let x = R; x < W - R; x++) {
      const a = sat[(y - R) * (W + 1) + (x - R)], b = sat[(y - R) * (W + 1) + (x + R + 1)];
      const c2 = sat[(y + R + 1) * (W + 1) + (x - R)], d = sat[(y + R + 1) * (W + 1) + (x + R + 1)];
      if (d - b - c2 + a === full) eroded[y * W + x] = 1;
    }
    const comp = new Int32Array(N).fill(-1), comps = [];
    for (let s = 0; s < N; s++) {
      if (!eroded[s] || comp[s] >= 0) continue;
      const id = comps.length; let n = 0;
      comp[s] = id; stack.push(s);
      while (stack.length) {
        const i = stack.pop(), x = i % W, y = (i - x) / W; n++;
        if (x > 0 && eroded[i - 1] && comp[i - 1] < 0) { comp[i - 1] = id; stack.push(i - 1); }
        if (x < W - 1 && eroded[i + 1] && comp[i + 1] < 0) { comp[i + 1] = id; stack.push(i + 1); }
        if (y > 0 && eroded[i - W] && comp[i - W] < 0) { comp[i - W] = id; stack.push(i - W); }
        if (y < H - 1 && eroded[i + W] && comp[i + W] < 0) { comp[i + W] = id; stack.push(i + W); }
      }
      comps.push({ id, n });
    }
    const bigIds = new Set(comps.filter((cc) => cc.n > N * 0.01).map((cc) => cc.id));
    for (let i = 0; i < N; i++) if (comp[i] >= 0 && !bigIds.has(comp[i])) comp[i] = -1;
    let queue = [];
    for (let i = 0; i < N; i++) if (comp[i] >= 0) queue.push(i);
    while (queue.length) {
      const next = [];
      for (const i of queue) {
        const x = i % W, y = (i - x) / W;
        for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1]) {
          if (j >= 0 && !bg[j] && comp[j] < 0) { comp[j] = comp[i]; next.push(j); }
        }
      }
      queue = next;
    }
    const stats = new Map();
    for (let i = 0; i < N; i++) {
      const id = comp[i]; if (id < 0) continue;
      const x = i % W, y = (i - x) / W;
      const st = stats.get(id) || { id, n: 0, sx: 0, minX: W, maxX: 0, minY: H, maxY: 0 };
      st.n++; st.sx += x;
      if (x < st.minX) st.minX = x; if (x > st.maxX) st.maxX = x; if (y < st.minY) st.minY = y; if (y > st.maxY) st.maxY = y;
      stats.set(id, st);
    }
    const big = [...stats.values()].map((st) => ({ ...st, cx: st.sx / st.n }));
    const back = big.reduce((a, b) => (b.cx > a.cx ? b : a));
    const left = big.filter((cc) => cc !== back);
    let hemY;
    if (left.length >= 2) { left.sort((a, b) => a.minY - b.minY); hemY = left[0].maxY + 1; }
    else {
      const L = left[0];
      hemY = Math.round(L.minY + (L.maxY - L.minY) * 0.684);
      for (let y = Math.round(L.minY + (L.maxY - L.minY) * 0.6); y < L.minY + (L.maxY - L.minY) * 0.75; y++) {
        let cnt = 0;
        for (let x = L.minX; x <= L.maxX; x++) if (comp[y * W + x] === L.id) cnt++;
        if (cnt < 4) { hemY = y; break; }
      }
    }
    const leftIds = new Set(left.map((cc) => cc.id));
    const region = new Uint8Array(N);
    const boxes = { front: [W, H, 0, 0], back: [W, H, 0, 0], shorts: [W, H, 0, 0] };
    const grow = (b, x, y) => { if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y; };
    for (let i = 0; i < N; i++) {
      const id = comp[i]; if (id < 0) continue;
      const x = i % W, y = (i - x) / W;
      if (id === back.id) { region[i] = 2; grow(boxes.back, x, y); }
      else if (leftIds.has(id)) {
        const shirt = cfg.hem ? y < cfg.hem(x / k) * k : y < hemY;
        if (shirt) { region[i] = 1; grow(boxes.front, x, y); } else { region[i] = 3; grow(boxes.shorts, x, y); }
      }
    }

    // 2b) Yaka bölgeleri (ölçüler çerçeve pikselinde; x/k, y/k ile karşılaştırılır)
    const NX = 533, NY = 40;
    const sup = (x, y, rx, ry) => Math.abs((x - NX) / rx) ** 3 + Math.abs((y - NY) / ry) ** 3;
    const backTop = boxes.back[1] / k;
    const frontMax = cfg.front ? Math.max(...cfg.front.flatMap((p) => p.poly.map((q) => q[1]))) + 2 : 0;
    for (let i = 0; i < N; i++) {
      const r = region[i]; if (r !== 1 && r !== 2) continue;
      const x = (i % W) / k, y = Math.floor(i / W) / k;
      if (!cfg.front) {
        if (r === 1 && y < 160) {
          if (y >= 20 && sup(x, y, 128, 60) <= 1) region[i] = 5;
          else if (sup(x, y, 160, 99) <= 1) region[i] = 4;
        } else if (r === 2 && y < backTop + 70 && data[i * 4 + 3] < 250) region[i] = 6;
      } else if (r === 1 && y < frontMax) {
        const hit = cfg.front.find((p) => inPoly(x, y, p.poly));
        if (hit) region[i] = hit.r;
      } else if (r === 2 && x >= cfg.backX[0] && x <= cfg.backX[1] && y <= cfg.backEdge(x)) region[i] = 6;
    }

    // 2b') Basketbol/voleybol yakası piksel bazında: yaka açıklığı (iç görünüm) koyu tonlu; içindeki
    //      açık tonlu etiket gibi boşluklar dolgu ile eklenir. V bant, açıklığın çevresinde sabit
    //      genişlikte şerittir. Böylece ne bantta desen ne içeride karanlık leke kalır.
    if (cfg.neck) {
      const [zx0, zy0, zx1, zy1] = cfg.neck.zone.map((v) => Math.round(v * k));
      const zw = zx1 - zx0 + 1, zh = zy1 - zy0 + 1, Z = zw * zh;
      const zi = (x, y) => (zy0 + y) * W + zx0 + x;
      const dark = new Uint8Array(Z), seen = new Uint8Array(Z);
      for (let y = 0; y < zh; y++) for (let x = 0; x < zw; x++) {
        const i = zi(x, y), r = region[i];
        if (r === 4 || r === 5) region[i] = 1;
        if (region[i] === 1 && lum[i] < cfg.neck.dark) dark[y * zw + x] = 1;
      }
      // Bölge kenarından koyu olmayan piksellerle ulaşılamayan yerler açıklığın içidir
      const q = [];
      for (let x = 0; x < zw; x++) for (const y of [0, zh - 1]) if (!dark[y * zw + x]) { seen[y * zw + x] = 1; q.push(y * zw + x); }
      for (let y = 0; y < zh; y++) for (const x of [0, zw - 1]) if (!dark[y * zw + x] && !seen[y * zw + x]) { seen[y * zw + x] = 1; q.push(y * zw + x); }
      while (q.length) {
        const j = q.pop(), x = j % zw, y = (j - x) / zw;
        for (const n of [x > 0 ? j - 1 : -1, x < zw - 1 ? j + 1 : -1, y > 0 ? j - zw : -1, y < zh - 1 ? j + zw : -1]) {
          if (n >= 0 && !seen[n] && !dark[n]) { seen[n] = 1; q.push(n); }
        }
      }
      const dist = new Float32Array(Z).fill(1e9);
      let maxY = 0;
      for (let y = 0; y < zh; y++) for (let x = 0; x < zw; x++) {
        const j = y * zw + x, i = zi(x, y);
        if (region[i] === 1 && (dark[j] || !seen[j])) { region[i] = 5; dist[j] = 0; maxY = Math.max(maxY, y); }
      }
      for (let y = 0; y < zh; y++) for (let x = 0; x < zw; x++) {
        const j = y * zw + x; let v = dist[j]; if (!v) continue;
        if (x > 0) v = Math.min(v, dist[j - 1] + 1);
        if (y > 0) { v = Math.min(v, dist[j - zw] + 1); if (x > 0) v = Math.min(v, dist[j - zw - 1] + 1.4); if (x < zw - 1) v = Math.min(v, dist[j - zw + 1] + 1.4); }
        dist[j] = v;
      }
      for (let y = zh - 1; y >= 0; y--) for (let x = zw - 1; x >= 0; x--) {
        const j = y * zw + x; let v = dist[j]; if (!v) continue;
        if (x < zw - 1) v = Math.min(v, dist[j + 1] + 1);
        if (y < zh - 1) { v = Math.min(v, dist[j + zw] + 1); if (x < zw - 1) v = Math.min(v, dist[j + zw + 1] + 1.4); if (x > 0) v = Math.min(v, dist[j + zw - 1] + 1.4); }
        dist[j] = v;
      }
      const D = cfg.neck.band * k, yLim = maxY + D * 1.4;
      for (let y = 0; y < zh; y++) for (let x = 0; x < zw; x++) {
        const i = zi(x, y);
        if (region[i] === 1 && dist[y * zw + x] <= D && y <= yLim) region[i] = 4;
      }
    }

    // 2c) Kolsuz modellerde kolluk bantları: bölge içinde siluet kenarına "band" kadar yakın kumaş
    if (cfg.trims) {
      // Arka plana uzaklık (iki geçişli 3-4 chamfer, çerçeve pikseli ölçeğinde)
      const dist = new Float32Array(N);
      for (let i = 0; i < N; i++) dist[i] = bg[i] ? 0 : 1e9;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = y * W + x; let v = dist[i]; if (!v) continue;
        if (x > 0) v = Math.min(v, dist[i - 1] + 1);
        if (y > 0) { v = Math.min(v, dist[i - W] + 1); if (x > 0) v = Math.min(v, dist[i - W - 1] + 1.4); if (x < W - 1) v = Math.min(v, dist[i - W + 1] + 1.4); }
        dist[i] = v;
      }
      for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) {
        const i = y * W + x; let v = dist[i]; if (!v) continue;
        if (x < W - 1) v = Math.min(v, dist[i + 1] + 1);
        if (y < H - 1) { v = Math.min(v, dist[i + W] + 1); if (x < W - 1) v = Math.min(v, dist[i + W + 1] + 1.4); if (x > 0) v = Math.min(v, dist[i + W - 1] + 1.4); }
        dist[i] = v;
      }
      const band = cfg.trims.band * k;
      for (let i = 0; i < N; i++) {
        const r = region[i]; if ((r !== 1 && r !== 2) || dist[i] > band) continue;
        const x = (i % W) / k, y = Math.floor(i / W) / k;
        if (cfg.trims.zones.some((z) => inPoly(x, y, z))) region[i] = r === 1 ? 4 : 6;
      }
    }

    // 3) Işık haritası: kumaşın ortanca tonu 1.0. Geniş aydınlatma ve ince kırışıklar güçlendirilir;
    //    koyu taraf çarpma (multiply), açık taraf ekran (screen) olarak uygulanır.
    const percentile = (test, q) => {
      const s = [];
      for (let i = 0; i < N; i += 7) if (test(region[i]) && lum[i] > 60) s.push(lum[i]);
      s.sort((a, b) => a - b);
      return s[Math.floor(s.length * q)];
    };
    const mid = percentile((r) => r && r !== 5 && r !== 6, 0.5) || 185;
    const midCollar = percentile((r) => r === 6, 0.5) || mid;
    const [BROAD, FINE] = cfg.gain || [2.6, 4.2];
    const mask = new Float32Array(N), ml = new Float32Array(N);
    for (let i = 0; i < N; i++) if (region[i]) { mask[i] = 1; ml[i] = lum[i]; }
    const R1 = Math.max(4, Math.round(14 * k));
    const bm = boxBlur(boxBlur(mask, R1), R1), bl = boxBlur(boxBlur(ml, R1), R1);
    const localL = new Float32Array(N);
    for (let i = 0; i < N; i++) localL[i] = bm[i] > 0.05 ? bl[i] / bm[i] : lum[i];
    const shade = new Float32Array(N), gloss = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const r = region[i]; if (!r) continue;
      if (r === 5) {
        const y = Math.floor(i / W) / k, [i0, i1] = cfg.inner;
        shade[i] = 0.8 - 0.18 * Math.min(1, Math.max(0, (y - i0) / (i1 - i0)));
        continue;
      }
      const ref = r === 6 ? midCollar : mid, local = localL[i];
      const T = Math.max(0.22, Math.min(1.8, 1 + (local / ref - 1) * BROAD + (lum[i] / Math.max(1, local) - 1) * FINE));
      // Kenar gölgesi: siluete yaklaştıkça hafif kararma (hacim)
      const ao = 0.72 + 0.28 * Math.min(1, Math.max(0, (bm[i] - 0.5) / 0.42));
      shade[i] = Math.min(1, T) * ao;
      gloss[i] = Math.min(0.55, Math.max(0, T - 1) * 0.9) * ao;
    }

    // Desen bükülmesi: desen ışık eğimine göre birkaç piksel kaydırılır, kıvrımlara oturur
    const dispX = new Int8Array(N), dispY = new Int8Array(N);
    const sd = Math.max(2, Math.round(5 * k)), DISP = 16 * k * 60;
    for (let y = sd; y < H - sd; y++) for (let x = sd; x < W - sd; x++) {
      const i = y * W + x, r = region[i];
      if (r !== 1 && r !== 2 && r !== 3) continue;
      dispX[i] = Math.max(-8, Math.min(8, Math.round(((localL[i + sd] - localL[i - sd]) / (2 * sd * 255)) * DISP)));
      dispY[i] = Math.max(-8, Math.min(8, Math.round(((localL[i + sd * W] - localL[i - sd * W]) / (2 * sd * 255)) * DISP)));
    }

    // 4) Kenar yumuşatma (3×3)
    const alpha = new Float32Array(N);
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const i = y * W + x; let s = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) s += region[i + dy * W + dx] ? 1 : 0;
      alpha[i] = s / 9;
    }
    const opaque = data[3] === 255 && data[(N - 1) * 4 + 3] === 255;
    const dark = new Uint8Array(N); // yaka içindeki koyu etiket gibi çok koyu pikseller
    for (let i = 0; i < N; i++) dark[i] = lum[i] < 70 ? 1 : 0;
    return { base: data, region, alpha, shade, gloss, dispX, dispY, boxes, dark, opaque };
  }

  // ---------------------------------------------------------------------------
  // Yardımcılar
  // ---------------------------------------------------------------------------
  function mainColorOf(img) {
    const w = 48, h = Math.max(1, Math.round((48 * img.naturalHeight) / img.naturalWidth));
    const c = Object.assign(document.createElement("canvas"), { width: w, height: h });
    const cx = c.getContext("2d", { willReadFrequently: true }); cx.drawImage(img, 0, 0, w, h);
    const d = cx.getImageData(0, 0, w, h).data, buckets = new Map();
    for (let i = 0; i < d.length; i += 4) {
      const key = (d[i] >> 4) + "," + (d[i + 1] >> 4) + "," + (d[i + 2] >> 4);
      const b = buckets.get(key) || [0, 0, 0, 0]; b[0] += d[i]; b[1] += d[i + 1]; b[2] += d[i + 2]; b[3]++; buckets.set(key, b);
    }
    let best = null; for (const b of buckets.values()) if (!best || b[3] > best[3]) best = b;
    return [0, 1, 2].map((n) => Math.round(best[n] / best[3]));
  }
  function drawFit(g, img, cx, cy, maxW, maxH) {
    const r = Math.min(maxW / img.naturalWidth, maxH / img.naturalHeight);
    const w = img.naturalWidth * r, h = img.naturalHeight * r;
    g.drawImage(img, cx - w / 2, cy - h / 2, w, h);
  }
  // anchor "bottom": görselin alt kenarı kutunun alt kenarına (etek) hizalanır; varsayılan ortalı
  function drawCover(g, img, box, anchor = "center") {
    const [x0, y0, x1, y1] = box, bw = x1 - x0, bh = y1 - y0;
    const r = Math.max(bw / img.naturalWidth, bh / img.naturalHeight);
    const w = img.naturalWidth * r, h = img.naturalHeight * r;
    g.drawImage(img, x0 + (bw - w) / 2, anchor === "bottom" ? y1 - h : y0 + (bh - h) / 2, w, h);
  }
  const drawInBox = (g, img, b) => drawFit(g, img, b.x + b.w / 2, b.y + b.h / 2, b.w, b.h);
  // Kutuya yazı: kutunun yüksekliği harf yüksekliğidir (isimde "H", numarada rakamlar)
  const REF = { FIBA: "H", NoraNumara: "0123456789" };
  function refMetrics(g, font) {
    g.font = `100px "${font}"`;
    const m = g.measureText(REF[font]);
    return { asc: m.actualBoundingBoxAscent / 100, desc: m.actualBoundingBoxDescent / 100 };
  }
  function sizeInBox(g, text, font, box) {
    const r = refMetrics(g, font);
    let s = box.h / (r.asc + r.desc);
    if (text) { g.font = `100px "${font}"`; s = Math.min(s, (box.w / g.measureText(text).width) * 100); }
    return s;
  }
  function textInBox(g, text, font, box, size, color, outline = false) {
    if (!text) return;
    const r = refMetrics(g, font);
    g.font = `${size}px "${font}"`;
    g.fillStyle = color; g.textAlign = "center"; g.textBaseline = "alphabetic";
    const x = box.x + box.w / 2, y = box.y + box.h / 2 + ((r.asc - r.desc) * size) / 2;
    if (outline) {
      const [red, green, blue] = color.match(/\w\w/g).map((part) => parseInt(part, 16));
      g.strokeStyle = red * 0.3 + green * 0.59 + blue * 0.11 > 110 ? "#111111" : "#ffffff";
      g.lineWidth = Math.max(6, box.h * 0.12); g.lineJoin = "round";
      g.strokeText(text, x, y);
    }
    g.fillText(text, x, y);
  }

  // Onaylı FK-001 yerleşimi (1848 × 1888 çerçevesinde; logolar kutuya sığar, yazılarda kutu yüksekliği harf yüksekliği)
  const LAYOUT = {
    logoRight: { x: 319, y: 312, w: 106, h: 61 },
    logoLeft: { x: 660, y: 277, w: 121, h: 135 },
    sponsor: { x: 309, y: 474, w: 471, h: 180 },
    club: { x: 1114, y: 700, w: 538, h: 83 },
    number: { x: 1171, y: 852, w: 439, h: 386 },
    player: { x: 1099, y: 1302, w: 538, h: 83 },
    shortsLogo: { x: 225, y: 1695, w: 132, h: 135 },
    shortsNumber: { x: 769, y: 1522, w: 173, h: 200 },
  };
  // Basketbol ve voleybolun kendi yerleşimi var (çerçeveye çevrilmiş); diğerleri FK-001 yerleşimi
  const layoutFor = (cfg) => Object.fromEntries(Object.entries(cfg.layout || LAYOUT).map(([id, b]) => [id, { x: b.x * k, y: b.y * k, w: b.w * k, h: b.h * k }]));

  // ---------------------------------------------------------------------------
  // Durum ve formdan okunan seçimler
  // ---------------------------------------------------------------------------
  const state = {
    analysis: null, collar: "", wantCollar: "",
    pattern: null, catalog: null, patternCode: "", mainColor: [0, 143, 135],
    samples: { left: null, right: null, sponsor: null }, uploads: {}, flag: null, custom: null,
    scene: null, sceneCanvas: null, sceneKey: "", ready: false,
  };
  const analyses = {}, mockupImages = {};
  // Mockup görseli bir kez indirilir; analiz (ışık/gölge haritaları) ilk kullanımda ya da boşta yapılır
  const mockupImage = (type) => (mockupImages[type] ||= loadImage(ASSETS + MOCKUPS[type].src).catch((e) => { delete mockupImages[type]; throw e; }));
  async function prepare(type) {
    const img = await mockupImage(type);
    if (!analyses[type]) await new Promise((r) => setTimeout(r, 0));
    return (analyses[type] ||= analyseMockup(img, MOCKUPS[type]));
  }
  const el = (name) => form.elements[name];
  const isOn = (name) => Boolean(el(name)?.checked);
  const val = (name) => el(name)?.value || "";
  const hideShorts = () => val("scope") === "ust";
  // Branş: özel üretimde seçimden, model sayfalarında formdan. Basketbol ve voleybolda kendi
  // mockup'ı (V yaka) kullanılır; futbolda yaka tipine göre.
  const sport = () => val("sport") || form.dataset.sport || "futbol";
  const mockupKey = () => (sport() === "basketbol" ? "Basketbol" : sport() === "voleybol" ? "Voleybol" : val("collar"));

  const trOn = () => isOn("logo-left-alt") && Boolean(state.flag);
  function logo(slot, name) {
    if (isOn(`${name}-none`)) return null;
    return state.uploads[name] || state.samples[slot];
  }

  async function useCollar(type) {
    if (!MOCKUPS[type]) type = "Sıfır yaka";
    state.wantCollar = type;
    if (state.collar === type) return;
    if (!analyses[type]) await prepare(type);
    if (state.wantCollar !== type) return;
    state.analysis = analyses[type]; state.collar = type; state.sceneKey = "";
    state.cfg = MOCKUPS[type]; state.P = layoutFor(MOCKUPS[type]);
  }

  function setPattern(img, code) {
    state.pattern = img; state.patternCode = code;
    state.mainColor = mainColorOf(img);
  }
  // Renkli model: panel seçili ana renk ve desen rengiyle yeniden çizilir; yaka ve şort ana renkte
  const modelCanvas = document.createElement("canvas");
  function applyColorModel() {
    if (!FM) return;
    const code = FM.isModel(val("pattern-code")) ? val("pattern-code") : FM.MODELS[0].code;
    const main = val("main-color") || "#14254f";
    setPattern(FM.draw(code, main, val("accent-color") || "#d4af37", 620, 826, modelCanvas), code);
    state.mainColor = FM.hexToRgb(main);
  }

  // ---------------------------------------------------------------------------
  // Çizim
  // ---------------------------------------------------------------------------
  const tex = Object.assign(document.createElement("canvas"), { width: W, height: H });
  const texBack = Object.assign(document.createElement("canvas"), { width: W, height: H });
  const texShorts = Object.assign(document.createElement("canvas"), { width: W, height: H });
  const gar = Object.assign(document.createElement("canvas"), { width: W, height: H });
  const textColor = () => val("text-color") || "#ffffff";

  // Stüdyo zemini: açık gri tonlarında geçiş; ortada yumuşak ışık, altta hafif koyulaşan zemin.
  // Ekranda zemini CSS verir (tuval şeffaftır), kaydedilen görselde buradan çizilir.
  function drawBackdrop(c) {
    const bg = c.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#f3f4f6"); bg.addColorStop(0.62, "#e2e4e8"); bg.addColorStop(0.8, "#d3d6db"); bg.addColorStop(1, "#c4c8ce");
    c.fillStyle = bg; c.fillRect(0, 0, W, H);
    const spot = c.createRadialGradient(W / 2, H * 0.42, 0, W / 2, H * 0.42, W * 0.62);
    spot.addColorStop(0, "rgba(255,255,255,.75)"); spot.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = spot; c.fillRect(0, 0, W, H);
    const edge = c.createRadialGradient(W / 2, H / 2, W * 0.45, W / 2, H / 2, W * 0.8);
    edge.addColorStop(0, "rgba(90,96,106,0)"); edge.addColorStop(1, "rgba(90,96,106,.22)");
    c.fillStyle = edge; c.fillRect(0, 0, W, H);
  }
  function drawShadows(c, shadows) {
    for (const [x, y, rx, s] of shadows) {
      const gr = c.createRadialGradient(x, y, 0, x, y, rx);
      gr.addColorStop(0, `rgba(30,34,40,${0.5 * s})`); gr.addColorStop(1, "rgba(30,34,40,0)");
      c.save(); c.translate(x, y); c.scale(1, 0.14); c.translate(-x, -y);
      c.fillStyle = gr; c.beginPath(); c.arc(x, y, rx, 0, Math.PI * 2); c.fill(); c.restore();
    }
  }

  // Logo, yazı ve numaralar: ön (g), arka (gb) ve şort (gs) katmanına P'deki yerlere çizilir.
  // outline: desenin üstünde okunması için yazılara karşıt renkte kenar
  function drawPrints(g, gb, gs, P, outline = false) {
    // Sol/sağ giyen kişiye göredir (forma üretimindeki gibi): sol göğüs = görselde sağ, arma yeri
    // (logoLeft kutusu); sağ göğüs = görselde sol, Nora yeri (logoRight kutusu). Sağ göğse logo
    // yüklenirse armayla aynı boyda oraya gelir, Nora iki logonun ortasına geçer.
    const at = (box, cx, cy) => ({ ...box, x: cx - box.w / 2, y: cy - box.h / 2 });
    const cR = [P.logoRight.x + P.logoRight.w / 2, P.logoRight.y + P.logoRight.h / 2];
    const cL = [P.logoLeft.x + P.logoLeft.w / 2, P.logoLeft.y + P.logoLeft.h / 2];
    const rightChest = at(P.logoLeft, ...cR);
    const middle = at(P.logoRight, (cR[0] + cL[0]) / 2, (cR[1] + cL[1]) / 2);
    const crest = logo("left", "logo-left");
    const rightOff = isOn("logo-right-none");
    const rightUpload = rightOff ? null : state.uploads["logo-right"];
    const nora = rightOff ? null : state.samples.right;
    const sponsor = logo("sponsor", "sponsor");
    // Şort paçasındaki logo takımın logosudur: TR Arma yokken sol göğüsteki logo,
    // TR Arma varken sağ göğse geçen logo (sağ göğse yüklenen logo ya da kulüp logosu)
    let shortsLogo = crest;
    if (trOn()) {
      // TR Arma: bayrak sol göğüste; kulüp logosu (ya da sağ göğüs yüklemesi) sağ göğüste, Nora ortada
      drawInBox(g, state.flag, P.logoLeft);
      const right = rightOff ? null : rightUpload || crest;
      if (right) drawInBox(g, right, rightChest);
      if (nora) drawInBox(g, nora, middle);
      shortsLogo = right || crest;
    } else {
      if (crest) drawInBox(g, crest, P.logoLeft);
      if (rightUpload) {
        drawInBox(g, rightUpload, rightChest);
        if (nora) drawInBox(g, nora, middle);
      } else if (nora) drawInBox(g, nora, P.logoRight);
    }
    // Reklam: yüklenen logo > yazılan reklam metni > örnek reklam
    const sponsorText = isOn("sponsor-none") || state.uploads.sponsor ? "" : (val("sponsor-text") || "").trim().toLocaleUpperCase("tr-TR");
    if (sponsorText) {
      const box = { ...P.sponsor, y: P.sponsor.y + P.sponsor.h * 0.2, h: P.sponsor.h * 0.6 };
      textInBox(g, sponsorText, "FIBA", box, sizeInBox(g, sponsorText, "FIBA", box), textColor(), outline);
    } else if (sponsor) drawInBox(g, sponsor, P.sponsor);
    const color = textColor();
    // Takım adı boşken yeri tasarım sırasında örnek yazıyla gösterilir; siparişe giden görselde boş kalır
    const club = (val("back-text").trim() || ("final" in form.dataset ? "" : "KULÜP İSMİ")).toLocaleUpperCase("tr-TR");
    const player = isOn("has-name") ? "OYUNCU" : "";
    const num = isOn("has-number") ? "10" : "";
    const nameSize = Math.min(sizeInBox(g, club || player, "FIBA", P.club), sizeInBox(g, player || club, "FIBA", P.player));
    textInBox(gb, club, "FIBA", P.club, nameSize, color, outline);
    textInBox(gb, num, "NoraNumara", P.number, sizeInBox(g, num, "NoraNumara", P.number), color, outline);
    textInBox(gb, player, "FIBA", P.player, nameSize, color, outline);
    // Basketbol ve voleybolda ön yüzde de numara
    if (P.frontNumber && num) textInBox(g, num, "NoraNumara", P.frontNumber, sizeInBox(g, num, "NoraNumara", P.frontNumber), color, outline);
    // Voleybolda şorta logo ve numara eklenmez
    const shortsItems = !state.cfg.noShortsItems && sport() !== "voleybol";
    if (shortsItems && isOn("shorts-logo") && shortsLogo) drawInBox(gs, shortsLogo, P.shortsLogo);
    if (shortsItems && isOn("shorts-number") && num) textInBox(gs, num, "NoraNumara", P.shortsNumber, sizeInBox(g, num, "NoraNumara", P.shortsNumber), color, outline);
    // Şortta numaranın üstünde, göğüsteki Nora ile aynı boyda Nora logosu
    if (shortsItems && state.samples.right) {
      const n = P.shortsNumber;
      drawInBox(gs, state.samples.right, at(P.logoRight, n.x + n.w / 2, n.y - n.h * 0.1 - P.logoRight.h / 2));
    }
  }

  // Katalog modelinin fotoğrafı: alttaki iletişim şeridi ve afiş yazıları dışarıda kalır
  const PHOTO_BOTTOM = { "FK-027": 0.76, "FK-031": 0.76 };
  function renderPhoto() {
    const { img, code } = state.catalog, bottom = img.naturalHeight * (PHOTO_BOTTOM[code] || 0.86);
    const s = Math.max(W / img.naturalWidth, H / bottom), w = W / s, h = H / s;
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(img, (img.naturalWidth - w) / 2, (bottom - h) / 2, w, h, 0, 0, W, H);
    state.frames = state.zones = null;
    applyView();
    form.dispatchEvent(new Event("forma-render"));
  }

  // Baskısız model görseli (tools/model-hazirla.py, 1650 × 1330): desen, yaka ve şort görselde sabittir,
  // üstüne yalnızca baskılar çizilir. Bütün modeller aynı kalıpta olduğundan baskı yerleri ortaktır.
  const MODEL = {
    w: 1650, h: 1330, front: [32, 24, 802, 1304], back: [804, 24, 1618, 1300], shorts: [130, 940, 662, 1304],
    hems: [[170, 933, 416, 966, 664, 933], [982, 930, 1230, 966, 1478, 930]],
    layout: {
      logoRight: { x: 244, y: 263, w: 74, h: 56 },
      logoLeft: { x: 508, y: 236, w: 110, h: 110 },
      sponsor: { x: 235, y: 380, w: 360, h: 130 },
      club: { x: 1040, y: 172, w: 390, h: 66 },
      number: { x: 1080, y: 290, w: 315, h: 320 },
      player: { x: 1040, y: 660, w: 390, h: 66 },
      shortsLogo: { x: 180, y: 1154, w: 92, h: 98 },
      shortsNumber: { x: 541, y: 1137, w: 110, h: 115 },
    },
  };
  const hiddenLayer = document.createElement("canvas").getContext("2d");
  function renderModel() {
    const noShorts = hideShorts(), socks = !noShorts && Boolean(state.socks[val("socks")]);
    const s = (W * 0.96) / MODEL.w, ox = (W - MODEL.w * s) / 2, oy = socks ? H * 0.01 : (H - MODEL.h * s) / 2;
    const g = gar.getContext("2d");
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
    g.save();
    g.setTransform(s, 0, 0, s, ox, oy);
    if (noShorts) {
      // Yalnızca formalar: etek kavisinin altı kesilir
      g.beginPath(); g.moveTo(0, 0); g.lineTo(0, MODEL.hems[0][1]);
      for (const [x0, y0, cx, cy, x1, y1] of MODEL.hems) { g.lineTo(x0, y0); g.quadraticCurveTo(cx, cy, x1, y1); }
      g.lineTo(MODEL.w, MODEL.hems[1][5]); g.lineTo(MODEL.w, 0); g.closePath(); g.clip();
    }
    g.imageSmoothingQuality = "high";
    g.drawImage(state.catalog.img, 0, 0, MODEL.w, MODEL.h);
    drawPrints(g, g, noShorts ? hiddenLayer : g, MODEL.layout, true);
    g.restore();

    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,.45)"; ctx.shadowBlur = W * 0.016; ctx.shadowOffsetY = H * 0.007;
    ctx.drawImage(gar, 0, 0);
    ctx.restore();
    const at = (x, y) => [(ox + x * s) / W, (oy + y * s) / H];
    if (!noShorts) drawSocks((at(...MODEL.shorts)[0] + at(MODEL.shorts[2], 0)[0]) / 2 * W, at(0, MODEL.shorts[3])[1] * H);
    const frame = ([x0, y0, x1, y1]) => [...at(x0, y0), ...at(x1, noShorts ? Math.min(y1, 960) : y1)];
    const bottom = socks ? 0.98 : 0;
    const on = frame(MODEL.front), arka = frame(MODEL.back);
    on[3] = Math.max(on[3], bottom);
    state.frames = { on, arka, takim: [on[0], on[1], arka[2], on[3]] };
    state.zones = Object.fromEntries(Object.entries(MODEL.layout).map(([id, b]) => [id, [...at(b.x, b.y), ...at(b.x + b.w, b.y + b.h)]]));
    state.frames.gogus = [on[0], on[1], on[2], state.zones.sponsor[3] + 0.06];
    applyView();
    form.dispatchEvent(new Event("forma-render"));
  }

  function render() {
    if (state.catalog) { (state.catalog.kind === "model" ? renderModel : renderPhoto)(); return; }
    const A = state.analysis; if (!A || !state.pattern) return;
    const { boxes } = A, noShorts = hideShorts();
    const [sx0, sy0, sx1, sy1] = boxes.shorts;
    const solid = state.mainColor;
    const g = tex.getContext("2d", { willReadFrequently: true });
    g.clearRect(0, 0, W, H);
    g.filter = "blur(0.6px)"; // vektör desenin keskin kenarlarını kumaşa yaklaştırır
    // Ön ve arka ayrı katmanlarda: görüntüde ön kol ile arka parçanın kutuları üst üste
    // bindiğinden tek katmanda arka desen ön kolun üzerine yazılıyordu
    const gb = texBack.getContext("2d", { willReadFrequently: true });
    gb.clearRect(0, 0, W, H);
    gb.filter = "blur(0.6px)";
    drawCover(g, state.pattern, boxes.front, state.cfg.frontAnchor); drawCover(gb, state.pattern, boxes.back);
    g.filter = "none"; gb.filter = "none";
    // Şort ayrı katmanda düz renk: kavisli etekte şort dikdörtgeni formanın alt kısmını kesiyordu
    const gs = texShorts.getContext("2d", { willReadFrequently: true });
    gs.fillStyle = val("shorts-color") || `rgb(${solid.join(",")})`; gs.fillRect(0, 0, W, H);

    drawPrints(g, gb, gs, state.P);

    // Birleştirme: bükülmüş doku × gölge + sıcak parlaklık, ardından canlılık
    const tf = g.getImageData(0, 0, W, H).data, tb = gb.getImageData(0, 0, W, H).data, ts = gs.getImageData(0, 0, W, H).data;
    const out = new ImageData(W, H), o = out.data, b = A.base;
    const GL = [255, 238, 210], SAT = 1.45, LIFT = 1.12;
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
      const p = i * 4, reg = A.region[i], a = A.alpha[i];
      if (!reg || a === 0 || (noShorts && reg === 3)) { o[p + 3] = 0; continue; }
      if (A.dark[i] && reg < 4) { o[p] = b[p]; o[p + 1] = b[p + 1]; o[p + 2] = b[p + 2]; o[p + 3] = A.opaque ? Math.round(a * 255) : b[p + 3]; continue; }
      let r0, g0, b0;
      if (reg >= 4) [r0, g0, b0] = solid;
      else {
        const sx = Math.min(W - 1, Math.max(0, x + A.dispX[i])), sy = Math.min(H - 1, Math.max(0, y + A.dispY[i]));
        const t = reg === 2 ? tb : reg === 3 ? ts : tf; // her parça kendi katmanından
        const tq = (sy * W + sx) * 4; r0 = t[tq]; g0 = t[tq + 1]; b0 = t[tq + 2];
      }
      const s = A.shade[i], gl = A.gloss[i];
      let r = r0 * s, gg = g0 * s, bl = b0 * s;
      r += (GL[0] - r) * gl; gg += (GL[1] - gg) * gl; bl += (GL[2] - bl) * gl;
      const Y = 0.299 * r + 0.587 * gg + 0.114 * bl;
      r = (Y + (r - Y) * SAT) * LIFT; gg = (Y + (gg - Y) * SAT) * LIFT; bl = (Y + (bl - Y) * SAT) * LIFT;
      const m = A.opaque || b[p + 3] < 255 ? 1 : a;
      o[p] = Math.min(255, Math.max(0, r)) * m + b[p] * (1 - m);
      o[p + 1] = Math.min(255, Math.max(0, gg)) * m + b[p + 1] * (1 - m);
      o[p + 2] = Math.min(255, Math.max(0, bl)) * m + b[p + 2] * (1 - m);
      o[p + 3] = A.opaque ? Math.round(a * 255) : reg === 6 && b[p + 3] > 180 ? 255 : b[p + 3];
    }
    gar.getContext("2d").putImageData(out, 0, 0);

    // Sahne (gölgeler önbellekte); ürünler biraz küçültülüp zemine oturtulur
    // Çorap seçiliyse takım tam görünsün: forma + şort biraz küçülür, çorap şortun altına gelir
    const sockImg = state.socks[val("socks")];
    const kit = Boolean(sockImg) && !noShorts;
    const scale = kit ? 0.76 : 0.84, ox = (W - W * scale) / 2, oy = H * (kit ? 0.005 : 0.035);
    const map = (x, y) => [ox + x * scale, oy + y * scale];
    const sockBox = kit ? (() => {
      const [cx, top] = map((sx0 + sx1) / 2, sy1);
      const h = Math.min(H * 0.24, H * 0.965 - top - H * 0.012), w = (h * sockImg.naturalWidth) / sockImg.naturalHeight;
      return { x: cx - w / 2, y: top + H * 0.012, w, h };
    })() : null;
    const key = `${state.collar}|${noShorts}|${kit}`;
    if (state.sceneKey !== key) {
      const [bx0, , bx1, by1] = boxes.back;
      const [shX, shY0] = map((sx0 + sx1) / 2, noShorts ? boxes.front[3] : sy1);
      const shY = sockBox ? sockBox.y + sockBox.h : shY0;
      const [bkX, bkY] = map((bx0 + bx1) / 2, by1);
      const sc = state.sceneCanvas ||= Object.assign(document.createElement("canvas"), { width: W, height: H });
      const c = sc.getContext("2d");
      c.clearRect(0, 0, W, H);
      drawShadows(c, [[shX, Math.max(shY + H * 0.008, H * 0.8), (sx1 - sx0) * scale * 0.7, 1], [bkX, Math.max(shY, bkY + H * 0.1), (bx1 - bx0) * scale * 0.45, 0.45]]);
      c.save(); c.shadowColor = "rgba(0,0,0,.6)"; c.shadowBlur = W * 0.02; c.shadowOffsetY = H * 0.008;
      c.drawImage(gar, ox, oy, W * scale, H * scale); c.restore();
      state.sceneKey = key;
    }
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(state.sceneCanvas, 0, 0);
    ctx.drawImage(gar, ox, oy, W * scale, H * scale);
    if (sockBox) ctx.drawImage(sockImg, sockBox.x, sockBox.y, sockBox.w, sockBox.h);
    else drawSocks(ox + ((boxes.back[0] + boxes.back[2]) / 2) * scale, oy + boxes.back[3] * scale);
    // Ön / Arka görünüm çerçeveleri (0–1 arası): ön = forma + şort (+ çorap), arka = arka forma
    const [fx0, fy0] = map(Math.min(boxes.front[0], noShorts ? Infinity : sx0), boxes.front[1]);
    const [fx1, fy1] = map(Math.max(boxes.front[2], noShorts ? -Infinity : sx1), noShorts ? boxes.front[3] : Math.max(boxes.front[3], sy1));
    const [bx0, by0] = map(boxes.back[0], boxes.back[1]), [bx1, by1] = map(boxes.back[2], boxes.back[3]);
    state.frames = { on: [fx0 / W, fy0 / H, fx1 / W, (sockBox ? Math.max(fy1, sockBox.y + sockBox.h) : fy1) / H], arka: [bx0 / W, by0 / H, bx1 / W, by1 / H] };
    // Baskı alanlarının tuvaldeki yeri (0–1 arası): formanın üstündeki + işaretleri buraya konur
    const zone = (b) => { const [x, y] = map(b.x, b.y); return [x / W, y / H, (x + b.w * scale) / W, (y + b.h * scale) / H]; };
    state.zones = Object.fromEntries(Object.entries(state.P).map(([id, b]) => [id, zone(b)]));
    const F = state.frames;
    F.gogus = [F.on[0], F.on[1], F.on[2], Math.min(1, state.zones.sponsor[3] + 0.06)];
    applyView();
    form.dispatchEvent(new Event("forma-render"));
  }

  // Görünüm: kanvas CSS ile seçilen parçaya yakınlaştırılır (kaydedilen görsel her zaman tam takımdır)
  function applyView() {
    const f = state.frames?.[stage.dataset.view];
    view.style.clipPath = "";
    if (!f) { view.style.transform = ""; return; }
    view.style.transformOrigin = "0 0";
    if (state.catalog) {
      // Model görseli enine geniş: tuvalin karesine değil ekrandaki alana sığdırılır, Ön ve Arka'da yalnız o yüz görünür
      const name = stage.dataset.view, [x0, y0, x1, y1] = f, w = view.offsetWidth, h = view.offsetHeight, sw = stage.clientWidth, sh = stage.clientHeight;
      const phone = sw < 700, both = name === "takim", top = phone && both ? 50 : sh * 0.04, bottom = phone && both ? 6 : sh * 0.04;
      const s = Math.min(sw * 0.94 / (w * (x1 - x0)), (sh - top - bottom) / (h * (y1 - y0)), 3);
      // Telefonda tek yüz biraz solda durur, görünüm düğmeleri şort numarasını örtmez
      const cx = sw * (phone && !both ? 0.42 : 0.5), cy = top + (sh - top - bottom) / 2;
      const tx = (cx - view.offsetLeft) / w - s * (x0 + x1) / 2, ty = (cy - view.offsetTop) / h - s * (y0 + y1) / 2;
      view.style.transform = `translate(${(tx * 100).toFixed(2)}%, ${(ty * 100).toFixed(2)}%) scale(${s.toFixed(3)})`;
      const middle = (state.frames.on[2] + state.frames.arka[0]) * 50;
      if (!both) view.style.clipPath = name === "arka" ? `inset(0 0 0 ${middle}%)` : `inset(0 ${100 - middle}% 0 0)`;
      return;
    }
    const pad = 0.035, [x0, y0, x1, y1] = f;
    const s = Math.min(2.4, 1 / Math.max(x1 - x0 + pad * 2, y1 - y0 + pad * 2));
    const tx = Math.min(0, Math.max(1 - s, 0.5 - s * ((x0 + x1) / 2)));
    const ty = Math.min(0, Math.max(1 - s, 0.5 - s * ((y0 + y1) / 2)));
    view.style.transform = `translate(${(tx * 100).toFixed(2)}%, ${(ty * 100).toFixed(2)}%) scale(${s.toFixed(3)})`;
  }
  // Ekran döndüğünde görünüm yeniden sığdırılır, + işaretleri de yerine oturur
  new ResizeObserver(() => { if (state.catalog) { applyView(); form.dispatchEvent(new Event("forma-render")); } }).observe(stage);
  form.formaZones = () => state.zones || null;
  form.formaView = (name) => { stage.dataset.view = name; applyView(); };

  // Çorap seçiliyse arka formanın altında, zemine oturan küçük çorap görseli (seçilen renkte)
  const SOCK_COLORS = ["siyah", "beyaz", "mavi", "kirmizi", "yesil"];
  state.socks = {};
  const ensureSocks = (color) => {
    state.socksLoad ||= {};
    state.socksLoad[color] ||= loadImage(ASSETS + `corap-${color}.png`).then((img) => { state.socks[color] = img; schedule(); }).catch(() => { state.socksLoad[color] = null; });
  };
  function drawSocks(cx, backBottom) {
    const color = val("socks");
    if (!SOCK_COLORS.includes(color)) return;
    if (!state.socks[color]) { ensureSocks(color); return; }
    // Arka formanın eteğinin altındaki zemine sığacak boyda
    const s = state.socks[color], bottom = H * 0.975, h = Math.max(H * 0.12, Math.min(H * 0.2, bottom - backBottom - H * 0.015)), w = (h * s.naturalWidth) / s.naturalHeight;
    const sh = ctx.createRadialGradient(cx, bottom, 0, cx, bottom, w * 0.75);
    sh.addColorStop(0, "rgba(30,34,40,.4)"); sh.addColorStop(1, "rgba(30,34,40,0)");
    ctx.save();
    ctx.translate(cx, bottom); ctx.scale(1, 0.16); ctx.translate(-cx, -bottom);
    ctx.fillStyle = sh; ctx.beginPath(); ctx.arc(cx, bottom, w * 0.75, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.drawImage(s, cx - w / 2, bottom - h, w, h);
  }

  let queued = false;
  function schedule() {
    if (!state.ready || queued) return;
    queued = true;
    const run = () => { if (!queued) return; queued = false; render(); };
    requestAnimationFrame(run); setTimeout(run, 60);
  }
  let typing;
  const scheduleSoon = () => { clearTimeout(typing); typing = setTimeout(schedule, 250); };

  // Hazır desenler: büyük görseller seçilince indirilir, bellekte son dördü tutulur
  const patternImages = new Map();
  function patternImage(code) {
    const image = patternImages.get(code) || loadImage(`${ASSETS}desen/${code.toLowerCase()}.jpg`);
    patternImages.delete(code); patternImages.set(code, image);
    image.catch(() => patternImages.delete(code));
    if (patternImages.size > 4) patternImages.delete(patternImages.keys().next().value);
    return image;
  }

  // Branş, yaka, desen ya da renk değişince: gerekenler yüklenir, önizleme tek seferde çizilir.
  // Yükleme sürerken yeni seçim yapılırsa eskisi atılır.
  let request = 0;
  async function applyDesign() {
    const current = ++request, kind = mode(), code = val("pattern-code"), catalogKind = kind === "model" || kind === "photo";
    try {
      const slow = setTimeout(() => { if (current === request) say("Forma hazırlanıyor…"); }, 200);
      const [img] = await Promise.all([kind === "gallery" ? patternImage(code) : catalogKind && loadImage(kind === "model" ? `${ASSETS}model/${code.toLowerCase()}.webp` : `/assets/models/${code.toLowerCase()}.webp`), useCollar(mockupKey())]).finally(() => clearTimeout(slow));
      if (current !== request) return;
      state.catalog = catalogKind ? { kind, img, code } : null;
      if (catalogKind) state.patternCode = code;
      else if (kind === "gallery") setPattern(img, code);
      else if (kind === "color") applyColorModel();
      else customPattern();
      say(); schedule();
    } catch { if (current === request) say("Desen yüklenemedi. Tekrar seçebilirsin."); }
  }
  let changed = false; // ilk hazırlık sürerken yapılan seçim, hazır olunca uygulanır
  form.addEventListener("design-change", () => { if (state.ready) applyDesign(); else changed = true; });

  // ---------------------------------------------------------------------------
  // Form olayları
  // ---------------------------------------------------------------------------
  // Yüklenen logonun boş kenarlarını kırpar (saydam görselde saydam, diğerlerinde köşe rengindeki
  // zemin); böylece logo kutusunu boşlukla değil kendisiyle doldurur.
  function trimImage(img) {
    const w = img.naturalWidth, h = img.naturalHeight;
    if (!w || !h) return img;
    const s = Math.min(1, 600 / Math.max(w, h));
    const cw = Math.max(1, Math.round(w * s)), ch = Math.max(1, Math.round(h * s));
    const c = Object.assign(document.createElement("canvas"), { width: cw, height: ch });
    const g = c.getContext("2d", { willReadFrequently: true });
    g.drawImage(img, 0, 0, cw, ch);
    const d = g.getImageData(0, 0, cw, ch).data;
    const corners = [0, cw - 1, (ch - 1) * cw, ch * cw - 1].map((p) => p * 4);
    const alpha = corners.some((i) => d[i + 3] < 250);
    const [r0, g0, b0] = [d[0], d[1], d[2]];
    let x0 = cw, y0 = ch, x1 = -1, y1 = -1;
    for (let y = 0; y < ch; y++) {
      for (let x = 0; x < cw; x++) {
        const i = (y * cw + x) * 4;
        const empty = alpha ? d[i + 3] < 24 : Math.abs(d[i] - r0) + Math.abs(d[i + 1] - g0) + Math.abs(d[i + 2] - b0) < 48;
        if (empty) continue;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
    }
    if (x1 < 0 || (x1 - x0 > cw * 0.97 && y1 - y0 > ch * 0.97)) return img;
    const sx = Math.max(0, (x0 - 1) / s), sy = Math.max(0, (y0 - 1) / s);
    const sw = Math.min(w - sx, (x1 - x0 + 3) / s), sh = Math.min(h - sy, (y1 - y0 + 3) / s);
    const k2 = Math.min(1, 1200 / Math.max(sw, sh));
    const out = Object.assign(document.createElement("canvas"), { width: Math.round(sw * k2), height: Math.round(sh * k2) });
    out.getContext("2d").drawImage(img, sx, sy, sw, sh, 0, 0, out.width, out.height);
    return Object.assign(out, { naturalWidth: out.width, naturalHeight: out.height });
  }

  // Zemin temizleme (logo-zemin.js): yüklenen logo bir kez incelenir, seçim değiştikçe yeniden üretilir.
  // Seçimler form.logoLooks içindedir; sonuç hazır olunca "logo-ready" ile haber verilir.
  const logos = {};
  function inspectLogo(img, side = 1000) {
    const w = img.naturalWidth || 600, h = img.naturalHeight || 600, s = side > 1000 ? side / Math.max(w, h) : Math.min(1, side / Math.max(w, h));
    const c = Object.assign(document.createElement("canvas"), { width: Math.max(1, Math.round(w * s)), height: Math.max(1, Math.round(h * s)) });
    const g = c.getContext("2d", { willReadFrequently: true });
    g.drawImage(img, 0, 0, c.width, c.height);
    return { img, info: window.LogoZemin.analyse(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height) };
  }
  function dressLogo(name) {
    const entry = logos[name], look = form.logoLooks?.[name] || {}, { img, info } = entry;
    entry.look = look;
    if (info.kind === "busy" || (info.kind === "flat" && look.bg === false) || (info.kind === "clear" && !look.color)) state.uploads[name] = trimImage(img);
    else {
      const c = Object.assign(document.createElement("canvas"), { width: info.w, height: info.h, naturalWidth: info.w, naturalHeight: info.h });
      const color = look.color ? FM.hexToRgb(look.color) : null;
      c.getContext("2d").putImageData(new ImageData(window.LogoZemin.render(info, { ...look, color }), info.w, info.h), 0, 0);
      state.uploads[name] = trimImage(c);
    }
    entry.thumb = null;
  }
  form.formaLogo = (name) => {
    const entry = logos[name], art = state.uploads[name];
    if (!entry || !art) return null;
    if (!entry.thumb) {
      const s = Math.min(1, 160 / Math.max(art.naturalWidth || 160, art.naturalHeight || 160));
      const c = Object.assign(document.createElement("canvas"), { width: Math.max(1, Math.round((art.naturalWidth || 160) * s)), height: Math.max(1, Math.round((art.naturalHeight || 160) * s)) });
      c.getContext("2d").drawImage(art, 0, 0, c.width, c.height);
      entry.thumb = c.toDataURL();
    }
    const { kind, mono, holes } = entry.info;
    return { kind, mono: mono && `rgb(${mono.join(",")})`, holes, thumb: entry.thumb };
  };
  // Siparişe eklenecek zeminsiz (ya da rengi değiştirilmiş) logo: orijinalin çözünürlüğünde PNG, boş kenarları
  // kesilmiş. Önizlemeden büyük işlenir; en çok 2500 piksel, en çok 5 MB. Değişen bir şey yoksa null döner.
  form.formaCleanLogo = async (name) => {
    const entry = logos[name], file = el(name).files?.[0];
    if (!entry || !file) return null;
    const { img, info } = entry, look = form.logoLooks?.[name] || {};
    if (info.kind === "busy" || (info.kind === "flat" && look.bg === false) || (info.kind === "clear" && !look.color)) return null;
    const longest = Math.max(img.naturalWidth || 600, img.naturalHeight || 600);
    for (let side = file.type === "image/svg+xml" ? 2500 : Math.min(2500, longest); side >= 300; side = Math.round(side * 0.7)) {
      const art = inspectLogo(img, side).info;
      if (art.kind !== info.kind) continue;
      const pixels = window.LogoZemin.render({ ...art, mono: info.mono }, { ...look, color: look.color ? FM.hexToRgb(look.color) : null });
      let x0 = art.w, y0 = art.h, x1 = -1, y1 = -1;
      for (let i = 0; i < art.w * art.h; i++) {
        if (pixels[i * 4 + 3] < 8) continue;
        const x = i % art.w, y = (i - x) / art.w;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
      if (x1 < 0) return null;
      const c = Object.assign(document.createElement("canvas"), { width: x1 - x0 + 1, height: y1 - y0 + 1 });
      c.getContext("2d").putImageData(new ImageData(pixels, art.w, art.h), -x0, -y0);
      const blob = await new Promise((resolve) => c.toBlob(resolve, "image/png"));
      if (blob && blob.size <= 5 * 1024 * 1024) return new File([blob], `${file.name.replace(/\.[^.]+$/, "")}-zeminsiz-${c.width}x${c.height}.png`, { type: "image/png" });
    }
    return null;
  };
  form.addEventListener("design-detail", () => {
    for (const name of Object.keys(logos)) if (logos[name].look !== (form.logoLooks?.[name] || logos[name].look)) dressLogo(name);
  });

  for (const name of ["logo-left", "logo-right", "sponsor"]) {
    let request = 0;
    el(name).addEventListener("change", async (e) => {
      const token = ++request;
      const f = e.target.files?.[0];
      delete logos[name];
      if (!f || !f.type.startsWith("image/")) { delete state.uploads[name]; schedule(); return; }
      try {
        const img = await fileToImage(f);
        if (token !== request || el(name).files?.[0] !== f) return;
        logos[name] = inspectLogo(img);
        dressLogo(name);
      } catch { if (token === request) { delete logos[name]; delete state.uploads[name]; } }
      schedule();
      form.dispatchEvent(new CustomEvent("logo-ready", { detail: name }));
    });
  }
  // Özel üretimde desen yokken (ya da yüklenen desen kaldırılınca) forma desensiz beyazdır
  const plainPattern = () => {
    const plain = Object.assign(document.createElement("canvas"), { width: 16, height: 22, naturalWidth: 16, naturalHeight: 22 });
    const pg = plain.getContext("2d"); pg.fillStyle = "#f2f2f0"; pg.fillRect(0, 0, 16, 22);
    setPattern(plain, "Beyaz forma");
  };
  const customPattern = () => {
    if (state.custom) setPattern(state.custom, "Özel desen");
    else plainPattern();
  };
  let designRequest = 0;
  el("design").addEventListener("change", async (e) => {
    const request = ++designRequest;
    const f = [...(e.target.files || [])].find((file) => file.type.startsWith("image/") && file.type !== "image/svg+xml");
    let img = null;
    try { img = f ? await fileToImage(f) : null; } catch { say("Desen okunamadı"); }
    if (request !== designRequest) return;
    state.custom = img;
    if (state.ready && mode() === "upload") { customPattern(); schedule(); }
  });
  form.addEventListener("input", (e) => { if (e.target.name === "back-text" || e.target.name === "sponsor-text") scheduleSoon(); });
  // Yeniden yükleme gerektirmeyen seçimler: logo yerleri, yazılar, şort ve çorap
  form.addEventListener("design-detail", schedule);

  // Filigran: görselin piksellerine çapraz ve tekrarlı işlenir, sonradan kapatılabilecek ayrı bir katman değildir.
  // Beyaz yazının koyu kenarı vardır; hem açık hem koyu formada okunur.
  form.formaWatermark = (g, w, h) => {
    const size = Math.max(11, Math.min(w, h) / 24), text = "FORMA KUTUSU", reach = Math.hypot(w, h) / 2;
    g.save();
    g.translate(w / 2, h / 2); g.rotate(-Math.PI / 7);
    g.font = `800 ${size}px Unbounded, Manrope, sans-serif`;
    g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = size / 9;
    g.strokeStyle = "rgba(0,0,0,.26)"; g.fillStyle = "rgba(255,255,255,.4)";
    const stepX = g.measureText(text).width + size * 2, stepY = size * 2.9;
    for (let row = -Math.ceil(reach / stepY); row * stepY <= reach; row++) {
      for (let x = -Math.ceil(reach / stepX) * stepX + (row % 2 ? stepX / 2 : 0); x <= reach + stepX; x += stepX) {
        g.strokeText(text, x, row * stepY); g.fillText(text, x, row * stepY);
      }
    }
    g.restore();
  };
  const toJpeg = (canvas, name) => new Promise((resolve) => canvas.toBlob((blob) => resolve(blob ? new File([blob], name, { type: "image/jpeg" }) : null), "image/jpeg", 0.9));

  // Forma görseli. Müşteriye giden her kopya küçük ve filigranlıdır; { plain: true } yalnızca Forma Kutusu'nun
  // şifreyle açtığı sipariş dosyaları için filigransız ve tam boyutta üretir.
  form.formaPreview = async ({ plain = false } = {}) => {
    if (!state.ready) return null;
    // Bekleyen değişiklik varsa görsel onu da içersin; tuval şeffaf olduğundan JPEG'e zemin eklenir
    if (queued) { queued = false; render(); }
    const k = plain ? 1 : 800 / W, w = Math.round(W * k), h = Math.round(H * k);
    const out = Object.assign(document.createElement("canvas"), { width: w, height: h }), c = out.getContext("2d");
    c.save(); c.scale(k, k); drawBackdrop(c); c.drawImage(view, 0, 0); c.restore();
    if (!plain) form.formaWatermark(c, w, h);
    return toJpeg(out, `${(state.patternCode || "forma").replace(/\s+/g, "-")}-${plain ? "forma" : "onizleme"}.jpg`);
  };
  view.addEventListener("contextmenu", (event) => event.preventDefault()); // filigransız çalışma tuvali kaydedilmesin

  // ---------------------------------------------------------------------------
  // Başlatma
  // ---------------------------------------------------------------------------
  view.width = W; view.height = H;
  async function boot() {
    try {
      say("Forma hazırlanıyor…");
      const [left, right, sponsor] = await Promise.all([
        loadImage(ASSETS + "ornek-arma.png"), loadImage(ASSETS + "ornek-nora.png"), loadImage(ASSETS + "ornek-reklam.png"),
        loadFont("FIBA", ASSETS + "fiba.ttf"), loadFont("NoraNumara", ASSETS + "nora-numara.ttf"),
      ]);
      state.samples = { left, right, sponsor };
      await applyDesign();
      if (!state.analysis) throw new Error("Mockup yüklenemedi");
      state.ready = true;
      render();
      if (changed) applyDesign();
      warmUp();
    } catch {
      say("Önizleme bu tarayıcıda yüklenemedi; siparişini yine de gönderebilirsin.");
    }
  }
  // İlk çizimden sonra boşta: TR bayrağı ile diğer branş ve yakaların mockup'ları hazırlanır
  // (geçişler beklemesiz olsun diye)
  function warmUp() {
    const idle = window.requestIdleCallback || ((f) => setTimeout(f, 300));
    loadImage(ASSETS + "tr-bayrak.png").then((img) => { state.flag = img; if (isOn("logo-left-alt")) schedule(); }).catch(() => {});
    for (const type of Object.keys(MOCKUPS)) mockupImage(type).catch(() => {});
    const queue = ["Basketbol", "Voleybol"].filter((t) => !analyses[t]);
    const next = () => { const t = queue.shift(); if (t) prepare(t).catch(() => {}).then(() => idle(next)); };
    idle(next);
  }

  (window.requestIdleCallback || ((f) => setTimeout(f, 200)))(boot, { timeout: 1000 });
})();
