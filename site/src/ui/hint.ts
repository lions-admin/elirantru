import { bus } from '../engine/bus';
import type { Director } from '../engine/director';
import type { StepNav } from '../engine/step-nav';

/**
 * The scroll hint: «החליקו למעלה» with a travelling arrow on touch, «גללו» with the drip line on desktop, on a
 * small opaque plate in the shot's ink (index.html #hint, styles in main.css).
 *
 *  - First appearance: shortly after the opening has played (as before).
 *  - Then it comes back whenever the visitor rests on a film shot for REST_MS without moving, and leaves on the
 *    next scroll, swipe, tap, key or wheel.
 *  - Never during a cut or a move (the self-playing montage and the lens groups are moves of the step navigation),
 *    while the chat or the full consent banner is open (its strip, past the opening, is an obstacle like the
 *    chrome), or once the paper page is reached (html.film-out).
 *  - Desktop, the first time only: one line under it says the arrow keys and the space bar work too.
 *  - Placement: the bottom of the screen, clear of the chrome (skip chip, bar, sound toggle, progress line) and of
 *    the shot's own text: the first of a few spots that touches neither, else the one that overlaps the least.
 */
const REST_MS = 2500;
const FIRST_MS = 700;
const FIRST_MS_REDUCED = 300;
/** fallback when the opening was cut short (desktop: a wheel, key or click before it finished) */
const OPEN_FALLBACK_MS = 4200;

interface R {
  x: number;
  y: number;
  w: number;
  h: number;
}
const overlap = (a: R, b: R) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const rectOf = (el: Element | null): R | null => {
  if (!el) return null;
  const cs = getComputedStyle(el);
  if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05) return null;
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0 ? { x: r.left, y: r.top, w: r.width, h: r.height } : null;
};
const inflate = (r: R, d: number): R => ({ x: r.x - d, y: r.y - d, w: r.w + 2 * d, h: r.h + 2 * d });

export function mountHint(o: { director: Director; nav: StepNav; hint: HTMLElement; touch: boolean; reduced: boolean; lastShotStart: number }) {
  const { director: d, nav, hint, touch, reduced } = o;
  const root = document.documentElement;
  const label = hint.querySelector<HTMLElement>('.hint-label');
  if (label) label.textContent = touch ? 'החליקו למעלה' : 'גללו';
  // desktop, first time only: the keys line
  let keysLine = !touch;
  root.classList.toggle('hint-keys', keysLine);

  let opened = false;
  let beat = false;
  let on = false;
  let idleSince = performance.now();
  let lastFrame = '';

  const blocked = () =>
    !opened ||
    root.classList.contains('film-out') ||
    root.classList.contains('ec-open') ||
    (root.classList.contains('consent-open') && !root.classList.contains('consent-compact')) ||
    nav.busy() ||
    d.cutting ||
    d.p >= o.lastShotStart;

  /** Visible text of the shot and the film's chrome: what the plate must stay clear of. */
  const obstacles = (): { text: R[]; chrome: R[] } => {
    const text: R[] = [];
    for (const el of document.querySelectorAll<HTMLElement>('#text-layer .tx .w, #text-layer .tx .tx-sub, #text-layer .k47-cta')) {
      const r = rectOf(el);
      if (r && el.closest<HTMLElement>('.tx')?.style.visibility !== 'hidden') text.push(inflate(r, 6));
    }
    const chrome: R[] = [];
    for (const sel of ['#skip', '.snd', '#progress', '.film-logo.is-corner .film-logo__corner', '.consent:not([hidden])']) {
      const r = rectOf(document.querySelector(sel));
      if (r) chrome.push(inflate(r, 8));
    }
    if (root.classList.contains('bp-m') && root.classList.contains('cta-on') && !root.classList.contains('cta-inframe')) {
      const r = rectOf(document.getElementById('cta-bar'));
      if (r) chrome.push(inflate(r, 8));
    }
    return { text, chrome };
  };

  /** Pick the spot: the first candidate clear of text and chrome, else the least overlapping one. */
  const place = () => {
    const vw = innerWidth;
    const vh = innerHeight;
    // measure the plate where it is (the hint is hidden but laid out)
    hint.style.left = '0px';
    hint.style.top = '0px';
    const pr = hint.getBoundingClientRect();
    const w = pr.width;
    const h = pr.height;
    const { text, chrome } = obstacles();
    const skip = rectOf(document.getElementById('skip'));
    const cands: R[] = [];
    const bottomRow = skip ? skip.y + skip.h / 2 - h / 2 : vh - 24 - h;
    if (root.classList.contains('bp-m')) {
      // beside the skip chip (its row is kept free of text: m-safe.ts), then above it, centred, then at its side
      if (skip) cands.push({ x: skip.x + skip.w + 10, y: bottomRow, w, h });
      const above = (skip ? skip.y : vh - 72) - 10 - h;
      cands.push({ x: (vw - w) / 2, y: above, w, h });
      if (skip) cands.push({ x: skip.x, y: above, w, h });
      cands.push({ x: vw - 12 - w, y: above, w, h });
    } else {
      cands.push({ x: (vw - w) / 2, y: vh - 26 - h, w, h });
      if (skip) cands.push({ x: skip.x + skip.w + 16, y: bottomRow, w, h });
      cands.push({ x: (vw - w) / 2, y: vh - 26 - h - 70, w, h });
    }
    let best = cands[0];
    let bestCost = Infinity;
    for (const c of cands) {
      if (c.x < 8 || c.x + c.w > vw - 8 || c.y < 8 || c.y + c.h > vh - 4) continue;
      const cost = text.reduce((s, r) => s + overlap(c, r), 0) * 4 + chrome.reduce((s, r) => s + overlap(c, r), 0) * 10;
      if (cost < bestCost) {
        best = c;
        bestCost = cost;
        if (cost === 0) break;
      }
    }
    hint.style.left = `${Math.round(best.x)}px`;
    hint.style.top = `${Math.round(best.y)}px`;
  };

  const show = () => {
    if (on) return;
    place();
    on = true;
    root.classList.add('hint-on');
  };
  const hide = () => {
    idleSince = performance.now();
    if (!on) return;
    on = false;
    root.classList.remove('hint-on');
    if (keysLine) {
      // the keys line is said once
      keysLine = false;
      window.setTimeout(() => !on && root.classList.remove('hint-keys'), 500);
    }
  };

  const check = () => {
    const now = performance.now();
    const f = d.state().frame;
    if (f !== lastFrame) {
      lastFrame = f;
      idleSince = now;
    }
    if (blocked()) {
      // not resting: the countdown starts again once nothing blocks it
      if (on) hide();
      idleSince = now;
      return;
    }
    if (on) return;
    const wait = beat ? REST_MS : reduced ? FIRST_MS_REDUCED : FIRST_MS;
    if (now - idleSince >= wait) show();
  };
  window.setInterval(check, 200);

  const markOpened = () => {
    if (opened) return;
    opened = true;
    idleSince = performance.now();
  };
  nav.onOpened = markOpened;
  window.setTimeout(markOpened, OPEN_FALLBACK_MS);
  nav.onBeat = () => {
    beat = true;
    hide();
  };
  bus.on('progress', () => {
    if (opened) beat = true;
    hide();
  });
  const input = () => {
    if (opened) beat = true;
    hide();
  };
  for (const ev of ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const) window.addEventListener(ev, input, { passive: true, capture: true });
}
