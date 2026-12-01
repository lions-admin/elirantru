"""Grain, mottle and band-edge strips. Fixed seeds: identical output on rebuild.
Run: python3 site/scripts/print/textures.py [grain|mottle|edges]"""
import os, math
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter

OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'print')
os.makedirs(OUT, exist_ok=True)
PAPER = (0xEE, 0xE8, 0xDC)


def grain():
    """Paper grain. A 512px tile of fine, short fibres and a soft speckle, kept low in contrast so the tile
    never reads as a repeating pattern on large empty areas (the first version, 256px with fibres up to 34px,
    read as a "twig" wallpaper). Seamless: fibres are drawn wrapped and the noise is filtered with wrap."""
    N = 512
    rng = np.random.default_rng(11)
    im = Image.new('RGBA', (N, N), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for _ in range(900):  # short fibres, drawn wrapped so the tile is seamless
        x, y = rng.uniform(0, N, 2)
        ang = rng.uniform(0, math.pi)
        ln = rng.uniform(3, 11)
        bend = rng.uniform(-0.6, 0.6)
        pts = []
        for t in np.linspace(0, 1, 5):
            a = ang + bend * t
            pts.append((x + math.cos(a) * ln * t, y + math.sin(a) * ln * t))
        col = (int(rng.integers(95, 140)), int(rng.integers(70, 100)), int(rng.integers(45, 70)), int(rng.integers(25, 75)))
        for ox in (-N, 0, N):
            for oy in (-N, 0, N):
                d.line([(px + ox, py + oy) for px, py in pts], fill=col, width=1)
    a = np.array(im).astype(np.float32)
    # a soft, even speckle (pulp) under the fibres: fine noise, no large shapes
    n = gaussian_filter(rng.standard_normal((N, N)), 0.7, mode='wrap')
    n = (n - n.mean()) / n.std()
    pulp = np.clip((n - 0.6) / 2.2, 0, 1) * 70
    a[..., 3] = np.maximum(a[..., 3], pulp)
    a[..., 3] = gaussian_filter(a[..., 3], 0.45, mode='wrap')
    a[..., :3] = np.where(a[..., 3:4] > 0, a[..., :3], (110, 82, 55))
    a[..., :3] = np.where((a[..., 3:4] > 0) & (np.array(im)[..., 3:4] == 0), (110, 82, 55), a[..., :3])
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA').save(os.path.join(OUT, 'grain.webp'), quality=50, method=6, alpha_quality=12)


def mottle():
    N = 512
    rng = np.random.default_rng(23)
    def noise(s):
        n = gaussian_filter(rng.standard_normal((N, N)), s, mode='wrap')
        return (n - n.mean()) / n.std()
    # small flecks where the ink did not take (large patches read as camouflage on a band)
    patches = noise(2.2) + 0.5 * noise(1.0)
    p = np.clip((patches - 2.0) / 0.5, 0, 1)
    # thin streak patches: anisotropic noise
    st = gaussian_filter(rng.standard_normal((N, N)), (0.8, 7), mode='wrap')
    st = (st - st.mean()) / st.std()
    s = np.clip((st - 2.3) / 0.5, 0, 1) * 0.7
    sp = noise(0.9)
    specks = np.clip((sp - 1.9) / 0.5, 0, 1)
    alpha = np.clip(np.maximum.reduce([p * 0.9, s, specks]), 0, 1)
    out = np.zeros((N, N, 4), np.uint8)
    out[..., :3] = PAPER
    out[..., 3] = (alpha * 255).astype(np.uint8)
    Image.fromarray(out, 'RGBA').save(os.path.join(OUT, 'mottle.webp'), quality=80, method=6, alpha_quality=80)


def edge(name, top):
    W, H = 1600, 16
    rng = np.random.default_rng(31 if top else 37)
    xs = np.arange(0, W + 1, 2)
    y = np.zeros(len(xs))
    for k in range(1, 210):  # integer cycles over W -> perfectly periodic
        amp = 1.0 / (k ** 0.9) if k < 40 else 0.03 / (1 + (k - 40) / 60)
        y += amp * np.sin(2 * math.pi * k * xs / W + rng.uniform(0, 2 * math.pi))
    y = y / np.abs(y).max() * 5.5
    y = 8 + y
    pts = ' '.join(f'L{x:d} {v:.1f}' for x, v in zip(xs[1:-1], y[1:-1]))
    first = f'M0 {y[0]:.1f}'
    last = f'L{W} {y[0]:.1f}'  # same as start: periodic
    if top:  # ragged side at the top; band shows below the line
        d = f'{first} {pts} {last} L{W} {H} L0 {H}Z'
    else:    # ragged side at the bottom; band shows above the line
        d = f'{first} {pts} {last} L{W} 0 L0 0Z'
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" preserveAspectRatio="none"><path d="{d}" fill="#000"/></svg>'
    open(os.path.join(OUT, name), 'w').write(svg)


if __name__ == '__main__':
    import sys
    # `textures.py grain` regenerates only the grain tile; no argument regenerates everything
    only = set(sys.argv[1:])
    if not only or 'grain' in only:
        grain()
    if not only or 'mottle' in only:
        mottle()
    if not only or 'edges' in only:
        edge('edge-top.svg', True); edge('edge-bottom.svg', False)
