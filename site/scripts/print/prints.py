"""Woodcut prints derived from the nine plates: tone (ember), colour (oak), key (dark ink) layers.
Everything is computed from the photograph; nothing is drawn or added. Fixed seeds.
Run: python3 site/scripts/print/prints.py [nn ...]"""
import os, sys, json, math
import numpy as np
import cv2
from PIL import Image
from scipy import ndimage as ndi

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..')
PL = os.path.join(ROOT, 'site', 'public', 'print', 'plates')
OUT = os.path.join(ROOT, 'site', 'public', 'print', 'prints')
SCR = '/tmp/claude-0/-home-user-elirantru/f2fc8f74-a9e3-564c-b7e4-8d89c4660ff8/scratchpad/g2'
PAPER = np.array([0xEE, 0xE8, 0xDC], float)
EMBER = (0xCC, 0x6A, 0x2E)
OAK = (0x18, 0x32, 0x22)
INK = (0x1B, 0x18, 0x15)
W, H = 1280, 1920
YY, XX = np.mgrid[0:H, 0:W].astype(np.float32)

# per-print tuning. hatch = key hatching spacing (px at 1280), tone_cov = share of frame the ember body may cover
DEFAULT = dict(hatch=22, tone_cov=0.7, gouge=30, edge=0.04, bare=0.06, green=True, angle=38, key_T=0.4, edge_min=900)
PARAMS = {
 '01': dict(angle=60, subj=[[(.45,.17),(.62,.17),(.68,.28),(.84,.35),(.86,.5),(.78,.63),(.8,.74),(.55,.78),(.28,.74),(.1,.66),(.16,.45),(.25,.35),(.38,.27)],[(.0,.72),(.3,.72),(.32,.9),(.0,.93)]]),
 '02': dict(subj=(0.08,0.05,0.97,1.0), angle=55, edge_min=2600, key_T=0.42, lh=7),
 '03': dict(subj=[[(.46,.13),(.64,.15),(.68,.32),(.64,.46),(.62,.62),(.57,.8),(.54,.9),(.5,.94),(.4,.92),(.39,.82),(.43,.68),(.44,.5),(.42,.3)]], angle=80, green=False, warm=0.18, sym=0.07, edge_min=1500),
 '04': dict(angle=35),
 '05': dict(subj=(0.18,0.0,0.98,0.85)),
 '06': dict(green=False),
 '07': dict(green=False, edge_min=1600),
 '08': dict(edge_min=700),
 '09': dict(subj=(0.03,0.05,0.97,1.0)),
}


def snoise(shape, sigma, rng):
    n = ndi.gaussian_filter(rng.standard_normal(shape).astype(np.float32), sigma)
    return n / (n.std() + 1e-6)


def tri_lines(angle, spacing, warp_amp, warp_sigma, rng, wobble_sigma=18):
    a = math.radians(angle)
    u = XX * math.cos(a) + YY * math.sin(a)
    ph = u / spacing + snoise((H, W), warp_sigma, rng) * warp_amp
    fr = ph - np.floor(ph)
    return 1 - np.abs(2 * fr - 1), snoise((H, W), wobble_sigma, rng)  # 1 at line centre


def clean(mask, min_area, hole_area=None):
    lab, n = ndi.label(mask)
    if n:
        sizes = ndi.sum(mask, lab, range(1, n + 1))
        keep = np.concatenate([[False], sizes >= min_area])
        mask = keep[lab]
    if hole_area:
        inv = ~mask
        lab, n = ndi.label(inv)
        if n:
            sizes = ndi.sum(inv, lab, range(1, n + 1))
            fill = np.concatenate([[False], sizes < hole_area])
            mask = mask | fill[lab]
    return mask


def ragged_frame(inset, rng):
    d = snoise((H, W), 16, rng) * 5 + snoise((H, W), 4, rng) * 1.6
    dist = np.minimum.reduce([XX, W - 1 - XX, YY, H - 1 - YY])
    return (dist > inset + d).astype(np.float32)


def displace(alpha, rng, amp=2.4, sigma=6):
    dx = snoise((H, W), sigma, rng) * amp
    dy = snoise((H, W), sigma, rng) * amp
    return ndi.map_coordinates(alpha, [YY + dy, XX + dx], order=1, mode='nearest')


def mottle(alpha, frac, rng):
    if frac <= 0:
        return alpha
    n = snoise((H, W), 2.5, rng) * 0.8 + snoise((H, W), 9, rng) * 0.6 + snoise((H, W), 0.8, rng) * 0.4
    q = np.quantile(n, 1 - frac)
    return alpha * (1 - np.clip((n - q) / 0.35, 0, 1))


def shift(a, dx, dy):
    return ndi.shift(a, (dy, dx), order=1, mode='constant')


