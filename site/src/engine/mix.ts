import { openClip } from './shots';
import type { CutKind, Layer, ShotOut, Vec2 } from './types';
import { lerp } from './geom';

const DEFAULT_MS: Record<CutKind, number> = { none: 0, hard: 0, fade: 600, black: 700, radial: 340, open: 1200 };
export const cutMs = (kind: CutKind, ms?: number) => ms ?? DEFAULT_MS[kind];

export const cutEase: Record<CutKind, string> = {
  none: 'none',
  hard: 'none',
  fade: 'power1.inOut',
  black: 'none',
  radial: 'none',
  open: 'expo.inOut',
};

function coversViewport(o: ShotOut, vw: number, vh: number) {
  const r = o.shape;
  return !!r && r.kind === 'rect' && r.rect.w >= vw - 1 && r.rect.h >= vh - 1 && o.layers.some((l) => l.kind !== 'vignette');
}

const withOpacity = (ls: Layer[], k: number) => ls.map((l) => ({ ...l, opacity: l.opacity * k }));

/**
 * Compose two shots during a cut. `a` is the earlier frame, `b` the later one;
 * s runs 0 → 1 from a to b (scrolling back simply runs s backwards).
 */
export function mixShots(kind: CutKind, a: ShotOut | null, b: ShotOut, s: number, vw: number, vh: number): Layer[] {
  if (!a) a = { layers: [], shape: null, faces: [], avoid: [], area: { x: 0, y: 0, w: vw, h: vh } };
  switch (kind) {
    case 'fade': {
      const aOp = coversViewport(b, vw, vh) ? 1 : 1 - s;
      return [...withOpacity(a.layers, aOp), ...withOpacity(b.layers, s)];
    }
    case 'black':
      return s < 0.5 ? withOpacity(a.layers, 1 - s * 2) : withOpacity(b.layers, s * 2 - 1);
    case 'radial': {
      const k = s < 0.5 ? s / 0.5 : (1 - s) / 0.5;
      const amt = k * k * (3 - 2 * k);
      const src = s < 0.5 ? a : b;
      return src.layers.map((l) => {
        if (l.kind !== 'image') return l;
        const c: Vec2 = l.clip?.kind === 'circle' ? [l.clip.cx, l.clip.cy] : [vw / 2, vh / 2];
        return { ...l, radial: amt, radialC: c };
      });
    }
    case 'open': {
      if (!a.shape) return mixShots('fade', a, b, s, vw, vh);
      const clip = openClip(a.shape, vw, vh, s);
      const byAsset = new Map(a.layers.filter((l) => l.asset).map((l) => [l.asset!, l]));
      const bl = b.layers.map((l) => {
        const from = l.asset ? byAsset.get(l.asset) : undefined;
        let uv = l.uv;
        let rect = l.rect;
        if (from?.uv && l.uv) {
          uv = { x: lerp(from.uv.x, l.uv.x, s), y: lerp(from.uv.y, l.uv.y, s), w: lerp(from.uv.w, l.uv.w, s), h: lerp(from.uv.h, l.uv.h, s) };
          const r = from.rect;
          rect = { x: lerp(r.x, l.rect.x, s), y: lerp(r.y, l.rect.y, s), w: lerp(r.w, l.rect.w, s), h: lerp(r.h, l.rect.h, s) };
        }
        return { ...l, uv, rect, clip: l.clip ?? clip, lens: clip?.kind === 'circle' ? 1 - s : l.lens };
      });
      return [...a.layers, ...bl];
    }
    default:
      return s < 0.5 ? a.layers : b.layers;
  }
}
