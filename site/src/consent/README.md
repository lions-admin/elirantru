# Consent (cookies and browser storage)

`consent.ts` is the store, `banner.ts` + `consent.css` the banner and the settings dialog (a lazy chunk, fetched
only when there is no valid record or when «הגדרות עוגיות» is pressed). `initConsent()` is called by every entry
(`src/main.ts`, `src/print/main.ts`, `src/print/privacy.ts`) after `window.eliran` is set. The privacy page is
`site/privacy.html`.

On the film, the banner shows in full over the opening (scene 00). Once the visitor goes past the opening
without choosing (`html.film-past-open`, set by `src/main.ts`), it folds into a one-row strip: «עוגיות:» and the
same three equal buttons (on phones at the foot of the screen, above the «לתאם ערב» bar once that is shown; from
48rem a smaller card at the bottom left corner). It never leaves without a choice. While the strip waits,
`html.consent-compact` and `--consent-strip` (its height) are on `<html>`, and a `consent:layout` event fires on
`window` whenever that height changes (also back to 0 after the choice): the film places its bottom text above
the strip (`src/scenes/m-safe.ts` `consentLift()`), and `scripts/consent-walk.cjs` checks that no line is under it.
Pages without the film (`privacy.html`, `print.html`) fold the banner into the same strip once the visitor scrolls
(`COMPACT_AFTER` in banner.ts) and unfold it at the top of the page; privacy.html pads its footer by
`--consent-strip` so its last lines can be scrolled clear. Wherever no WebGL canvas is under it (past the film,
pages without it) the banner is fully opaque paper.

## Model

| Category | What it covers today |
|---|---|
| `necessary` | always on: the consent record (`localStorage` `eliran.consent`), the chat conversation in the tab (`sessionStorage` `eliran-chat-v1`) |
| `preferences` | the sound choice (`localStorage` `eliran.sound`, written by `src/sound/toggle.ts` only with this consent) |
| `analytics` | nothing yet |
| `marketing` | nothing yet |

Record: `{ v: VERSION, date: ISO string, choices: { necessary, preferences, analytics, marketing } }`. It is valid
for 12 months and for one `VERSION`; otherwise the banner asks again. Nothing is written before a choice.
Withdrawing a category removes the keys listed for it in `STORAGE` (consent.ts).

API (`import { consent, loadWhenConsented } from '../consent/consent'`, or `window.eliran.consent` from outside):
`consent.get()`, `consent.has(cat)`, `consent.set({ preferences, analytics, marketing })`,
`consent.openSettings(fromEl?)`, `loadWhenConsented(cat, src, attrs?)`, and the `consent:change` event on `window`
(`detail: { record, granted, withdrawn }`; also emitted on `window.eliran.bus`). Any element with
`data-consent-open` opens the settings (give it `href="/privacy.html#cookies"` for the no-JS case).

## Adding Google Analytics or a Meta pixel later

One line in the entry that should carry it (e.g. at the end of `boot()` in `src/main.ts` and in `src/print/main.ts`):

```ts
loadWhenConsented('analytics', 'https://www.googletagmanager.com/gtag/js?id=G-XXXXXXX').then(() => { window.dataLayer ??= []; function gtag(){dataLayer.push(arguments)} gtag('js', new Date()); gtag('config', 'G-XXXXXXX'); });
loadWhenConsented('marketing', 'https://connect.facebook.net/en_US/fbevents.js'); // then fbq('init', '<pixel id>'); fbq('track', 'PageView') (Meta's snippet defines the fbq stub first)
```

The script is injected only once consent for that category exists (now or after the visitor grants it), never
before. A loaded script cannot be unloaded: if a visitor withdraws, listen for `consent:change` with that category
in `detail.withdrawn` and use the tool's own opt-out (GA consent mode `gtag('consent','update',…)`, `fbq('consent','revoke')`),
or reload the page.

Also update, in the same change:
1. `VERSION` in `consent.ts` (+1): every visitor is asked again with the new information.
2. The category text in `banner.ts` (`ROWS`: remove "אין כרגע כלים בקטגוריה הזו", name the tool) and the banner
   sentence "אין כרגע כלי מדידה או פרסום".
3. `site/privacy.html`: the "מדידה ושיווק" section (which tool, what it collects, who operates it, cookies it sets
   and for how long), the table of what is stored, and the date at the top.
4. `STORAGE` in `consent.ts`: the cookies / keys the tool sets, so withdrawal clears what can be cleared
   (third-party cookies on another domain cannot be removed from here).
5. If the tool's host must be allowed by a Content-Security-Policy, add it there too.
