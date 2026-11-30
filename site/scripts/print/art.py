#!/usr/bin/env python3
"""Take the paper sheet out of an editorial print so the ink sits on transparency.

    python3 site/scripts/print/art.py SRC NAME [--shape tall|wide] [--out DIR] [--review DIR]
    e.g. python3 site/scripts/print/art.py ~/Downloads/E1_tripod_2x3_v1.png e1-tripod
         python3 site/scripts/print/art.py ~/Downloads/E1_tripod_3x2_v1.png e1-tripod

The local sheet colour is estimated and every pixel is "un-blended" against it: its ink coverage is assigned
to the nearest of the three printed inks (the actual colours are clustered, then snapped to the palette), so
solid ink stays solid and edges stay soft. Colours that fit no ink fall back to colour-to-alpha.
Orientation comes from the source's aspect ratio (override with --shape). Writes, to OUT/art/:
  NAME-tall.webp (1024 wide) NAME-tall-640.webp        | NAME-wide.webp (1536) NAME-wide-960.webp          (q70)
  NAME-tall-dark.webp / -dark-640.webp                 | NAME-wide-dark.webp / -dark-960.webp
The -dark variants are for charcoal and oak bands (template 6.9): the bare paper inside the subject is printed
in the paper colour, ember is kept, the dark and oak inks are left out so the band supplies them.
"""
import argparse
import os

import cv2
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

import _common as C

WIDTHS = {'tall': (1024, 640), 'wide': (1536, 960)}
ORDER = ['ember', 'oak', 'dark']


def color_to_alpha(rgb, sheet):
    """Minimal alpha such that the ink colour stays inside 0..255 (the classic 'colour to alpha')."""
    s = np.maximum(sheet, 1.0)
    below = np.clip((sheet - rgb) / s, 0, 1)
    above = np.clip((rgb - sheet) / np.maximum(255 - sheet, 1.0), 0, 1)
    a = np.maximum(below, above).max(-1)
    ink = (rgb - (1 - a[..., None]) * sheet) / np.maximum(a[..., None], 1e-3)
    return a, np.clip(ink, 0, 255)


def analyse(src, speck_frac=7e-6, soft=(0.10, 0.90), snap=True):
    rgb = C.load_rgb(src)
    rgbd = cv2.bilateralFilter(rgb, 5, 18, 2.0)
    sheet, gpaper, _ = C.estimate_sheet(rgbd)
    inks = C.cluster_inks(rgbd, sheet)
    use = [n for n in ORDER if inks[n][1] or n == 'dark']
    w_use, resid = C.unmix(rgbd, sheet, [inks[n][0] for n in use])
    w = np.zeros(w_use.shape[:2] + (3,), np.float32)
    for i, n in enumerate(use):
        w[..., ORDER.index(n)] = w_use[..., i]
    w = C.crisp(w, *soft)
    tot = w.sum(-1)
    w = w / np.maximum(tot, 1.0)[..., None]
    alpha = np.clip(w.sum(-1), 0, 1)
    nominal = np.array([C.INKS[n] for n in ORDER], np.float32) if snap else np.array([inks[n][0] for n in ORDER], np.float32)
    col = (w[..., :, None] * nominal[None, None]).sum(-2) / np.maximum(alpha, 1e-4)[..., None]
    # pixels that fit none of the inks: keep their own colour through colour-to-alpha
    ca, cc = color_to_alpha(rgbd, sheet)
    f = C.smoothstep(resid, 14.0, 28.0)
    alpha = alpha * (1 - f) + ca * f
    col = col * (1 - f[..., None]) + cc * f[..., None]
    area = alpha.shape[0] * alpha.shape[1]
    keep = C.despeck(alpha, max(6, speck_frac * area))
    gone = (keep == 0) & (alpha > 0)
    alpha = np.where(gone, 0, alpha)
    w = np.where(gone[..., None], 0, w)
    return dict(rgb=rgb, sheet=sheet, paper=gpaper, inks=inks, alpha=alpha, color=col, w=w, resid=resid)


def dark_variant(res, close_frac=0.012, paper=C.PAPER):
    """Dark-ground picture: bare paper inside the subject printed as paper, ember kept, dark and oak dropped."""
    w = res['w']
    alpha = res['alpha']
    h, wd = alpha.shape
    ink_any = alpha > 0.5
    r = max(2, int(close_frac * wd))
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))
    closed = cv2.morphologyEx(ink_any.astype(np.uint8), cv2.MORPH_CLOSE, k).astype(bool)
    # bare paper = paper enclosed by ink (inside the outline), never the ring outside it
    sil = ndi.binary_fill_holes(closed) & ~closed
    lab, n = ndi.label(sil)
    if n:
        areas = ndi.sum(sil, lab, index=np.arange(1, n + 1))
        sil = np.isin(lab, np.nonzero(areas >= 0.0003 * h * wd)[0] + 1)
    sil = ndi.binary_dilation(sil, iterations=2)
    sil_soft = cv2.GaussianBlur(sil.astype(np.float32), (0, 0), 0.8)
    ember = np.clip(w[..., 0], 0, 1)
    inner = np.clip(sil_soft * (1 - alpha), 0, 1)  # bare paper inside the subject
    a = np.clip(inner + ember, 0, 1)
    pa = np.array(paper, np.float32)
    em = np.array(C.INKS['ember'], np.float32)
    col = (inner[..., None] * pa + ember[..., None] * em) / np.maximum(inner + ember, 1e-4)[..., None]
    return a, col, sil


