#!/usr/bin/env python3
"""Convert source photos to responsive AVIF + WebP and update the asset manifest.

Usage:
  python3 site/scripts/convert-images.py [-o OUT_DIR] [-m MANIFEST] [-j JOBS] PATH [PATH ...]
  PATH is a file or a directory (all *.jpg/*.jpeg/*.png inside). Names like
  moshiks-<ID>.jpg give ID=<ID>; otherwise ID is the file stem.
  Defaults: OUT_DIR=site/public/img, MANIFEST=site/src/data/assets.json
  Example: python3 site/scripts/convert-images.py media-src/src
Landscape widths 1600/800, portrait 1200/720. AVIF q55, WebP q72.
If the largest AVIF exceeds 160KB, AVIF quality is lowered in steps of 5 (min 45)
until it is <= 90KB; the manifest records "avif_q" when lowered.
Re-running overwrites outputs for the given inputs and merges into the manifest.
"""
import argparse, io, json, os, re, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
from PIL import Image, ImageCms, ImageOps

ROOT = Path(__file__).resolve().parents[2]
AVIF_Q, WEBP_Q, AVIF_MIN_Q = 55, 72, 45
TARGET, LIMIT = 90 * 1024, 160 * 1024
_SRGB = ImageCms.createProfile("sRGB")

def to_srgb(im):
    icc = im.info.get("icc_profile")
    if icc:
        try:
            src = ImageCms.ImageCmsProfile(io.BytesIO(icc))
            im = ImageCms.profileToProfile(im, src, _SRGB, outputMode="RGB")
        except Exception:
            pass
    return im.convert("RGB")

def process(args):
    path, out_dir = args
    path, out_dir = Path(path), Path(out_dir)
    m = re.match(r"moshiks-(.+)$", path.stem)
    pid = m.group(1) if m else path.stem
    im = ImageOps.exif_transpose(Image.open(path))
    im = to_srgb(im)
    w, h = im.size
    orient = "L" if w > h else "P"
    widths = [1600, 800] if orient == "L" else [1200, 720]
    px = im.resize((1, 1), Image.BOX).getpixel((0, 0))
    avg = "#%02x%02x%02x" % px
    q = AVIF_Q
    note = None
    for i, tw in enumerate(widths):
        rw = min(tw, w)
        rim = im if rw == w else im.resize((rw, round(h * rw / w)), Image.LANCZOS)
        ap = out_dir / f"{pid}-{tw}.avif"
        while True:
            rim.save(ap, "AVIF", quality=q)
            size = ap.stat().st_size
            if i == 0 and size > LIMIT and q > AVIF_MIN_Q:
                q -= 5
                continue
            if i == 0 and q < AVIF_Q and size > TARGET and q > AVIF_MIN_Q:
                q -= 5
                continue
            break
        if i == 0 and q < AVIF_Q:
            note = q
        rim.save(out_dir / f"{pid}-{tw}.webp", "WEBP", quality=WEBP_Q, method=6)
    entry = {"w": w, "h": h, "orient": orient, "widths": widths, "avg": avg}
    if note:
        entry["avif_q"] = note
    return pid, entry

def collect(paths):
    exts = {".jpg", ".jpeg", ".png"}
    files = []
    for p in map(Path, paths):
        if p.is_dir():
            files += sorted(f for f in p.iterdir() if f.suffix.lower() in exts)
        else:
            files.append(p)
    return files

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("paths", nargs="+")
    ap.add_argument("-o", "--out", default=str(ROOT / "site/public/img"))
    ap.add_argument("-m", "--manifest", default=str(ROOT / "site/src/data/assets.json"))
    ap.add_argument("-j", "--jobs", type=int, default=os.cpu_count() or 2)
    a = ap.parse_args()
    files = collect(a.paths)
    if not files:
        sys.exit("no input files")
    out = Path(a.out); out.mkdir(parents=True, exist_ok=True)
    mf = Path(a.manifest); mf.parent.mkdir(parents=True, exist_ok=True)
    manifest = json.loads(mf.read_text()) if mf.exists() else {}
    with ProcessPoolExecutor(a.jobs) as ex:
        for pid, entry in ex.map(process, [(f, out) for f in files]):
            manifest[pid] = entry
            print(pid, entry)
    manifest = dict(sorted(manifest.items()))
    mf.write_text(json.dumps(manifest, indent=1) + "\n")
    print(f"{len(files)} converted; manifest has {len(manifest)} entries")

if __name__ == "__main__":
    main()
