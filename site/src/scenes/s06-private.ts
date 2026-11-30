import { gsap } from 'gsap';
import { CONFIG } from '../data/config';
import { art } from '../data/art';
import { info } from '../engine/assets';
import { easeInOut, lerp, refLen } from '../engine/geom';
import type { EngineApi, FrameEvent, SceneModule } from '../engine/module';
import type { Bp } from '../engine/types';
import { charcoal, pictureDelay, TextRunner } from './s04-07-kit';
import { mBottom, mTop } from './m-safe';
import { frameSeq } from './s06-frameseq';

/**
 * 06 · ארוחה פרטית — a lens on a round bowl (528064), the title, a frame sequence of a
 * dish being built, and the first in-flow call to action (06·4).
 *  - 06·1: the lens edge is the charcoal frame-circle, drawn in cream around the porthole.
 *  - 06·3: 528177 → 528180 (desktop), 0669 → 0671 (mobile), scrubbed by the scroll.
 *  - 06·4: a «לתאם ערב» button in the frame, pointing at #contact like the other CTAs.
 */

const BOWL = '528064';
/** Diameter of the bowl as a fraction of the photo width (measured: 1060 px of 2136). */
const BOWL_D = 0.496;

const seq = frameSeq({
  frame: 2,
  // registration on the bowl (art focal of both photos): it stays put while the hands move
  d: { ids: ['528177', '528180'], ms: 320 },
  // the chef moves between the two frames: the scroll flips, a short timed dissolve
  m: { ids: ['0669', '0671'], ms: 260, focal: [[0.5, 0.56], [0.5, 0.56]] },
});

