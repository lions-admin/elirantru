#!/usr/bin/env python3
"""Scene 11 background: the G04 ash texture, darkened per research/GEN-QA-2.md so cream text stays readable.

    out = (in - 133) * 0.35 + (40, 37, 34)      then a 0.6px Gaussian blur

The engine's per-asset levels (black/white/blue/sat) cannot express an offset plus a 0.35 gain, so the
corrected copy is baked here. Writes public/img/s11-ash-{d,m}.webp and prints the worst-case contrast of
#EEE8DC (cream) against the result.
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

IMG = Path(__file__).resolve().parent.parent / 'public' / 'img'
BASE = np.array([40, 37, 34], dtype=np.float32)


def lin(c):
    c = c / 255.0
    return np.where(c <= 0.03928, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def lum(rgb):
    return 0.2126 * lin(rgb[..., 0]) + 0.7152 * lin(rgb[..., 1]) + 0.0722 * lin(rgb[..., 2])


CREAM = lum(np.array([0xEE, 0xE8, 0xDC], dtype=np.float32))

for src, dst in (('G04-3x2-1600.webp', 's11-ash-d.webp'), ('G04-2x3-1200.webp', 's11-ash-m.webp')):
    im = Image.open(IMG / src).convert('RGB').filter(ImageFilter.GaussianBlur(0.6))
    a = np.asarray(im, dtype=np.float32)
    out = np.clip((a - 133.0) * 0.35 + BASE, 0, 255)
    Image.fromarray(out.round().astype(np.uint8)).save(IMG / dst, quality=82, method=6)
    L = lum(out)
    for q in (50, 99, 99.9, 100):
        ratio = (CREAM + 0.05) / (np.percentile(L, q) + 0.05)
        print(f'{dst}: p{q} bg lum -> contrast {ratio:.2f}:1')
