#!/usr/bin/env python3
"""Placeholder ornaments and UI marks for the print site (site/print.html).

Writes single-colour SVGs (black on transparent; used as CSS masks filled with currentColor) to
site/public/print/orn/ and site/public/print/marks/. The ornament motifs come only from the
brief's sources: the cooking tripod, a chain link, a fish, an oak leaf and an acorn, plus the seal.
Edges are roughened with a fixed seed so they read as cut by hand; rebuilding gives identical files.

These are PLACEHOLDERS: hand-cut versions will replace the files in orn/ under the same names.
Usage: python3 site/scripts/print-ornaments.py
"""
import math
import random
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "public" / "print"
ORN = ROOT / "orn"
MARKS = ROOT / "marks"


def resample(pts, step):
    """Closed polygon -> points spaced about `step` apart."""
    out = []
    n = len(pts)
    for i in range(n):
        x0, y0 = pts[i]
        x1, y1 = pts[(i + 1) % n]
        d = math.hypot(x1 - x0, y1 - y0)
        k = max(1, int(d / step))
        for j in range(k):
            t = j / k
            out.append((x0 + (x1 - x0) * t, y0 + (y1 - y0) * t))
    return out


def rough(pts, amp, seed, step=0.9, freqs=(3, 7, 13, 29)):
    """Displace a closed polygon along its normals by a smooth periodic noise (hand-cut edge)."""
    rnd = random.Random(seed)
    p = resample(pts, step)
    n = len(p)
    waves = [(f, rnd.uniform(0, 2 * math.pi), amp / (1 + i * 0.9)) for i, f in enumerate(freqs)]
    out = []
    for i in range(n):
        x, y = p[i]
        xa, ya = p[i - 1]
        xb, yb = p[(i + 1) % n]
        tx, ty = xb - xa, yb - ya
        L = math.hypot(tx, ty) or 1
        nx, ny = -ty / L, tx / L
        t = i / n
        d = sum(a * math.sin(2 * math.pi * f * t + ph) for f, ph, a in waves)
        d += rnd.uniform(-amp, amp) * 0.25  # a few chips
        out.append((x + nx * d, y + ny * d))
    return out


def path(pts):
    s = "M" + " L".join(f"{x:.2f} {y:.2f}" for x, y in pts) + "Z"
    return s


def ellipse(cx, cy, rx, ry, n=72, a0=0.0, a1=2 * math.pi):
    return [(cx + rx * math.cos(a0 + (a1 - a0) * i / n), cy + ry * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n)]


def bar(x0, y0, x1, y1, w0, w1=None):
    """A tapered quadrilateral from (x0,y0) to (x1,y1)."""
    w1 = w0 if w1 is None else w1
    dx, dy = x1 - x0, y1 - y0
    L = math.hypot(dx, dy)
    nx, ny = -dy / L, dx / L
    return [(x0 + nx * w0 / 2, y0 + ny * w0 / 2), (x1 + nx * w1 / 2, y1 + ny * w1 / 2),
            (x1 - nx * w1 / 2, y1 - ny * w1 / 2), (x0 - nx * w0 / 2, y0 - ny * w0 / 2)]


def svg(w, h, solid, cut=(), extra=""):
    """solid / cut: lists of path strings. Cut shapes are removed via an internal mask."""
    ink = "".join(f'<path d="{d}"/>' for d in solid)
    if not cut:
        return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">'
                f'<g fill="#000">{ink}</g>{extra}</svg>\n')
    holes = "".join(f'<path d="{d}"/>' for d in cut)
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">'
            f'<mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="{w}" height="{h}">'
            f'<g fill="#fff">{ink}</g><g fill="#000">{holes}</g></mask>'
            f'<rect width="{w}" height="{h}" fill="#000" mask="url(#m)"/></svg>\n')


# ---------------------------------------------------------------- motifs

