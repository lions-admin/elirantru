import './s09-workshop.css';
import { gsap } from 'gsap';
import { clamp, lerp, place, smooth } from '../engine/geom';
import type { ComposeCtx, EngineApi, SceneModule } from '../engine/module';
import { gradeFor } from '../engine/shots';
import type { Bp, Layer, Vec2 } from '../engine/types';
import { art } from '../data/art';

/**
 * 09 · סדנה בטבע — "scroll = time": in 09·1 the top-down burst 528499 → 528502 (a grill
 * filling up) is scrubbed by the scroll. Only these two frames exist, so the sequence is a
 * registered cross-fade between them (their art focal points sit on the same spot of the
 * scene), not invented in-betweens.
 *
 * The frame-sequence helper is self-contained here on purpose (scenes 04–07 have their own);
 * see `seqLayers` — it can be unified at merge.
 */

/**
 * Cross-fade a burst over a base layer. `ids[0]` is the frame the data already draws
 * (`base`); the others are stacked above it, each fading in over its slice of `k` (0..1).
 * Each frame is placed with its own art focal (moved by `shift`, the shot's focal override
 * relative to the base frame's art focal), at the same rect, push and clip as the base.
 */
export function seqLayers(base: Layer, ids: string[], k: number, push: number, shift: Vec2 = [0, 0]): Layer[] {
  const out: Layer[] = [];
  const n = ids.length - 1;
  for (let i = 1; i <= n; i++) {
    const a = clamp(k * n - (i - 1), 0, 1);
    if (a <= 0.001) break;
    const id = ids[i];
    const f = art(id).focal ?? [0.5, 0.5];
    const pl = place(id, base.rect, { push, focal: [f[0] + shift[0], f[1] + shift[1]] });
    out.push({
      ...base,
      key: `${base.key}:seq${i}`,
      asset: id,
      uv: pl.uv,
      grade: gradeFor(id),
      opacity: base.opacity * a,
    });
  }
  return out;
}

const SEQ = ['528499', '528502'];
const PUSH: [number, number] = [1, 1.04];

export default (): SceneModule & { assets: (bp: Bp) => string[] } => {
  let api: EngineApi;
  // reduced motion: no scrubbed sequence, one short timed dissolve at the middle of the frame
  const rm = { v: 0, target: 0 };

  const progress = (ctx: ComposeCtx) => {
    const r = api.scene('09').frames[0];
    const t = clamp((ctx.local - r.start) / (r.end - r.start), 0, 1);
    if (!ctx.reduced) return { k: smooth(0.1, 0.9, t), t };
    const target = t >= 0.5 ? 1 : 0;
    if (target !== rm.target) {
      rm.target = target;
      gsap.to(rm, { v: target, duration: 0.45, ease: 'power1.inOut', overwrite: true });
      api.invalidate(700);
    }
    return { k: rm.v, t };
  };

  return {
    margin: 10,
    assets: () => SEQ.slice(1),

    mount(a) {
      api = a;
    },

    compose(ctx, layers) {
      const i = layers.findIndex((l) => l.key === '09.1:main');
      if (i < 0) return;
      const { k, t } = progress(ctx);
      const push = ctx.reduced ? PUSH[0] : lerp(PUSH[0], PUSH[1], t);
      const f = api.scene('09').def.frames[0];
      const sh = (ctx.bp === 'm' && f.m) || f.d;
      const a0 = art(SEQ[0]).focal ?? [0.5, 0.5];
      const shift: Vec2 = sh.focal ? [sh.focal[0] - a0[0], sh.focal[1] - a0[1]] : [0, 0];
      layers.splice(i + 1, 0, ...seqLayers(layers[i], SEQ, k, push, shift));
    },
  };
};
