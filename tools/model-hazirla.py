#!/usr/bin/env python3
"""Yeni futbol modeli hazırlar: bir JPG (katalog görseli) ve bir PNG (baskısız, zeminsiz ön + arka takım).

  python3 tools/model-hazirla.py FK-101 Futbol_Desen1.jpg Futbol_Desen1.png

JPG'den: assets/models/fk-101.webp (1000 × 1200), fk-101-640.webp ve fk-101-240.webp (küçük kopyalar).
PNG'den: assets/onizleme/model/fk-101.webp (tasarım aracı).
Yeni kod assets/data/models.json dosyasına "collar" (yaka) alanıyla eklenir, sonra sayfalar yeniden üretilir.

Tüm modeller aynı kalıpla dışa aktarılır (PNG 1728 × 2304, JPG 1628 × 1954); baskı yerleri
forma-onizleme.js içindeki MODEL.layout ile sabittir. Kalıp kaymışsa araç durur.
"""
import argparse
import sys
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
PNG_SIZE, JPG_SIZE = (1728, 2304), (1628, 1954)
CROP = (40, 490, 1690, 1820)  # PNG'de takımın çevresi; MODEL.layout ölçüleri bu kesite göredir
KIT = (72, 514, 1657, 1793)  # takımın beklenen sınırları


def stop(text):
    sys.exit(f"Durdu: {text}")


def kit_layer(path):
    image = Image.open(path)
    if image.size != PNG_SIZE or image.mode != "RGBA":
        stop(f"{path}: {PNG_SIZE[0]} × {PNG_SIZE[1]} zeminsiz PNG olmalı ({image.size}, {image.mode}).")
    solid = np.array(image)[..., 3] > 127
    rows, cols = np.flatnonzero(solid.sum(1) > 20), np.flatnonzero(solid.sum(0) > 20)
    box = (cols[0], rows[0], cols[-1] + 1, rows[-1] + 1)
    if max(abs(a - b) for a, b in zip(box, KIT)) > 14:
        stop(f"{path}: takım kalıpta değil. Beklenen {KIT}, bulunan {tuple(int(v) for v in box)}.")
    return image.crop(CROP)


def save(image, target, quality):
    target.parent.mkdir(exist_ok=True)
    image.save(target, quality=quality, method=6)
    print(target.relative_to(ROOT), f"{target.stat().st_size // 1024} KB")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("code")
    parser.add_argument("jpg")
    parser.add_argument("png")
    args = parser.parse_args()
    name = args.code.lower()

    kit = kit_layer(args.png)
    photo = Image.open(args.jpg).convert("RGB")
    if photo.size != JPG_SIZE:
        stop(f"{args.jpg}: {JPG_SIZE[0]} × {JPG_SIZE[1]} olmalı ({photo.size}).")

    models = ROOT / "assets" / "models"
    for width, suffix, quality in ((1000, "", 82), (640, "-640", 80), (240, "-240", 78)):
        save(photo.resize((width, width * 6 // 5), Image.LANCZOS), models / f"{name}{suffix}.webp", quality)
    save(kit, ROOT / "assets" / "onizleme" / "model" / f"{name}.webp", 86)


main()
