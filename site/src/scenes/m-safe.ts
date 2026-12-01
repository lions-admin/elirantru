/**
 * The mobile text-safe frame: what scene text must stay clear of on a phone at rest.
 *
 *   top     the logotype in the corner (fixed, safe-area top + 16px, ~24px tall)
 *   bottom  the «לתאם ערב» bar (58px + safe-area bottom) and the sound toggle that sits in the
 *           bar's band (right end); before the bar (scenes 00–03) the sound toggle is a paper chip at the foot
 *           of the screen (12px up, 36px tall). The skip link «דלג לתוכן» no longer has a place here: it is off
 *           screen until a keyboard focus, then at the top corner (styles/main.css)
 *
 * While the consent strip waits for a choice (src/consent/banner.ts: --consent-strip on <html>), it stands at the
 * foot of the screen (above the bar once the bar is shown), the sound toggle above it before the bar:
 * the whole bottom band is the strip's height higher, and so is every bottom limit here (consentLift).
 *
 * Values are CSS px from the top of the stage. Scene modules place their mobile text with these
 * instead of viewport fractions, so a short Safari viewport (≈390×660) keeps the same gaps.
 */

let probe: HTMLDivElement | null = null;

/** env(safe-area-inset-*) in px (0 where unsupported). */
export function safeInsets(): { top: number; bottom: number } {
  if (!probe) {
    probe = document.createElement('div');
    probe.setAttribute('aria-hidden', 'true');
    probe.style.cssText =
      'position:fixed;left:0;top:0;width:0;visibility:hidden;pointer-events:none;' +
      'padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)';
    document.body.appendChild(probe);
  }
  const cs = getComputedStyle(probe);
  return { top: parseFloat(cs.paddingTop) || 0, bottom: parseFloat(cs.paddingBottom) || 0 };
}

/** Phones: the height of the consent strip while it waits for a choice (0 otherwise, and on desktop). */
export function consentLift(): number {
  const root = document.documentElement;
  if (!root.classList.contains('bp-m')) return 0;
  return parseFloat(root.style.getPropertyValue('--consent-strip')) || 0;
}

/** Top of a scene text block under the logotype row (line box; the glyphs start lower). */
export const mTop = () => safeInsets().top + 60;

/**
 * Lowest bottom edge of a scene text block.
 *  - 'full'   the block may reach the left third: clear of the bar (the same as 'right' now that no skip chip
 *             stands above the bar's left end; kept as its own kind for the callers)
 *  - 'right'  the block stays in the right half: clear of the bar only
 *  - 'nobar'  before the bar is shown (scenes 00–03): clear of the sound toggle row
 */
export function mBottom(vh: number, kind: 'full' | 'right' | 'nobar' = 'full'): number {
  const sab = safeInsets().bottom + consentLift();
  if (kind === 'nobar') return vh - sab - 72;
  return vh - sab - 58 - 18;
}
