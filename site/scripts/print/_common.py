"""Shared helpers for the hand-made-print tools (separate.py, art.py, ornaments.py, numerals.py).

Needs: numpy, scipy, opencv-python(-headless), Pillow. Optional: potracer (pip install potracer) for the SVG
tracing; without it a built-in contour tracer is used.
"""
import os
import sys
import tempfile

import cv2
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
PUBLIC_PRINT = os.path.join(ROOT, 'site', 'public', 'print')

# the palette (src/print/styles/tokens.css)
PAPER = (0xEE, 0xE8, 0xDC)
INKS = {  # name -> nominal hex; the generated files are clustered against these, then snapped back to them
    'dark': (0x1B, 0x18, 0x15),
    'ember': (0xCC, 0x6A, 0x2E),
    'oak': (0x18, 0x32, 0x22),
}


def add_common_args(ap, scratch_name):
    ap.add_argument('--out', default=PUBLIC_PRINT, help='root folder to write into (default site/public/print). Use a scratch folder for tests')
    ap.add_argument('--review', default=os.path.join(tempfile.gettempdir(), 'print-review', scratch_name),
                    help='folder for review sheets (never the site)')


def load_rgb(path):
    im = Image.open(path)
    if im.mode in ('RGBA', 'LA', 'P'):
        bg = Image.new('RGB', im.size, PAPER)
        im = im.convert('RGBA')
        bg.paste(im, mask=im.split()[3])
        im = bg
    return np.asarray(im.convert('RGB'), np.float32)


