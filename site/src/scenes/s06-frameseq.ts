import { clamp, smooth } from '../engine/geom';
import { art } from '../data/art';
import type { ComposeCtx, EngineApi } from '../engine/module';
import { gradeFor } from '../engine/shots';
import type { Bp, Layer, Vec2 } from '../engine/types';

/**
 * Frame sequence ("scroll = time") — a small reusable piece (06·3 uses it; 09 can too).
 *
 * A burst of near-identical photos played by the scroll inside one frame of a scene.
 * The frame itself stays ordinary data (e.g. layout 'full', img = the FIRST photo of the
 * burst), so cuts into and out of it work as usual; this helper only replaces that
 * frame's main layer with the burst, driven by the frame's scroll progress.
 *
 *   import { frameSeq } from './s06-frameseq';
 *   const seq = frameSeq({ frame: 2, d: { ids: ['528177', '528180'] }, m: { ids: ['0669', '0671'] } });
 *   export default (): SceneModule & { assets: (bp: Bp) => string[] } => ({
 *     assets: seq.assets,                                  // preload every photo of the burst
 *     compose(ctx, layers, api) { seq.compose(ctx, layers, api); },
 *   });
 *
 * SeqSpec:
 * - `ids`    the photos in order. Two photos = one step; nothing is faked between them.
 * - `ms`     (default 240) the scroll picks the photo, and each step plays as a short
 *            timed dissolve, so a resting scroll never shows two half-photos (no ghost
 *            when the subject moves between frames). 0 = scrub the dissolve with the
 *            scroll instead (use for a locked-off camera and a static subject), see `fade`.
 * - `fade`   with ms 0: share of each step spent dissolving (0 = hard flip, 1 = continuous).
 * - `focal`  per-photo registration point (fractions of the original image) when the
 *            camera moved between frames: that point of every photo lands where photo 0's
 *            does. Default: each photo's art focal.
 * - `span`   part of the frame's progress over which the burst plays, default [0.15, 0.85].
 * Reduced motion: no sequence; the first photo stays (ART-DIRECTION).
 */
export interface SeqSpec {
  ids: string[];
  ms?: number;
  fade?: number;
  focal?: Vec2[];
  span?: [number, number];
}

export interface FrameSeq {
  assets: (bp: Bp) => string[];
  compose: (ctx: ComposeCtx, layers: Layer[], api?: EngineApi) => void;
}

export function frameSeq(o: { frame: number; d: SeqSpec; m?: SeqSpec }): FrameSeq {
  const spec = (bp: Bp) => (bp === 'm' && o.m) || o.d;
  // timed flips
  let shown = -1;
  let from = -1;
  let t0 = 0;
  return {
    assets: (bp) => spec(bp).ids,
    compose(ctx, layers, api) {
      if (ctx.frame !== o.frame) {
        shown = -1;
        return;
      }
      const s = spec(ctx.bp);
      // the frame's own main layer (also inside a running cut, which copies the key)
      const at = layers.findIndex((l) => l.kind === 'image' && l.key.endsWith(':main') && l.asset === s.ids[0]);
      if (at < 0) return;
      const base = layers[at];
      const n = s.ids.length;
      if (n < 2 || ctx.reduced) return;
      const [a, b] = s.span ?? [0.15, 0.85];
      const u = clamp((ctx.frameT - a) / (b - a), 0, 1) * (n - 1);
      const ms = s.ms ?? 240;
      if (ms <= 0) {
        layers.splice(at, 1, ...scrubLayers(base, s, u));
        return;
      }
      const target = Math.min(n - 1, Math.floor(u + 0.5));
      const now = performance.now();
      if (shown < 0) {
        shown = target;
        from = -1;
      } else if (target !== shown) {
        from = shown;
        shown = target;
        t0 = now;
        api?.invalidate(ms + 80);
      }
      const k = from < 0 ? 1 : smooth(0, 1, (now - t0) / ms);
      if (k >= 1) from = -1;
      const out: Layer[] = [];
      if (from >= 0) out.push(seqLayer(base, s, from, 1));
      out.push(seqLayer(base, s, shown, k));
      layers.splice(at, 1, ...out);
    },
  };
}

/** Scrubbed dissolve at position u (0..n-1). */
export function scrubLayers(base: Layer, s: SeqSpec, u: number): Layer[] {
  const n = s.ids.length;
  const i = Math.min(Math.floor(u), n - 2);
  const f = u - i;
  const fade = clamp(s.fade ?? 0.3, 0, 1);
  const k = fade <= 0 ? (f >= 0.5 ? 1 : 0) : smooth(0.5 - fade / 2, 0.5 + fade / 2, f);
  const out: Layer[] = [seqLayer(base, s, i, 1)];
  if (k > 0.001) out.push(seqLayer(base, s, i + 1, k));
  return out;
}

/** Photo `i` of the burst in the base layer's place (rect, clip, push kept), at opacity × k. */
export function seqLayer(base: Layer, s: SeqSpec, i: number, k: number): Layer {
  if (i === 0 && k >= 1) return base;
  const id = s.ids[i];
  return { ...base, key: `${base.key}:seq${i}`, asset: id, uv: uvFor(base, s, i), opacity: base.opacity * k, grade: gradeFor(id) };
}

/** The base window moved so photo `i`'s registration point lands where photo 0's is. */
function uvFor(base: Layer, s: SeqSpec, i: number) {
  const b0 = base.uv ?? { x: 0, y: 0, w: 1, h: 1 };
  if (i === 0) return b0;
  const f0 = s.focal?.[0] ?? art(s.ids[0]).focal ?? [0.5, 0.5];
  const fi = s.focal?.[i] ?? art(s.ids[i]).focal ?? [0.5, 0.5];
  return {
    x: clamp(b0.x + fi[0] - f0[0], 0, Math.max(0, 1 - b0.w)),
    y: clamp(b0.y + fi[1] - f0[1], 0, Math.max(0, 1 - b0.h)),
    w: b0.w,
    h: b0.h,
  };
}
