#!/usr/bin/env python3
"""Subset the three site fonts to Hebrew + basic Latin and write WOFF2 files.

Usage: python3 site/scripts/subset-fonts.py SRC_DIR
SRC_DIR holds the upstream Google Fonts files (OFL):
  FrankRuhlLibre[wght].ttf        github.com/google/fonts/tree/main/ofl/frankruhllibre
  Bellefair-Regular.ttf           .../ofl/bellefair
  NotoSansHebrew[wdth,wght].ttf   .../ofl/notosanshebrew
Output: site/src/fonts/*.woff2 (one file per family, variable wght kept for
Frank Ruhl Libre 300-900 and Noto Sans Hebrew 400-500; Noto's wdth axis pinned
to 100). Requires: pip install fonttools brotli

Print site (site/print.html): IBM Plex Sans Hebrew 400/500/600 (OFL) from npm:
  npm pack @ibm/plex-sans-hebrew@1.1.0 && tar xzf ibm-plex-sans-hebrew-1.1.0.tgz
  python3 site/scripts/subset-fonts.py --plex package/fonts/complete/woff2
Output: site/src/fonts/plex-sans-hebrew-{400,500,600}.woff2 (Hebrew + basic Latin).
"""
import sys
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools import subset
from fontTools.varLib import instancer

OUT = Path(__file__).resolve().parents[1] / "src" / "fonts"
UNICODES = (
    list(range(0x20, 0x7F))            # Basic Latin
    + [0xA0, 0xAB, 0xBB, 0xB7]         # nbsp, guillemets, middle dot
    + list(range(0x0591, 0x05F5))      # Hebrew (incl. niqqud, geresh/gershayim)
    + list(range(0xFB1D, 0xFB50))      # Hebrew presentation forms
    + [0x200E, 0x200F, 0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x201E,
       0x2026, 0x20AA, 0x2190, 0x2192, 0x25CF]
)

def run(src, out, axes=None):
    f = TTFont(src)
    opts = subset.Options()
    opts.flavor = "woff2"
    opts.layout_features = ["*"]
    opts.name_IDs = ["*"]
    opts.notdef_outline = True
    opts.drop_tables += ["DSIG"]
    s = subset.Subsetter(opts)
    s.populate(unicodes=UNICODES)
    s.subset(f)
    if axes:
        f = instancer.instantiateVariableFont(f, axes)
    f.flavor = "woff2"
    f.save(out)
    print(out.name, out.stat().st_size)

def plex(src):
    OUT.mkdir(parents=True, exist_ok=True)
    for w, name in ((400, "Regular"), (500, "Medium"), (600, "SemiBold")):
        run(src / f"IBMPlexSansHebrew-{name}.woff2", OUT / f"plex-sans-hebrew-{w}.woff2")

def main():
    if sys.argv[1] == "--plex":
        plex(Path(sys.argv[2]))
        return
    src = Path(sys.argv[1])
    OUT.mkdir(parents=True, exist_ok=True)
    run(src / "FrankRuhlLibre[wght].ttf", OUT / "frank-ruhl-libre-var.woff2", {"wght": (300, 900)})
    run(src / "Bellefair-Regular.ttf", OUT / "bellefair.woff2")
    run(src / "NotoSansHebrew[wdth,wght].ttf", OUT / "noto-sans-hebrew-var.woff2", {"wdth": 100, "wght": (400, 500)})

if __name__ == "__main__":
    main()