def smoothstep(x, lo, hi):
    t = np.clip((x - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


def to_lab(rgb):
    """float RGB 0..255 -> Lab (L 0..100). Accepts (...,3)."""
    a = np.clip(np.asarray(rgb, np.float32) / 255.0, 0, 1).reshape(-1, 1, 3)
    return cv2.cvtColor(a, cv2.COLOR_RGB2Lab).reshape(np.shape(rgb))


def de(a, b):
    return np.sqrt(((a - b) ** 2).sum(-1))


def estimate_sheet(rgb, work=640, sigma_frac=0.045, thr=16.0):
    """The colour of the printed sheet at every pixel (paper tone drifts, vignettes, has grain).

    1. the global paper colour = median of the brightest quarter of the pixels;
    2. paper pixels = those within `thr` (Lab) of the local estimate (first the global one), eroded so that
       ink edges are not counted;
    3. the local sheet = normalised Gaussian blur of the paper pixels, per channel; where no paper is near
       (large solid ink areas) it falls back to the global colour.
    Returns (sheet float32 HxWx3, global paper RGB, paper mask).
    """
    h, w = rgb.shape[:2]
    s = min(1.0, work / max(h, w))
    small = cv2.resize(rgb, (max(1, int(w * s)), max(1, int(h * s))), interpolation=cv2.INTER_AREA)
    lab = to_lab(small)
    luma = small @ np.array([0.299, 0.587, 0.114], np.float32)
    bright = luma >= np.percentile(luma, 75)
    gpaper = np.median(small[bright], axis=0)
    glab = to_lab(gpaper.reshape(1, 1, 3))[0, 0]
    sheet_lab = np.broadcast_to(glab, lab.shape).copy()
    sigma = sigma_frac * max(small.shape[:2])
    mask = None
    for _ in range(3):
        mask = de(lab, sheet_lab) < thr
        mask = ndi.binary_erosion(mask, iterations=2)
        m = mask.astype(np.float32)
        den = cv2.GaussianBlur(m, (0, 0), sigma) + 1e-4
        est = np.stack([cv2.GaussianBlur(small[..., c] * m, (0, 0), sigma) for c in range(3)], -1) / den[..., None]
        wgt = np.clip(den * 6, 0, 1)[..., None]  # trust the local estimate only where paper is near
        est = est * wgt + gpaper * (1 - wgt)
        sheet_lab = to_lab(est)
    sheet = cv2.resize(est.astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC)
    mask_full = cv2.resize(mask.astype(np.uint8), (w, h), interpolation=cv2.INTER_NEAREST).astype(bool)
    return sheet, gpaper, mask_full


def cluster_inks(rgb, sheet, names=('dark', 'ember', 'oak'), min_frac=0.003, de_min=22.0, max_drift=16.0, iters=12):
    """Find the colours of the inks as actually printed: Lloyd iterations in Lab seeded with the nominal
    hexes, on the pixels that are clearly ink (far from the sheet) and not edge blends. A cluster that
    drifts further than `max_drift` from its nominal, or has under `min_frac` of the ink pixels, keeps the
    nominal value (and is reported absent). Returns {name: (rgb, found)}."""
    lab = to_lab(rgb)
    slab = to_lab(sheet)
    dist = de(lab, slab)
    far = dist > de_min
    idx = np.nonzero(far.reshape(-1))[0]
    if len(idx) > 400_000:
        idx = np.random.default_rng(1).choice(idx, 400_000, replace=False)
    pts = lab.reshape(-1, 3)[idx]
    pd = dist.reshape(-1)[idx]
    nominal = np.array([INKS[n] for n in names], np.float32)
    nlab = to_lab(nominal)
    cen = nlab.copy()
    if len(pts) < 50:
        return {n: (tuple(INKS[n]), False) for n in names}
    for _ in range(iters):
        d = ((pts[:, None, :] - cen[None]) ** 2).sum(-1)
        lab_id = d.argmin(1)
        for k in range(len(names)):
            sel = lab_id == k
            if sel.sum() >= 30:
                # the pure ink is the most distant from the sheet; edge blends pull a plain median toward paper
                p = pts[sel]
                cut = np.percentile(pd[sel], 60)
                cen[k] = np.median(p[pd[sel] >= cut], 0)
    d = ((pts[:, None, :] - cen[None]) ** 2).sum(-1)
    lab_id = d.argmin(1)
    out = {}
    for k, n in enumerate(names):
        share = (lab_id == k).mean()
        drift = float(np.sqrt(((cen[k] - nlab[k]) ** 2).sum()))
        found = share >= min_frac and drift <= max_drift
        if n == 'oak' and cen[k][1] > -3:  # oak is a green ink: a brownish cluster is only dark/ember blends
            found = False
        rgbc = cv2.cvtColor(cen[k].reshape(1, 1, 3).astype(np.float32), cv2.COLOR_Lab2RGB).reshape(3) * 255.0
        out[n] = (tuple(float(v) for v in (rgbc if found else nominal[k])), bool(found))
    return out


def unmix(rgb, sheet, ink_rgbs):
    """Each pixel = sheet blended with (at most) two of the inks, or two inks blended: the best fit among
    the segments sheet-ink_i and ink_i-ink_j, measured in Lab. Returns weights (H,W,K) for the inks
    (the sheet's share is 1 - sum) and the residual colour distance (H,W)."""
    h, w = rgb.shape[:2]
    C = to_lab(rgb).reshape(-1, 3)
    S = to_lab(sheet).reshape(-1, 3)
    I = to_lab(np.array(ink_rgbs, np.float32))
    K = len(I)
    best = np.full(C.shape[0], np.inf, np.float32)
    wts = np.zeros((C.shape[0], K), np.float32)

    def seg(A, B, ia, ib):
        nonlocal best, wts
        AB = B - A
        L2 = (AB * AB).sum(-1) + 1e-6
        t = np.clip(((C - A) * AB).sum(-1) / L2, 0, 1)
        r = np.sqrt(((C - (A + t[:, None] * AB)) ** 2).sum(-1))
        better = r < best
        best = np.where(better, r, best)
        nw = np.zeros_like(wts)
        if ia is not None:
            nw[:, ia] = 1 - t
        nw[:, ib] = t
        wts = np.where(better[:, None], nw, wts)

    for k in range(K):
        seg(S, np.broadcast_to(I[k], S.shape), None, k)
    for i in range(K):
        for j in range(i + 1, K):
            seg(np.broadcast_to(I[i], S.shape), np.broadcast_to(I[j], S.shape), i, j)
    return wts.reshape(h, w, K), best.reshape(h, w)


def _norm_blur(v, wt, sigma):
    """Normalised (weighted) Gaussian blur: the mean of v around each pixel, counting only where wt > 0."""
    num = cv2.GaussianBlur((v * wt).astype(np.float32), (0, 0), sigma)
    den = cv2.GaussianBlur(wt.astype(np.float32), (0, 0), sigma)
    return num / np.maximum(den, 1e-6), den


def _drop_small(mask, min_area):
    lab, n = ndi.label(mask, structure=np.ones((3, 3)))
    if not n:
        return mask
    areas = ndi.sum(mask, lab, index=np.arange(1, n + 1))
    return np.isin(lab, np.nonzero(areas >= min_area)[0] + 1)


def separate_inks(rgb, green_gap=7.0, green_min=0.004, label_sigma=None, green_speck=None, soft=(0.12, 0.88),
                  denoise=True):
    """Un-mix a flat-ink print on a paper sheet into ember, oak and dark coverage (H,W,3 in that order).

    The dark ink and the oak green of the generated prints are close in Lab (both L ~16-30) and differ mainly in
    hue: the dark ink sits at a* ~ -0.5..-3.5 (a slightly cool black), the green at a* ~ -12..-17. A colour
    cluster seeded with the palette hexes drifts between them, so the decision is made in two steps instead:

    1. Coverage. Every ink pixel is un-mixed against the local sheet with ember and ONE dark-family ink; the
       dark-family coverage D is what the dark and the green inks share (both are near-black in lightness).
    2. Which dark-family ink. Per pixel, greenness g = how far a* sits below the dark ink's own a*, in units of
       the green-dark gap. It is only trusted where the pixel is solid ink, so it is averaged over the
       neighbourhood weighted by D^2 (edge pixels, half paper, take the label of the solid ink beside them),
       thresholded at the midpoint, cleaned of small islands both ways, and given a sub-pixel soft edge.
       Oak exists only when a real green population exists: at least `green_min` of the canvas of solid ink
       whose a* lies `green_gap` or more below the dark ink's.

    Returns (w float32 H,W,3 [ember, oak, dark], info dict with the measured ink colours, coverage and a
    'model' image = the separation re-printed on the estimated sheet with the measured inks, for review).
    """
    h, wd = rgb.shape[:2]
    scale = max(h, wd) / 1536.0
    if label_sigma is None:
        label_sigma = 1.6 * scale
    if green_speck is None:
        green_speck = int(60 * scale * scale)
    rgbd = cv2.bilateralFilter(rgb, 5, 18, 2.0) if denoise else rgb
    sheet, gpaper, _ = estimate_sheet(rgbd)
    lab = to_lab(rgbd)
    slab = to_lab(sheet)
    dist = de(lab, slab)
    L, A, B = lab[..., 0], lab[..., 1], lab[..., 2]
    solid = dist > 35

    # --- the inks as printed
    ember_core = solid & (A > 14) & (B > 20)
    dark_core = solid & (L < 45) & (A < 8)
    if ember_core.sum() > 200:
        pd = dist[ember_core]
        ember_lab = np.median(lab[ember_core][pd >= np.percentile(pd, 50)], 0)
    else:
        ember_lab = to_lab(np.array(INKS['ember'], np.float32).reshape(1, 1, 3))[0, 0]
    a_dark_core = A[dark_core]
    # the dark ink's own a*: the mode of the near-neutral part of the dark-family pixels
    neutral = a_dark_core[a_dark_core > -9]
    if len(neutral) > 200:
        hist, edges = np.histogram(neutral, bins=np.arange(-9, 6.01, 0.5))
        dark_a = float(edges[hist.argmax()] + 0.25)
    else:
        dark_a = -2.0
    green_cand = dark_core & (A < dark_a - green_gap)
    green_share = float(green_cand.mean())
    has_green = green_share >= green_min
    dsel = dark_core & (A > dark_a - green_gap / 2)
    dark_lab = np.median(lab[dsel][dist[dsel] >= np.percentile(dist[dsel], 50)], 0) if dsel.sum() > 200 else \
        to_lab(np.array(INKS['dark'], np.float32).reshape(1, 1, 3))[0, 0]
    green_lab = np.median(lab[green_cand], 0) if has_green else None

    # --- coverage: sheet + ember + dark family
    ink_list = [ember_lab, dark_lab] + ([green_lab] if has_green else [])
    ink_rgb = [cv2.cvtColor(np.float32(c).reshape(1, 1, 3), cv2.COLOR_Lab2RGB).reshape(3) * 255 for c in ink_list]
    wts, resid = unmix(rgbd, sheet, ink_rgb)
    E = wts[..., 0]
    D = wts[..., 1] + (wts[..., 2] if has_green else 0)

    # --- which dark-family ink
    if has_green:
        gap = max(dark_a - float(green_lab[1]), green_gap)
        g = np.clip((dark_a - A) / gap, -0.5, 1.5)  # 0 = dark ink, 1 = green ink
        gs, den = _norm_blur(g, np.clip(D, 0, 1) ** 2, label_sigma)
        G = (gs > 0.5) & (D > 0.02)
        G = _drop_small(G, green_speck)  # specks of "green" in a dark field are dark
        # pinholes of "dark" inside a green field are green, unless they are real dark cuts (large enough)
        notg = ~G & (D > 0.3)
        small_dark = notg & ~_drop_small(notg, max(4, green_speck // 3))
        G = G | (small_dark & ndi.binary_dilation(G, iterations=2))
        Gs = cv2.GaussianBlur(G.astype(np.float32), (0, 0), 0.6 * max(scale, 0.5))
    else:
        Gs = np.zeros_like(D)
    w = np.stack([E, D * Gs, D * (1 - Gs)], -1)
    w = crisp(w, *soft)
    tot = w.sum(-1, keepdims=True)
    w = w / np.maximum(tot, 1.0)
    cover = {n: float(w[..., i].mean()) for i, n in enumerate(('ember', 'oak', 'dark'))}

    # model: the separation printed with the measured inks on the estimated sheet (what the source should equal)
    lab2rgb = lambda c: cv2.cvtColor(np.float32(c).reshape(1, 1, 3), cv2.COLOR_Lab2RGB).reshape(3) * 255
    cols = [lab2rgb(ember_lab), lab2rgb(green_lab) if has_green else lab2rgb(dark_lab), lab2rgb(dark_lab)]
    model = sheet * (1 - w.sum(-1, keepdims=True))
    for i in range(3):
        model = model + w[..., i:i + 1] * cols[i]
    info = dict(paper=gpaper, sheet=sheet, has_green=has_green, green_share=green_share, dark_a=dark_a,
                inks={'ember': tuple(int(v) for v in cols[0]), 'oak': tuple(int(v) for v in cols[1]) if has_green else None,
                      'dark': tuple(int(v) for v in cols[2])},
                cover=cover, model=model, resid=float(np.percentile(resid, 99)))
    return w.astype(np.float32), info


def crisp(a, lo=0.12, hi=0.88):
    """A gentle S-curve on soft coverage: edges stay anti-aliased but lose the halo and the noise floor."""
    return smoothstep(a, lo, hi)


def despeck(alpha, min_area, level=0.4, grow=2):
    """Zero the alpha of isolated components smaller than min_area px (and a small margin around them)."""
    lab, n = ndi.label(alpha > level)
    if n == 0:
        return alpha
    areas = ndi.sum(np.ones_like(alpha), lab, index=np.arange(1, n + 1))
    small = np.isin(lab, np.nonzero(areas < min_area)[0] + 1)
    if grow:
        small = ndi.binary_dilation(small, iterations=grow)
    out = alpha.copy()
    out[small] = 0
    return out


def fit_cover(rgb, aspect_w, aspect_h):
    """Centre-crop to the aspect ratio (a warning is printed when more than 2% is cut)."""
    h, w = rgb.shape[:2]
    want = aspect_w / aspect_h
    if abs(w / h - want) < 0.005:
        return rgb
    if w / h > want:
        nw = int(round(h * want))
        x = (w - nw) // 2
        print(f'warning: source is {w}x{h}, cropping to {aspect_w}:{aspect_h} ({100 * (1 - nw / w):.1f}% of the width cut)', file=sys.stderr)
        return rgb[:, x:x + nw]
    nh = int(round(w / want))
    y = (h - nh) // 2
    print(f'warning: source is {w}x{h}, cropping to {aspect_w}:{aspect_h} ({100 * (1 - nh / h):.1f}% of the height cut)', file=sys.stderr)
    return rgb[y:y + nh]


def resize_area(a, w, h):
    return cv2.resize(a, (w, h), interpolation=cv2.INTER_AREA if a.shape[1] > w else cv2.INTER_CUBIC)


LAYER_ENCODING = dict(levels=24, lossless=True)


def save_layer(path, ink_rgb, alpha_f, levels=None, lossless=None):
    """A single-colour layer: constant RGB (the ink) + alpha. All the information is in the alpha, so the
    alpha is quantised to `levels` steps (solid ink and bare paper stay exact; only the anti-aliased cut edge
    and the paper grain inside the ink are stepped) and the file is written as lossless WebP, which codes a
    constant colour plane for nearly nothing. Returns the byte size."""
    levels = LAYER_ENCODING['levels'] if levels is None else levels
    lossless = LAYER_ENCODING['lossless'] if lossless is None else lossless
    os.makedirs(os.path.dirname(path), exist_ok=True)
    a = np.clip(alpha_f, 0, 1)
    if levels:
        a = np.round(a * (levels - 1)) / (levels - 1)
    a8 = np.clip(a * 255 + 0.5, 0, 255).astype(np.uint8)
    rgb = np.broadcast_to(np.array(ink_rgb, np.uint8), a8.shape + (3,))
    im = Image.fromarray(np.dstack([rgb, a8]), 'RGBA')
    if lossless:
        im.save(path, lossless=True, quality=100, method=6, exact=False)
    else:
        im.save(path, quality=60, method=6, alpha_quality=100)
    return os.path.getsize(path)


def save_webp_rgba(path, rgb_u8, alpha_f, quality):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    a = np.clip(alpha_f * 255 + 0.5, 0, 255).astype(np.uint8)
    rgba = np.dstack([rgb_u8, a])
    Image.fromarray(rgba, 'RGBA').save(path, quality=quality, method=6, alpha_quality=80)
    return os.path.getsize(path)


# ---------------------------------------------------------------- tracing

def _fmt(v):
    s = f'{v:.1f}'
    return s[:-2] if s.endswith('.0') else s


def trace_mask(mask, turd=8, opttol=0.4, smooth_fallback=True):
    """Trace a boolean mask (True = ink) to SVG path data in pixel units (y down). Uses potracer when it is
    installed, else a contour tracer with light smoothing. Returns (d, engine)."""
    mask = np.asarray(mask, bool)
    try:
        if os.environ.get('PRINT_NO_POTRACE'):
            raise ImportError
        import potrace  # type: ignore
        bm = potrace.Bitmap(~mask)  # potracer treats False as the filled pixels
        plist = bm.trace(turdsize=turd, turnpolicy=potrace.POTRACE_TURNPOLICY_MINORITY, alphamax=1.0, opticurve=True, opttolerance=opttol)
        parts = []
        for curve in plist:
            sp = curve.start_point
            parts.append(f'M{_fmt(sp.x)} {_fmt(sp.y)}')
            for seg in curve.segments:
                if seg.is_corner:
                    parts.append(f'L{_fmt(seg.c.x)} {_fmt(seg.c.y)}L{_fmt(seg.end_point.x)} {_fmt(seg.end_point.y)}')
                else:
                    parts.append(f'C{_fmt(seg.c1.x)} {_fmt(seg.c1.y)} {_fmt(seg.c2.x)} {_fmt(seg.c2.y)} {_fmt(seg.end_point.x)} {_fmt(seg.end_point.y)}')
            parts.append('Z')
        return ''.join(parts), 'potrace'
    except ImportError:
        pass
    return _trace_contours(mask, turd), 'contours'


def _trace_contours(mask, turd):
    """Marching-squares-style fallback: cv2 contours -> Douglas-Peucker -> quadratic curves through the
    midpoints of the simplified polygon (a light smoothing that keeps corners rounded, not jagged)."""
    m = (mask.astype(np.uint8)) * 255
    cs, _ = cv2.findContours(m, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    parts = []
    for c in cs:
        if cv2.contourArea(c) < turd:
            continue
        pts = cv2.approxPolyDP(c, 0.7, True).reshape(-1, 2).astype(np.float32) + 0.5
        n = len(pts)
        if n < 3:
            continue
        mids = (pts + np.roll(pts, -1, 0)) / 2
        parts.append(f'M{_fmt(mids[-1][0])} {_fmt(mids[-1][1])}')
        for i in range(n):
            parts.append(f'Q{_fmt(pts[i][0])} {_fmt(pts[i][1])} {_fmt(mids[i][0])} {_fmt(mids[i][1])}')
        parts.append('Z')
    return ''.join(parts)


def scale_path(d, sx, sy, ox, oy):
    """Apply x' = x*sx + ox, y' = y*sy + oy to absolute path data made by trace_mask (M L C Q Z only)."""
    import re
    out = []
    for tok in re.finditer(r'([MLCQZ])([^MLCQZ]*)', d):
        cmd, args = tok.group(1), tok.group(2).split()
        if cmd == 'Z':
            out.append('Z')
            continue
        nums = [float(a) for a in args]
        pts = []
        for i in range(0, len(nums), 2):
            pts.append(f'{_fmt(nums[i] * sx + ox)} {_fmt(nums[i + 1] * sy + oy)}')
        out.append(cmd + ' '.join(pts))
    return ''.join(out)


def svg_doc(d, vb_w, vb_h):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {_fmt(vb_w)} {_fmt(vb_h)}" width="{_fmt(vb_w)}" height="{_fmt(vb_h)}">'
            f'<path fill="currentColor" fill-rule="evenodd" d="{d}"/></svg>\n')


def clean_mask(mask, min_area, min_hole):
    """Remove specks (foreground components under min_area) and pinholes (background holes under min_hole)."""
    mask = np.asarray(mask, bool)
    lab, n = ndi.label(mask, structure=np.ones((3, 3)))
    if n:
        areas = ndi.sum(mask, lab, index=np.arange(1, n + 1))
        mask = np.isin(lab, np.nonzero(areas >= min_area)[0] + 1)
    inv = ~mask
    lab, n = ndi.label(inv)
    if n:
        areas = ndi.sum(inv, lab, index=np.arange(1, n + 1))
        # holes only: components not touching the border
        border = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
        small = [i + 1 for i, a in enumerate(areas) if a < min_hole and (i + 1) not in border]
        if small:
            mask = mask | np.isin(lab, small)
    return mask


def ink_mask_from_gray(gray_u8, upscale=2, blur=0.8, thresh=None):
    """Black-on-white sheet -> boolean ink mask at `upscale`x, thresholded after a cubic upscale so edges
    come out smooth rather than stair-stepped."""
    g = gray_u8.astype(np.float32)
    if upscale != 1:
        g = cv2.resize(g, None, fx=upscale, fy=upscale, interpolation=cv2.INTER_CUBIC)
    if blur:
        g = cv2.GaussianBlur(g, (0, 0), blur)
    if thresh is None:
        t, _ = cv2.threshold(np.clip(g, 0, 255).astype(np.uint8), 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
        thresh = t
    return g < thresh
