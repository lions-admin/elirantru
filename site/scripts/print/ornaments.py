#!/usr/bin/env python3
"""Split the ornament sheet into its six cells and trace each to a single-path SVG (fill="currentColor").

    python3 site/scripts/print/ornaments.py SRC [--strip O2_strip_3x1_v1.png] [--out DIR] [--review DIR]
    e.g. python3 site/scripts/print/ornaments.py ~/Downloads/O1_ornaments_3x2_v1.png --strip ~/Downloads/O2_strip_3x1_v1.png

SRC is black ornaments on white in a 3 x 2 grid, read left to right, top row first:
tripod, chain link, fish / oak leaf, acorn, seal (--order, --cols, --rows, --rtl change that).
Each cell: smooth threshold (cubic upscale, Otsu), specks and pinholes removed, traced (potracer if installed:
pip install potracer; else a built-in contour tracer), and fitted CENTRED into the viewBox of the file it
replaces (so the CSS sizes keep working); --tight uses the glyph's own bounding box (longest side 100).
Writes OUT/orn/tripod.svg chain-link.svg fish.svg oak-leaf.svg acorn.svg seal.svg, and with --strip
OUT/orn/strip-chain.svg: one seamless period of the strip (found by autocorrelation), 16 units high; the printed
width must match the tile width in the .strip rule of ornaments.css (mask-size).
"""
import argparse
import os
import re

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

import _common as C

DEFAULT_ORDER = ['tripod', 'chain-link', 'fish', 'oak-leaf', 'acorn', 'seal']
KB_MAX = 20
TRACE_PX = 900  # longest side of the working bitmap


def existing_viewbox(out_orn, name):
    for base in (out_orn, os.path.join(C.PUBLIC_PRINT, 'orn')):
        p = os.path.join(base, f'{name}.svg')
        if os.path.exists(p):
            m = re.search(r'viewBox="0 0 ([\d.]+) ([\d.]+)"', open(p).read(2000))
            if m:
                return float(m.group(1)), float(m.group(2))
    return None


def glyph_mask(gray_cell, upscale):
    m = C.ink_mask_from_gray(gray_cell, upscale=upscale, blur=0.8)
    area = m.size
    lab, n = ndi.label(m, structure=np.ones((3, 3)))
    if n == 0:
        return m, 0
    areas = ndi.sum(m, lab, index=np.arange(1, n + 1))
    big = areas.max()
    keep = np.nonzero(areas >= max(0.015 * big, 1e-5 * area))[0] + 1  # the main shape and its real parts, not specks
    m = np.isin(lab, keep)
    m = C.clean_mask(m, 1, max(12, 0.0004 * big))
    return m, n - len(keep)


def crop_bbox(m, pad=0):
    ys, xs = np.nonzero(m)
    return xs.min() - pad, ys.min() - pad, xs.max() + 1 + pad, ys.max() + 1 + pad


def trace_fit(m, box_wh, tight, name):
    """Trace the mask and fit it into a viewBox. Returns (svg text, d, vb, engine)."""
    x0, y0, x1, y1 = crop_bbox(m, 1)
    pad = ((max(0, -y0), max(0, y1 - m.shape[0])), (max(0, -x0), max(0, x1 - m.shape[1])))
    mm = np.pad(m, pad)
    x0, x1 = x0 + pad[1][0], x1 + pad[1][0]
    y0, y1 = y0 + pad[0][0], y1 + pad[0][0]
    g = mm[y0:y1, x0:x1]
    gh, gw = g.shape
    turd, tol = 8, 0.4
    for _ in range(6):
        d, engine = C.trace_mask(g, turd=turd, opttol=tol)
        if tight or box_wh is None:
            s = 100.0 / max(gh, gw)
            vb = (round(gw * s, 1), round(gh * s, 1))
            ox = oy = 0.0
        else:
            vb = box_wh
            s = min(vb[0] * 0.92 / gw, vb[1] * 0.92 / gh)
            ox, oy = (vb[0] - gw * s) / 2, (vb[1] - gh * s) / 2
        path = C.scale_path(d, s, s, ox, oy)
        svg = C.svg_doc(path, *vb)
        if len(svg) <= KB_MAX * 1024:
            break
        turd, tol = turd * 2, tol * 1.8  # too heavy: simplify harder
    return svg, vb, engine


def find_period(m, min_p, max_p):
    h, w = m.shape
    best, best_s = 0, None
    scores = {}
    mf = m.astype(np.float32)
    for s in range(min_p, max_p):
        a, b = mf[:, :w - s], mf[:, s:]
        inter = (a * b).sum()
        union = ((a + b) > 0).sum()
        scores[s] = inter / max(union, 1)
    if not scores:
        return None, 0
    best = max(scores.values())
    for s in sorted(scores):  # the shortest shift that is nearly as good as the best: the real period
        if scores[s] >= 0.93 * best and (scores[s] >= scores.get(s - 1, 0)) and (scores[s] >= scores.get(s + 1, 0)):
            return s, scores[s]
    return None, best


