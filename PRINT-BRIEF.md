# PRINT-BRIEF · the site as "The block and the print"

This replaces `ART-DIRECTION.md` and `WAVE3-BRIEF.md` as the source of truth for the site's look and UX.
The full design template and the restyle prompt it comes from are kept locally (not in the repo) at
`media-src/spec/BLOCK-AND-PRINT.md` and `media-src/spec/PRINT-RESTYLE-PROMPT.md`. Read both in full before
working. Where this brief and the template differ, this brief wins.

## What is being built

The cinematic scroll film (full-bleed photos, text over pictures, WebGL, step navigation) is retired. The site
becomes one normally scrolling page on warm paper, built band by band, plus a short optional opening film made
of page elements. Hebrew only, right-to-left. Vite + TypeScript, no framework, no UI library.

Owner's decisions: paper page + short opening film; oak green as the ground ink; the sequence is the nine verbs
of the evening; quality is not to be compromised.

## The block and the print

- **The block:** the real photographs of Eliran's evenings (catalog in `research/catalog/*.jsonl`, renditions in
  `site/public/img/`, manifest `site/src/data/assets.json`, originals in `media-src/src/`). Every photograph
  appears as a plate, and each photograph appears once on the site.
- **The print:** woodcut. Everything that is not a photograph is flat ink on paper.
- **Ornament sources, and only these:** the cooking tripod, a chain link, a fish, an oak leaf and acorn.
  No borrowed decorative traditions.

## Palette (contrast computed)

| Role | Token | Hex | Notes |
|---|---|---|---|
| Paper | `--paper` | `#EEE8DC` | page ground; text on dark bands |
| Dark ink | `--charcoal` | `#1B1815` | 14.5:1 on paper |
| Action ink (ember) | `--ember` | `#CC6A2E` | dark on ember 4.77:1. Ember on paper 3.2:1: never text on paper |
| Ground ink (oak) | `--oak` | `#183222` | paper on oak 11.3:1; ember on oak 3.7:1 (large numerals only) |
| Seal ink (pomegranate) | `--pom` | `#8E2433` | 7.0:1 on paper. One seal per screen, and errors |

Supporting tones are mixed from paper and dark ink only (raised paper, darker paper, secondary text, hairlines at
22% and strong lines at 55%), as in the template. Derive and check them; add no further hues.

## Type

- Display: Frank Ruhl Libre (already self-hosted, variable). Statements at 800.
- Text: IBM Plex Sans Hebrew 400/500/600, self-hosted and subset. Bellefair and Noto Sans Hebrew are dropped.
- Hebrew rules from the template: letter-spacing 0 everywhere, body 1.125rem at line-height 1.7, display line
  heights about 0.1 looser. Logical CSS properties only. Left-to-right values (phone, email, handles) in
  `<bdi dir="ltr">`.
- Statements are short sentences ending with a full stop. No eyebrow labels.

## Grounds: who owns which ink

- Oak green band: what can be booked (the index of services).
- Charcoal band: real photographs of the table and guests; the footer.
- Ember band: the booking call. One per page.

## The one primary action

"לתאם ערב". It opens the AI chat (`site/src/chat/`, lazy chunk; every `a[href="#contact"]` is intercepted by
`site/src/chat/launcher.ts`; without JS it lands on the `#contact` block in the footer with the WhatsApp link).
Same wording everywhere. One filled button per screen.

## Page, top to bottom

1. **Hero** on paper: one headline with a full stop, a one-line offer, the primary button and one secondary
   (to the sequence). At the inline end an editorial print (tripod over fire, `E1`) standing on a short oak band.
   One pomegranate seal. Until `E1` arrives, a real photograph as a plate stands in.
2. **Statement** on paper: what this is, in one paragraph. Facts only from `site/src/data/facts.ts`.
3. **The sequence** on paper: the nine verbs, 01–09. Each unit: plate, the print derived from that same
   photograph, a cut numeral, the verb as title, and at most two factual lines (or none; do not invent).
   Verbs and their plates (portrait photographs): 01 להדליק `0934` · 02 לחכות `527760` · 03 לתלות `528358` ·
   04 לפרוס `528383` · 05 לזלף `528042` · 06 להגיש `528002` · 07 לטעום `528257` · 08 להרים כוס `0660` ·
   09 לרקוד `528572`.
4. **Index** on the oak band: ארוחה פרטית · אירוע אישי · סדנה בטבע, with דגים ופירות ים as a tagged row.
   Existing copy for each is in the old scene data (`site/src/data/scenes-04-07.ts`, `scenes-08-10.ts`).
5. **The table** on a charcoal band: real photographs as plates.
6. **Who is behind it** on paper: Eliran, one plate and text.
7. **How to book** on paper: שיחה. תפריט. אש. as a small numbered list (copy in `site/src/ui/s11.ts`).
8. **The ember band:** "בואו נקבע ערב." and the primary button.
9. **Footer (colophon)** on charcoal: one statement, the logo, one ornament strip, contact and social links
   from `site/src/data/config.ts`, legal line.

No FAQ, testimonials, prices or guest numbers until the owner supplies a real fact sheet.

## Honesty

- Generated pictures (`E1`–`E3`, ornaments, numerals) are illustrations: alt text begins "איור:", and a visible
  caption "איור" where one could be read as a photograph. Prints derived by script from a real photograph are
  captioned as prints of that photograph.
- Real photographs keep factual captions. Guests are approved for publication. Photo `0856` (alcohol bottle) is
  not cleared: do not use it.
- Nothing invented. Unconfirmed items are left out.
- The owner's name in Hebrew is "אלירן סמראי" until told otherwise.

## Keep

`site/api/*` (chat function), `site/src/chat/*` logic, `site/src/data/config.ts`, `site/src/data/facts.ts`,
`site/vercel.json`, the `#contact` fallback, meta and Open Graph tags, the image conversion scripts.

## Retire (stays in git history)

`site/src/engine/*`, `site/src/scenes/*`, `site/src/render/*`, the scene data files once their copy has been
carried over, OGL, Lenis, GSAP if nothing needs it, the walk/touch test scripts for the film.

## Working rules for agents

- Work in `/home/user/elirantru` on branch `claude/festive-gauss-my0u3k`. Do not commit, do not switch branches.
- Stay inside the files your task names. Build to your own `--outDir site/dist-<id>` and preview on your own
  port; delete the directory when done.
- Verify by looking at screenshots (Playwright is pre-installed: `require('playwright')`, `chromium.launch()`
  with no options; do not install it) at 320, 390 and 1440 wide, and say plainly what you did not verify.
- No secrets in the repo. The repo is public.
