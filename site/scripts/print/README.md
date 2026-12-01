# Print tools · hand-made prints to ink layers

Python 3 with numpy, scipy, opencv-python(-headless), Pillow; optional `pip install potracer` for smoother SVG
tracing (otherwise a built-in contour tracer is used; set `PRINT_NO_POTRACE=1` to force it). Run from the repo
root. Every script takes `--out DIR` (default `site/public/print`) and `--review DIR` (review sheets, default a
temp folder), and prints what it wrote. Test with `--out` pointing at a scratch folder first.

- `python3 site/scripts/print/separate.py media-src/gen4/P03_print_2x3_v1.png 03` : un-mix print 03 into
  `prints/03-tone|colour|key-320|640.webp` (ember / oak / dark). The oak (`colour`) layer is written only when the
  print has a real green population (and covers at least 1.5%, `--oak-min`); otherwise a stale `03-colour-*` is
  removed and the page must not reference it.
- `python3 site/scripts/print/art.py media-src/gen4/E1_tripod_2x3_v2.png e1-tripod` (then `..._3x2_v1.png e1-tripod`):
  `art/e1-tripod-tall.webp` (1024) `-tall-640.webp`, `-wide.webp` (1536) `-wide-960.webp`. Editorial prints stand
  on paper only: there is no dark-ground variant (computed ones were unusable blobs).
- `python3 site/scripts/print/ornaments.py …O1_ornaments_3x2_v2.png --strip …O2_strip_3x1_v1.png` : `orn/*.svg`.
- `python3 site/scripts/print/numerals.py media-src/gen4/N1_numerals_3x1_v1.png` : `num/0.svg` … `num/9.svg` and the
  outline copies `num/line-0.svg` … (the misregistered dark copy of a cut numeral). `--lines-only` rewrites just
  the outlines from the existing digits.
- `python3 site/scripts/print/plates.py` : the nine sequence plates at 320, 480, 640 and 1280 wide.

## How the separation works (`_common.separate_inks`, shared by separate.py and art.py)

The generated prints use three inks on a paper sheet. The dark ink and the oak green are close in Lab (both
L ~16-30); they differ in hue: the dark ink sits at a* ~ -0.5…-3.5 (a slightly cool black), the green at
a* ~ -12…-17. (A colour cluster seeded with the palette hexes drifted between them: whole dark aprons came out as
speckled green, and real foliage as black.) So:

1. The local sheet colour is estimated (paper drifts and vignettes).
2. Coverage: each pixel is un-mixed against the sheet with the ember ink and the dark-family inks as actually
   printed (measured from the solid pixels); dark + green coverage is summed into one dark-family coverage.
3. Which dark-family ink: the dark ink's own a* is the mode of the near-neutral solid pixels; a green population
   exists only if at least 0.4% of the canvas is solid ink 7 or more a* units greener than that. Per-pixel
   greenness is averaged over the neighbourhood weighted by coverage squared (edge pixels take the label of the
   solid ink beside them), then decided with hysteresis (clear green seeds grow through connected, moderately
   green ink, so a heavily printed green branch does not split into patches), cleaned of small islands both ways,
   and given a sub-pixel soft edge. Each flat field is one ink with a crisp cut edge.

Review sheet: source | layers on paper (palette inks) | ink label (green = oak layer) | difference x4 between the
source and the layers re-printed with the measured inks on the estimated sheet. The last panel should be
near-uniform dark; a flat field showing up in it means a wrong ink. Check every sheet, and the `NN-crop640.png`
1:1 crop for edges.

## Encoding

A layer is one constant colour plus alpha, so all its information is in the alpha. Layers are written as lossless
WebP with the alpha quantised to 10 steps (`_common.LAYER_ENCODING`): solid ink and bare paper stay exact; only the
anti-aliased cut edge and the paper grain inside the ink are stepped, which is invisible at 3x zoom. Editorial
prints snap colour to the three inks and their 50% pairwise blends and quantise alpha to 12 steps, also lossless.
Measured: the nine prints' layers 3.43 MB -> 1.35 MB (largest layer 194 KB -> 77 KB); the editorial prints
1.92 MB -> 0.98 MB. Lossy WebP (opaque, multiply-ready) was tried and is larger at equal edge quality.
