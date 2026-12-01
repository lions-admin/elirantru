#!/usr/bin/env python3
"""Un-mix a hand-made flat-ink print (paper + dark + ember + oak) into single-colour transparent layers.

    python3 site/scripts/print/separate.py SRC NN [--out DIR] [--review DIR]
    e.g. python3 site/scripts/print/separate.py media-src/gen4/P03_print_2x3_v1.png 03

tone = ember, colour = oak, key = dark (the names and order of the code-made prints). The separation itself is
`_common.separate_inks`: coverage is un-mixed against the local sheet colour, and the dark-versus-green decision
is made from hue (a*), smoothed over the ink field, so each flat field is one ink with a crisp cut edge. The oak
layer exists only when a real green population exists, and is dropped (folded into the key) when it covers
under `--oak-min` of the canvas.
Writes OUT/prints/NN-tone|colour|key-320.webp and -640.webp (2:3) and a review sheet to --review:
source | layers on paper (palette inks, as the page shows them) | green/dark label | difference x4 between the
source and the layers re-printed with the measured inks on the estimated sheet (should be near-uniform).
A stale NN-colour-*.webp is removed when the print has no oak layer.
"""
import argparse
import os

import numpy as np
from PIL import Image, ImageDraw

import _common as C

LAYERS = (('tone', 'ember'), ('colour', 'oak'), ('key', 'dark'))  # print order: tone, colour, key
ORDER = ('ember', 'oak', 'dark')
SIZES = (320, 640)


def separate(src, oak_min=0.015, speck=6, crop=True):
    rgb = C.load_rgb(src)
    if crop:
        rgb = C.fit_cover(rgb, 2, 3)
    w, info = C.separate_inks(rgb)
    keep_oak = info['has_green'] and info['cover']['oak'] >= oak_min
    if not keep_oak:  # a stray bit of green is not a layer: its coverage folds into the key
        w[..., 2] = np.clip(w[..., 2] + w[..., 1], 0, 1)
        w[..., 1] = 0
    layers = {}
    for lname, ink in LAYERS:
        if ink == 'oak' and not keep_oak:
            continue
        layers[lname] = (ink, C.despeck(w[..., ORDER.index(ink)], speck))
    info['keep_oak'] = keep_oak
    return rgb, layers, info, w


def flatten(layers, size, paper=C.PAPER):
    """The layers laid on paper in print order (what the page shows: multiply of single-colour layers)."""
    out = np.empty(size[::-1] + (3,), np.float32)
    out[:] = paper
    for lname, _ in LAYERS:
        if lname not in layers:
            continue
        ink, a = layers[lname]
        a = np.clip(C.resize_area(a, *size), 0, 1)[..., None]
        layer = 255 * (1 - a) + np.array(C.INKS[ink], np.float32) * a  # premultiplied onto white
        out = out * layer / 255.0
    return out


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('src')
    ap.add_argument('nn', help='print number, e.g. 03')
    C.add_common_args(ap, 'separate')
    ap.add_argument('--oak-min', type=float, default=0.015, help='skip the oak layer under this coverage (default 1.5%%)')
    ap.add_argument('--speck', type=int, default=6, help='drop ink specks smaller than this many px at source size')
    ap.add_argument('--no-crop', action='store_true', help='fail instead of centre-cropping a source that is not 2:3')
    a = ap.parse_args()

    rgb, layers, info, w = separate(a.src, a.oak_min, a.speck, crop=not a.no_crop)
    nn = a.nn
    outdir = os.path.join(a.out, 'prints')
    total = 0
    for lname, (ink, alpha) in layers.items():
        for width in SIZES:
            h = width * 3 // 2
            small = np.clip(C.resize_area(alpha, width, h), 0, 1)
            n = C.save_layer(os.path.join(outdir, f'{nn}-{lname}-{width}.webp'), C.INKS[ink], small)
            total += n
            print(f'{nn}-{lname}-{width}.webp  {n / 1024:.1f} KB  coverage {100 * small.mean():.1f}%')
    if 'colour' not in layers:
        for width in SIZES:
            p = os.path.join(outdir, f'{nn}-colour-{width}.webp')
            if os.path.exists(p):
                os.remove(p)
                print('removed stale', p)
        why = 'no green population' if not info['has_green'] else f"covers {100 * info['cover']['oak']:.2f}% (< {100 * a.oak_min:.1f}%)"
        print(f'oak layer skipped: {why}')
    print(f'total {total / 1024:.1f} KB | paper', tuple(int(v) for v in info['paper']), '| measured inks', info['inks'],
          f"| dark a* {info['dark_a']:.1f} | green share {100 * info['green_share']:.2f}% | 99th pct residual dE {info['resid']:.1f}")

    # review sheet
    os.makedirs(a.review, exist_ok=True)
    W = 480
    H = W * 3 // 2
    flat = flatten(layers, (W, H))
    srcs = C.resize_area(rgb, W, H)
    model = C.resize_area(info['model'], W, H)
    diff = np.clip(np.abs(srcs - model) * 4, 0, 255)
    lbl = np.full((H, W, 3), 238, np.float32)
    ws = np.clip(C.resize_area(w, W, H), 0, 1)
    lbl = lbl * (1 - ws[..., 0:1]) + np.array((230, 120, 40)) * ws[..., 0:1]
    lbl = lbl * (1 - ws[..., 1:2]) + np.array((0, 170, 60)) * ws[..., 1:2]
    lbl = lbl * (1 - ws[..., 2:3]) + np.array((20, 20, 20)) * ws[..., 2:3]
    tiles = [srcs, flat, lbl, diff]
    names = ('source', 'layers on paper (palette inks)', 'ink label (green = oak layer)', 'difference x4 vs re-print on sheet')
    sheet_img = Image.new('RGB', (W * len(tiles) + 10 * (len(tiles) + 1), H + 40), (60, 60, 60))
    d = ImageDraw.Draw(sheet_img)
    for i, (t, lb) in enumerate(zip(tiles, names)):
        sheet_img.paste(Image.fromarray(np.clip(t, 0, 255).astype(np.uint8)), (10 + i * (W + 10), 30))
        d.text((10 + i * (W + 10), 8), lb, fill=(255, 255, 255))
    p = os.path.join(a.review, f'{nn}-review.png')
    sheet_img.save(p)
    # a 1:1 crop of the 640 result for checking edges
    crop = flatten(layers, (640, 960))[300:700, 120:520]
    Image.fromarray(np.clip(crop, 0, 255).astype(np.uint8)).save(os.path.join(a.review, f'{nn}-crop640.png'))
    print('review sheet:', p)


if __name__ == '__main__':
    main()
