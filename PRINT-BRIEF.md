# PRINT-BRIEF · the site as "The block and the print"

This replaces `ART-DIRECTION.md` and `WAVE3-BRIEF.md` as the source of truth for the site's look and UX.
The full design template and the restyle prompt it comes from are kept locally (not in the repo) at
`media-src/spec/BLOCK-AND-PRINT.md` and `media-src/spec/PRINT-RESTYLE-PROMPT.md`. Read both in full before
working. Where this brief and the template differ, this brief wins.

## What is being built

One page in two parts, Hebrew only, right-to-left, Vite + TypeScript, no framework, no UI library:

1. **The film** opens the site, as it was: the cinematic scroll-driven film of full-bleed real photographs with text
   (scenes 00–10, then 12: «בואו נקבע ערב.», the lens closing onto the ember). Desktop scrolls through it freely;
   on touch it moves beat by beat (one swipe = one shot). It is the stated exception to "no text over pictures".
2. **The paper page** follows it on the same page: a normally scrolling page on warm paper, built band by band in
   the relief-print language below (hero, statement, the sequence of nine verbs, the index of services, the table,
   who, how to book, the ember call band, the colophon).

**The seam.** The film's last shot (12·3) opens from the ember point onto the paper page itself: the paper page
overlaps the film's last screen, is held in place and revealed through a circle that grows from the ember, and from
the film's last frame on it scrolls like any page (`site/src/ui/seam.ts`). On touch, entering the paper page releases
the film's beat-by-beat lock to native scrolling for the whole page; a swipe down at its top steps back into the
film's last station; native scrolling that overshoots its top settles on that top. Reduced motion: the paper page
fades in once in place. Without JavaScript there is no film: the page is the paper page alone.

**One visual language for chrome and controls.** During the film its fixed chrome (logotype in the corner, «לתאם ערב»:
the print button on desktop and a paper bar with the print button on phones, sound, hint, progress line, skip link)
uses this system's tokens, IBM Plex Sans Hebrew and buttons; the logotype lands in the paper header's logo form.
From the film's last shot on that chrome leaves and the paper page's own header takes over: no doubled logo, CTA or
bar at any position. «דלג לתוכן» goes to the top of the paper page and focuses its main.

**The film plays by itself** (owner's decision; `site/src/engine/autoplay.ts`). After the timed opening it advances
shot after shot like stories, through the same stations and moves as a swipe (every cut, lens and the self-playing
montage as by hand; on desktop through Lenis), holding each shot long enough to read it (1.6s + 60ms per character of
its text, 2.2–5s; pictures without text 2.3s, black beats ~1s; the montage keeps its 1.15s beat), and ends at the
paper page's top after the seam (about two minutes). Any swipe, tap, wheel, scrolling key, click or scrollbar drag
hands the film to the visitor at once, without a jump; it plays on by itself only after 6s of rest on a film shot (its line runs for the last second)
(the hint has spoken at 2.5s), never after the visitor pressed pause, never under reduced motion (off by default
there; the button starts it with instant cuts). It waits while the chat or the cookie settings are open or the tab is
hidden; the consent banner does not stop it and it never chooses there. Two paper chips on the film from the first
frame, at the top row's left (phones) or after «לתאם ערב» (desktop): the pause / play button «השהיה» / «ניגון» with
an ember line that fills until the next shot, and «דלג על הסרט», which jumps to the paper page like the skip link
and ends autoplay. The chip is for pointer and touch only (out of the tab order and the accessibility tree): the
keyboard-only skip link stays the first focus stop, so keyboard visitors meet one skip, then the pause button.

**One source.** The paper page's markup lives once, in `site/src/print/page.html`, injected by a small Vite plugin
into `site/index.html` (after the film) and `site/print.html` (the paper page alone, for review).
`site/specimen.html` shows the system.

**Every photograph once per breakpoint across the whole page.** On phones the film's montage (02) shows the nine
verbs on photographs that are not the paper sequence's plates; the table band uses photographs the film does not.
One stated callback: on desktop the montage's last word, «לרקוד.», is 528572, which is also plate 09 (the only other
dancing photograph, 528569, is the film's 08·3).

Owner's decisions: the film stays as the opening and the paper page follows it on the same page; one visual language
for chrome and controls; his photographs remain the main thing; oak green as the ground ink; the sequence is the nine
verbs of the evening; quality is not to be compromised.

## The block and the print

- **The block:** the real photographs of Eliran's evenings (catalog in `research/catalog/*.jsonl`, renditions in
  `site/public/img/`, manifest `site/src/data/assets.json`, originals in `media-src/src/`). On the paper page every
  photograph appears as a plate; across the whole page (film and paper page) each photograph appears once per
  breakpoint.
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
- Text: IBM Plex Sans Hebrew 400/500/600, self-hosted and subset, also the film's UI text. Noto Sans Hebrew is
  dropped; Bellefair remains only for the film's display of the name in scene 03 (it hands over to the logo form).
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

Retired when the film and the paper page were joined: the film's old scene 11 ("how it works", `site/src/scenes/s11-how.ts`,
`site/src/ui/s11.*`, `site/src/data/scenes-11.ts`, `art-11.ts`, `s11-content.ts`), the 12·3 closing button, the old
footer (`site/src/ui/footer.*`), the Noto Sans Hebrew UI font and the scene-11 test scripts. The paper page replaces
them. The film's engine, scenes, renderers, OGL, Lenis and GSAP stay: the film is the opening.

## Working rules for agents

- Work in `/home/user/elirantru` on branch `claude/festive-gauss-my0u3k`. Do not commit, do not switch branches.
- Stay inside the files your task names. Build to your own `--outDir site/dist-<id>` and preview on your own
  port; delete the directory when done.
- Verify by looking at screenshots (Playwright is pre-installed: `require('playwright')`, `chromium.launch()`
  with no options; do not install it) at 320, 390 and 1440 wide, and say plainly what you did not verify.
- No secrets in the repo. The repo is public.