def subject_mask(rgb8, spec, seed):
    """spec: rect (x0,y0,x1,y1) or list of polygons (fractions of the frame); polygons are a hand-placed
    first guess that GrabCut refines against the photograph's colours."""
    sm = cv2.resize(rgb8, (320, 480), interpolation=cv2.INTER_AREA)
    m = np.zeros((480, 320), np.uint8); bg = np.zeros((1, 65), np.float64); fg = np.zeros((1, 65), np.float64)
    cv2.setRNGSeed(seed)
    if isinstance(spec[0], (int, float)):
        x0, y0, x1, y1 = spec
        r = (int(x0 * 320), int(y0 * 480), int((x1 - x0) * 320), int((y1 - y0) * 480))
        cv2.grabCut(sm, m, r, bg, fg, 8, cv2.GC_INIT_WITH_RECT)
    else:
        poly = np.zeros((480, 320), np.uint8)
        for pg in spec:
            cv2.fillPoly(poly, [np.array([(x * 320, y * 480) for x, y in pg], np.int32)], 1)
        k = np.ones((3, 3), np.uint8)
        m[:] = cv2.GC_BGD
        m[cv2.dilate(poly, k, iterations=12) > 0] = cv2.GC_PR_BGD
        m[poly > 0] = cv2.GC_PR_FGD
        m[cv2.erode(poly, k, iterations=6) > 0] = cv2.GC_FGD
        cv2.grabCut(sm, m, None, bg, fg, 6, cv2.GC_INIT_WITH_MASK)
    f = ((m == 1) | (m == 3)).astype(np.float32)
    f = cv2.resize(f, (W, H), interpolation=cv2.INTER_LINEAR)
    f = ndi.gaussian_filter(f, 8) > 0.5
    return clean(f, 12000, 12000)


def build(nn, plate_path, P, seed):
    rng = np.random.default_rng(seed)
    im = Image.open(plate_path).convert('RGB').resize((W, H), Image.LANCZOS)
    rgb = np.asarray(im).astype(np.float32) / 255
    L = rgb @ np.array([0.299, 0.587, 0.114], np.float32)
    # local-contrast normalisation so every scene uses the full tonal range
    Lc = L - 0.55 * (ndi.gaussian_filter(L, 110) - 0.5)
    lo, hi = np.percentile(Lc, [1, 99])
    Lc = np.clip((Lc - lo) / (hi - lo), 0, 1)
    Ls = ndi.gaussian_filter(Lc, 3)
    mx, mn = rgb.max(2), rgb.min(2)
    sat = (mx - mn) / (mx + 1e-4)
    warm = np.clip((rgb[..., 0] - rgb[..., 2]) * 1.6, 0, 1) * np.clip(sat * 1.5, 0, 1)

    subj = np.ones((H, W), bool); outline = np.zeros((H, W), bool)
    if P.get('subj'):
        subj = subject_mask((rgb * 255).astype(np.uint8), P['subj'], 7)
        outline = ndi.binary_dilation(subj, iterations=4) & ~ndi.binary_erosion(subj, iterations=2)
    subj_d = ndi.binary_dilation(subj, iterations=14)
    np.save(os.path.join(SCR, f'subj-{nn}.npy'), subj) if P.get('subj') else None

    # ---------- KEY: edges + hatching ----------
    dogc = ndi.gaussian_filter(Lc, 3) - ndi.gaussian_filter(Lc, 9)
    dogf = ndi.gaussian_filter(Lc, 1.8) - ndi.gaussian_filter(Lc, 5)
    edges = clean(dogc < -P['edge'], P['edge_min']) | clean(dogf < -P['edge'] * 0.9, P['edge_min'] * 1.6)
    if P.get('sym'):
        edges |= clean(np.abs(dogc) > P['sym'], P['edge_min'])
    edges = ndi.binary_dilation(edges, iterations=1)
    Lh = ndi.gaussian_filter(Lc, P.get('lh', 5))
    t1, wob1 = tri_lines(P['angle'], P['hatch'], 0.3, 80, rng)
    w1 = np.interp(Lh, [0.0, 0.12, 0.25, 0.33, P['key_T']], [1.0, 0.85, 0.5, 0.3, 0.0]) + wob1 * 0.02
    hatch = (t1 > 1 - np.clip(w1, 0, 1)) & (w1 > 0.08)
    t2, _ = tri_lines(P['angle'] + 62, P['hatch'], 0.3, 80, rng)
    w2 = np.interp(Lh, [0.0, 0.1, 0.2], [0.8, 0.5, 0.0])
    cross = (t2 > 1 - w2) & (w2 > 0.08)
    key = clean(hatch | cross, 400) | edges
    key = (key & subj_d) | outline if P.get('subj') else key
    key = clean(key, 80)
    key_a = ndi.gaussian_filter(key.astype(np.float32), 0.9)

    # ---------- TONE: ember body with gouge lines ----------
    Lt = ndi.gaussian_filter(Lc, 10) - 0.14 * ndi.gaussian_filter(warm, 10)
    thr = np.quantile(Lt[subj], P['tone_cov'])
    body = Lt < thr
    body = ndi.binary_closing(body, iterations=2) if False else body
    wb = clean(ndi.gaussian_filter(warm, 4) > P.get('warm', 0.3), 6000, 3000)
    body = clean(body, 16000, 9000) | wb
    bare = ndi.gaussian_filter(Lc, 4) > np.quantile(ndi.gaussian_filter(Lc, 4), 1 - P['bare'])
    tg, wobg = tri_lines(-28, P['gouge'], 1.0, 45, rng)
    wg = np.clip((Ls - 0.22) / 0.5, 0, 1) * 0.85 + wobg * 0.05
    gouge = (tg > 1 - np.clip(wg, 0, 0.9)) & (wg > 0.06)
    tone = body & ~(bare & ~wb) & ~gouge & subj

    # ---------- COLOUR: oak where there is foliage ----------
    oak = np.zeros((H, W), bool)
    if P['green']:
        mxc = rgb.argmax(2)
        g = ndi.gaussian_filter(((rgb[..., 1] >= rgb[..., 0] * 0.97) & (sat > 0.12) & (rgb[..., 1] - rgb[..., 2] > 0.04)).astype(np.float32), 6) > 0.55
        g &= ndi.gaussian_filter(Lc, 5) < 0.66
        g = clean(g, 5000, 3000)
        print('   green share', round(float(g.mean()),3))
        if g.mean() > 0.015:
            tg2, wob2 = tri_lines(62, 20, 1.0, 40, rng)
            wg2 = np.clip((ndi.gaussian_filter(Lc, 3) - 0.25) / 0.5, 0, 1) * 0.8
            oak = g & ~((tg2 > 1 - wg2) & (wg2 > 0.06))
    tone = tone & ~ndi.binary_dilation(oak, iterations=2)
    have_oak = bool(oak.any())

    # ---------- finish: frame, roughen, mottle, register ----------
    layers = {}
    fr_t, fr_o, fr_k = (ragged_frame(i, rng) for i in (22, 18, 12))
    def fin(a, frame, frac, off):
        a = ndi.gaussian_filter(a.astype(np.float32), 0.8) * frame
        a = displace(a, rng)
        a = mottle(a, frac, rng)
        return np.clip(shift(a, *off), 0, 1)
    layers['tone'] = fin(tone, fr_t, 0.20, (6.4, 4.4))
    if have_oak:
        layers['colour'] = fin(oak, fr_o, 0.20, (-4.8, 5.6))
    layers['key'] = fin(key_a > 0.5, fr_k, 0.08, (0, 0))
    return layers