def do_strip(path, out_orn, review, tight_h=16.0):
    gray = np.asarray(Image.open(path).convert('L'))
    m = C.ink_mask_from_gray(gray, upscale=1, blur=0.7)
    m = C.clean_mask(m, 6, 6)
    x0, y0, x1, y1 = crop_bbox(m)
    m = m[y0:y1, :]
    h, w = m.shape
    per, score = find_period(m, max(int(h * 0.6), 8), w // 2)
    note = ''
    if per and score > 0.6:
        prof = m.sum(0)[:per].astype(float)
        cut = int(np.argmin(prof))  # cut where the strip is emptiest
        tile = np.roll(m, -cut, axis=1)[:, :per]
        note = f'period {per}px (similarity {score:.2f}), cut at x={cut}'
    else:
        tile = m
        note = f'no clear repeat (best similarity {score:.2f}): whole strip used, not seamless'
    s = tight_h / h
    work = tile
    # upscale for smoother tracing
    up = max(1, int(round(400 / h)))
    big = np.kron(work, np.ones((up, up), bool))
    big = ndi.binary_closing(ndi.binary_opening(big, iterations=1), iterations=1)
    d, engine = C.trace_mask(big, turd=20, opttol=0.5)
    sx = s / up
    path_d = C.scale_path(d, sx, sx, 0, 0)
    vbw = work.shape[1] * s
    svg = C.svg_doc(path_d, vbw, tight_h)
    os.makedirs(out_orn, exist_ok=True)
    p = os.path.join(out_orn, 'strip-chain.svg')
    open(p, 'w').write(svg)
    print(f'strip-chain.svg  {len(svg) / 1024:.1f} KB  tile {vbw:.1f} x {tight_h:.0f}  ({note}; {engine})')
    if abs(vbw - 64) > 0.6:
        print(f'  NOTE: the tile is {vbw:.1f} wide; ornaments.css .strip uses mask-size 64px 16px: change 64px to {vbw:.0f}px')
    return big, p


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('src')
    ap.add_argument('--strip', help='the border strip O2 (3:1)')
    ap.add_argument('--cols', type=int, default=3)
    ap.add_argument('--rows', type=int, default=2)
    ap.add_argument('--order', default=','.join(DEFAULT_ORDER), help='file names, row by row')
    ap.add_argument('--rtl', action='store_true', help='each row reads right to left')
    ap.add_argument('--tight', action='store_true', help='viewBox = the glyph box (longest side 100) instead of the placeholder box')
    C.add_common_args(ap, 'ornaments')
    a = ap.parse_args()

    names = a.order.split(',')
    assert len(names) == a.cols * a.rows, 'order must name one file per cell'
    out_orn = os.path.join(a.out, 'orn')
    os.makedirs(out_orn, exist_ok=True)
    os.makedirs(a.review, exist_ok=True)
    gray = np.asarray(Image.open(a.src).convert('L'))
    H, W = gray.shape
    ch, cw = H // a.rows, W // a.cols
    review = []
    for i, name in enumerate(names):
        r, c = divmod(i, a.cols)
        if a.rtl:
            c = a.cols - 1 - c
        cell = gray[r * ch:(r + 1) * ch, c * cw:(c + 1) * cw]
        up = max(1, min(4, int(round(TRACE_PX / max(cell.shape)))))
        m, dropped = glyph_mask(cell, up)
        if not m.any():
            print(f'{name}: EMPTY CELL (row {r}, col {c}): check --order / --cols / --rows')
            continue
        svg, vb, engine = trace_fit(m, existing_viewbox(out_orn, name), a.tight, name)
        open(os.path.join(out_orn, f'{name}.svg'), 'w').write(svg)
        print(f'{name}.svg  {len(svg) / 1024:.1f} KB  viewBox {vb[0]:g} x {vb[1]:g}  specks dropped {dropped}  ({engine})')
        review.append((name, cell, m))
    # review: cell as given | the traced SVG rendered back
    tiles = []
    for name, cell, m in review:
        t = Image.new('L', (360, 180), 255)
        t.paste(Image.fromarray(cell).resize((170, int(170 * cell.shape[0] / cell.shape[1]))).crop((0, 0, 170, 170)), (5, 5))
        mm = Image.fromarray((~m * 255).astype(np.uint8)).resize((170, int(170 * m.shape[0] / m.shape[1]))).crop((0, 0, 170, 170))
        t.paste(mm, (185, 5))
        ImageDraw.Draw(t).text((8, 165), name, fill=0)
        tiles.append(t)
    if tiles:
        sheet = Image.new('L', (360 * min(3, len(tiles)), 180 * ((len(tiles) + 2) // 3)), 200)
        for i, t in enumerate(tiles):
            sheet.paste(t, ((i % 3) * 360, (i // 3) * 180))
        sheet.save(os.path.join(a.review, 'ornaments-review.png'))
    if a.strip:
        do_strip(a.strip, out_orn, a.review)
    print('review sheet:', os.path.join(a.review, 'ornaments-review.png'))


if __name__ == '__main__':
    main()
