# REFERENCES-raw — research notes for the cinematic Hebrew chef site

Compiled 2026-11-28. These are raw notes; an agent assembled them from web searches and some direct fetches.

**Labels used throughout:**
- **[VERIFIED]**: checked against a primary source. That means Anthropic's own HTML/CSS, the npm registry, the google/fonts GitHub repo, or inspecting a font file directly.
- **[SECONDARY]**: reported by press, a blog, or an aggregator. I didn't confirm it against a primary source.
- **[INFERRED]**: my own reading or a recommendation. No source states it.

**Network limits in this session.** These hosts could not be reached: youtube.com, gsap.com, type.today, pixabay.com, awwwards.com, tympanus.net, caniuse.com, fonts.google.com, freemusicarchive.org, support.google.com, fontef.com, alefalefalef.co.il, creative.salon, shots.net. Claims about those sites come from search-engine snippets only. YouTube titles and runtimes in particular **could not be checked**.

---

## 1. Anthropic's Claude launch films

### 1.1 Videos embedded in Anthropic's launch posts [VERIFIED]
I fetched the HTML of each anthropic.com/news post. The video IDs are taken from the `embedUrl` fields in each page's Sanity CMS payload, and the dates from each page's `datePublished`.

| Launch | Post (date) | Embedded YouTube IDs |
|---|---|---|
| Claude 3 family | https://www.anthropic.com/news/claude-3-family (2024-03-04) | none embedded in the current page |
| Claude 3.5 Sonnet | https://www.anthropic.com/news/claude-3-5-sonnet (2024-06-21) | https://youtu.be/dhxrHvgXpSM, https://youtu.be/rHqk0ZGb6qo |
| 3.5 models + computer use | https://www.anthropic.com/news/3-5-models-and-computer-use (2024-10-22) | https://youtu.be/ODaHJzOyVCQ, https://youtu.be/jqx18KgIzAE, https://www.youtube.com/watch?v=vH2f7cjXjKI |
| Claude 3.7 Sonnet | https://www.anthropic.com/news/claude-3-7-sonnet (2025-02-24) | https://youtu.be/AJpK3YTTKZ4, https://youtu.be/t3nnDXa81Hs |
| Claude 4 (Opus 4 / Sonnet 4) | https://www.anthropic.com/news/claude-4 (2025-05-22) | https://youtu.be/L_WFEgry87M (Claude Code / GitHub demo; muted embed) |
| Opus 4.1 | https://www.anthropic.com/news/claude-opus-4-1 (2025-08-05) | none |
| Sonnet 4.5 | https://www.anthropic.com/news/claude-sonnet-4-5 (2025-09-29) | https://youtu.be/OZ-aLrJ0oVg, https://youtu.be/dGiqrsv530Y ("Imagine with Claude"), https://youtu.be/oXfVkbb7MCg (Claude for Chrome); links to https://www.youtube.com/watch?v=DAQJvGjlgVM and https://www.youtube.com/watch?v=vLIDHi-1PVU (Agent SDK) |
| Haiku 4.5 | https://www.anthropic.com/news/claude-haiku-4-5 (2025-10-15) | https://www.youtube.com/watch?v=ccQSHQ3VGIc |
| Opus 4.5 | https://www.anthropic.com/news/claude-opus-4-5 (2025-11-24) | https://youtu.be/2MJDdzSXL74 (full-width), https://youtu.be/LpGpwhORWr0 (Claude for Excel), https://youtu.be/zrcCS9oHjtI (desktop app) |
| Opus 4.6 | https://www.anthropic.com/news/claude-opus-4-6 (2026-02-05) | https://youtu.be/orTd3grSYsQ, https://www.youtube.com/watch?v=dPn3GBI8lII |
| Sonnet 4.6 | https://www.anthropic.com/news/claude-sonnet-4-6 (2026-02-17) | https://youtu.be/2fHVTe7c--4 |
| Sonnet 5 | https://www.anthropic.com/news/claude-sonnet-5 (2026-06-30) | none |
| Opus 5 | https://www.anthropic.com/news/claude-opus-5 (2026-07-24) | https://youtu.be/4WQd-8d5j4k and https://youtu.be/2eiKnt9Hi6I (muted artifact demos, tabbed) |

Most of these embeds are **product demos or screen recordings**, not cinematic "launch films". I could not get titles or runtimes for them because youtube.com is blocked.

