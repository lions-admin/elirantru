# Wave 3 — shared brief for all agents

You are one of four agents extending a cinematic, scroll-driven Hebrew (RTL) site for private chef Eliran Samrai. The engine and scenes 00–03 exist under `site/` and set the quality bar. You work in your own git worktree; three other agents work in theirs at the same time and I merge all four afterwards.

## Read first
- `ART-DIRECTION.md` (concept, palette, type, framing, cut language, reduced motion, budgets).
- `site/src/engine/types.ts`, `site/src/engine/module.ts`, `site/src/data/scenes.ts`, `site/src/data/art.ts`, and the existing scene modules in `site/src/scenes/` — this is the pattern to follow. All seven layouts (`full | porthole | tri | split | ext | black | gen`) exist in the engine but only full, porthole, ext and black have been exercised; if you are the first to use one, verify it and fix the engine minimally if needed.
- `research/REVIEW-2.md` — the design review. Its replacement table (section 3) and scene 11/12 design (section 4) are decisions, as amended below.
- `storyboard/index.html` array `S` for intent, copy and cut notes of your scenes (REVIEW-2 and this brief override it).
- `research/GEN-QA-2.md` for measured corrections to generated assets.

## Decisions already made by the client
- Scenes 06–09 are shortened and lose the labels א׳/ב׳/ג׳/ד׳. Workshops ARE an existing service, so scene 09 stays (short).
- Generated images G03 (sea) and X03 (plate for 0898) are cut. Remaining generated assets: G01 ember, G02 smoke, X01, X02, G04 ash texture, G05 sparks overlay. Never show the chef, guests or food in anything generated.
- All guest photos are cleared. The alcohol bottle photo 0856 is NOT cleared: don't use it.
- Contact is through a floating AI chat (another agent builds it). The call-to-action label stays "לתאם ערב"; point any CTA you add at `#contact` like the existing ones and the chat agent rewires them.
- No invented facts. Where the storyboard has `[לאישור הלקוח]`, write neutral copy that needs no fact, or leave the element out. Nothing in square brackets may appear on screen.

## Assets
- Photos: `site/public/img/<ID>-<width>.avif|webp`, manifest `site/src/data/assets.json` (82 photos + generated). Every ID named in REVIEW-2's replacement table is already there. If you need a photo that is not in the manifest, pick another that is; you cannot download new ones.
- Charcoal graphics as tintable alpha masks (black + alpha; use CSS `mask-image` with a palette colour): `site/public/gfx/emblem`, `frame-circle`, `frame-triangle`, `frame-line`, `icon-{flame,fish,knife,glass,oak,plate,table,chain}`, `stroke-{line,wave,fade,side,double}` — each as `.webp` and `.png`.

## Rules
- Put your scene data ONLY in your own files (named in your task) — `site/src/data/scenes-*.ts` and `site/src/data/art-*.ts` are pre-created and already wired into `scenes.ts`/`art.ts`. Don't edit `scenes.ts`, `art.ts`, or other agents' files. Scene modules go in `site/src/scenes/` with your scene number in the filename.
- Avoid touching `site/src/engine/`, `site/src/main.ts`, `site/index.html` and the global stylesheet. If you must (a real engine bug or a missing capability), keep the change small and additive and list every such edit in your report so I can merge by hand.
- No photo may be used that another scene already uses, except where your task names a deliberate callback. Scenes 00–03 use: 527836, 527879, 527834, 527841, 528388, 527960, 528047, 527999, 528327, 528023, 528572, 0934, 527760, 528358, 528383, 528042, 528002, 528257, 0660, 527930.
- Radial-zoom cut: only where your task says. `difference` blend text: not at all outside the montage. Triangle mask: scene 05 only. Text never on a face; every photo gets focal/subject/faces/avoid data, and no shot may lose its subject at 1440×900 or 390×844. Portrait photos are never shown `full` on desktop — use `ext`, `split` on charcoal (#121110, image full height at the screen edge, not a boxed image on cream), or a landscape alternative.
- Type follows the existing scale (words ~17vw desktop / ~22vw mobile; sentences fitted to one or two lines), Frank Ruhl Libre 300 breathing to 420. Hebrew copy: short, verbs and materials, no adjectives, no clichés.
- Mobile is the main audience: design each frame for 390×844 first, then desktop.
- `prefers-reduced-motion` must work for everything you add.

## Verify before reporting
From `site/`: `npm ci`, `npm run build`, `npx vite preview --port <a free port>`. Playwright + Chromium are preinstalled (`require('playwright')`, no install, no options). `site/scripts/shoot.cjs` is the capture script used for 00–03 (args: out dir, d|m|both, query, 'reduced'); adapt a copy for your scenes and port. Capture every frame of your scenes at 1440×900 and 390×844 (deviceScaleFactor 1), look at each image, and fix what is wrong. Console must be clean.

## Finish
Commit your work in your worktree (do not push). Report: what you built; the final shot list per frame (desktop/mobile photo IDs and copy); every file you touched outside your own; deviations from the brief and why; the screenshot directory; and anything that still looks wrong or that you did not verify.
