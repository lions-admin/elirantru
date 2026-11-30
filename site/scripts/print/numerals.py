#!/usr/bin/env python3
"""Split the numerals row into ten digits and trace each to a single-path SVG (fill="currentColor").

    python3 site/scripts/print/numerals.py SRC [--out DIR] [--review DIR]
    e.g. python3 site/scripts/print/numerals.py ~/Downloads/N1_numerals_3x1_v1.png

SRC is black digits 0-9 on white in one row. The ten digits are found by cutting at the nine widest empty
gaps (--digits changes the count), specks and pinholes are removed, and each is traced (potracer if
installed, else the built-in tracer). All digits share ONE scale and baseline: the viewBox is 0 0 W 100
where 100 is the height of the tallest digit, so a two-digit numeral is just two files side by side.
Writes OUT/num/0.svg ... 9.svg, and OUT/num/line-0.svg ... line-9.svg: the same outline as a stroke only
(the misregistered dark copy of a cut numeral, `.numeral--cut`). `--lines-only` rewrites just the line-N.svg
files from the existing N.svg files.
"""
import argparse
import os

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

import _common as C

KB_MAX = 20


def split_columns(m, n):
    prof = m.sum(0) > 0
    xs = np.nonzero(prof)[0]
    x0, x1 = xs.min(), xs.max() + 1
    # runs of empty columns between x0 and x1
    gaps = []
    i = x0
    while i < x1:
        if not prof[i]:
            j = i
            while j < x1 and not prof[j]:
                j += 1
            gaps.append((j - i, i, j))
            i = j
        else:
            i += 1
    if len(gaps) < n - 1:
        raise SystemExit(f'found only {len(gaps) + 1} separate shapes, expected {n}: digits touch each other, '
                         'or the sheet is not one row (try a cleaner export)')
    cuts = sorted(sorted(gaps, reverse=True)[:n - 1], key=lambda g: g[1])
    edges = [x0] + [c for g in cuts for c in (g[1], g[2])] + [x1]
    return [(edges[2 * k], edges[2 * k + 1]) for k in range(n)]


LINE_W = 2.4  # stroke width in viewBox units (digit height = 100)


def line_svg(svg):
    """The digit's outline as a stroke only (fill none): used as a mask for the dark misregistered copy."""
    return svg.replace('fill="currentColor" fill-rule="evenodd"',
                       f'fill="none" stroke="currentColor" stroke-width="{LINE_W}" stroke-linejoin="round"')


def write_lines(out):
    for k in range(10):
        src = os.path.join(out, f'{k}.svg')
        if os.path.exists(src):
            open(os.path.join(out, f'line-{k}.svg'), 'w').write(line_svg(open(src).read()))
            print(f'line-{k}.svg')


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('src', nargs='?')
    ap.add_argument('--digits', type=int, default=10)
    ap.add_argument('--margin', type=float, default=2.0, help='side margin of each viewBox, in units of 100')
    ap.add_argument('--lines-only', action='store_true', help='only (re)write line-N.svg from the existing N.svg')
    C.add_common_args(ap, 'numerals')
    a = ap.parse_args()
    if a.lines_only:
        write_lines(os.path.join(a.out, 'num'))
        return

    gray = np.asarray(Image.open(a.src).convert('L'))
    up = max(1, min(4, int(round(900 / gray.shape[0]))))
    m = C.ink_mask_from_gray(gray, upscale=up, blur=0.8)
    # specks and pinholes at working resolution (areas scale with up^2)
    lab, n = ndi.label(m, structure=np.ones((3, 3)))
    areas = ndi.sum(m, lab, index=np.arange(1, n + 1))
    big = areas.max()
    m = np.isin(lab, np.nonzero(areas >= 0.02 * big)[0] + 1)  # a digit's part is never under 2% of the biggest
    m = C.clean_mask(m, 1, max(20, 0.0006 * big))
    spans = split_columns(m, a.digits)
    rows = np.nonzero(m.any(1))[0]
    top, bot = rows.min(), rows.max() + 1
    scale = 100.0 / (bot - top)  # common scale and baseline: the row's own extent
    out = os.path.join(a.out, 'num')
    os.makedirs(out, exist_ok=True)
    os.makedirs(a.review, exist_ok=True)
    tiles = []
    for k, (x0, x1) in enumerate(spans):
        g = m[top:bot, x0:x1]
        turd, tol = 10, 0.4
        for _ in range(6):
            d, engine = C.trace_mask(g, turd=turd, opttol=tol)
            mg = a.margin
            path = C.scale_path(d, scale, scale, mg, 0)
            vbw = g.shape[1] * scale + 2 * mg
            svg = C.svg_doc(path, vbw, 100)
            if len(svg) <= KB_MAX * 1024:
                break
            turd, tol = turd * 2, tol * 1.8
        open(os.path.join(out, f'{k}.svg'), 'w').write(svg)
        print(f'{k}.svg  {len(svg) / 1024:.1f} KB  viewBox {vbw:.1f} x 100  ({engine})')
        open(os.path.join(out, f'line-{k}.svg'), 'w').write(line_svg(svg))
        tiles.append(g)
    H = 160
    sheet = Image.new('L', (len(tiles) * 130 + 10, H + 20), 255)
    for k, g in enumerate(tiles):
        t = Image.fromarray((~g * 255).astype(np.uint8))
        t = t.resize((int(t.width * H / t.height), H))
        sheet.paste(t, (10 + k * 130, 10))
    p = os.path.join(a.review, 'numerals-review.png')
    sheet.save(p)
    print('review sheet:', p)


if __name__ == '__main__':
    main()
