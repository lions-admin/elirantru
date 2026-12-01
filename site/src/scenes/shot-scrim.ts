import { gsap } from 'gsap';
import { cutMs } from '../engine/mix';
import type { ComposeCtx, EngineApi, FrameEvent } from '../engine/module';
import type { Layer } from '../engine/types';
import { scrimLayer } from '../engine/scrim';

/**
 * Soft local scrims tied to frames, for scenes whose text the engine places (or for the
 * logotype corner): the same charcoal gradient from one side of the screen as the 04–07
 * text scrims (s04-07-kit.ts `scrimLayer`), faded with the cut that brings its frame in
 * (over a black cut only in its second half, as the picture comes up) and out with the
 * cut that leaves it. Frames that share one spec object share one layer, so a scrim that
 * spans consecutive frames stays put across their cuts.
 */
export interface ScrimSpec {
  side: 't' | 'b' | 'l' | 'r';
  /** Fraction of the screen covered (opaque at the edge, clear at `extent`). */
  extent: number;
  op: number;
  color?: string;
}

export type ScrimSpecs = Record<number, { d?: ScrimSpec; m?: ScrimSpec }>;

export class ShotScrims {
  private op = new Map<number, { v: number }>();
  private api!: EngineApi;

  constructor(private sceneId: string, private specs: ScrimSpecs) {
    for (const k of Object.keys(specs)) this.op.set(+k, { v: 0 });
  }

  mount(api: EngineApi) {
    this.api = api;
  }

  private spec(i: number): ScrimSpec | undefined {
    const s = this.specs[i];
    if (!s) return undefined;
    return this.api.vp().bp === 'm' ? s.m : s.d;
  }

  frame(e: FrameEvent) {
    const frames = this.api.scene(this.sceneId).def.frames;
    // the cut that is playing: the entered frame's going forward, the left frame's going back
    const cutFrame = e.dir > 0 ? (e.to ?? null) : (e.from ?? null);
    const ms = e.instant ? 0 : cutFrame !== null ? cutMs(e.kind, frames[cutFrame]?.cutMs) : cutMs(e.kind);
    const slow = e.kind === 'fade' || e.kind === 'black' || e.kind === 'open';
    const toSpec = e.to !== null ? this.spec(e.to) : undefined;
    for (const [i, o] of this.op) {
      const sp = this.spec(i);
      const on = i === e.to && !!sp;
      // a spec shared with the entered frame stays as it is
      const keep = !on && !!sp && sp === toSpec;
      if (keep) continue;
      gsap.killTweensOf(o);
      const target = on ? 1 : 0;
      if (e.instant || !slow || ms === 0) {
        o.v = target;
        continue;
      }
      const d = ms / 1000;
      if (on) gsap.to(o, { v: 1, duration: e.kind === 'black' ? d * 0.5 : d, delay: e.kind === 'black' ? d * 0.5 : 0, ease: 'power1.inOut' });
      else gsap.to(o, { v: 0, duration: e.kind === 'black' ? d * 0.5 : d, ease: 'power1.inOut' });
    }
    this.api.invalidate((ms || 0) + 300);
  }

  compose(ctx: ComposeCtx, layers: Layer[]) {
    const acc = new Map<ScrimSpec, { k: number; i: number }>();
    for (const [i, o] of this.op) {
      if (o.v <= 0.002) continue;
      const sc = this.spec(i);
      if (!sc) continue;
      const a = acc.get(sc);
      if (!a || a.k < o.v) acc.set(sc, { k: o.v, i });
    }
    for (const [sc, a] of acc) {
      layers.push(scrimLayer(`${this.sceneId}:shotscrim:${a.i}`, ctx.vw, ctx.vh, sc.side, sc.extent, sc.op * a.k, sc.color));
    }
  }
}