def tripod_parts(ox=0.0, oy=0.0, s=1.0, seed=10):
    """Iron tripod: three legs, a hanging chain and a pot over three flames (100 x 100 box)."""
    T = lambda pts: [(ox + x * s, oy + y * s) for x, y in pts]
    a = 0.7 * s
    parts = [
        rough(T(bar(49, 6, 13, 95, 4.2, 5.6)), a, seed + 1),
        rough(T(bar(51, 6, 87, 95, 4.2, 5.6)), a, seed + 2),
        rough(T(bar(50, 7, 57, 97, 3.0, 4.0)), a, seed + 3),
        rough(T(ellipse(50, 8, 5.5, 4.2, 40)), a * 0.6, seed + 4),
    ]
    # chain: alternate a flat link (outline) and an edge-on link (bar)
    holes = []
    y = 13.0
    for i in range(4):
        if i % 2 == 0:
            parts.append(rough(T(ellipse(50, y + 3.2, 2.6, 4.0, 36)), a * 0.35, seed + 10 + i))
            holes.append(rough(T(ellipse(50, y + 3.2, 1.0, 2.3, 24)), a * 0.2, seed + 20 + i))
        else:
            parts.append(rough(T(bar(50, y + 0.3, 50, y + 6.2, 1.7)), a * 0.3, seed + 10 + i))
        y += 6.0
    # hook and pot
    parts.append(rough(T(bar(50, y, 50, y + 4, 1.4)), a * 0.3, seed + 30))
    y += 4
    pot = [(36, y + 3)] + [(50 + 15 * math.cos(math.pi * t / 30), y + 3 + 13 * math.sin(math.pi * t / 30)) for t in range(0, 31)][::-1]
    pot = [(35, y + 3), (65, y + 3)] + [(50 + 15 * math.cos(math.pi * t / 30), y + 3 + 13 * math.sin(math.pi * t / 30)) for t in range(0, 31)]
    parts.append(rough(T(pot), a * 0.6, seed + 31))
    parts.append(rough(T(bar(33, y + 2.6, 67, y + 2.6, 2.6)), a * 0.4, seed + 32))  # rim
    holes.append(rough(T(bar(41, y + 8, 52, y + 8, 1.2)), a * 0.2, seed + 33))  # a cut highlight on the pot
    # flames
    base = 96.0
    for k, (fx, fh, fw) in enumerate(((41, 17, 7), (50, 23, 8), (59, 16, 7))):
        fl = [(fx - fw / 2, base), (fx - fw * 0.35, base - fh * 0.45), (fx - fw * 0.05, base - fh),
              (fx + fw * 0.2, base - fh * 0.62), (fx + fw * 0.45, base - fh * 0.3), (fx + fw / 2, base)]
        parts.append(rough(T(fl), a * 0.5, seed + 40 + k))
    return parts, holes


def tripod():
    parts, holes = tripod_parts()
    return svg(100, 100, [path(p) for p in parts], [path(h) for h in holes])


def chain_link():
    outer = rough(stadium(8, 7, 92, 43), 0.45, 201)
    inner = rough(stadium(22, 17, 78, 33), 0.35, 202)
    return svg(100, 50, [path(outer)], [path(inner)])


