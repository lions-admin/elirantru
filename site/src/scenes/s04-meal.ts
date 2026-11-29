import { gsap } from 'gsap';
import type { EngineApi, SceneModule } from '../engine/module';
import type { TextBlock } from '../engine/text';
import { charcoal, TextRunner, type TextSpec } from './s04-07-kit';

/**
 * 04 · ארוחה ש… — one sentence whose ending swaps on each hard cut:
 * «ארוחה שנבנית על האש.» → «ארוחה שנפרסת מול העיניים.» → «ארוחה שעוברת מיד ליד.»
 * "ארוחה" never moves (its own line, same size and place in all three frames); the
 * swapping words are underlined with the charcoal stroke (stroke-line mask), drawn
 * right to left after they land.
 */

const TAILS = ['שנבנית על האש.', 'שנפרסת מול העיניים.', 'שעוברת מיד ליד.'];

// One size for all three frames: fitted to the longest tail inside `maxW`.
let fsCache = { key: '', fs: 0 };
function fitSize(vw: number, vh: number, maxW: number, cap: number): number {
  const key = `${vw}x${vh}`;
  if (fsCache.key === key) return fsCache.fs;
  const probe = document.createElement('span');
  probe.className = 'tx k47';
  probe.style.cssText = 'position:absolute;visibility:hidden;font-size:100px;white-space:nowrap;--wg:420';
  document.body.appendChild(probe);
  let w = 0;
  for (const t of TAILS) {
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
};
const M: TextSpec = {
  // top, under the logotype; small enough to end above the head in 0747
  x: 0.94,
  y: 0.052,
  fs: (vw, vh) => fitSize(vw, vh, 0.86, vw * 0.098),
  br: 1,
  scrim: { side: 't', extent: 0.3, op: 0.6 },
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
    el.style.transform = `translate(${l - pad}px, ${last.offsetTop + last.offsetHeight * 0.86}px)`;
  };

  const draw = (b: TextBlock, on: boolean, instant: boolean) => {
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
      if (api.reduced) gsap.fromTo(el, { clipPath: shown, opacity: 0 }, { opacity: 1, duration: 0.45, delay: 0.2 });
      else gsap.fromTo(el, { clipPath: hidden, opacity: 1 }, { clipPath: shown, duration: 0.75, ease: 'power2.inOut', delay: 0.42 });
    } else {
      gsap.to(el, { opacity: 0, duration: 0.12, onComplete: () => void (el.style.clipPath = hidden) });
    }
  };

  text.onLayout = placeUl;
  text.onEnter = (_i, b, instant) => draw(b, true, instant);
  text.onLeave = (_i, b, instant) => draw(b, false, instant);

  let past03: boolean | null = null;

  return {
    ownsText: true,
    margin: 1e9, // update() keeps the 03 subtitle switch right after any jump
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
    update(ctx) {
      const past = ctx.local >= 0;
      if (past !== past03) {
        past03 = past;
        document.documentElement.classList.toggle('k47-past-03', past);
      }
    },
  };
};
