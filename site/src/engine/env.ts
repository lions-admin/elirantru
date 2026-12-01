import type { Bp } from './types';

const q = new URLSearchParams(location.search);

export const env = {
  /** prefers-reduced-motion (or ?rm for testing). */
  reduced: q.has('rm') || matchMedia('(prefers-reduced-motion: reduce)').matches,
  /** Force the CSS renderer (?nogl). */
  noGL: q.has('nogl'),
  debug: q.has('debug'),
  /** No autoplay of the film (?noauto): the scripted walks that drive the film themselves. */
  noAuto: q.has('noauto'),
  /** Touch device (no hover, coarse pointer): beat-by-beat navigation (?step / ?nostep to force). */
  touch: q.has('step') || (!q.has('nostep') && matchMedia('(hover: none) and (pointer: coarse)').matches),
  dpr: Math.min(window.devicePixelRatio || 1, 2),
};

/** Mobile spec for portrait / narrow viewports. */
export function breakpoint(w: number, h: number): Bp {
  return w / h < 0.9 || w < 640 ? 'm' : 'd';
}

export function webglAvailable(): boolean {
  if (env.noGL) return false;
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}
