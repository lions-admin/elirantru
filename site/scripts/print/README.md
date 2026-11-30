# Print tools · hand-made prints to ink layers

Python 3 with numpy, scipy, opencv-python(-headless), Pillow; optional `pip install potracer` for smoother SVG
tracing (otherwise a built-in contour tracer is used; set `PRINT_NO_POTRACE=1` to force it). Run from the repo
root. Every script takes `--out DIR` (default `site/public/print`) and `--review DIR` (review sheets, default a
temp folder), and prints what it wrote. Test with `--out` pointing at a scratch folder first.

- `python3 site/scripts/print/separate.py ~/Downloads/P03_print_2x3_v1.png 03` : un-mix print 03 into `prints/03-tone|colour|key-320|640.webp` (ember / oak / dark; oak skipped under 1.5% cover, `--oak-min`).
- `python3 site/scripts/print/art.py ~/Downloads/E1_tripod_2x3_v1.png e1-tripod` (then `..._3x2_v1.png e1-tripod`): `art/e1-tripod-tall.webp` (1024) `-tall-640.webp`, `-wide.webp` (1536) `-wide-960.webp`, plus `-dark` variants for charcoal and oak bands; same for `E2_fish_2x3_v1.png e2-fish`, `E3_table_3x2_v1.png e3-table`, `E3_table_2x3_v1.png e3-table`.
- `python3 site/scripts/print/ornaments.py ~/Downloads/O1_ornaments_3x2_v1.png --strip ~/Downloads/O2_strip_3x1_v1.png` : `orn/tripod chain-link fish oak-leaf acorn seal .svg` and `orn/strip-chain.svg` (prints the tile width: update `.strip` mask-size in ornaments.css if it is not 64).
- `python3 site/scripts/print/numerals.py ~/Downloads/N1_numerals_3x1_v1.png` : `num/0.svg` ... `num/9.svg`, one shared scale and baseline.

After each run open the review sheet it prints and check it against the source before keeping the files.
