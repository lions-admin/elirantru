import { place, easeInOut, lerp, refLen, smooth } from '../engine/geom';
import type { Bp } from '../engine/types';
import type { SceneModule } from '../engine/module';
import { gradeFor } from '../engine/shots';
import { art } from '../data/art';

/**
 * 01 · העדשה — the ember point becomes the lens (generic porthole frames from the
 * data). This module only (1) brings the point back to the centre and dissolves it
 * into the growing lens, and (2) slides the G02 smoke (screen blend) across the
 * exit so it hides the first cut of the montage.
 */
const smokeId = (bp: Bp) => (bp === 'm' ? 'G02-2x3' : 'G02-3x2');

export default (): SceneModule & { assets: (bp: Bp) => string[] } => ({
  margin: 1e9, // keeps the ember state right after jumps (compose has its own window)
  assets: (bp) => [smokeId(bp)],

  frame(e, api) {
    if (e.to === 0 && e.from === null && e.dir === 1) {
      const { w, h } = api.vp();
      const d = Math.max(11, Math.min(w, h) * 0.017);
      api.ember.go(() => ({ x: api.vp().w / 2, y: api.vp().h / 2, d }), e.instant ? 0 : 0.7, 'power3.inOut');
    }
  },

  update(ctx, api) {
    // dissolve the point into the lens as the lens outgrows it
    if (ctx.local < 0) {
      api.ember.fade = 1;
      return;
    }
    if (ctx.frame === 0) {
      const lens = ctx.bp === 'm' ? 0.24 : 0.14;
      const r = lens * easeInOut(ctx.frameT) * refLen(ctx.vw, ctx.vh);
      const d = api.ember.last.d || 14;
      api.ember.fade = ctx.reduced ? 0 : 1 - smooth(d * 0.45, d * 1.8, r);
    } else {
      api.ember.fade = 0;
    }
  },

  compose(ctx, layers) {
    if (ctx.reduced) return;
    const span = 22;
    const k = (ctx.local - (ctx.len - span)) / (span * 2);
    if (k <= 0 || k >= 1) return;
    const id = smokeId(ctx.bp);
    const op = Math.pow(Math.sin(Math.PI * k), 0.6) * 0.95;
    const S = 1.35;
    const w = ctx.vw * S;
    const h = ctx.vh * S;
    // the dense part of the smoke (right edge in 3x2, bottom in 2x3) crosses the centre exactly at the cut
    const rect =
      ctx.bp === 'm'
        ? { x: (ctx.vw - w) / 2, y: lerp(0.3 * ctx.vh, -1.73 * ctx.vh, k), w, h }
        : { x: lerp(0.35 * ctx.vw, -1.65 * ctx.vw, k), y: (ctx.vh - h) / 2, w, h };
    const pl = place(id, rect);
    layers.push({
      key: 'smoke',
      kind: 'image',
      asset: id,
      rect,
      uv: pl.uv,
      opacity: op,
      blend: 'screen',
      grade: gradeFor(id),
      feather: art(id).feather,
    });
  },
});