COL = {'tone': EMBER, 'colour': OAK, 'key': INK}


def export(nn, pid, layers, plate_path):
    comp = {}
    for size in (640, 320):
        h = size * 3 // 2
        flat = np.ones((h, size, 3), float) * PAPER
        for name, a in layers.items():
            al = np.asarray(Image.fromarray((a * 255).astype(np.uint8)).resize((size, h), Image.LANCZOS)).astype(np.uint8)
            rgba = np.zeros((h, size, 4), np.uint8)
            rgba[..., :3] = COL[name]
            rgba[..., 3] = al
            Image.fromarray(rgba, 'RGBA').save(os.path.join(OUT, f'{nn}-{name}-{size}.webp'), quality=78, method=6, alpha_quality=70)
            f = al[..., None] / 255.0
            flat = flat * (1 - f + f * np.array(COL[name]) / 255.0)
        comp[size] = Image.fromarray(np.clip(flat, 0, 255).astype(np.uint8))
        if size == 640:
            comp[size].save(os.path.join(SCR, f'{nn}-flat-640.webp'), quality=80, method=6)
    return comp


def main():
    sel = sys.argv[1:]
    plates = json.load(open(os.path.join(PL, 'plates.json')))
    os.makedirs(SCR, exist_ok=True)
    tiles = []
    for p in plates:
        nn = f"{p['n']:02d}"
        if sel and nn not in sel:
            continue
        P = {**DEFAULT, **PARAMS.get(nn, {})}
        ph = os.path.join(PL, p['files']['1280'])
        layers = build(nn, ph, P, seed=1000 + p['n'])
        comp = export(nn, p['id'], layers, ph)
        pl = Image.open(os.path.join(PL, p['files']['640'])).convert('RGB')
        sheet = Image.new('RGB', (1300, 980), (238, 232, 220))
        sheet.paste(pl, (10, 10)); sheet.paste(comp[640], (650, 10))
        sheet.save(os.path.join(SCR, f'pair-{nn}.jpg'), quality=88)
        print(nn, p['id'], list(layers), {k: round(float(v.mean()), 3) for k, v in layers.items()})


if __name__ == '__main__':
    main()
