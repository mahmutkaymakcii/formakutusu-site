/*
  Forma Kutusu – yüklenen logonun düz zeminini tarayıcıda temizler (kütüphanesiz, dosya hiçbir yere gitmez).
  analyse(): görselin kenarlarına bakar. "clear" = zemin zaten saydam, "flat" = tek renk zemin,
  "busy" = fotoğraf gibi karışık zemin (dokunulmaz).
  render(): seçime göre zeminsiz pikselleri üretir. Yalnızca önizleme içindir; siparişe orijinal dosya gider.
*/
(() => {
  "use strict";
  const median = (list) => list.sort((a, b) => a - b)[list.length >> 1];
  const clamp = (v) => Math.max(0, Math.min(1, v));

  // Logonun tek rengi: zeminden en uzak piksellerin ortancası
  function pickColor(d, pixels) {
    const step = Math.max(1, Math.floor(pixels.length / 4000)), channels = [[], [], []];
    for (let n = 0; n < pixels.length; n += step) for (let c = 0; c < 3; c++) channels[c].push(d[pixels[n] * 4 + c]);
    return channels.map(median);
  }

  function analyse(d, w, h) {
    const N = w * h, edge = [];
    for (let x = 0; x < w; x++) edge.push(x, (h - 1) * w + x);
    for (let y = 1; y < h - 1; y++) edge.push(y * w, y * w + w - 1);
    const base = { d, w, h, mono: null, holes: false };

    if (edge.filter((i) => d[i * 4 + 3] < 128).length > edge.length * 0.1) {
      const solid = [];
      for (let i = 0; i < N; i++) if (d[i * 4 + 3] > 200) solid.push(i);
      if (!solid.length) return { ...base, kind: "clear" };
      const color = pickColor(d, solid);
      const same = solid.filter((i) => Math.hypot(d[i * 4] - color[0], d[i * 4 + 1] - color[1], d[i * 4 + 2] - color[2]) < 40).length;
      return { ...base, kind: "clear", mono: same > solid.length * 0.96 ? color : null };
    }

    const bg = [0, 1, 2].map((c) => median(edge.map((i) => d[i * 4 + c])));
    const dist = new Float32Array(N);
    for (let i = 0, p = 0; i < N; i++, p += 4) dist[i] = Math.hypot(d[p] - bg[0], d[p + 1] - bg[1], d[p + 2] - bg[2]);
    // Logo kenara değebilir; yine de kenarın en az beşte dördü aynı renk olmalı
    const near = edge.map((i) => dist[i]).filter((v) => v < 42).sort((a, b) => a - b);
    if (near.length < edge.length * 0.8) return { ...base, kind: "busy" };
    const limit = Math.max(24, Math.min(56, near[Math.floor(near.length * 0.97)] * 1.4 + 14));

    // Kenardan başlayıp zemin renginde ilerle: 1 = dış zemin, 2 = logonun içinde kalan zemin rengi
    const zone = new Uint8Array(N), stack = new Int32Array(N);
    let top = 0;
    const visit = (i) => { if (!zone[i] && dist[i] <= limit) { zone[i] = 1; stack[top++] = i; } };
    edge.forEach(visit);
    while (top) {
      const i = stack[--top], x = i % w;
      if (x) visit(i - 1);
      if (x < w - 1) visit(i + 1);
      if (i >= w) visit(i - w);
      if (i < N - w) visit(i + w);
    }
    // Sıkıştırılmış JPEG'lerde logonun çevresinde kalan soluk, küçük lekeler de zemindir
    const seen = new Uint8Array(N), speck = Math.max(12, N * 0.00006);
    for (let start = 0; start < N; start++) {
      if (zone[start] || seen[start]) continue;
      let size = 0, strong = 0;
      seen[start] = 1; stack[0] = start; top = 1;
      while (size < top) {
        const i = stack[size++], x = i % w;
        if (dist[i] > strong) strong = dist[i];
        for (let dy = -w; dy <= w; dy += w) for (let dx = -1; dx <= 1; dx++) {
          const j = i + dy + dx;
          if (j >= 0 && j < N && x + dx >= 0 && x + dx < w && !zone[j] && !seen[j]) { seen[j] = 1; stack[top++] = j; }
        }
      }
      if (size <= speck && strong < limit * 2.5) while (top) zone[stack[--top]] = 1;
    }
    let inner = 0, far = 0;
    const logo = [];
    for (let i = 0; i < N; i++) {
      if (zone[i]) continue;
      if (dist[i] <= limit) { zone[i] = 2; inner++; } else { logo.push(i); if (dist[i] > far) far = dist[i]; }
    }
    if (logo.length < N * 0.002) return { ...base, kind: "busy" };

    // Tek renk logo: bütün pikseller zemin rengiyle logo rengi arasındaki çizgide, ara tonlar yalnızca kenar yumuşatması
    const color = pickColor(d, logo.filter((i) => dist[i] > far * 0.7));
    const v = color.map((c, n) => c - bg[n]), vv = v[0] ** 2 + v[1] ** 2 + v[2] ** 2;
    let off = 0, middle = 0, counted = 0;
    for (const i of logo) {
      const q = [d[i * 4] - bg[0], d[i * 4 + 1] - bg[1], d[i * 4 + 2] - bg[2]];
      const t = (q[0] * v[0] + q[1] * v[1] + q[2] * v[2]) / vv;
      if (Math.hypot(q[0] - t * v[0], q[1] - t * v[1], q[2] - t * v[2]) > 36) off++;
      if (t > 0.15) { counted++; if (t > 0.25 && t < 0.75) middle++; }
    }
    const mono = vv > 3600 && off < logo.length * 0.03 && middle < counted * 0.2 ? color : null;
    return { ...base, kind: "flat", mono, holes: inner > N * 0.0008, bg, dist, zone };
  }

  // look: { bg: false → orijinal zemin, holes: içte kalan zemin rengi de boşalsın mı, color: [r, g, b] tek renk logo için }
  function render(a, look = {}) {
    const { d, w, h, bg, mono } = a, N = w * h, out = new Uint8ClampedArray(d), color = mono && look.color;
    if (a.kind === "clear") {
      if (color) for (let p = 0; p < N * 4; p += 4) [out[p], out[p + 1], out[p + 2]] = color;
      return out;
    }
    if (a.kind === "busy" || look.bg === false) return out;
    const { dist, zone } = a, holes = look.holes ?? Boolean(mono), ink = color || mono;
    let part = null;
    if (mono) {
      const v = mono.map((c, n) => c - bg[n]), vv = v[0] ** 2 + v[1] ** 2 + v[2] ** 2;
      part = (p) => clamp((((d[p] - bg[0]) * v[0] + (d[p + 1] - bg[1]) * v[1] + (d[p + 2] - bg[2]) * v[2]) / vv - 0.12) / 0.8);
    }
    for (let i = 0, p = 0; i < N; i++, p += 4) {
      if (zone[i] === 1 || (holes && zone[i] === 2)) { out[p + 3] = 0; continue; }
      if (mono && holes) { [out[p], out[p + 1], out[p + 2]] = ink; out[p + 3] = 255 * part(p); continue; }
      // Kesilen kenarda zemin rengi karışmış pikseller: yandaki asıl renge çekilir, karışım kadar saydamlaşır
      const x = i % w, y = (i - x) / w;
      let cut = false, best = i;
      for (let dy = -3; dy <= 3; dy++) {
        const yy = y + dy;
        if (yy < 0 || yy >= h) continue;
        for (let dx = -3; dx <= 3; dx++) {
          const xx = x + dx;
          if (xx < 0 || xx >= w) continue;
          const j = yy * w + xx;
          if (zone[j] === 1 || (holes && zone[j] === 2)) { if (Math.abs(dx) < 3 && Math.abs(dy) < 3) cut = true; } else if (dist[j] > dist[best]) best = j;
        }
      }
      let source = p, alpha = 1;
      if (cut && best !== i) {
        const q = best * 4, v = [d[q] - bg[0], d[q + 1] - bg[1], d[q + 2] - bg[2]];
        const t = clamp(((d[p] - bg[0]) * v[0] + (d[p + 1] - bg[1]) * v[1] + (d[p + 2] - bg[2]) * v[2]) / (dist[best] ** 2));
        if (t < 0.92) { alpha = clamp((t - 0.08) / 0.84); source = q; }
      }
      const s = color ? part(source) : 0;
      for (let c = 0; c < 3; c++) out[p + c] = color ? bg[c] + (color[c] - bg[c]) * s : d[source + c];
      out[p + 3] = 255 * alpha;
    }
    return out;
  }

  const api = { analyse, render };
  if (typeof document === "undefined") module.exports = api; else window.LogoZemin = api;
})();
