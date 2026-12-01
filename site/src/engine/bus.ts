import type { CutKind } from './types';

/**
 * Engine event bus — the only clock is the scroll timeline.
 *
 * A sound module subscribes like this:
 *   import { bus } from './engine/bus';
 *   bus.on('cut', e => { if (e.dir === 1 && !e.reduced) accent(e.kind) });
 *   bus.on('progress', e => bed.filter(e.ratio));
 * or, from outside the bundle: window.eliran.bus.on(...)
 *
 * `dir` is +1 when scrolling forward, -1 when scrolling back (accents should not
 * replay backwards). `reduced` is true under prefers-reduced-motion (bed only).
 */
export interface EngineEvents {
  /** Every tick in which the scroll position changed. p and total are in vh. */
  progress: { p: number; total: number; ratio: number; v: number; dir: 1 | -1; scene: string; frame: string; frameT: number };
  'scene:enter': { scene: string; index: number; dir: 1 | -1; cue?: Record<string, unknown> };
  'scene:leave': { scene: string; index: number; dir: 1 | -1 };
  /** Each frame change. `skipped` > 0 when fast scrolling jumped over frames. */
  cut: { scene: string; frame: string; from: string | null; kind: CutKind; ms: number; dir: 1 | -1; skipped: number; reduced: boolean; cue?: Record<string, unknown> };
  /** Radial zoom phases (start → peak (texture swap) → end). */
  radial: { scene: string; frame: string; phase: 'start' | 'peak' | 'end'; dir: 1 | -1 };
  /** Colour flash on a cut (the pomegranate moment). */
  flash: { scene: string; frame: string; color: string; dir: 1 | -1 };
  /** Words of a kinetic text landed. */
  text: { scene: string; frame: string; text: string; dir: 1 | -1 };
  /** Persistent CTA shown/hidden. */
  cta: { visible: boolean };
  ready: { renderer: 'webgl' | 'dom'; reduced: boolean; bp: 'd' | 'm' };
  resize: { w: number; h: number; bp: 'd' | 'm' };
}

type Handler<T> = (e: T) => void;

export class Bus {
  private map = new Map<keyof EngineEvents, Set<Handler<never>>>();

  on<K extends keyof EngineEvents>(type: K, fn: Handler<EngineEvents[K]>): () => void {
    let set = this.map.get(type);
    if (!set) this.map.set(type, (set = new Set()));
    set.add(fn as Handler<never>);
    return () => set!.delete(fn as Handler<never>);
  }

  emit<K extends keyof EngineEvents>(type: K, e: EngineEvents[K]): void {
    const set = this.map.get(type);
    if (!set) return;
    for (const fn of set) {
      try {
        (fn as Handler<EngineEvents[K]>)(e);
      } catch (err) {
        if (import.meta.env.DEV) console.error(err);
      }
    }
  }
}

export const bus = new Bus();