def stadium(x0, y0, x1, y1, n=24):
    r = (y1 - y0) / 2
    cy = (y0 + y1) / 2
    pts = []
    for i in range(n + 1):
        a = -math.pi / 2 + math.pi * i / n
        pts.append((x1 - r + r * math.cos(a), cy + r * math.sin(a)))
    for i in range(n + 1):
        a = math.pi / 2 + math.pi * i / n
        pts.append((x0 + r + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def fish_parts(seed=300):
    # body: a lens from the head (x=8) to the tail root (x=88)
    top = [(8 + 80 * t, 30 - 21 * math.sin(math.pi * t) ** 0.8 - 2 * t) for t in [i / 40 for i in range(41)]]
    bot = [(8 + 80 * t, 30 + 17 * math.sin(math.pi * t) ** 0.85 - 1 * t) for t in [i / 40 for i in range(41)]][::-1]
    body = top + [(92, 27), (112, 12), (106, 29), (113, 47), (92, 31)] + bot
    holes = [
        rough(ellipse(22, 26, 2.6, 2.6, 24), 0.25, seed + 2),                     # eye
        rough([(31, 16), (34, 30), (31, 43), (29.5, 30)], 0.25, seed + 3),         # gill cut
    ]
    # scale cuts: short chevrons along the flank
    k = 0
    for cx in range(42, 84, 9):
        for cy in (23, 33):
            holes.append(rough([(cx, cy - 3), (cx + 4.2, cy), (cx, cy + 3), (cx + 1.6, cy)], 0.2, seed + 10 + k))
            k += 1
    fins = [rough([(44, 11), (56, 4), (64, 10)], 0.4, seed + 4), rough([(50, 44), (60, 52), (64, 44)], 0.4, seed + 5)]
    return [rough(body, 0.8, seed + 1)] + fins, holes


def fish():
    parts, holes = fish_parts()
    return svg(120, 60, [path(p) for p in parts], [path(h) for h in holes])


def oak_leaf(seed=400):
    # lobed outline: radius as a function of angle around a long axis, 60 x 120 box, stem at the bottom
    pts = []
    n = 220
    for i in range(n):
        t = i / n
        y = 6 + 98 * (0.5 - 0.5 * math.cos(2 * math.pi * t))  # top -> bottom -> top
        side = 1 if t < 0.5 else -1
        u = (y - 6) / 98
        env = math.sin(math.pi * u) ** 0.7 * (1 - 0.25 * u)
        lobes = 0.38 + 0.62 * abs(math.sin(math.pi * (u * 4.2 + 0.1))) ** 0.55
        w = 28 * env * lobes
        pts.append((30 + side * w, y))
    leaf = rough(pts, 0.7, seed + 1)
    stem = rough(bar(30, 98, 31.5, 116, 3.0, 2.2), 0.3, seed + 2)
    rib = rough(bar(30, 14, 30, 98, 1.0, 2.2), 0.2, seed + 3)
    veins = []
    for k, y in enumerate((30, 44, 58, 72, 86)):
        veins.append(rough(bar(30, y + 4, 30 - 15, y - 4, 1.4, 0.6), 0.15, seed + 10 + k))
        veins.append(rough(bar(30, y + 4, 30 + 15, y - 4, 1.4, 0.6), 0.15, seed + 20 + k))
    return svg(60, 120, [path(leaf), path(stem)], [path(rib)] + [path(v) for v in veins])


def acorn(seed=500):
    cap = [(6, 34)] + [(30 + 25 * math.cos(math.pi + math.pi * i / 30), 34 + 22 * math.sin(math.pi + math.pi * i / 30) * 0.8) for i in range(31)] + [(54, 34), (52, 39), (8, 39)]
    nut = [(30 + 19 * math.cos(math.pi * i / 40), 43 + 34 * math.sin(math.pi * i / 40)) for i in range(41)] + [(10, 43), (50, 43)]
    nut = [(11, 43), (49, 43)] + [(30 + 19 * math.cos(math.pi * i / 40), 43 + 33 * math.sin(math.pi * i / 40) ** 1.25) for i in range(41)]
    stem = bar(30, 18, 34, 5, 3.4, 2.4)
    holes = []
    k = 0
    for row, y in enumerate((24, 30)):
        for x in range(13 + row * 3, 50, 7):
            holes.append(rough([(x - 2, y), (x, y - 2), (x + 2, y), (x, y + 2)], 0.12, seed + 10 + k))
            k += 1
    holes.append(rough(bar(22, 52, 21, 66, 2.0, 0.8), 0.15, seed + 40))  # highlight cut on the nut
    return svg(60, 80, [path(rough(cap, 0.6, seed + 1)), path(rough(nut, 0.7, seed + 2)), path(rough(stem, 0.3, seed + 3))],
               [path(h) for h in holes])


def seal(seed=600):
    disc = rough(ellipse(50, 50, 47, 47, 160), 1.1, seed + 1, freqs=(5, 11, 23, 41))
    ring = rough(ellipse(50, 50, 41, 41, 140), 0.5, seed + 2)
    ring_in = rough(ellipse(50, 50, 39, 39, 140), 0.5, seed + 3)
    parts, holes = tripod_parts(ox=22, oy=20, s=0.56, seed=610)
    # the ring is cut out of the disc; the tripod is cut out; its own holes are put back as ink
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">'
        '<mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100">'
        f'<path fill="#fff" d="{path(disc)}"/>'
        f'<path fill="#000" fill-rule="evenodd" d="{path(ring)} {path(ring_in)}"/>'
        + "".join(f'<path fill="#000" d="{path(p)}"/>' for p in parts)
        + "".join(f'<path fill="#fff" d="{path(h)}"/>' for h in holes)
        + '</mask><rect width="100" height="100" fill="#000" mask="url(#m)"/></svg>\n'
    )


def strip_chain(seed=700):
    """One horizontally tileable repeat (64 x 16) of a chain: a flat link and an edge-on link."""
    outer = rough(stadium(2, 2.5, 38, 13.5, 16), 0.35, seed + 1, step=0.6)
    inner = rough(stadium(9, 6.2, 31, 9.8, 12), 0.25, seed + 2, step=0.5)
    edge = rough(bar(33, 8, 69, 8, 3.4), 0.3, seed + 3, step=0.6)
    edge2 = [(x - 64, y) for x, y in edge]  # wraps around the tile edge
    return svg(64, 16, [path(outer), path(edge), path(edge2)], [path(inner)])


# ---------------------------------------------------------------- UI marks (clean geometry, 16 x 16)

def marks():
    m = {}
    m["tick"] = svg(16, 16, ["M2.2 8.6 L3.8 7 L6.4 9.6 L12.2 3.8 L13.8 5.4 L6.4 12.8Z"])
    m["cross"] = svg(16, 16, ["M3.4 2 L8 6.6 L12.6 2 L14 3.4 L9.4 8 L14 12.6 L12.6 14 L8 9.4 L3.4 14 L2 12.6 L6.6 8 L2 3.4Z"])
    m["box-cross"] = svg(16, 16, ["M1 1 H15 V15 H1Z M2.5 2.5 V13.5 H13.5 V2.5Z",
                                  "M4.6 3.6 L8 7 L11.4 3.6 L12.4 4.6 L9 8 L12.4 11.4 L11.4 12.4 L8 9 L4.6 12.4 L3.6 11.4 L7 8 L3.6 4.6Z"])
    m["triangle"] = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="16" height="16">'
                     '<path fill="#000" fill-rule="evenodd" d="M8 1 L15.4 14.6 H0.6Z M7.1 5.4 H8.9 L8.6 10 H7.4Z M7.1 11.2 H8.9 V12.9 H7.1Z"/></svg>\n')
    m["info"] = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="16" height="16">'
                 '<path fill="#000" fill-rule="evenodd" d="M8 0.8 A7.2 7.2 0 1 1 7.99 0.8Z M8 2.3 A5.7 5.7 0 1 0 8.01 2.3Z"/>'
                 '<path fill="#000" d="M7.1 6.6 H8.9 V12 H7.1Z M7.1 3.9 H8.9 V5.6 H7.1Z"/></svg>\n')
    m["alert"] = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="16" height="16">'
                  '<path fill="#000" fill-rule="evenodd" d="M8 0.8 A7.2 7.2 0 1 1 7.99 0.8Z M8 2.3 A5.7 5.7 0 1 0 8.01 2.3Z"/>'
                  '<path fill="#000" d="M7.1 3.9 H8.9 L8.6 9.4 H7.4Z M7.1 10.4 H8.9 V12.1 H7.1Z"/></svg>\n')
    m["pending"] = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="16" height="16">'
                    '<path fill="#000" fill-rule="evenodd" d="M8 1 A7 7 0 1 1 7.99 1Z M8 2.6 A5.4 5.4 0 1 0 8.01 2.6Z"/>'
                    '<path fill="#000" d="M8 2.6 A5.4 5.4 0 0 1 8 13.4Z"/></svg>\n')
    m["dash"] = svg(16, 16, ["M3 7 H13 V9 H3Z"])
    m["diamond"] = svg(16, 16, ["M8 2 L14 8 L8 14 L2 8Z"])
    m["menu"] = svg(24, 24, ["M3 6 H21 V7.75 H3Z", "M3 11.1 H21 V12.85 H3Z", "M3 16.25 H21 V18 H3Z"])
    m["close"] = svg(24, 24, ["M5.2 4 L12 10.8 L18.8 4 L20 5.2 L13.2 12 L20 18.8 L18.8 20 L12 13.2 L5.2 20 L4 18.8 L10.8 12 L4 5.2Z"])
    m["chevron"] = svg(16, 16, ["M3 5.6 L4.4 4.2 L8 7.8 L11.6 4.2 L13 5.6 L8 10.6Z"])
    return m


def main():
    ORN.mkdir(parents=True, exist_ok=True)
    MARKS.mkdir(parents=True, exist_ok=True)
    files = {
        "tripod.svg": tripod(), "chain-link.svg": chain_link(), "fish.svg": fish(),
        "oak-leaf.svg": oak_leaf(), "acorn.svg": acorn(), "seal.svg": seal(), "strip-chain.svg": strip_chain(),
    }
    for name, s in files.items():
        (ORN / name).write_text(s)
        print("orn/" + name, len(s))
    for name, s in marks().items():
        (MARKS / f"{name}.svg").write_text(s)
    print("marks:", ", ".join(sorted(marks())))


if __name__ == "__main__":
    main()
