#!/usr/bin/env python3
"""Yeni futbol modeli hazırlar: bir JPG (katalog görseli) ve bir PNG (baskısız, zeminsiz ön + arka takım).

  python3 tools/model-hazirla.py FK-101 Futbol_Desen1.jpg Futbol_Desen1.png --font <Poppins klasörü>

Çıktı: assets/models/fk-101.webp (katalog), assets/onizleme/model/fk-101.webp (tasarım aracı) ve
fk-101-k.webp (küçük kart).
Ardından assets/data/models.json dosyasına kayıt eklenir ("design" ve "collar" alanlarıyla).

Tüm modeller aynı kalıpla dışa aktarılır (PNG 1728 × 2304, JPG 1628 × 1954); baskı yerleri
forma-onizleme.js içindeki MODEL_LAYOUT ile sabittir. Kalıp kaymışsa araç durur.
Eski dışa aktarımdaki 0534'lü numara güncel numarayla değiştirilir; değiştirmek istemezsen --font verme.
"""
import argparse
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
PNG_SIZE, JPG_SIZE = (1728, 2304), (1628, 1954)
CROP = (40, 490, 1690, 1820)  # PNG'de takımın çevresi; MODEL_LAYOUT ölçüleri bu kesite göredir
KIT = (72, 514, 1657, 1793)  # takımın beklenen sınırları
PHONE = ("0543", "232 18 53")
PHONE_BOX = (180, 1822, 556, 1890)  # JPG'de eski numaranın bulunduğu alan


def stop(text):
    sys.exit(f"Durdu: {text}")


def kit_layer(path):
    image = Image.open(path)
    if image.size != PNG_SIZE or image.mode != "RGBA":
        stop(f"{path}: {PNG_SIZE[0]} × {PNG_SIZE[1]} zeminsiz PNG olmalı ({image.size}, {image.mode}).")
    data = np.array(image)
    solid = data[..., 3] > 127
    rows, cols = np.flatnonzero(solid.sum(1) > 20), np.flatnonzero(solid.sum(0) > 20)
    box = (cols[0], rows[0], cols[-1] + 1, rows[-1] + 1)
    if max(abs(a - b) for a, b in zip(box, KIT)) > 14:
        stop(f"{path}: takım kalıpta değil. Beklenen {KIT}, bulunan {tuple(int(v) for v in box)}.")
    return image.crop(CROP)


def with_phone(image, fonts):
    x0, y0, x1, y1 = PHONE_BOX
    data = np.array(image).astype(float)
    # Zemin yatayda düz: her satır, yazının iki yanındaki piksellerden doldurulur
    left, right = data[y0:y1, x0 - 8:x0 - 1].mean(1), data[y0:y1, x1:x1 + 24].mean(1)
    t = np.linspace(0, 1, x1 - x0)[None, :, None]
    data[y0:y1, x0:x1] = left[:, None] * (1 - t) + right[:, None] * t
    # Dört kat büyük çizilip küçültülür, kenarlar yumuşak olur
    mask = Image.new("L", ((x1 - x0) * 4, (y1 - y0) * 4))
    draw, x = ImageDraw.Draw(mask), (188 - x0) * 4
    for text, weight in zip(PHONE, ("700", "400")):
        font = ImageFont.truetype(str(next(Path(fonts).glob(f"*latin-{weight}-normal*"))), 51 * 4)
        draw.text((x, (1872 - y0) * 4), text, font=font, fill=255, anchor="ls")
        x += draw.textlength(text + " ", font=font)
    out = Image.fromarray(data.round().astype("uint8"))
    out.paste((255, 255, 255), (x0, y0, x1, y1), mask.resize((x1 - x0, y1 - y0), Image.LANCZOS))
    return out


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("code")
    parser.add_argument("jpg")
    parser.add_argument("png")
    parser.add_argument("--font")
    args = parser.parse_args()
    name = args.code.lower()

    kit = kit_layer(args.png)
    photo = Image.open(args.jpg).convert("RGB")
    if photo.size != JPG_SIZE:
        stop(f"{args.jpg}: {JPG_SIZE[0]} × {JPG_SIZE[1]} olmalı ({photo.size}).")
    if args.font:
        photo = with_phone(photo, args.font)

    target = ROOT / "assets" / "onizleme" / "model" / f"{name}.webp"
    target.parent.mkdir(exist_ok=True)
    kit.save(target, quality=86, method=6)
    card = ROOT / "assets" / "models" / f"{name}.webp"
    photo.resize((1000, 1200), Image.LANCZOS).save(card, quality=84, method=6)
    small = target.with_name(f"{name}-k.webp")
    photo.resize((240, 288), Image.LANCZOS).save(small, quality=80, method=6)
    for file in (target, small, card):
        print(file.relative_to(ROOT), f"{file.stat().st_size // 1024} KB")


main()