def export(path_base, col, alpha, width, q=70):
    h = int(round(alpha.shape[0] * width / alpha.shape[1]))
    a = np.clip(C.resize_area(alpha, width, h), 0, 1)
    # premultiplied resize so colours do not bleed from transparent pixels
    pm = C.resize_area(col * alpha[..., None], width, h)
    c = np.where(a[..., None] > 1e-3, pm / np.maximum(a[..., None], 1e-3), 0)
    c = np.clip(c, 0, 255).astype(np.uint8)
    return C.save_webp_rgba(path_base, c, a, q), (width, h)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('src')
    ap.add_argument('name', help='base name, lower case, e.g. e1-tripod')
    ap.add_argument('--shape', choices=['tall', 'wide'], help='default: from the aspect ratio')
    ap.add_argument('--keep-colours', action='store_true', help='keep the printed ink colours instead of snapping to the palette')
    ap.add_argument('--close', type=float, default=0.012, help='dark variant: gap (fraction of width) bridged when finding the subject silhouette')
    C.add_common_args(ap, 'art')
    a = ap.parse_args()

    res = analyse(a.src, snap=not a.keep_colours)
    h, w = res['alpha'].shape
    shape = a.shape or ('tall' if h > w else 'wide')
    big, small = WIDTHS[shape]
    outdir = os.path.join(a.out, 'art')
    n = a.name
    sizes = {}
    for width, suffix in ((big, ''), (small, f'-{small}')):
        b, wh = export(os.path.join(outdir, f'{n}-{shape}{suffix}.webp'), res['color'], res['alpha'], width)
        sizes[f'{n}-{shape}{suffix}.webp'] = (b, wh)
    dk_a, dk_c, sil = dark_variant(res, a.close)
    for width, suffix in ((big, ''), (small, f'-{small}')):
        b, wh = export(os.path.join(outdir, f'{n}-{shape}-dark{suffix}.webp'), dk_c, dk_a, width)
        sizes[f'{n}-{shape}-dark{suffix}.webp'] = (b, wh)
    for k, (b, wh) in sizes.items():
        print(f'{k}  {wh[0]}x{wh[1]}  {b / 1024:.0f} KB')
    print('paper', tuple(int(v) for v in res['paper']), '| inks:',
          {k: (tuple(int(x) for x in v[0]), 'found' if v[1] else 'nominal') for k, v in res['inks'].items()})

    # review: source | on paper | on charcoal | on oak | dark variant on charcoal | dark variant on oak
    os.makedirs(a.review, exist_ok=True)
    T = 380 if shape == 'tall' else 560
    th = int(T * h / w)

    def comp(col, al, bg):
        c = C.resize_area(col * al[..., None], T, th)
        aa = np.clip(C.resize_area(al, T, th), 0, 1)[..., None]
        c = np.where(aa > 1e-3, c / np.maximum(aa, 1e-3), 0)
        return np.array(bg, np.float32) * (1 - aa) + c * aa

    bgs = [C.PAPER, C.INKS['dark'], C.INKS['oak']]
    tiles = [C.resize_area(res['rgb'], T, th)]
    tiles += [comp(res['color'], res['alpha'], b) for b in bgs]
    tiles += [comp(dk_c, dk_a, b) for b in bgs[1:]]
    labels = ['source', 'on paper', 'on charcoal (light art: wrong)', 'on oak (light art: wrong)', 'dark variant on charcoal', 'dark variant on oak']
    pad = 8
    sheet = Image.new('RGB', (len(tiles) * (T + pad) + pad, th + 34), (128, 128, 128))
    d = ImageDraw.Draw(sheet)
    for i, (t, lb) in enumerate(zip(tiles, labels)):
        sheet.paste(Image.fromarray(np.clip(t, 0, 255).astype(np.uint8)), (pad + i * (T + pad), 28))
        d.text((pad + i * (T + pad), 8), lb, fill=(255, 255, 255))
    p = os.path.join(a.review, f'{n}-{shape}-review.png')
    sheet.save(p)
    print('review sheet:', p)


if __name__ == '__main__':
    main()
