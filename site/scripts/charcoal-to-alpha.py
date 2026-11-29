#!/usr/bin/env python3
"""Turn black-on-white charcoal drawings into tintable alpha masks (black + alpha).

  python3 site/scripts/charcoal-to-alpha.py SRC.png OUT_DIR NAME [--split a,b,c] [--grow 12] [--max 640]

Without --split the whole drawing is trimmed and saved as NAME.png/.webp.
With --split, connected marks are grouped (after growing by --grow px), sorted in
reading order (rows top to bottom, left to right within a row) and saved under the given names.
Use the output with CSS `mask-image` so the colour comes from the site palette.
"""
import argparse, os
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

def alpha_of(path):
    L = np.asarray(Image.open(path).convert('L')).astype(np.float32)
    return np.clip((225 - L) / 165, 0, 1)

def save(a, out, name, maxpx, pad=0.04):
    ys, xs = np.nonzero(a > 0.08)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    p = int(max(y1 - y0, x1 - x0) * pad)
    y0, x0 = max(0, y0 - p), max(0, x0 - p); y1, x1 = min(a.shape[0], y1 + p), min(a.shape[1], x1 + p)
    c = (a[y0:y1, x0:x1] * 255).astype(np.uint8)
    im = Image.merge('RGBA', [Image.new('L', c.shape[::-1], 0)] * 3 + [Image.fromarray(c)])
    if max(im.size) > maxpx:
        im.thumbnail((maxpx, maxpx), Image.LANCZOS)
    im.save(os.path.join(out, name + '.png'), optimize=True)
    im.save(os.path.join(out, name + '.webp'), quality=88, method=6)
    return im.size

ap = argparse.ArgumentParser()
ap.add_argument('src'); ap.add_argument('out'); ap.add_argument('name')
ap.add_argument('--split'); ap.add_argument('--grow', type=int, default=12); ap.add_argument('--max', type=int, default=640)
g = ap.parse_args()
os.makedirs(g.out, exist_ok=True)
a = alpha_of(g.src)
if not g.split:
    print(g.name, save(a, g.out, g.name, g.max))
else:
    names = g.split.split(',')
    grown = ndi.binary_dilation(a > 0.25, iterations=g.grow)
    lab, n = ndi.label(grown)
    boxes = [(sl, int((lab[sl] == i + 1).sum())) for i, sl in enumerate(ndi.find_objects(lab))]
    boxes = [(sl, i + 1) for i, (sl, area) in enumerate(boxes) if area > 2000]
    # merge regions nested inside another (e.g. the plate's inner circle)
    keep = []
    for sl, i in boxes:
        inside = any(o is not sl and o[0].start <= sl[0].start and o[0].stop >= sl[0].stop and o[1].start <= sl[1].start and o[1].stop >= sl[1].stop for o, _ in boxes)
        if not inside: keep.append((sl, i))
    rowh = np.median([sl[0].stop - sl[0].start for sl, _ in keep])
    keep.sort(key=lambda b: (round(((b[0][0].start + b[0][0].stop) / 2) / max(rowh, 1) / 1.2), b[0][1].start))
    assert len(keep) == len(names), f'found {len(keep)} shapes, expected {len(names)}'
    for (sl, i), nm in zip(keep, names):
        part = np.zeros_like(a); part[sl] = a[sl]
        print(nm, save(part, g.out, g.name + '-' + nm, g.max))
