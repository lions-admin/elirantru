#!/usr/bin/env python3
"""Un-mix a hand-made flat-ink print (paper + dark + ember + oak) into single-colour transparent layers.

    python3 site/scripts/print/separate.py SRC NN [--out DIR] [--review DIR]
    e.g. python3 site/scripts/print/separate.py ~/Downloads/P03_print_2x3_v1.png 03

tone = ember, colour = oak, key = dark (the names and order of the code-made prints). For every pixel the
local sheet colour is estimated (paper drifts), the inks as actually printed are clustered, and the pixel's
coverage is assigned to the nearest ink(s) as a soft alpha with a gentle S-curve (cut edges stay crisp but
not jagged). The oak layer is skipped when it covers under 1.5% of the canvas (its pixels fold into the key).
Writes OUT/prints/NN-tone|colour|key-320.webp and -640.webp (2:3, q78) and a review sheet to --review.
"""
import argparse
import os

import numpy as np
from PIL import Image, ImageDraw

import _common as C

LAYERS = (('tone', 'ember'), ('colour', 'oak'), ('key', 'dark'))  # print order: tone, colour, key
SIZES = (320, 640)


def separate(src, oak_min=0.015, speck=6, soft=(0.12, 0.88), crop=True):
    rgb = C.load_rgb(src)
    if crop:
        rgb = C.fit_cover(rgb, 2, 3)
    # light denoise: the generator's grain and JPEG ringing must not become ink
    import cv2
    rgbd = cv2.bilateralFilter(rgb, 5, 18, 2.0)
    sheet, gpaper, _ = C.estimate_sheet(rgbd)
    inks = C.cluster_inks(rgbd, sheet)
    # an ink that was not found in the picture does not take part (it would only eat noise from the others)
    order = ['ember', 'oak', 'dark']
    use = [n for n in order if inks[n][1] or n == 'dark']
    w_use, resid = C.unmix(rgbd, sheet, [inks[n][0] for n in use])
    w = np.zeros(w_use.shape[:2] + (3,), np.float32)
    for i, n in enumerate(use):
        w[..., order.index(n)] = w_use[..., i]
    w = C.crisp(w, *soft)
    cover = {n: float(w[..., i].mean()) for i, n in enumerate(order)}
    keep_oak = cover['oak'] >= oak_min
    if not keep_oak:  # a stray bit of green is noise, not a layer: its coverage folds into the key
        w[..., 2] = np.clip(w[..., 2] + w[..., 1], 0, 1)
        w[..., 1] = 0
    # the inks never exceed full coverage together
    tot = w.sum(-1, keepdims=True)
    w = w / np.maximum(tot, 1.0)
    layers = {}
    for lname, ink in LAYERS:
        if ink == 'oak' and not keep_oak:
            continue
        a = C.despeck(w[..., order.index(ink)], speck)
        layers[lname] = (ink, a)
    info = dict(paper=gpaper, inks=inks, cover=cover, keep_oak=keep_oak, resid=float(np.percentile(resid, 99)))
    return rgb, sheet, layers, info


def flatten(layers, size, paper=C.PAPER):
    """The layers laid on paper in print order (what the page shows)."""
    out = np.empty(size[::-1] + (3,), np.float32)
    out[:] = paper
    for lname, _ in LAYERS:
        if lname not in layers:
            continue
        ink, a = layers[lname]
        a = C.resize_area(a, *size)[..., None]
        out = out * (1 - a) + np.array(C.INKS[ink], np.float32) * a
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

    rgb, sheet, layers, info = separate(a.src, a.oak_min, a.speck, crop=not a.no_crop)
    nn = a.nn
    outdir = os.path.join(a.out, 'prints')
    for lname, (ink, alpha) in layers.items():
        col = np.array(C.INKS[ink], np.uint8)
        for width in SIZES:
            h = width * 3 // 2
            small = np.clip(C.resize_area(alpha, width, h), 0, 1)
            rgbu = np.broadcast_to(col, (h, width, 3))
            n = C.save_webp_rgba(os.path.join(outdir, f'{nn}-{lname}-{width}.webp'), rgbu, small, 78)
            print(f'{nn}-{lname}-{width}.webp  {n / 1024:.1f} KB  coverage {100 * small.mean():.1f}%')
    if not info['keep_oak']:
        print(f"oak layer skipped: covers {100 * info['cover']['oak']:.2f}% (< {100 * a.oak_min:.1f}%)")
    print('paper', tuple(int(v) for v in info['paper']), '| clustered inks:',
          {k: (tuple(int(x) for x in v[0]), 'found' if v[1] else 'nominal') for k, v in info['inks'].items()},
          '| 99th pct residual dE', round(info['resid'], 1))

    # review: source | estimated sheet | flattened result | difference (x4)
    os.makedirs(a.review, exist_ok=True)
    W = 480
    H = W * 3 // 2
    flat = flatten(layers, (W, H))
    srcs = C.resize_area(rgb, W, H)
    diff = np.clip(np.abs(srcs - flat) * 4, 0, 255)
    tiles = [srcs, C.resize_area(sheet, W, H), flat, diff]
    sheet_img = Image.new('RGB', (W * 4 + 50, H + 40), (60, 60, 60))
    d = ImageDraw.Draw(sheet_img)
    for i, (t, lbl) in enumerate(zip(tiles, ('source', 'estimated sheet', 'result on paper', 'difference x4'))):
        sheet_img.paste(Image.fromarray(np.clip(t, 0, 255).astype(np.uint8)), (10 + i * (W + 10), 30))
        d.text((10 + i * (W + 10), 8), lbl, fill=(255, 255, 255))
    sheet_img.save(os.path.join(a.review, f'{nn}-review.png'))
    print('review sheet:', os.path.join(a.review, f'{nn}-review.png'))


if __name__ == '__main__':
    main()
