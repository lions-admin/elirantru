# Print design system · contract for page builders

The relief-print ("woodcut on warm paper") system for the rebuilt site. Source of truth: `PRINT-BRIEF.md`
(wins on conflicts), then `media-src/spec/BLOCK-AND-PRINT.md` and `PRINT-RESTYLE-PROMPT.md`.
`site/specimen.html` is the specimen: every component on every ground, with real copy and photographs. Open it
(`npm run build && npx vite preview`, then `/specimen.html`) before composing a band.

**The paper page's markup lives once, in `page.html`** (header, main, colophon, wrapped in
`div.paper.ground-paper#paper`). The Vite plugin `paper-page` (`site/vite.config.ts`) injects it at build time (and in
dev) where a page has the marker comment `<!-- paper-page -->`:
- `site/index.html`, the site: the film (`src/main.ts`) and, directly after it, the paper page (marker
  `<!-- paper-page film -->`: the hero picture becomes `loading="lazy"`; `src/main.ts` fetches and decodes it as the
  film nears its end). The film's entry imports `styles/index.css` + `styles/page.css` before its own CSS and runs
  `initHeader()`, `initPrints()`, `initNumerals()` (deferred) and the chat launcher once for the whole page.
- `site/print.html`, the paper page alone (review), entry `main.ts`, page layout in `styles/page.css`.
Edit `page.html`, never the built pages. The seam between film and paper page: `src/ui/seam.ts`.

## Wiring a page

```html
<html lang="he" dir="rtl">
<head>
  <script>document.documentElement.classList.add('js')</script>  <!-- first, before paint -->
  <script type="module" src="/src/print/main.ts"></script>          <!-- CSS + header/print JS + chat launcher -->
</head>
<body class="ground-paper"> <a class="skip-link" href="#main">דלג לתוכן</a> <header …> <main id="main" tabindex="-1"> …
```

`main.ts` (print.html) imports `styles/index.css` + `styles/page.css` and runs `initHeader()`, `initPrints()` and the
chat launcher; a page with a form also calls `initForms()` (as `specimen.ts` does). Everything renders
without JS. Do not import `specimen.ts` / `styles/specimen.css` on real pages. The Vite config builds
`index.html`, `print.html` and `specimen.html` with per-entry CSS (`cssCodeSplit: true`): the film's own CSS
(`src/styles/main.css`) is only in `index.html`, where it follows the system's CSS and borrows its tokens and buttons.
The AI chat: `main.ts` imports `initChatLauncher` from `src/chat/launcher.ts`; every `a[href="#contact"]` opens it.

## Files

| File | What |
|---|---|
| `styles/tokens.css` | palette, supporting tones, contrast table (comment), type, space, shape, motion tokens |
| `styles/fonts.css` | Frank Ruhl Libre (variable) + IBM Plex Sans Hebrew 400/500/600, metric-matched fallbacks |
| `styles/grounds.css` | `.ground-paper` `.ground-charcoal` `.ground-oak` `.ground-ember`: role variables, grain, mottle |
| `styles/base.css` | reset, focus ring, type classes, layout primitives, reduced motion |
| `styles/surface.css` | `.band` rough edges, `@media print` |
| `styles/components/*.css` | one file per component (header markup in the comment at the top of each) |
| `ui/header.ts` `ui/print.ts` `ui/numerals.ts` `ui/forms.ts` | the only behaviour |
| `public/print/orn/*.svg`, `public/print/num/*.svg`, `public/print/marks/*.svg` | hand-cut ornaments and digits (traced, `scripts/print/`) and UI marks |

## Role variables (what components read; each ground re-declares them)

`--ground --fg --fg-2 --fg-quiet --line --line-strong --key --action --action-hover --action-text
--action-outline --focus --numeral --corner --plate-outline --plate-backing --seal --error --st-ok --st-warn
--st-err --st-idle --field-bg --field-fg --field-border --field-border-hover --mottle-opacity`.
Never use a palette colour (`--ember`, `--oak`, …) directly in a component; read a role. Never write a raw colour.

## Grounds and bands

| Class | Owns (brief) | Text | Primary button | Focus |
|---|---|---|---|---|
| `ground-paper` (default, on `body`) | everything by default | charcoal | ember block, charcoal outline | charcoal |
| `ground-oak` | the index of services | paper | ember block, paper outline | paper |
| `ground-charcoal` | real photographs of the table; footer | paper | ember block, paper outline | ember |
| `ground-ember` | the booking call, ONE per page | charcoal only | charcoal block, paper text/outline | charcoal |

