#!/usr/bin/env python3
"""Take the paper sheet out of an editorial print so the ink sits on transparency.

    python3 site/scripts/print/art.py SRC NAME [--shape tall|wide] [--out DIR] [--review DIR]
    e.g. python3 site/scripts/print/art.py media-src/gen4/E1_tripod_2x3_v2.png e1-tripod
         python3 site/scripts/print/art.py media-src/gen4/E1_tripod_3x2_v1.png e1-tripod

The separation is `_common.separate_inks` (the same as the sequence prints): every pixel's coverage is un-mixed
against the local sheet colour, and the dark-versus-oak-green decision is made from hue, smoothed over the ink
field, so the oak leaves stay green and the dark ink stays dark. The inks are then snapped to the palette.
Orientation comes from the source's aspect ratio (override with --shape). Writes, to OUT/art/:
  NAME-tall.webp (1024 wide) NAME-tall-640.webp  |  NAME-wide.webp (1536) NAME-wide-960.webp
Editorial prints stand on paper only (there is no dark-ground variant: computed ones read as blobs).
Encoding: the colour is snapped to the inks (and their pairwise edge blends) and the alpha is quantised, then
written as lossless WebP (a handful of colours compresses far better than lossy, and edges stay exact).
"""
import argparse
import os

import numpy as np
from PIL import Image, ImageDraw

import _common as C

WIDTHS = {'tall': (1024, 640), 'wide': (1536, 960)}
ORDER = ('ember', 'oak', 'dark')


def analyse(src, speck_frac=7e-6):
    rgb = C.load_rgb(src)
    w, info = C.separate_inks(rgb)
    area = w.shape[0] * w.shape[1]
    for i in range(3):
        w[..., i] = C.despeck(w[..., i], max(6, speck_frac * area))
    return rgb, w, info


def export(path, w, width, levels=12):
    """Resize the three coverages, then write ink colour + alpha. Colour = the ink mix, snapped to the inks and
    their 50% pairwise blends (cut edges between two inks); alpha quantised to `levels` steps."""
    h = int(round(w.shape[0] * width / w.shape[1]))
    ws = np.clip(C.resize_area(w, width, h), 0, 1)
    alpha = np.clip(ws.sum(-1), 0, 1)
    inks = np.array([C.INKS[n] for n in ORDER], np.float32)
    frac = ws / np.maximum(ws.sum(-1, keepdims=True), 1e-4)
    # snap the mix to the nearest of: pure inks, 50/50 pairs
    cands = [np.eye(3)[i] for i in range(3)] + [(np.eye(3)[i] + np.eye(3)[j]) / 2 for i in range(3) for j in range(i + 1, 3)]
    cands = np.array(cands, np.float32)
    k = ((frac[..., None, :] - cands[None, None]) ** 2).sum(-1).argmin(-1)
    col = (cands[k] @ inks).astype(np.uint8)
    a = np.round(alpha * (levels - 1)) / (levels - 1)
    a8 = np.clip(a * 255 + 0.5, 0, 255).astype(np.uint8)
    col[a8 == 0] = 0
    os.makedirs(os.path.dirname(path), exist_ok=True)
    Image.fromarray(np.dstack([col, a8]), 'RGBA').save(path, lossless=True, quality=100, method=6, exact=False)
    return os.path.getsize(path), (width, h), np.dstack([col, a8])


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('src')
    ap.add_argument('name', help='base name, lower case, e.g. e1-tripod')
    ap.add_argument('--shape', choices=['tall', 'wide'], help='default: from the aspect ratio')
    ap.add_argument('--levels', type=int, default=12, help='alpha steps (default 12)')
    C.add_common_args(ap, 'art')
    a = ap.parse_args()

    rgb, w, info = analyse(a.src)
    h, wd = w.shape[:2]
    shape = a.shape or ('tall' if h > wd else 'wide')
    big, small = WIDTHS[shape]
    outdir = os.path.join(a.out, 'art')
    n = a.name
    for stale in (f'{n}-{shape}-dark.webp', f'{n}-{shape}-dark-{small}.webp'):
        p = os.path.join(outdir, stale)
        if os.path.exists(p):
            os.remove(p)
            print('removed', p)
    out = {}
    for width, suffix in ((big, ''), (small, f'-{small}')):
        b, wh, im = export(os.path.join(outdir, f'{n}-{shape}{suffix}.webp'), w, width, a.levels)
        out[width] = im
        print(f'{n}-{shape}{suffix}.webp  {wh[0]}x{wh[1]}  {b / 1024:.0f} KB')
    print('paper', tuple(int(v) for v in info['paper']), '| measured inks', info['inks'],
          f"| dark a* {info['dark_a']:.1f} | green share {100 * info['green_share']:.2f}% | cover",
          {k: round(100 * v, 1) for k, v in info['cover'].items()})

    # review: source | on paper (as exported, small size) | ink label | difference x4 vs re-print on sheet
    os.makedirs(a.review, exist_ok=True)
    T = 420 if shape == 'tall' else 620
    th = int(T * h / wd)
    im = out[small].astype(np.float32)
    im = C.resize_area(im[..., :3] * (im[..., 3:] / 255), T, th), np.clip(C.resize_area(im[..., 3] / 255, T, th), 0, 1)
    on_paper = np.array(C.PAPER, np.float32) * (1 - im[1][..., None]) + im[0]
    ws = np.clip(C.resize_area(w, T, th), 0, 1)
    lbl = np.full((th, T, 3), 238, np.float32)
    for i, c in enumerate(((230, 120, 40), (0, 170, 60), (20, 20, 20))):
        lbl = lbl * (1 - ws[..., i:i + 1]) + np.array(c) * ws[..., i:i + 1]
    srcs = C.resize_area(rgb, T, th)
    diff = np.clip(np.abs(srcs - C.resize_area(info['model'], T, th)) * 4, 0, 255)
    tiles = [srcs, on_paper, lbl, diff]
    labels = ['source', 'on paper (palette inks, as exported)', 'ink label (green = oak)', 'difference x4 vs re-print on sheet']
    pad = 8
    sheet = Image.new('RGB', (len(tiles) * (T + pad) + pad, th + 34), (70, 70, 70))
    d = ImageDraw.Draw(sheet)
    for i, (t, lb) in enumerate(zip(tiles, labels)):
        sheet.paste(Image.fromarray(np.clip(t, 0, 255).astype(np.uint8)), (pad + i * (T + pad), 28))
        d.text((pad + i * (T + pad), 8), lb, fill=(255, 255, 255))
    p = os.path.join(a.review, f'{n}-{shape}-review.png')
    sheet.save(p)
    print('review sheet:', p)


if __name__ == '__main__':
    main()
