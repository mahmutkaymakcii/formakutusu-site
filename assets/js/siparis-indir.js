/*
  Forma Kutusu – sipariş sayfasındaki "Hepsini indir" düğmesi (functions/siparis/[[path]].js).
  Siparişin bütün dosyalarını tarayıcıda, bölüm adlarıyla klasörlere ayırıp tek ZIP yapar.
  Dosyalar sunucudan girişle gelir; bu kodun kendisi hiçbir dosyaya erişim vermez.
*/
(() => {
  "use strict";
  const TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
    for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
    return n >>> 0;
  });
  function crc32(bytes) {
    let crc = -1;
    for (let i = 0; i < bytes.length; i++) crc = TABLE[(crc ^ bytes[i]) & 255] ^ (crc >>> 8);
    return (crc ^ -1) >>> 0;
  }

  // Görseller zaten sıkıştırılmıştır; dosyalar olduğu gibi eklenir (yöntem 0)
  function zip(files, now = new Date()) {
    const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
    const date = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
    const parts = [], index = [];
    let offset = 0;
    for (const { path, bytes } of files) {
      const name = new TextEncoder().encode(path);
      // Ortak alanlar: sürüm, UTF-8 ad, yöntem, saat, tarih, denetim, boyutlar, ad uzunluğu
      const common = new DataView(new ArrayBuffer(26));
      [20, 0x0800, 0, time, date].forEach((value, i) => common.setUint16(i * 2, value, true));
      [crc32(bytes), bytes.length, bytes.length].forEach((value, i) => common.setUint32(10 + i * 4, value, true));
      common.setUint16(22, name.length, true);
      const tail = new DataView(new ArrayBuffer(14));
      tail.setUint32(10, offset, true);
      parts.push(new Uint8Array([0x50, 0x4b, 3, 4]), common, name, bytes);
      index.push(new Uint8Array([0x50, 0x4b, 1, 2, 20, 0]), common, tail, name);
      offset += 30 + name.length + bytes.length;
    }
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true);
    end.setUint16(8, files.length, true);
    end.setUint16(10, files.length, true);
    end.setUint32(12, index.reduce((sum, part) => sum + part.byteLength, 0), true);
    end.setUint32(16, offset, true);
    return new Blob([...parts, ...index, end], { type: "application/zip" });
  }

  if (typeof document === "undefined") { module.exports = { zip }; return; }

  for (const button of document.querySelectorAll("[data-zip]")) {
    button.hidden = false;
    const label = button.textContent;
    button.addEventListener("click", async () => {
      button.disabled = true;
      button.textContent = "Hazırlanıyor…";
      try {
        const links = [...document.querySelectorAll("a[data-file]")];
        const files = await Promise.all(links.map(async (link) => {
          const response = await fetch(link.href);
          if (!response.ok) throw new Error(String(response.status));
          return { path: link.dataset.file, bytes: new Uint8Array(await response.arrayBuffer()) };
        }));
        const url = URL.createObjectURL(zip(files));
        const link = Object.assign(document.createElement("a"), { href: url, download: button.dataset.zip });
        document.body.append(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 60000);
        button.textContent = label;
      } catch {
        button.textContent = "İndirilemedi, tekrar dene";
      }
      button.disabled = false;
    });
  }
})();