An ink band: `<section class="band ground-oak">`. Rough top and bottom edges (masks of
`/print/edge-top.svg`, `/print/edge-bottom.svg`), mottle behind content, padding = section padding + edge.
Straight edges: `band--flat-top`, `band--flat-bottom`, `band--flat`. Where two ink bands touch, both
shared edges must be flat (the specimen's ember band is `band--flat-bottom`, the footer `band--flat`).
Sizes: `band--tight` (60% padding), `band--snug` (hugs content; the hero's short oak foot band).
**A band is a stacking context (mask + isolation): never put a full print inside one.**

## Layout primitives

- `.container` (84rem + gutters), `.container--narrow` (44rem). Gutter `clamp(1rem, 5vw, 5rem)`.
- `.section` (padding `clamp(5rem, 10vw, 10rem)`), `.section--follow` (60% top, for a second section on the
  same ground), `.section--tight`.
- `.split` + `.split--5-7 | --7-5 | --8-4 | --4-8 | --5-5-4` (one column below 60rem). Children:
  `.split__low` (starts lower), `.split__foot` (hangs to the foot).
- `.stack` (children spaced by `--stack`, default 1.5rem), `.prose`, `.vh` (visually hidden).
- Breakpoints, written out: 40, 44 (hero title), 48 (button groups), 60 (main), 64, 72, 75rem (nav).

## Type

`.t-hero` (h1 only), `.t-statement`, `.t-statement-sm`, `.t-display`, `.t-page-display`, `.t-title`,
`.t-subtitle`, `.t-working-title`, `.t-lead` (serif, secondary colour), `.t-body`, `.t-small`, `.t-micro`,
`.t-quiet`, `.t-quote`, `.t-num` (tabular, nowrap). Statements end with a full stop; no eyebrow labels.
Every LTR value (phone, email, handle) in `<bdi dir="ltr">`. Letter-spacing is 0 everywhere.

## Components

**Header** (`components/header.css`, `ui/header.ts`)
```html
<header class="site-header" data-header>
  <div class="container site-header__bar">
    <a class="logo" href="#main" aria-label="אלירן סמראי, לראש הדף"><span class="logo__mark" aria-hidden="true"></span><span>אלירן סמראי</span></a>
    <nav class="site-nav" id="site-nav" aria-label="ראשי"><ul class="site-nav__list">
      <li><a class="site-nav__link" href="#sequence">הרצף</a></li> …
      <li class="site-nav__item--action"><a class="btn btn--secondary" href="#contact">לתאם ערב</a></li>
    </ul></nav>
    <a class="btn btn--secondary btn--sm site-header__action" href="#contact">לתאם ערב</a>
    <button class="menu-button" type="button" aria-expanded="false" aria-controls="site-nav">
      <span class="menu-button__icon" aria-hidden="true"></span><span class="menu-button__label">תפריט</span></button>
  </div>
</header>
```
Opaque paper by default; JS adds `.is-top` while the header sits at its own place (transparent): the top of
print.html, the top of the paper page in index.html (a sentinel just before the header). Below 75rem the nav collapses
behind the menu button (full-screen list, page inert, Escape closes); without JS the nav shows open under the
bar. Below 26rem the menu button is icon-only. The header action is a **secondary** button so the hero's
primary is the only filled one on screen. Current page link: `aria-current="page"` (underlined).

**Buttons** `.btn` + `.btn--primary | --secondary | --ghost`, sizes `.btn--sm` (44px) / default (50px) /
`.btn--lg` (60px), `.btn--block`, disabled via `disabled` or `aria-disabled="true"`. Group: `.btn-group`
(stacks full width below 48rem; a full-width primary is narrower by the 3px offset). Primary = ONE per
screen, label "לתאם ערב", `href="#contact"`.

**Plate** (every photograph)
```html
<figure class="plate [plate--alt|plate--flat|plate--tilt-sm|plate--tilt-lg]" style="--plate-w: 18rem">
  <div class="plate__frame"><img src="…" srcset="…" sizes="…" width="640" height="960" alt="…" loading="lazy" decoding="async"></div>
  <figcaption class="plate__caption">factual caption</figcaption>
</figure>
```
Tilt 1.4° (mirrored in RTL), `.plate--alt` leans the other way; neighbours alternate. `<picture>` inside
the frame is fine. Always width/height; `loading="eager" fetchpriority="high"` only for the hero picture.
Sequence plates: `/print/plates/NN-ID-{320,480,640,1280}.webp` (2:3, identical framing).

**Print** (paper only)
```html
<div class="print [print--pull]" role="img" aria-label="איור: חיתוך עץ שנעשה מהתצלום של …">
  <picture><source media="(min-width: 48rem)" srcset="/print/prints/01-tone-640.webp">
    <img class="print__layer print__layer--tone" src="/print/prints/01-tone-320.webp" alt="" width="320" height="480" loading="lazy" decoding="async"></picture>
  … --colour (optional) … --key (last) …
</div>
```
Layers in print order: tone, colour, key. Ratio `--print-ratio` (default 2/3), width `--print-w`.
`print--pull` = scroll pulls the print (only with motion allowed and `animation-timeline` support).
**No transform, rotate, opacity, filter, z-index, isolation or mask on `.print` or any ancestor up to the
paper** (pitfall 1). That is also why the sequence ladder uses grid rows, not `translate`. If a layer fails to
load, `ui/print.ts` hides the print. Not mirrored in RTL.

**Plate + print pair** `.pair` > `.plate` + `.print` + optional `p.pair__note`; `.pair--small` for slips.
The plate's frame and the print share a foot line (subgrid); the caption hangs below.

**Cut numerals** `<span class="numeral" aria-hidden="true" data-n="01">01</span>` (`data-n` must equal the
text: it draws the offset outline copy). `.numeral--index` for index rows. That type-set numeral is the markup and
the fallback; `ui/numerals.ts` (call `initNumerals()`) switches each to `.numeral--cut` once its hand-cut digits
(`/print/num/D.svg` + `line-D.svg`) have loaded: an ember block masked by the two digits, their outline in `--key`
out of register behind. Repeat the number as `.vh` text in the heading.
Colour from `--numeral` (ember; charcoal on ember). Only on a real sequence.

**Sequence** `ol.sequence` > `li.seq-unit` > `.seq-unit__row` (plate, print, numeral) + `h3.seq-unit__title`
(`<span class="vh">שלב N: </span>verb`) + optional `p.seq-unit__text`. Without a print:
`.seq-unit__row--no-print`. Even units reverse and lean the other way. From 60rem: two-column ladder (up to 12
units).

**Index** (oak band) `.index` > `ol.index__col` (second with `start="3"`) > `li.index__row` > numeral +
`div` > `h3.index__title` (`<span class="vh">N. </span>…`, optional `<span class="tag">…</span>`) +
`p.index__line`.

**Closing band** `section.band.ground-ember` > `.container.split.split--8-4` > `.closing__body`
(`h2.t-statement-sm` "בואו נקבע ערב.", `p.closing__line`, `.btn-group` with the primary) + optional
`.closing__aside`. If the footer follows directly: `band--flat-bottom` here and `band--flat` (or `--flat-top`)
on the footer.

**Ornaments** (aria-hidden, one per screen): `span.orn.orn--tripod|--chain|--fish|--leaf|--acorn`
(`--orn-w` sizes it; `.orn--action` for ember), `div.divider` (with an `.orn` inside), `div.strip` (chain
links, once per page), `span.seal` (one per screen; `--seal-size`), `div.frame` (one diagram or notice per
page; never around a form). `svg.pencil` (one per page): a hand-drawn line under one statement that draws itself
on scroll (motion allowed + scroll-driven animation support only; drawn by default).

**Forms** `form.form[data-validate]` (JS: summary + live clearing; without JS the browser validates).
`.field` > `label.field__label` + `.field__input` (input/select/textarea; `dir="ltr"` for tel/email) +
`p.field__hint` + `p.field__error[data-error-for=<id>][hidden]` (message from `data-error` on the input).
Select: wrap in `.field__select`. Error state: `.field--error` + `aria-invalid="true"` + `aria-describedby`.
Summary: `div.error-summary[data-error-summary][tabindex=-1][role=alert][hidden]` > `.error-summary__title` +
`ul.error-summary__list`. Checkbox row: `ul.check-list > li > label.check`.

**Notices** `p.notice` (info) / `.notice--ok` / `.notice--warn` / `.notice--error`.
**Status pills** `span.pill` (idle) / `.pill--ok` / `.pill--pending` / `.pill--warn` / `.pill--error`.
**Flag** `span.flag` (unconfirmed, neutral). **Tag** `span.tag`. **Note** `p.note` (honest small print).

**Summary slip** `aside.slip[.slip--sticky]` > `.slip__title`, optional `.pair.pair--small`,
`dl.slip__rows > div.slip__row > dt + dd`, `.slip__total > span + span.slip__amount`.

**Footer / colophon** `footer.band.band--flat.ground-charcoal.colophon` > `.container` >
`.colophon__head` (`p.colophon__statement` + `a.logo.colophon__logo`), `div.strip`, `.colophon__cols` (divs
with `h2.colophon__heading` + `ul.colophon__list`), `div.colophon__legal` > `p` + `p.colophon__links` (privacy page;
«הגדרות עוגיות» with `data-consent-open`, which opens the consent settings: `src/consent/README.md`).

## Rules the CSS cannot enforce

One filled primary per screen; one ornament and one seal per screen; ember never text on paper; pomegranate
only for the seal and errors; full prints on paper only; every photograph once on the site and never `0856`;
illustrations' alt text starts "איור:" (the sequence prints too: they are generated illustrations made from
the photographs, and the page says so); editorial prints stand on paper only; no invented facts. Plates near controls: `.plate--flat`.
