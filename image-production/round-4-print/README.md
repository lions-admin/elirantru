# Round 4 · relief-print artwork ("The block and the print")

Files to produce in ChatGPT (image generation). Six tasks, eight files.
Upload the results to the Drive folder `אלירן השף / AI-generated-4` with the exact file names below.

Palette (use these exact colours, nothing else). See `refs/palette.png`.

| Role | Hex |
|---|---|
| Paper | `#EEE8DC` |
| Dark ink | `#1B1815` |
| Ember ink | `#CC6A2E` |
| Oak green ink | `#183222` |

Reference photographs are in `refs/`. They are references for the OBJECTS only (shape of the tripod, how the chains hang, the fish, the table). Do not copy the photograph's light, blur or colours, and do not draw any recognisable person.

## Shared rules (paste at the top of every prompt)

```
Style: a hand-cut, hand-printed relief print (woodcut) on warm off-white paper, as in a contemporary fine-press book.
Paper colour exactly #EEE8DC. Inks, flat only: dark #1B1815, ember orange #CC6A2E, deep oak green #183222.
Flat ink fields only. No gradients, no photographic shading, no soft shadows, no glow, no texture overlays that look digital.
Highlights are unprinted paper. Lines are cut lines: slightly irregular edges, uneven ink coverage, a small misregistration (1-2 px) between the colour layers and the dark key layer.
The dark layer carries the drawing: outlines, cut lines, hatching that follows the form.
Generous empty paper around the subject. Asymmetric composition.
No people's faces, no text, no letters, no numbers, no signature, no border, no frame, no vignette.
Only what is in the reference photograph may appear: do not add objects, tools, food or decoration that are not there.
```

## E1 · Tripod over the fire (hero)

Attach: `refs/ref-tripod-fire.jpg`, `refs/ref-tripod-chef.jpg`

```
[shared rules]
Subject: a tall three-legged iron cooking tripod standing over an open wood fire on the ground, with chains hanging from its top and food hanging from the chains over the flames, exactly as built in the reference photographs (three straight legs tied at the top, chains, hooks). Low stones around the fire. A short drawn ground line under the legs.
Flames in ember orange with bare-paper highlights; tripod, chains and hanging food in dark ink; a few oak branches entering from one upper corner in oak green.
Composition: the tripod stands in the RIGHT two thirds of the sheet, feet on a clear horizontal ground line near the bottom edge; the LEFT third is empty paper for a headline.
```

- `E1_tripod_2x3_v1.png` : portrait 2:3 (1024×1536)
- `E1_tripod_3x2_v1.png` : landscape 3:2 (1536×1024), same print recomposed wide, empty paper on the left half

## E2 · Fish on the chain

Attach: `refs/ref-fish-on-chain.jpg`

```
[shared rules]
Subject: one whole fish hanging head-down from a hook on an iron chain, between two straight tripod legs, as in the reference photograph. Scales and fins as cut lines; the eye left as a ring of bare paper.
Fish in dark ink with ember-orange body tone and bare-paper highlights; chain in dark ink; no background other than paper, and a thin wisp of smoke as a few cut lines.
Composition: the fish hangs in the upper two thirds, slightly left of centre; the lower third is empty paper.
```

- `E2_fish_2x3_v1.png` : portrait 2:3

## E3 · Long table under the oak

Attach: `refs/ref-long-table-oak.jpg`

```
[shared rules]
Subject: a long table with a cloth, plates, glasses and bottles, and simple wooden chairs, standing on the ground under the spreading branches of an old oak tree, as in the reference photograph. NO people: the chairs are empty, as before the guests sit down.
Oak canopy in oak green with bare-paper gaps between leaves; table, chairs and trunk in dark ink; a few plates and glasses picked out in ember orange.
Composition: the canopy fills the top; the table runs across the lower third on a drawn ground line; open paper in the middle band.
```

- `E3_table_3x2_v1.png` : landscape 3:2
- `E3_table_2x3_v1.png` : portrait 2:3

## O1 · Ornament sheet

No reference needed (the tripod reference may be attached for its shape).

```
A sheet of printer's ornaments for a contemporary fine-press book, each cut by hand in wood: SOLID BLACK on PURE WHITE, no grey, no gradients, no texture, no text.
Slightly irregular hand-cut edges, not clip-art, not perfectly smooth vectors. Each ornament is one compact silhouette with a few cut-out lines inside it.
Six ornaments in a 3 x 2 grid, each centred in its own cell with wide white space around it, none touching:
1. a three-legged cooking tripod with a chain hanging from the top
2. three links of an iron chain, vertical
3. a whole fish, side view, facing left
4. a single oak leaf
5. an acorn
6. a round seal: a solid black disc with a small flame cut out of its centre in white
No other motifs. No patterns borrowed from any decorative tradition (no arabesques, no Celtic knots, no Art Deco).
```

- `O1_ornaments_3x2_v1.png` : 3:2, as large as possible

## O2 · Border strip

```
One horizontal printer's border strip cut by hand in wood: SOLID BLACK on PURE WHITE, no grey, no gradients, no text.
A single row of small knife chips (short wedge-shaped cuts) alternating with small oak leaves, evenly spaced, running the full width, vertically centred, with white space above and below. The left and right ends must match so the strip can repeat. Slightly irregular hand-cut edges.
```

- `O2_strip_3x1_v1.png` : wide 3:1

## N1 · Numerals

```
A specimen row of the ten digits 0 1 2 3 4 5 6 7 8 9 as large wood type: a heavy, high-contrast serif cut by hand in wood and printed once. SOLID BLACK on PURE WHITE, no grey, no gradients.
All ten digits on one baseline, same height, evenly spaced, none touching, wide white margin. Slightly irregular edges and tiny nicks from the knife, but every digit fully legible. Nothing else on the sheet.
```

- `N1_numerals_3x1_v1.png` : wide 3:1

## If something comes out wrong

Re-submit the image with one stated change: "The same print, with one correction: …" (for example: "the tripod has three legs, not four"; "remove the lettering"; "the chairs are empty").