### 1.2 Other films with titles and lengths
- "Introducing Claude Sonnet 5.5", 1 min. https://www.youtube.com/watch?v=s5nkj-L2vAw [VERIFIED via https://claude.com/resources/videos; that page gives no dates.]
- "Introducing Claude Opus 4.5", a 0:50 YouTube Short dated 2025-11-24. Candidate URL: https://www.youtube.com/watch?v=56kq0VTkU4k [SECONDARY: from search results and a third-party channel tracker.]
- "Introducing Claude" https://www.youtube.com/watch?v=LQusVP1-1UU [SECONDARY]. Also "Introducing Claude Design by Anthropic Labs" https://www.youtube.com/watch?v=t_LBECIQQqs [SECONDARY].
- Brand campaign films. These are a different category from model launches and closer to the cinematic register:
  - **"Keep Thinking"** (September 2025), a 90-second film. Agency: Mother London. Director: Daniel Wolfe. Production: Love Song Films. Media: Initiative. Client team: Andrew Stirk and Juleya Diaz. [SECONDARY: https://www.axios.com/2025/09/18/anthropic-brand-campaign-claude, https://shots.net/news/view/anthropics-positive-thinking, https://www.campaignlive.com/article/anthropic-launches-first-work-with-mother-for-ai-agent-claude/1933083]
  - **"Hard Questions"** (2026), about 2 minutes. Mother; directed by Myles McAuliffe. [SECONDARY: https://www.contentgrip.com/claude-hard-questions-film/, https://campaignlive.com/article/ad-week-anthropic-hard-questions-mother/1964334]
  - Super Bowl spot: Mother, directed by Jeff Low. "A time and a place": music credited to Dre, "What's the Difference". [SECONDARY: shots.net and creative.salon snippets]
  - I found **no composer credit** for "Keep Thinking".
- Anthropic has an in-house "Creative Studio". It posts for a "Motion Designer, Core Brand" role, so launch motion pieces are probably made in-house rather than by an outside agency [SECONDARY / INFERRED: https://job-boards.greenhouse.io/anthropic/jobs/5116771008].
- The brand identity studio was **Geist** (Portland), working with Anthropic over about 2.5 years [SECONDARY: https://abduzeedo.com/node/88673, https://asiadesignprize.com/355909; case study at geist.co/work/anthropic, not fetched].
- I found **no Behance or Vimeo case study** for an official launch film. The Vimeo "Claude – Motion Design Concept" (https://vimeo.com/1209545459) is unofficial.

### 1.3 Typography [VERIFIED from anthropic.com CSS, fetched 2026-11-28]
- The current site declares `@font-face` families **anthropicSans**, **anthropicSerif** and **anthropicMono**. Each comes in Roman and Italic woff2 files (for example `AnthropicSerif_Roman_Web…woff2`). Rule counts across the site CSS:
  - `var(--anthropic-sans)`: about 430 rules
  - `var(--anthropic-serif)`: about 300
  - `var(--anthropic-mono)`: about 70
  - JetBrains Mono appears for code.
- The CSS also still contains legacy variables: `--styrene-b`, `--tiempos-text` and `--copernicus`.
  - Older sources say the site used **Styrene** (Berton Hasebe, Commercial Type) for headlines and **Tiempos** (Klim) for body text [SECONDARY: https://type.today/en/journal/anthropic].
  - "Copernicus" is a Klim face as well [INFERRED from the name].
- So **"Anthropic Serif" / "Anthropic Sans" / "Anthropic Mono" are confirmed in production; Styrene and Tiempos are the earlier faces and survive only as leftovers.** I found no source naming the foundry behind the custom faces.

### 1.4 Palette [VERIFIED from anthropic.com CSS]
- Ivory: `--color-ivory-light:#faf9f5`, `--color-ivory-medium:#f0eee6`, `--color-ivory-dark:#e8e6dc`
- Near-black: `--color-dark:#0f0f0e`, gray-950 `#141413`, gray-900 `#1a1918`
- Clay (brand orange): `--color-clay:#d97757`, interactive `#c6613f`
- Cloud: `#d1cfc5`, `#b0aea5`, `#87867f`
- Accents: cactus `#bcd1ca`, coral `#ebcece`, fig `#c46686`, heather `#cbcadb`, iris `#dfdbfd`
- The cream, ivory and black palette is confirmed.

### 1.5 Visual and editorial language of the films
**None of this is verified.** I found no transcript, breakdown or design-press analysis of the official launch films. The traits in the brief are reasonable working hypotheses, but **I could not confirm any of them from a source**:
- circular "porthole" framing
- radial zoom cuts
- word-by-word typography
- shot durations
- music style
- opening and closing structure

Treat them as observations you would make by watching the films yourself.

The only sourced comment is a Substack critique of the 2025 brand film. It describes interleaved human and robotic scenes, cutting between close-ups, push-in zooms, details and wide shots, so it reads as live-action cinema rather than motion graphics [SECONDARY: https://growthsyntax.substack.com/p/problem-anthropics-latest-campaign].

Suggested next step: allow youtube.com in this session, or watch the films manually, and log shot lengths and type behaviour.

---

## 2. Hebrew serif and display typefaces

### 2.1 Free options on Google Fonts [VERIFIED]
Metadata comes from https://github.com/google/fonts (`ofl/<family>/METADATA.pb`). All of these are licensed under the **SIL OFL 1.1**.

For nikud, I opened each TTF with fontTools and checked whether it maps the Hebrew point code points U+05B0–U+05C7 and has GPOS `mark`/`mkmk` positioning.

| Family | Designer | Weights | Nikud check | Notes |
|---|---|---|---|---|
| **Frank Ruhl Libre** | Yanek Iontef (Fontef) | **variable wght 300–900** (variable since Nov 2022) | 21/24 points, mark + mkmk | Revival of the 1908 Frank Rühl, Israel's standard book face. Designed to read with or without vowel points. Elegant, but only moderate contrast (Frank deliberately reduced it). Strongest editorial default. |
| **Noto Serif Hebrew** | Google | variable wght 100–900, wdth 62.5–100 | **24/24 points plus all 31 cantillation marks**, mark + mkmk | Most complete nikud and te'amim support. More neutral than Frank Ruhl. Width axis is useful for display sizes. |
| **David Libre** | Monotype / SIL / Meir Sadan | 400 / 500 / 700 | 23/24, mark + mkmk | Classic David letterforms, calm book face. |
| **Bellefair** | Nick Shinn, Liron Lavi Turkenich | 400 only | 17/24 (all core vowels), mark | **Highest contrast and most "fashion/editorial" of the free faces.** Display use only, single weight. |
| **Suez One** | Michal Sahar | 400 only | 17/24, mark + mkmk | Heavy, warm slab-like display face; poster tone. |
| **Bona Nova** | Capitalics (Machalski / Heidrich) | 400 / 700 (plus Bona Nova SC) | 17/24, mark + mkmk | Polish Antiqua revival with Hebrew. Literary, high personality. |
| **Karantina** | Rony Koch | 300 / 400 / 700 | 18/24, mark | Condensed display face, category "DISPLAY". Poster headlines. |
| **Miriam Libre** | Michal Sahar | variable 400–700 | 17/24 | Listed as **SANS_SERIF** on Google Fonts, not a serif. |
| Noto Rashi Hebrew | Google | variable 100–900 | not tested | Rashi script, for accent use only. |

Nikud notes:
- The faces showing "17/24" lack only rare marks: meteg U+05BD, rafe U+05BF, paseq, sof pasuq, and upper/lower dots. All of them cover the **full set of modern vowels**: shva through qubuts, dagesh, the shin/sin dots and qamats qatan.
- For text with full nikud, **Noto Serif Hebrew** and **Frank Ruhl Libre** are the safest choices, followed by David Libre.

**Taamey Frank CLM** is **not on Google Fonts and is not OFL**. It is a Culmus font by Yoram Gnat, licensed **GPL-2 with the font exception** [VERIFIED via Debian copyright file: https://metadata.ftp-master.debian.org/changelogs/main/c/culmus-fancy/stable_copyright]. Web embedding is generally fine under the font exception, but modified font files must remain GPL. Its strength is full cantillation; it is a weak editorial display face.

**Editorial ranking** [INFERRED]:
1. Bellefair: highest contrast, for display
2. Frank Ruhl Libre: range plus nikud, for headings and body
3. Bona Nova: literary character
4. Noto Serif Hebrew: completeness, and wdth for display
5. Suez One / Karantina: poster accents

### 2.2 Paid commercial Hebrew serif and display faces
All prices below are approximate and taken from search snippets. Confirm them before buying.
- **Kedem (AlefAlefAlef)**: multilingual serif inspired by heritage posters from Israel's founding era.
  - MyFonts: about **$180 per style**, about **$900 for the 5-style family**.
  - FontShop: about $99 per style, $495 for the 5-pack.
  - AlefAlefAlef sells a separate webfont licence. Extended licences cost 4× the family price or 6× the single-weight price. Prices exclude VAT for non-Israelis.
  - [SECONDARY: https://www.myfonts.com/fonts/alefalefalef/kedem-ml-v1-aaa, https://alefalefalef.co.il/en/resources/faq/]
- **Narkissim / Narkiss revivals (Fontef)**: official revivals of Zvi Narkiss's types. Fontef has been the exclusive distributor since 2019.
  - Available through Adobe Fonts for subscribers. Self-hosted webfont licences are bought direct from Fontef, **price not published, ask for a quote**.
  - [SECONDARY: https://fonts.adobe.com/foundries/fontef, https://fonts.adobe.com/fonts/narkissim]
- **Noam Text (TypeTogether)**: by Liron Lavi Turkenich, an Israeli designer, though TypeTogether is not an Israeli foundry.
  - About **$59–74 per style**, about $129–177 for the family on MyFonts. Web licence pricing not confirmed.
  - [SECONDARY: https://myfonts.com/fonts/type-together/noam-text]
- **Hagilda, Masterfont, Ellen Luff, Fontbit**: I found **no web-licence prices** in search. Request quotes directly. [Not found]
- Lower-cost reference points (not Israeli): Adobe Hebrew from $29 per style, and Escritura Hebrew (Vanarchiv) from $21, both on Fontspring with web licences [SECONDARY: https://fontspring.com/sku/ADB1146707, https://fontspring.com/fonts/vanarchiv/escritura-hebrew].

---

## 3. Cinematic web techniques, 2025–2026

### 3.1 GSAP
- npm `gsap@3.15.1`, published 2026-11-04, licensed under the "Standard 'no charge' license" (https://gsap.com/standard-license) [VERIFIED via registry.npmjs.org].
- The npm package includes SplitText.js, ScrollTrigger.js and ScrollSmoother.js [VERIFIED by unpacking the tarball].
- The README says GSAP is "100% FREE including ALL of the bonus plugins like SplitText, MorphSVG … even for commercial use" [VERIFIED: https://raw.githubusercontent.com/greensock/GSAP/master/README.md].
- Licence terms [SECONDARY: https://gsap.com/community/standard-license/, https://open.windriver.com/info/uni-license-list/licenses/gsap-standard-no-charge-2025.html]:
  - Effective 2025-04-30, issued by Webflow.
  - Restrictions cover "Competitive Products": visual, no-code animation builders similar to Webflow.
  - Webflow may amend the terms.
  - A normal commercial chef website is fine.

**SplitText with Hebrew and RTL:**
- Old forum reports say RTL character order gets scrambled [SECONDARY: https://gsap.com/community/forums/topic/24953-gsap-3-splittext-right-to-left-language-support/].
- GreenSock's own workaround splits the text with LTR direction, then reapplies RTL to the lines and words in `onSplit` (https://codepen.io/GreenSock/pen/QwdEzaX) [SECONDARY].
- GSAP has a separate helper for Arabic shaping (https://gsap.com/docs/v3/HelperFunctions/helpers/splitArabicText).
- **Recommendation** [INFERRED]:
  - Split Hebrew by `words` (and `lines`), never `chars`. Splitting by character can separate nikud combining marks from their base letters and break final-form and kerning context.
  - Set `dir="rtl"` and `lang="he"`, keep a `aria-label` holding the whole string, and test with nikud.
  - Native alternative: wrap words manually in spans and animate them with CSS or GSAP.

### 3.2 Lenis
`lenis@1.3.29` (2026-11-26), **MIT**, from darkroom.engineering [VERIFIED via npm]. The old `@studio-freight/lenis` package is deprecated.

### 3.3 CSS scroll-driven animations
- **Safari 26.0** shipped scroll-driven animations [SECONDARY: https://webkit.org/blog/17333/webkit-features-in-safari-26-0/].
- **Firefox 159** enabled them by default (October 2026), so the feature is now **Baseline Newly available** across Chrome, Safari and Firefox [SECONDARY: https://web.dev/blog/web-platform-10-2026].
- Keep a fallback or `@supports (animation-timeline: view())` check for older Safari and Firefox users [INFERRED].

### 3.4 View Transitions
- **Same-document** view transitions are Baseline as of Firefox 144 (October 2025) [SECONDARY: https://web.dev/blog/same-document-view-transitions-are-now-baseline-newly-available].
- **Cross-document** (multi-page) transitions:
  - Chrome and Safari support them. The Chrome 126 and Safari 18.2 version numbers are from memory, so verify them [INFERRED].
  - caniuse shows Firefox with **partial support from 144** [SECONDARY: https://caniuse.com/cross-document-view-transitions].
  - Plan for progressive enhancement.

### 3.5 WebGL radial and zoom-blur transitions
- Libraries [VERIFIED via npm]:
  - `three@0.187.0` (MIT, 2026-10-30)
  - `ogl@1.0.11` (Unlicense, a lightweight option)
- Zoom-blur shader references:
  - luma.gl zoom-blur pass: https://luma.gl/next/docs/api-reference/shadertools/shader-passes/zoom-blur
  - Godot zoom-blur transition: https://godotshaders.com/shader/zoom-blur-transition/
- Codrops:
  - "How to Animate WebGL Shaders with GSAP: Ripples, Reveals, and Dynamic Blur Effects" (2025-10-08) https://tympanus.net/codrops/2025/10/08/how-to-animate-webgl-shaders-with-gsap-ripples-reveals-and-dynamic-blur-effects/
  - Arlind Aliu, "WebGL Shader Techniques for Dynamic Image Transitions" (January 2025), https://tympanus.net/codrops/hub/author/arlindaliu
- [SECONDARY]
- Technique [INFERRED]:
  - Sample the texture N times (16–32) along `uv - center`, with strength driven by a uniform tweened in GSAP.
  - Cross-fade between textures A and B at the peak blur. That gives the "radial zoom cut".

### 3.6 Canvas image-sequence scrubbing
- GSAP helper `imageSequenceScrub`: https://gsap.com/docs/v3/HelperFunctions/helpers/imageSequenceScrub
- AirPods-style CodePen: https://codepen.io/GreenSock/embed/VwgevYW
- Codrops OPTIKKA case study, moving from HTML5 video to WebP frame sequences: https://tympanus.net/codrops/?p=103024
- Tips:
  - Draw to `<canvas>`; don't swap `img.src`.
  - Encode WebP at about q80 with ffmpeg.
  - Preload the frames and test on low-end phones.
- [SECONDARY]

### 3.7 Codrops demos to reference
- Layered or "Telescope" zoom scroll, Joffrey Spitzer (2025-10-29). Covers ScrollSmoother, ScrollTrigger, a SplitText reveal, a masked hero and a layered zoom. https://tympanus.net/codrops/2025/10/29/building-a-layered-zoom-scroll-effect-with-gsap-scrollsmoother-and-scrolltrigger/
- "Choreographing Kinetic Typography on Scroll with GSAP": https://tympanus.net/codrops/?p=125579
- Valentin Descombes, "Dual Wave Text Animation on Scroll" (2026-01-15): https://tympanus.net/codrops/hub/author/valentindescombes/
- "Pinned image mask reveal on scroll", gridmorphic (2025-09-05): https://tympanus.net/codrops/hub/author/gridmorphic
- "SVG Mask Transitions on Scroll with GSAP and ScrollTrigger" (2026-03-11): https://tympanus.net/codrops/2026/03/11/svg-mask-transitions-on-scroll-with-gsap-and-scrolltrigger/
- "Sticky Grid Scroll" (2026-03-02): https://tympanus.net/codrops/2026/03/02/sticky-grid-scroll-building-a-scroll-driven-animated-grid/
- "Scroll-Revealed WebGL Gallery with GSAP, Three.js, Astro and Barba.js" (2026-02-02): https://tympanus.net/codrops/2026/02/02/building-a-scroll-revealed-webgl-gallery-with-gsap-three-js-astro-and-barba-js/
- Circular reveal reference (not Codrops), a Webflow GSAP circle-mask project: https://webflow.com/made-in-webflow/website/gsap-circle-mask. It recommends a `clip-path: circle(72vmax)` radius to cover the full screen: https://webflow.com/made-in-webflow/website/circle-clip-on-scroll
- [SECONDARY]

### 3.8 Restaurant, chef and food sites to reference
These come from Awwwards listings via search snippets. I could not open them to confirm.
1. **Hungry Tiger**: Awwwards SOTD, 2025-08-09. Indian food concept. https://www.awwwards.com/sites/hungry-tiger
2. **Crav Burgers** (Anyflow): SOTD, 2026-06-13. https://www.awwwards.com/sites/crav-burgers
3. **Root Food**: private chef and nutrition service, SOTD 2023-08-29 (older). https://www.awwwards.com/sites/root-food
4. **Restaurant GEM.**: Nominee, 2025-10-17. https://www.awwwards.com/sites/restaurant-gem
5. **Onyx Restaurant Paris**, **Restaurant Zimmerl** (Honorable Mention, November 2025) and **Laguna Al-Sha'ab**: from the Awwwards restaurant category, https://www.awwwards.com/inspiration_search/restaurant/

Plus restrained, photo-led fine dining (not award-sourced):
- **Noma** https://noma.dk
- **Eleven Madison Park** https://www.elevenmadisonpark.com
- cited at https://toimi.pro/blog/best-restaurant-website-designs/

Also browse the Food & Drink category: https://www.awwwards.com/websites/food-drink/

[SECONDARY]

---

## 4. Music and sound without paid subscriptions

- **Pixabay Content License** [SECONDARY: https://pixabay.com/service/license/, https://pixabay.com/service/terms/]:
  - Free for commercial use, no attribution required.
  - Prohibits "Standalone" distribution, meaning the file in substantially the same form, which includes selling or distributing music files.
  - Using a track combined with other media in a new creative work is not standalone use. A background score inside a designed website likely falls on the permitted side [INFERRED; not explicitly addressed].
  - The Terms add that commercial use promoting a product "may" need further consents, and Pixabay gives **no warranty**.
  - Pixabay's FAQ warns that some tracks trigger **YouTube Content ID** claims. That matters if the same audio is reused in social videos.
  - Keep a download record for each track.
- **Free Music Archive** [SECONDARY: https://www.soundstripe.com/blogs/creative-commons-music, https://wiki.creativecommons.org/wiki/Commercial_music]:
  - Licensing is per track.
  - **CC BY** (and CC0) are fine on a commercial site with credit.
  - **CC BY-NC is not acceptable** on a business site.
  - Some tracks carry an FMA licence limited to personal use.
  - No ND variant if you edit or loop the track.
  - Check every track's own page.
- **YouTube Audio Library** [SECONDARY: https://support.google.com/youtube/answer/3376882]:
  - The terms are written for YouTube videos. Sources conflict on use outside YouTube.
  - Creator Music tracks are explicitly YouTube-only.
  - Some CC tracks may be usable elsewhere, but only under their own CC terms.
  - **Avoid for a website.**
- **Original procedural score**:
  - Web Audio API is a native browser API.
  - **Tone.js `tone@15.1.22`, MIT** [VERIFIED via npm].
  - Browsers require a user gesture before audio starts: call `await Tone.start()` from a click handler, such as a "Sound on" toggle [SECONDARY: https://tonejs.github.io/docs/15.0.4/functions/start.html, https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices, https://developer.chrome.com/blog/web-audio-autoplay].
  - Feasible: ambient pads, filtered noise, sparse piano or marimba made from synth voices, convolution reverb, and tempo or filter tied to scroll.
  - You own the output outright, there are no Content ID risks, and it costs a few KB instead of MB-sized MP3s.
  - Avoid sample packs unless they are CC0 or self-recorded.

**Recommendation** [INFERRED]:
1. **Safest: an original Tone.js / Web Audio score.** Sound starts muted, is enabled by a gesture, and respects `prefers-reduced-motion`.
2. Fallback: a **CC0 or CC BY** track from FMA with a credit line, or a Pixabay track reworked into a new piece with licence proof archived.
3. Do not use YouTube Audio Library or CC BY-NC tracks.

---

## Source-access log
- Fetched directly: anthropic.com (news posts and CSS), claude.com/resources/videos, raw.githubusercontent.com (google/fonts metadata and font files, GSAP README), registry.npmjs.org.
- Everything else comes from search-result snippets.
