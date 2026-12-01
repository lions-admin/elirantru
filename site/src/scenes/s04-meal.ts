import { gsap } from 'gsap';
import type { EngineApi, SceneModule } from '../engine/module';
import type { TextBlock } from '../engine/text';
import { charcoal, TextRunner, type TextSpec } from './s04-07-kit';
import { mTop } from './m-safe';

/**
 * 04 · ארוחה ש… — one sentence whose ending swaps on each hard cut:
 * «ארוחה שנבנית על האש.» → «ארוחה שנפרסת מול העיניים.» → «ארוחה שעוברת מיד ליד.»
 * "ארוחה" never moves (its own line, same size and place in all three frames); the
 * swapping words are underlined with the charcoal stroke (stroke-line mask), drawn
 * right to left after they land.
 */

const TAILS = ['שנבנית על האש.', 'שנפרסת מול העיניים.', 'שעוברת מיד ליד.'];
/** Mobile sets the sentence in three lines: «ארוחה» / the verb / the underlined phrase. */
const M_LINES = ['ארוחה', ...TAILS.flatMap((t) => [t.split(' ')[0], t.split(' ').slice(1).join(' ')])];

// One size for all three frames: fitted to the longest line inside `maxW`.
let fsCache = { key: '', fs: 0 };
function fitSize(vw: number, vh: number, maxW: number, cap: number, lines = TAILS): number {
  const key = `${vw}x${vh}:${lines.length}`;
  if (fsCache.key === key) return fsCache.fs;
  const probe = document.createElement('span');
  probe.className = 'tx k47';
  probe.style.cssText = 'position:absolute;visibility:hidden;font-size:100px;white-space:nowrap;--wg:420';
  document.body.appendChild(probe);
  let w = 0;
  for (const t of lines) {
    probe.textContent = t;
    w = Math.max(w, probe.offsetWidth);
  }
  probe.remove();
  const fs = Math.min(cap, (100 * maxW * vw) / Math.max(w, 1));
  if (document.fonts?.status === 'loaded') fsCache = { key, fs };
  return fs;
}

const D: TextSpec = {
  // top right, above the heads (527712: a guest's face sits just under the block), on a soft top scrim
  x: 0.955,
  y: 0.075,
  fs: (vw, vh) => fitSize(vw, vh, 0.33, vh * 0.095),
  br: 1,
  scrim: { side: 't', extent: 0.48, op: 0.6 },
  // the swapping lines cross bright foliage (04·1), aprons and shirts (04·2, 04·3): a soft patch right under the
  // block keeps every line at 4.5:1 (scripts/legibility.cjs)
  box: { op: 0.5, pad: 0.45 },
};
const M: TextSpec = {
  // top right, under the logotype row (m-safe), three short lines in a narrow column right of
  // the heads (0747: head left of centre; 527926: head centre; 0920: head right, but low)
  x: 0.94,
  y: 0,
  yPx: () => mTop(),
  fs: (vw, vh) => fitSize(vw, vh, 0.4, Math.min(vw * 0.1, vh * 0.058), M_LINES),
  br: [1, 2],
  scrim: { side: 't', extent: 0.36, op: 0.6 },
  // the swapping lines cross bright bokeh (04·2) and his white shirt (04·3): a soft patch right under them
  box: { op: 0.5, pad: 0.45 },
};

export default (): SceneModule => {
  let api: EngineApi;
  const text = new TextRunner('04', { 0: { d: D, m: M }, 1: { d: D, m: M }, 2: { d: D, m: M } });
  const ul = new Map<TextBlock, HTMLDivElement>();

  /** The underline sits under the words after the verb ("על האש.", "מול העיניים.", "מיד ליד."). */
  const placeUl = (_i: number, b: TextBlock) => {
    let el = ul.get(b);
    if (!el) {
      el = charcoal('stroke-line', 'k47-ul');
      b.el.appendChild(el);
      ul.set(b, el);
    }
    const ws = b.words.slice(b.tail + 1);
    if (!ws.length) return;
    const l = Math.min(...ws.map((w) => w.offsetLeft));
    const r = Math.max(...ws.map((w) => w.offsetLeft + w.offsetWidth));
    const last = ws[ws.length - 1];
    const fs = parseFloat(b.el.style.fontSize) || 100;
    // the stroke's line is the middle sixth of the mask; widen a little past the words
    const pad = fs * 0.06;
    el.style.width = `${r - l + 2 * pad}px`;
    // mobile: a little higher, so it clears the chef's head in 0747 (04·3)
    const k = api.vp().bp === 'm' ? 0.8 : 0.86;
    el.style.transform = `translate(${l - pad}px, ${last.offsetTop + last.offsetHeight * k}px)`;
  };

  const draw = (b: TextBlock, on: boolean, instant: boolean, wait = 0) => {
    const el = ul.get(b);
    if (!el) return;
    gsap.killTweensOf(el);
    const hidden = 'inset(0 0 0 100%)';
    const shown = 'inset(0 0 0 0%)';
    if (instant) {
      el.style.clipPath = on ? shown : hidden;
      el.style.opacity = '1';
      return;
    }
    if (on) {
      if (api.reduced) gsap.fromTo(el, { clipPath: shown, opacity: 0 }, { opacity: 1, duration: 0.45, delay: 0.2 + wait });
      else gsap.fromTo(el, { clipPath: hidden, opacity: 1 }, { clipPath: shown, duration: 0.75, ease: 'power2.inOut', delay: 0.42 + wait });
    } else {
      gsap.to(el, { opacity: 0, duration: 0.12, onComplete: () => void (el.style.clipPath = hidden) });
    }
  };

  text.onLayout = placeUl;
  text.onEnter = (_i, b, instant, wait) => draw(b, true, instant, wait);
  text.onLeave = (_i, b, instant) => draw(b, false, instant);

  return {
    ownsText: true,
    margin: 20,
    mount(a) {
      api = a;
      text.mount(a);
    },
    resize() {
      fsCache = { key: '', fs: 0 };
      ul.clear();
      text.resize();
    },
    frame(e) {
      text.frame(e);
    },
    compose(ctx, layers) {
      text.compose(ctx, layers);
    },
  };
};
