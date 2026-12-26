/*
  Forma Kutusu – takım logosu oluşturucu (kütüphanesiz)
  svg(spec) seçimlere göre arma çizer: { template, symbol, name, year, letters, main, second }.
  Çıktı yalnızca dolgulu yollardan oluşur: yazılar da eğriye çevrilidir (harf eğrileri logo-harfler.js),
  dosya CorelDRAW ve Illustrator'da yazı tipi istemeden açılır, kontur kalınlığı ölçekte değişmez.
  Bütün şablon ve semboller Forma Kutusu için çizildi; dışarıdan alınmış çizim yoktur.
*/
(() => {
  "use strict";
  const FONTS = typeof document === "undefined" ? require("./logo-harfler.js") : window.LogoHarfler;
  const upper = (text) => String(text || "").toLocaleUpperCase("tr-TR");

  // ---------------------------------------------------------------------------
  // Yol araçları: yollar yalnızca M L Q C Z komutları ve mutlak koordinat kullanır
  // ---------------------------------------------------------------------------
  const n = (v) => String(Math.round(v * 100) / 100);
  const bend = (d, f) => d.replace(/(-?[\d.]+)[ ,](-?[\d.]+)/g, (_, x, y) => { const [u, v] = f(Number(x), Number(y)); return `${n(u)} ${n(v)}`; });
  const move = (d, x, y, sx = 1, sy = sx) => bend(d, (u, v) => [x + u * sx, y + v * sy]);
  const turn = (d, degrees, cx = 0, cy = 0) => {
    const a = degrees * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    return bend(d, (x, y) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]);
  };
  // Kenardan t kadar içeri (eksi: dışarı) alınmış kopya; b = şeklin sınırları
  const inset = (d, [x0, y0, x1, y1], t) => {
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, sx = 1 - 2 * t / (x1 - x0), sy = 1 - 2 * t / (y1 - y0);
    return bend(d, (x, y) => [cx + (x - cx) * sx, cy + (y - cy) * sy]);
  };
  const poly = (points) => `M${points.map((p) => `${n(p[0])} ${n(p[1])}`).join("L")}Z`;
  // Sağ yarısı verilen simetrik şekil (eksen x = 50)
  const both = (right) => poly([...right, ...right.filter(([x]) => x !== 50).reverse().map(([x, y]) => [100 - x, y])]);
  const pair = (d) => d + bend(d, (x, y) => [100 - x, y]);
  const rect = (x, y, w, h) => poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);
  const circle = (cx, cy, r) => {
    const k = r * 0.5523, p = (x, y) => `${n(cx + x)} ${n(cy + y)}`;
    return `M${p(r, 0)}C${p(r, k)} ${p(k, r)} ${p(0, r)}C${p(-k, r)} ${p(-r, k)} ${p(-r, 0)}C${p(-r, -k)} ${p(-k, -r)} ${p(0, -r)}C${p(k, -r)} ${p(r, -k)} ${p(r, 0)}Z`;
  };
  const star = (cx, cy, r, inner = 0.4) => poly(Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * inner : r;
    return [cx + q * Math.cos(a), cy + q * Math.sin(a)];
  }));
  // a'dan b'ye, c'ye doğru kavisli, w kalınlığında şerit
  const band = (a, c, b, w) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), x = -(b[1] - a[1]) / l * w / 2, y = (b[0] - a[0]) / l * w / 2;
    const p = (q, s) => `${n(q[0] + x * s)} ${n(q[1] + y * s)}`;
    return `M${p(a, 1)}Q${p(c, 1)} ${p(b, 1)}L${p(b, -1)}Q${p(c, -1)} ${p(a, -1)}Z`;
  };

  // ---------------------------------------------------------------------------
  // Semboller: 100 × 100 alanda. "i" sembol rengi, "c" zemin rengi (sembolün içindeki boşluklar)
  // ---------------------------------------------------------------------------
  function football() {
    const g = (1 + Math.sqrt(5)) / 2, tips = [];
    for (const a of [-1, 1]) for (const b of [-g, g]) tips.push([0, a, b], [a, b, 0], [b, 0, a]);
    // Bir beşgen tam karşıya baksın
    const tilt = Math.atan2(1, g), c = Math.cos(tilt), s = Math.sin(tilt), len = Math.hypot(1, g);
    const v = tips.map(([x, y, z]) => [x / len, (y * c - z * s) / len, (y * s + z * c) / len]);
    const near = (p) => v.filter((q) => { const d = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); return d > 0.1 && d < 1.2; });
    const third = (p, q) => { const m = p.map((x, i) => (x * 2 + q[i]) / 3), l = Math.hypot(...m); return m.map((x) => x / l); };
    const flat = ([x, y]) => [50 + 48 * x, 50 - 48 * y];
    // Topun arkasına geçen köşeler kenarda kesilir
    const rim = (p, q) => { const t = p[2] / (p[2] - q[2]), x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t, l = Math.hypot(x, y); return [x / l, y / l, 0]; };
    let patches = "", seams = "";
    for (const p of v) {
      const ring = near(p).map((q) => third(p, q));
      const up = Math.abs(p[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
      const e = cross(up, p), f = cross(p, e), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
      ring.sort((a, b) => Math.atan2(dot(a, f), dot(a, e)) - Math.atan2(dot(b, f), dot(b, e)));
      const shown = ring.flatMap((q, i) => { const next = ring[(i + 1) % 5]; return [...(q[2] >= 0 ? [q] : []), ...(q[2] * next[2] < 0 ? [rim(q, next)] : [])]; });
      if (shown.length > 2) patches += poly(shown.map(flat));
    }
    for (const p of v) for (const q of near(p)) {
      if (v.indexOf(p) > v.indexOf(q)) continue;
      let a = third(p, q), b = third(q, p);
      if (a[2] < 0 && b[2] < 0) continue;
      if (a[2] < 0) a = rim(b, a); else if (b[2] < 0) b = rim(a, b);
      const [x, y] = [flat(a), flat(b)];
      if (Math.hypot(x[0] - y[0], x[1] - y[1]) > 2) seams += band(x, [(x[0] + y[0]) / 2, (x[1] + y[1]) / 2], y, 2.6);
    }
    return [["i", circle(50, 50, 49)], ["c", patches + seams]];
  }
  const volleyball = () => {
    const third = band([50, 50], [47, 22], [70, 3], 3.4) + band([54, 23], [75, 25], [92, 27], 3.2) + band([50, 37], [75, 43], [98, 46], 3.2);
    return [["i", circle(50, 50, 49)], ["c", third + turn(third, 120, 50, 50) + turn(third, 240, 50, 50)]];
  };
  const SYMBOLS = {
    harf: ["Baş harfler", null],
    futbol: ["Futbol topu", football],
    basketbol: ["Basketbol topu", () => [["i", circle(50, 50, 49)], ["c", band([50, 0], [50, 50], [50, 100], 3.4) + band([0, 50], [50, 50], [100, 50], 3.4) + band([16, 12], [54, 50], [16, 88], 3.4) + band([84, 12], [46, 50], [84, 88], 3.4)]]],
    voleybol: ["Voleybol topu", volleyball],
    kartal: ["Kartal", () => [
      ["i", "M60 17C78 15 95 27 97 58C91 49 84 46 74 47L64 48L80 53C78 61 72 64 63 63C62 73 66 84 76 96L58 88L54 99L43 87L33 96L29 80L15 86L17 69L3 69L12 56L1 48L14 42L7 29L24 29C32 14 46 12 60 17Z"],
      ["c", "M46 34L69 35C69 41 63 43 58 41ZM76 33C80 34 83 37 84 40L76 38ZM26 40L44 47L30 48L42 58L27 59L43 70L30 71L50 82L40 62L48 60L38 51L50 50Z"],
    ]],
    aslan: ["Aslan", () => [
      ["i", both([[50, 1], [59, 8], [70, 4], [75, 14], [88, 14], [87, 27], [98, 34], [91, 45], [98, 57], [88, 64], [89, 78], [76, 80], [71, 92], [60, 89], [50, 99]])],
      ["c", both([[50, 20], [58, 23], [67, 19], [76, 24], [77, 34], [73, 40], [74, 52], [68, 66], [61, 78], [50, 84]])],
      ["i", pair(poly([[54, 41], [70, 33], [69, 40], [65, 46], [58, 46]])) + both([[50, 26], [54, 34], [53, 54], [60, 57], [56, 63], [52, 66], [52, 70], [62, 67], [58, 75], [50, 78]]) + pair(poly([[69, 24], [73, 27], [72, 32], [66, 27]]))],
    ]],
    kurt: ["Kurt", () => [
      ["i", both([[50, 25], [60, 21], [74, 0], [82, 30], [95, 48], [87, 51], [92, 62], [81, 64], [82, 74], [70, 75], [60, 93], [50, 99]])],
      ["c", pair(poly([[72, 11], [75, 28], [65, 24]])) + pair(poly([[57, 50], [75, 41], [72, 50], [64, 54]])) + pair(poly([[56, 57], [66, 60], [78, 57], [67, 67], [60, 80]])) + both([[50, 78], [57, 78], [55, 84], [50, 87]]) + both([[50, 30], [53, 38], [50, 52]])],
    ]],
    boga: ["Boğa", () => [
      ["i", `M50 24L62 22C80 26 91 18 91 3C103 22 95 41 75 43L90 48L83 57L71 56L66 78L61 91L50 95L39 91L34 78L29 56L17 57L10 48L25 43C5 41 -3 22 9 3C9 18 20 26 38 22Z`],
      ["c", pair(poly([[56, 52], [68, 46], [66, 54], [60, 57]])) + pair(poly([[53, 80], [60, 77], [59, 84], [55, 85]])) + both([[50, 28], [57, 33], [50, 46]]) + pair(poly([[55, 62], [62, 62], [57, 73]]))],
    ]],
    baykus: ["Baykuş", () => [
      ["i", "M50 17L64 15L84 3C82 15 85 25 87 38C91 64 80 90 50 99C20 90 9 64 13 38C15 25 18 15 16 3L36 15Z"],
      ["c", circle(33, 38, 14) + circle(67, 38, 14) + both([[50, 45], [57, 53], [50, 64]]) + both([[50, 73], [61, 67], [61, 71], [50, 78]]) + pair(poly([[64, 66], [76, 58], [76, 62], [64, 70]])) + both([[50, 84], [61, 78], [61, 82], [50, 89]]) + pair(poly([[64, 77], [74, 70], [73, 74], [64, 81]]))],
      ["i", circle(35, 38, 7) + circle(65, 38, 7)],
    ]],
    yildiz: ["Yıldız", () => [["i", star(50, 54, 52)]]],
    ay: ["Ay yıldız", () => [["i", "M64 14C54 5 39 3 27 9C10 17 1 33 1 50C1 67 10 83 27 91C39 97 54 95 64 86C46 89 24 74 24 50C24 26 46 11 64 14Z" + turn(star(73, 50, 25), -18, 73, 50)]]],
    tac: ["Taç", () => [["i", both([[50, 14], [66, 48], [92, 24], [84, 74], [50, 74]]) + rect(16, 80, 68, 10) + circle(50, 10, 7) + circle(93, 20, 6) + circle(7, 20, 6)]]],
    simsek: ["Şimşek", () => [["i", poly([[62, 0], [16, 56], [46, 56], [34, 100], [84, 38], [53, 38]])]]],
    alev: ["Alev", () => [
      ["i", "M54 0C58 20 84 34 84 64C84 86 69 100 50 100C31 100 16 86 16 65C16 48 27 40 31 25C37 30 40 36 41 43C50 33 55 17 54 0Z"],
      ["c", "M53 50C55 62 68 67 67 80C66 89 59 94 50 94C41 94 34 88 34 79C34 70 40 67 42 60C45 62 47 65 48 68C51 63 53 57 53 50Z"],
    ]],
    dag: ["Dağ", () => [
      ["i", poly([[42, 10], [62, 45], [71, 32], [100, 88], [0, 88]])],
      ["c", poly([[42, 24], [52, 42], [45, 40], [40, 48], [35, 41], [31, 45]]) + poly([[71, 45], [79, 60], [72, 56], [66, 62], [64, 56]]) + poly([[62, 45], [65, 51], [52, 88], [47, 88]])],
    ]],
    kitap: ["Kitap", () => [["i", pair("M53 30C66 18 82 16 98 20L98 78C82 75 66 77 53 88Z") + star(50, 11, 12)], ["c", pair(band([61, 39], [75, 30], [90, 31], 4) + band([61, 53], [75, 44], [90, 45], 4) + band([61, 67], [75, 58], [90, 59], 4))]]],
    mesale: ["Meşale", () => [
      ["i", "M53 0C55 14 74 22 72 38C71 46 65 50 60 50L40 50C33 49 28 43 29 35C30 26 38 24 40 14C44 17 46 20 47 24C51 17 53 9 53 0Z" + poly([[26, 54], [74, 54], [69, 65], [31, 65]]) + poly([[38, 69], [62, 69], [54, 100], [46, 100]])],
      ["c", "M52 26C53 33 60 34 59 41C58 45 55 47 50 47C45 47 41 44 42 40C42 36 45 36 46 32C48 33 49 34 49 36C51 33 52 30 52 26Z"],
    ]],
    kep: ["Kep", () => [["i", poly([[50, 14], [100, 37], [50, 60], [0, 37]]) + "M22 53L50 66L78 53L78 72C66 84 34 84 22 72Z" + poly([[90, 44], [94, 42], [94, 70], [90, 70]]) + poly([[92, 68], [98, 86], [86, 86]])]]],
  };

  // ---------------------------------------------------------------------------
  // Yazı: harfler eğri olarak dizilir. size = büyük harf yüksekliği
  // ---------------------------------------------------------------------------
  const clean = (text) => upper(text).replace(/[^ABCÇDEFGĞHIİJKLMNOÖPQRSŞTUÜVWXYZÂÎÛ0-9.\-&'/ ]/g, "").replace(/\s+/g, " ").trim();
  const SPACE = 230;
  function letters(text, font, size, space = 0) {
    const f = FONTS[font], k = size / f.cap, list = [];
    let x = 0;
    [...text].forEach((c, i) => {
      if (c === " ") { x += SPACE * k; return; }
      const [w, d] = f.g[c];
      x += (f.k[text[i - 1] + c] || 0) * k;
      list.push({ d, x, w: w * k, k });
      x += w * k + space * size;
    });
    return { list, width: x - space * size };
  }
  const setLine = (text, font, size, cx, base, squeeze = 1) => {
    const { list, width } = letters(text, font, size, 0.02);
    return list.map(({ d, x, k }) => move(d, cx + (x - width / 2) * squeeze, base, k * squeeze, k)).join("");
  };
  // Kutuya sığan en büyük yazı: gerekirse iki satıra bölünür (toplam yükseklik h2), en çok %18 daraltılır
  function fitText(text, font, { cx, cy, w, h, lines = 2, h2 = h, w2 = w }) {
    if (!text) return "";
    const words = text.split(" "), options = [[text]];
    if (lines > 1) for (let i = 1; i < words.length; i++) options.push([words.slice(0, i).join(" "), words.slice(i).join(" ")]);
    let best = null;
    for (const rows of options) {
      const two = rows.length > 1, cap = two ? h2 / 2.42 : h;
      const size = Math.min(cap, ...rows.map((row, i) => (i ? w2 : w) / 0.82 / letters(row, font, 1, 0.02).width));
      const uneven = two ? Math.abs(rows[0].length - rows[1].length) : 0;
      if (!best || size > best.size * 1.02 || (size > best.size * 0.98 && uneven < best.uneven)) best = { rows, size, two, uneven };
    }
    const { rows, size, two } = best, step = size * 1.42;
    return rows.map((row, i) => {
      const width = letters(row, font, size, 0.02).width, room = i ? w2 : w;
      return setLine(row, font, size, cx, cy + size / 2 + (two ? (i - 0.5) * step : 0), Math.min(1, room / width));
    }).join("");
  }
  // Çember üzerinde yazı: r = harflerin oturduğu çizgi, low = alttan okunan yazı, span = en çok kaç derece
  function arcText(text, font, { cx, cy, r, size, span, low = false }) {
    const room = span * Math.PI / 180 * r;
    let line = letters(text, font, size, 0.06);
    if (line.width > room) line = letters(text, font, size * room / line.width, 0.06);
    return line.list.map(({ d, x, w, k }) => {
      const a = (x + w / 2 - line.width / 2) / r * 180 / Math.PI;
      return turn(move(d, cx - w / 2, low ? cy + r : cy - r, k), low ? -a : a, cx, cy);
    }).join("");
  }

  // ---------------------------------------------------------------------------
  // Renkler
  // ---------------------------------------------------------------------------
  const light = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.04 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrast = (a, b) => { const [x, y] = [light(a), light(b)]; return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const inkOn = (hex) => (contrast(hex, "#ffffff") >= 2.6 ? "#ffffff" : "#111111");

  // ---------------------------------------------------------------------------
  // Şablonlar. Her biri [renk, yol] listesi döndürür. k: a ana renk, b ikinci renk, c yazı rengi, onB ikinci rengin üstündeki yazı
  // ---------------------------------------------------------------------------
  const SANS = "sade", SLAB = "kolej";
  const SHIELD = "M0 22C75 22 145 16 200 0C255 16 325 22 400 22L400 235C400 345 310 425 200 475C90 425 0 345 0 235Z", SHIELD_BOX = [0, 0, 400, 475];
  const FLAT = "M0 0L400 0L400 275C400 365 305 425 200 480C95 425 0 365 0 275Z", FLAT_BOX = [0, 0, 400, 480];
  const ANGLE = poly([[0, 46], [200, 0], [400, 46], [400, 318], [200, 480], [0, 318]]), ANGLE_BOX = [0, 0, 400, 480];
  const HEX = poly([[200, 0], [400, 112], [400, 348], [200, 460], [0, 348], [0, 112]]), HEX_BOX = [0, 0, 400, 460];
  // Dış kenar ana renk, içinde ince ikinci renk çizgi, sonra zemin: hangi renk formaya konursa konsun kenar seçilir
  const frame = (shape, box, k, edge = 7, line = 9) => [[k.a, shape], [k.b, inset(shape, box, edge)], [k.a, inset(shape, box, edge + line)]];
  const below = (d, y) => bend(d, (u, v) => [u, Math.max(v, y)]);
  function symbol(spec, x, y, size, ink, field) {
    if (spec.symbol === "harf") return [[ink, fitText(spec.initials, SLAB, { cx: x + size / 2, cy: y + size / 2, w: size * 1.18, h: size * 0.74, lines: 1 })]];
    return SYMBOLS[spec.symbol][1]().map(([role, d]) => [role === "i" ? ink : field, move(d, x, y, size / 100)]);
  }
  const year = (spec, font, at) => (spec.year ? fitText(spec.year, font, { lines: 1, ...at }) : "");
  // Uçları kıvrık şerit; arch: ortası yukarı kalkan kavis
  function ribbon(spec, k, { cy, w, h, arch = 0, font = SANS, tail = 34 }) {
    const x0 = 200 - w / 2, x1 = 200 + w / 2, y0 = cy - h / 2, y1 = cy + h / 2, drop = h * 0.24;
    const curve = (d) => bend(d, (x, y) => [x, y + arch * ((x - 200) / (w / 2)) ** 2]);
    const strip = (grow) => curve(`M${n(x0 - grow)} ${n(y0 - grow)}Q200 ${n(y0 - grow)} ${n(x1 + grow)} ${n(y0 - grow)}L${n(x1 + grow)} ${n(y1 + grow)}Q200 ${n(y1 + grow)} ${n(x0 - grow)} ${n(y1 + grow)}Z`);
    const mirror = (d) => d + bend(d, (x, y) => [400 - x, y]);
    const tails = (g) => mirror(curve(poly([[x0 - tail - g, y0 + drop - g], [x0 + 30 + g, y0 + drop - g], [x0 + 30 + g, y1 + drop + g], [x0 - tail - g, y1 + drop + g], [x0 - tail + h * 0.3 - g, cy + drop]])));
    const fold = mirror(curve(poly([[x0, y1], [x0 + 30, y1], [x0 + 30, y1 + drop]])));
    return [[k.a, tails(7)], [k.b, tails(0)], [k.a, strip(7)], [k.a, fold], [k.b, strip(0)], [k.onB, curve(fitText(spec.name, font, { cx: 200, cy, w: w - 34, h: h * 0.52, h2: h * 0.7 }))]];
  }
  // Defne dalları: alttan yukarı doğru, her düğümde içe ve dışa bir yaprak, uçta tek yaprak
  function laurel(cx, cy, r, leaf, from, to, count) {
    const blade = (l) => `M0 0C${n(l * 0.22)} ${n(-l * 0.3)} ${n(l * 0.68)} ${n(-l * 0.3)} ${n(l)} 0C${n(l * 0.68)} ${n(l * 0.3)} ${n(l * 0.22)} ${n(l * 0.3)} 0 0Z`;
    let d = "";
    for (let i = 0; i < count; i++) {
      const a = from + (to - from) * i / (count - 1), l = leaf * (1 - i * 0.05);
      for (const tilt of i === count - 1 ? [-8] : [-46, 34]) d += turn(move(turn(blade(l), tilt), cx, cy + r + Math.sign(tilt) * 2.5), -a, cx, cy);
    }
    return d + bend(d, (x, y) => [2 * cx - x, y]);
  }
  // Kalkanın alt kenarının x'teki yüksekliği (çizgili zemin için)
  function floor(x) {
    const u = Math.abs(x - 200) / 200;
    let lo = 0, hi = 1;
    for (let i = 0; i < 24; i++) { const t = (lo + hi) / 2, q = 1 - t, v = (3 * q * q * t * 110 + 3 * q * t * t * 200 + t ** 3 * 200) / 200; if (v < u) lo = t; else hi = t; }
    const q = 1 - lo;
    return q ** 3 * 475 + 3 * q * q * lo * 425 + 3 * q * lo * lo * 345 + lo ** 3 * 235;
  }

  const TEMPLATES = {
    kalkan: ["Klasik kalkan", [0, 0, 400, 475], (s, k) => [
      ...frame(SHIELD, SHIELD_BOX, k),
      [k.b, inset(SHIELD, SHIELD_BOX, 15)], [k.a, below(inset(SHIELD, SHIELD_BOX, 16), 142)],
      [k.onB, fitText(s.name, SANS, { cx: 200, cy: 86, w: 318, h: 60, h2: 78 })],
      ...symbol(s, 112, s.year ? 166 : 178, s.year ? 176 : 190, k.c, k.a),
      [k.b, year(s, SANS, { cx: 200, cy: 388, w: 110, h: 34 })],
    ]],
    rozet: ["Rozet", [0, 0, 400, 400], (s, k) => [
      [k.a, circle(200, 200, 200)], [k.b, circle(200, 200, 193)], [k.a, circle(200, 200, 184)], [k.b, circle(200, 200, 125)], [k.c, circle(200, 200, 117)],
      ...symbol(s, 127, 127, 146, k.a, k.c),
      [k.c, arcText(s.name, SANS, { cx: 200, cy: 200, r: 139, size: 32, span: s.year ? 218 : 250 })],
      ...(s.year ? [[k.c, arcText(s.year, SANS, { cx: 200, cy: 200, r: 170, size: 30, span: 70, low: true })], [k.b, [-1, 1].map((q) => turn(star(200, 354, 13), q * 48, 200, 200)).join("")]] : [[k.b, star(200, 354, 17) + [-1, 1].map((q) => turn(star(200, 354, 12), q * 16, 200, 200)).join("")]]),
    ]],
    kurdele: ["Kurdeleli", [-42, 0, 484, 480], (s, k) => [
      ...frame(FLAT, FLAT_BOX, k),
      ...symbol(s, 108, 44, 184, k.c, k.a),
      [k.b, year(s, SANS, { cx: 200, cy: 402, w: 96, h: 32 })],
      ...ribbon(s, k, { cy: 296, w: 396, h: 88, arch: 16 }),
    ]],
    cizgili: ["Çizgili", [0, 0, 400, 475], (s, k) => {
      const [cx, cy, sx, sy] = [200, 237.5, 1 - 30 / 400, 1 - 30 / 475], fit = (x, y) => [cx + (x - cx) * sx, cy + (y - cy) * sy];
      const stripe = (x0, x1) => poly([fit(x0, 140), fit(x1, 140), ...Array.from({ length: 9 }, (_, i) => { const x = x1 + (x0 - x1) * i / 8; return fit(x, floor(x)); })]);
      return [
        ...frame(SHIELD, SHIELD_BOX, k),
        [k.b, [0, 2, 4, 6].map((i) => stripe(i * 400 / 7, (i + 1) * 400 / 7)).join("")],
        [k.c, fitText(s.name, SANS, { cx: 200, cy: 86, w: 318, h: 60, h2: 78 })],
        [k.b, rect(16, 139, 368, 8)],
        [k.a, circle(200, 276, 110)], [k.b, circle(200, 276, 102)], [k.a, circle(200, 276, 94)],
        ...(s.year ? [...symbol(s, 142, 202, 116, k.c, k.a), [k.b, year(s, SANS, { cx: 200, cy: 340, w: 70, h: 24 })]] : symbol(s, 136, 212, 128, k.c, k.a)),
      ];
    }],
    altigen: ["Altıgen", [-22, 0, 444, 460], (s, k) => [
      ...frame(HEX, HEX_BOX, k),
      ...symbol(s, 122, 50, 156, k.c, k.a),
      [k.a, rect(-22, 228, 444, 108)], [k.b, rect(-14, 236, 428, 92)],
      [k.onB, fitText(s.name, SANS, { cx: 200, cy: 283, w: 396, h: 54, h2: 72 })],
      ...(s.year ? [[k.b, year(s, SANS, { cx: 200, cy: 372, w: 100, h: 34 })]] : [[k.b, star(200, 376, 22)]]),
    ]],
    ok: ["Köşeli", [0, 0, 400, 480], (s, k) => {
      const chevron = (y, h) => poly([[16, y], [200, y + 149], [384, y], [384, y + h], [200, y + h + 149], [16, y + h]]);
      return [
        ...frame(ANGLE, ANGLE_BOX, k),
        [k.b, chevron(238, 14) + chevron(266, 34)],
        ...(s.year ? [...symbol(s, 134, 154, 132, k.c, k.a), [k.b, year(s, SANS, { cx: 200, cy: 318, w: 90, h: 30 })]] : symbol(s, 122, 162, 156, k.c, k.a)),
        [k.c, fitText(s.name, SANS, { cx: 200, cy: 102, w: 330, h: 60, h2: 78 })],
      ];
    }],
    bant: ["Bantlı daire", [-24, 0, 448, 400], (s, k) => [
      [k.a, circle(200, 200, 200)], [k.b, circle(200, 200, 193)], [k.a, circle(200, 200, 184)],
      ...symbol(s, 131, 34, 138, k.c, k.a),
      [k.a, rect(-24, 186, 448, 104)], [k.b, rect(-16, 194, 432, 88)],
      [k.onB, fitText(s.name, SANS, { cx: 200, cy: 239, w: 400, h: 52, h2: 70 })],
      ...(s.year ? [[k.c, year(s, SANS, { cx: 200, cy: 329, w: 130, h: 40 })]] : [[k.b, star(200, 330, 20) + star(150, 322, 14) + star(250, 322, 14)]]),
    ]],
    defne: ["Defne", [-10, 0, 420, 452], (s, k) => [
      [k.a, circle(200, 200, 200)], [k.b, circle(200, 200, 193)], [k.a, circle(200, 200, 186)],
      [k.b, laurel(200, 200, 142, 40, 40, 158, 8)],
      ...symbol(s, 128, 104, 144, k.c, k.a),
      ...(s.year ? [[k.b, year(s, SLAB, { cx: 200, cy: 284, w: 100, h: 28 })]] : []),
      ...ribbon(s, k, { cy: 366, w: 352, h: 84, arch: -14, font: SLAB, tail: 26 }),
    ]],
    kolej: ["Kolej", [-42, 0, 484, 480], (s, k) => [
      ...frame(FLAT, FLAT_BOX, k),
      [k.b, below(inset(FLAT, FLAT_BOX, 15), 268)],
      [k.c, fitText(s.initials, SLAB, { cx: 200, cy: 128, w: 300, h: 150, lines: 1 })],
      ...ribbon(s, { ...k, b: k.c, onB: k.a }, { cy: 262, w: 396, h: 84, arch: -12, font: SLAB }),
      ...(s.symbol === "harf" ? [[k.onB, year(s, SLAB, { cx: 200, cy: 372, w: 130, h: 40 })]] : symbol(s, 153, 322, 94, k.onB, k.b)),
      // Yıl sembolün iki yanına bölünür: 19 (sembol) 87
      ...(s.symbol !== "harf" && s.year ? [[k.onB, [s.year.slice(0, 2), s.year.slice(2)].map((part, i) => fitText(part, SLAB, { cx: i ? 288 : 112, cy: 352, w: 60, h: 30, lines: 1 })).join("")]] : []),
    ]],
    modern: ["Modern", [0, 0, 400, 400], (s, k) => [
      [k.a, circle(200, 200, 200)], [k.b, circle(200, 200, 190)], [k.a, circle(200, 200, 176)],
      ...symbol(s, 118, 62, 164, k.c, k.a),
      [k.c, fitText(s.name, SANS, { cx: 200, cy: 278, w: 270, w2: 226, h: 60, h2: 72 })],
      [k.b, year(s, SANS, { cx: 200, cy: 341, w: 80, h: 22 })],
    ]],
  };

  // Baş harfler: en çok üç kelimenin ilk harfi; "75. Yıl" gibi sayılar atlanır
  function initials(name) {
    const words = name.split(" ").map((word) => word.replace(/^[.\-&'/]+/, "")).filter(Boolean), named = words.filter((word) => !/^\d/.test(word));
    return (named.length ? named : words).slice(0, 3).map((word) => word[0]).join("");
  }
  const isHex = (value) => /^#[0-9a-f]{6}$/i.test(value || "");
  const valid = (spec) => Boolean(spec && Object.hasOwn(TEMPLATES, spec.template) && Object.hasOwn(SYMBOLS, spec.symbol) && isHex(spec.main) && isHex(spec.second) && clean(spec.name));

  function svg(spec) {
    const name = clean(spec.name).slice(0, 34), s = { ...spec, name, initials: clean(spec.letters).replace(/ /g, "").slice(0, 3) || initials(name), year: String(spec.year || "").replace(/\D/g, "").slice(0, 4) };
    const a = s.main, c = inkOn(a), b = contrast(a, s.second) >= 1.5 ? s.second : c;
    const [, [x, y, w, h], draw] = TEMPLATES[s.template];
    const paths = draw(s, { a, b, c, onB: b === a ? c : contrast(b, a) >= 3 ? a : inkOn(b) }).filter(([, d]) => d);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${w * 4}" height="${h * 4}">${paths.map(([color, d]) => `<path fill="${color}" d="${d}"/>`).join("")}</svg>`;
  }

  // Seçim kartı için tek sembol
  const symbolSvg = (id, letters, ink, field) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-10 -10 120 120" aria-hidden="true">${symbol({ symbol: id, initials: letters }, 0, 0, 100, ink, field).map(([color, d]) => `<path fill="${color}" d="${d}"/>`).join("")}</svg>`;

  const api = { symbolSvg, TEMPLATES, SYMBOLS, svg, clean, initials: (name) => initials(clean(name)), valid };
  if (typeof document === "undefined") module.exports = api; else window.LogoOlustur = api;
})();
