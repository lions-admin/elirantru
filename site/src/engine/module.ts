import type { Bus } from './bus';
import type { Bp, CutKind, Layer, SceneDef } from './types';
import type { Chrome } from '../ui/chrome';
import type { Ember } from '../ui/ember';

/**
 * Scene modules: optional behaviour on top of the data-driven runner.
 * Everything is optional; a scene with no module is rendered from its data alone.
 *
 *   export default (): SceneModule => ({
 *     mount(api)          { ... create DOM once ... },
 *     frame(e, api)       { ... a frame of this scene became (in)active: start timed tweens ... },
 *     compose(ctx, layers){ ... add/modify render layers each tick (scrubbed by ctx.local) ... },
 *     update(ctx, api)    { ... per-tick DOM updates ... },
 *   });
 */
export interface ComposeCtx {
  /** Global position, vh. */
  p: number;
  /** Position relative to the scene start, vh (can be negative / beyond len inside the live window). */
  local: number;
  len: number;
  sceneStart: number;
  /** Active frame index within this scene, or -1 when the active frame is in another scene. */
  frame: number;
  /** Progress through the active frame, 0..1. */
  frameT: number;
  vw: number;
  vh: number;
  bp: Bp;
  reduced: boolean;
  active: boolean;
}

export interface FrameEvent {
  /** Frame indices within this scene; null when outside the scene. */
  from: number | null;
  to: number | null;
  dir: 1 | -1;
  kind: CutKind;
  /** true on the very first frame after load / seek (set state without animating). */
  instant: boolean;
}

export interface SceneRange {
  def: SceneDef;
  index: number;
  start: number;
  end: number;
  /** Frame start offsets relative to the scene start, vh. */
  frames: { start: number; end: number }[];
}

export interface EngineApi {
  bus: Bus;
  /** The sticky stage (canvas + text). Absolutely positioned children only. */
  stage: HTMLElement;
  /** Container for stage text (no stacking context, so mix-blend works against the canvas). */
  textLayer: HTMLElement;
  chrome: Chrome;
  ember: Ember;
  /** Master scroll timeline: its time is the scroll position in vh. Add scrubbed tweens at absolute vh positions. */
  tl: gsap.core.Timeline;
  scene(id: string): SceneRange;
  vp(): { w: number; h: number; bp: Bp };
  reduced: boolean;
  /** Jump to a position (vh). */
  seek(p: number, immediate?: boolean): void;
  /** Request a redraw for the next ticks (for time-based tweens owned by modules). */
  invalidate(ms?: number): void;
}

export interface SceneModule {
  /** The module draws all text of its scene (generic text is skipped). */
  ownsText?: boolean;
  /** compose/update are called while p is within [start - margin, end + margin]. Default 40. */
  margin?: number;
  mount?(api: EngineApi): void;
  frame?(e: FrameEvent, api: EngineApi): void;
  compose?(ctx: ComposeCtx, layers: Layer[], api: EngineApi): void;
  update?(ctx: ComposeCtx, api: EngineApi): void;
  resize?(api: EngineApi): void;
}