export default (): SceneModule & { assets: (bp: Bp) => string[] } => {
  let api: EngineApi;
  let ring: HTMLDivElement;
  let cta: HTMLAnchorElement;
  const ringOn = { v: 0 };
  const ctaOn = { v: 0 };
  const text = new TextRunner('06', {
    1: {
      // dark ink on the white rim of the middle plate, above the food: the plate is the page
      d: { x: 0.528, y: 0.125, align: 'c', fs: (vw, vh) => Math.min(vw * 0.068, vh * 0.115), ink: 'char' },
      m: {
        x: 0.94, y: 0, yPx: () => mTop(), fs: (vw) => vw * 0.17, maxW: 0.88, scrim: { side: 't', extent: 0.5, op: 0.78 },
        // the sub-line ends where the top scrim thins out over the white plates
        box: { op: 0.55, pad: 0.8, part: 'sub' },
      },
    },
    2: {
      // over the dark apron at the top
      d: {
        x: 0.47, y: 0.05, align: 'c', fs: (vw, vh) => Math.min(vw * 0.05, vh * 0.085), br: 3, scrim: { side: 't', extent: 0.35, op: 0.35 },
        // the second line reaches the lit hands and plates
        box: { op: 0.4, pad: 0.4 },
      },
      // mobile: the chef's head fills the top of both burst frames (0669 / 0671), so the sentence
      // sits low on the right, under the hands, over the table and a charcoal bottom scrim
      m: {
        x: 0.94, y: 0, yPx: (_vw, vh) => mBottom(vh, 'right'), valign: 'b', fs: (vw, vh) => Math.min(vw * 0.095, vh * 0.052), maxW: 0.6, br: 3,
        scrim: { side: 'b', extent: 0.4, op: 0.62 },
      },
    },
  });

  const lensR = (frameT: number, bp: Bp, vw: number, vh: number, reduced: boolean) => {
    const f = api.scene('06').def.frames[0];
    const lens = ((bp === 'm' && f.m) || f.d).lens!;
    const [r0, r1] = Array.isArray(lens.r) ? lens.r : [lens.r, lens.r];
    const frac = reduced ? r1 : lerp(r0, r1, easeInOut(frameT));
    return { r: frac * refLen(vw, vh), at: lens.at ?? [0.5, 0.5] };
  };

  const placeCta = () => {
    const { w, h, bp } = api.vp();
    if (bp === 'm') {
      // on the apron, under the plates, clear of the fixed bar
      cta.style.left = `${Math.round((w - cta.offsetWidth) / 2)}px`;
      cta.style.top = `${Math.round(h * 0.72 - cta.offsetHeight / 2)}px`;
    } else {
      // right of the chef, on the open ground
      cta.style.left = `${Math.round(w * 0.8 - cta.offsetWidth / 2)}px`;
      cta.style.top = `${Math.round(h * 0.72 - cta.offsetHeight / 2)}px`;
    }
  };

  const showCta = (on: boolean, instant: boolean, wait = 0) => {
    gsap.killTweensOf(ctaOn);
    const apply = () => {
      cta.style.opacity = ctaOn.v.toFixed(3);
      cta.style.visibility = ctaOn.v > 0.01 ? 'visible' : 'hidden';
      cta.style.transform = api.reduced ? '' : `translateY(${((1 - ctaOn.v) * 10).toFixed(1)}px)`;
    };
    if (instant) {
      ctaOn.v = on ? 1 : 0;
      apply();
      return;
    }
    gsap.to(ctaOn, { v: on ? 1 : 0, duration: on ? 0.7 : 0.2, delay: on ? Math.max(0.25, wait) : 0, ease: on ? 'power2.out' : 'power1.in', onUpdate: apply });
  };

  return {
    ownsText: true,
    margin: 20,
    assets: (bp) => seq.assets(bp),

    mount(a) {
      api = a;
      text.mount(a);
      ring = charcoal('frame-circle', 'k47-ring');
      ring.style.color = 'var(--cream)';
      a.textLayer.prepend(ring);
      cta = document.createElement('a');
      cta.className = 'k47-cta btn btn--primary btn--lg';
      cta.href = CONFIG.cta.href;
      cta.dataset.cta = 'scene-06';
      cta.textContent = CONFIG.cta.label;
      a.textLayer.appendChild(cta);
      placeCta();
    },

    resize() {
      text.resize();
      placeCta();
    },

    frame(e: FrameEvent) {
      text.frame(e);
      // the ring: in with the lens, gone on the cut out of it
      gsap.killTweensOf(ringOn);
      if (e.to === 0) {
        if (e.instant || e.dir === -1) ringOn.v = 1;
        else {
          ringOn.v = 0;
          gsap.to(ringOn, { v: 1, duration: 0.6, delay: e.from === null ? 0.5 : 0, ease: 'power1.out' });
        }
      } else ringOn.v = 0;
      // scrolling back into 06·4 through 07·1's black cut: the button waits for the picture
      showCta(e.to === 3, e.instant, pictureDelay(api, '06', e));
      api.chrome.inFrameCta('06', e.to === 3);
      api.invalidate(1200);
    },

    compose(ctx, layers, a) {
      // 06·1: the bowl is drawn whole and centred in the lens (the porthole's cover-fit
      // would have to zoom ×2 to centre a bowl that sits at the photo's edge)
      const L = layers.find((l) => l.key === '06.1:main');
      if (L) {
        const { r: r1, at } = lensR(1, ctx.bp, ctx.vw, ctx.vh, true);
        const [bx, by] = art(BOWL).focal!;
        const bowlW = BOWL_D * (ctx.reduced ? 1 : lerp(1, 1.025, ctx.frame === 0 ? ctx.frameT : 1));
        const w = (2 * r1 * 0.93) / bowlW;
        const h = (w * info(BOWL).h) / info(BOWL).w;
        L.rect = { x: at[0] * ctx.vw - bx * w, y: at[1] * ctx.vh - by * h, w, h };
        L.uv = { x: 0, y: 0, w: 1, h: 1 };
      }
      seq.compose(ctx, layers, a);
      text.compose(ctx, layers);
    },

    update(ctx) {
      if (ctx.frame === 0 && ringOn.v > 0.001) {
        const { r, at } = lensR(ctx.frameT, ctx.bp, ctx.vw, ctx.vh, ctx.reduced);
        // frame-circle.png 545×578; the drawn ring is ~503×536 around (272, 289): a little outside the lens edge
        const k = (r * 1.05) / 251;
        const ky = (r * 1.05) / 268;
        ring.style.width = '545px';
        ring.style.height = '578px';
        ring.style.transform = `translate(${(at[0] * ctx.vw - 272 * k).toFixed(1)}px, ${(at[1] * ctx.vh - 289 * ky).toFixed(1)}px) scale(${k.toFixed(4)}, ${ky.toFixed(4)})`;
        ring.style.visibility = r > 4 ? 'visible' : 'hidden';
        ring.style.opacity = (0.82 * ringOn.v).toFixed(3);
      } else if (ring) ring.style.visibility = 'hidden';
    },
  };
};
