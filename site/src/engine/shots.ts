import { art } from '../data/art';
import { scrimLayer } from './scrim';
import { info } from './assets';
import { clamp, containRect, easeInOut, easeOut, lerp, place, refLen } from './geom';
import type { Clip, Grade, Layer, Rect, ShotDef, ShotOut, Vec2 } from './types';

export interface ShotCtx {
  vw: number;
  vh: number;
  /** progress through the frame, 0..1 */
  t: number;
  /** letterbox open state, 0..1 */
  lb: number;
  reduced: boolean;
  /** frame id, used for layer keys */
  key: string;
}

export const CREAM = '#eee8dc';

export function gradeFor(id: string): Grade {
  const a = art(id);
  return {
    black: a.black ?? 0,
    white: a.white ?? 255,
    blue: a.blue ?? 0,
    sat: a.sat ?? 1,
    global: a.global ?? true,
  };
}

const DEFAULT_PUSH: Record<string, [number, number]> = {
  full: [1, 1.08],
  gen: [1, 1.06],
  porthole: [1, 1.03],
  tri: [1, 1.04],
  ext: [1, 1.015],
  split: [1, 1],
  black: [1, 1],
};

export function bandRect(s: ShotDef, c: { vw: number; vh: number; lb: number }): Rect {
  if (!s.letterbox) return { x: 0, y: 0, w: c.vw, h: c.vh };
  const target = Math.min(c.vh, c.vw / s.letterbox);
  const h = lerp(c.vh, target, clamp(c.lb, 0, 1));
  return { x: 0, y: (c.vh - h) / 2, w: c.vw, h };
}

export function triPoints(s: ShotDef, vw: number, vh: number, t: number): [Vec2, Vec2, Vec2] {
  const portrait = vw < vh;
  const base: [Vec2, Vec2, Vec2] =
    s.tri?.pts ??
    (portrait
      ? [[0.5, 0.02], [-0.3, 1], [1.3, 1]]
      : [[0.5, 0.04], [0.08, 1], [0.92, 1]]);
  const g = s.tri?.grow ? lerp(s.tri.grow[0], s.tri.grow[1], easeOut(t)) : 1;
  return base.map(([x, y]) => [(0.5 + (x - 0.5) * g) * vw, (1 + (y - 1) * g) * vh]) as [Vec2, Vec2, Vec2];
}

export function composeShot(s: ShotDef, c: ShotCtx): ShotOut {
  const vp: Rect = { x: 0, y: 0, w: c.vw, h: c.vh };
  const layers: Layer[] = [];
  const faces: Rect[] = [];
  const avoid: Rect[] = [];
  let shape: Clip | null = null;
  let area: Rect = vp;
  const pushR = s.push ?? DEFAULT_PUSH[s.layout] ?? [1, 1];
  const push = c.reduced ? pushR[0] : lerp(pushR[0], pushR[1], c.t);
  const img = s.img;
  const addFaces = (id: string, mapBox: (b: [number, number, number, number]) => Rect) => {
    for (const f of art(id).faces ?? []) faces.push(mapBox(f));
    for (const f of art(id).avoid ?? []) avoid.push(mapBox(f));
  };

  switch (s.layout) {
    case 'full':
    case 'gen': {
      const band = bandRect(s, c);
      area = band;
      if (img) {
        const pl = place(img, band, { focal: s.focal, push, zoom: s.zoom, subject: s.subject });
        layers.push({ key: `${c.key}:main`, kind: 'image', asset: img, rect: band, uv: pl.uv, opacity: 1, grade: gradeFor(img) });
        addFaces(img, pl.mapBox);
      }
      shape = { kind: 'rect', rect: band };
      break;
    }
    case 'porthole': {
      const lens = s.lens ?? { r: 0.24 };
      const [r0, r1] = Array.isArray(lens.r) ? lens.r : [lens.r, lens.r];
      const frac = c.reduced ? r1 : lerp(r0, r1, easeInOut(c.t));
      const at = lens.at ?? [0.5, 0.5];
      const cx = at[0] * c.vw;
      const cy = at[1] * c.vh;
      const r = frac * refLen(c.vw, c.vh);
      const clip: Clip = { kind: 'circle', cx, cy, r };
      if (img && r > 0.25) {
        const pl = place(img, vp, { focal: s.focal, anchor: at, exact: true, zoom: lens.zoom, push });
        layers.push({ key: `${c.key}:main`, kind: 'image', asset: img, rect: vp, uv: pl.uv, clip, opacity: 1, grade: gradeFor(img), lens: 1 });
      }
      shape = clip;
      break;
    }
    case 'tri': {
      const pts = triPoints(s, c.vw, c.vh, c.reduced ? 1 : c.t);
      const clip: Clip = { kind: 'tri', pts };
      if (img) {
        const pl = place(img, vp, { focal: s.focal, push });
        layers.push({ key: `${c.key}:main`, kind: 'image', asset: img, rect: vp, uv: pl.uv, clip, opacity: 1, grade: gradeFor(img) });
        addFaces(img, pl.mapBox);
      }
      shape = clip;
      break;
    }
    case 'split': {
      layers.push({ key: `${c.key}:bg`, kind: 'solid', color: CREAM, rect: vp, opacity: 1 });
      const portrait = c.vw < c.vh;
      const box: Rect = portrait
        ? { x: 0.1 * c.vw, y: 0.06 * c.vh, w: 0.8 * c.vw, h: 0.6 * c.vh }
        : { x: 0.07 * c.vw, y: 0.08 * c.vh, w: 0.36 * c.vw, h: 0.84 * c.vh };
      if (img) {
        const rect = containRect(img, box, portrait ? [0.5, 0] : [0, 0.5]);
        const pl = place(img, rect, { fit: 'contain' });
        layers.push({ key: `${c.key}:main`, kind: 'image', asset: img, rect, uv: pl.uv, opacity: 1, grade: gradeFor(img) });
        addFaces(img, pl.mapBox);
        shape = { kind: 'rect', rect };
        area = portrait
          ? { x: 0.08 * c.vw, y: rect.y + rect.h, w: 0.84 * c.vw, h: c.vh - rect.y - rect.h }
          : { x: rect.x + rect.w, y: 0, w: c.vw - rect.x - rect.w, h: c.vh };
      }
      break;
    }
    case 'ext': {
      if (s.plate) {
        const pl = place(s.plate, vp, { push });
        layers.push({ key: `${c.key}:plate`, kind: 'image', asset: s.plate, rect: vp, uv: pl.uv, opacity: 1, grade: gradeFor(s.plate) });
      }
      if (img) {
        const a = info(img);
        const aspect = a.crop[2] / a.crop[3];
        const h = c.vh;
        const w = Math.min(h * aspect, c.vw * 0.5);
        const rect: Rect = { x: 0, y: (c.vh - w / aspect) / 2, w, h: w / aspect };
        const pl = place(img, rect, { fit: 'contain' });
        layers.push({
          key: `${c.key}:main`, kind: 'image', asset: img, rect, uv: pl.uv, opacity: 1, grade: gradeFor(img),
          feather: [0, 0.13, 0, 0], featherBottomR: 0.3,
        });
        addFaces(img, pl.mapBox);
        area = { x: rect.w, y: 0, w: c.vw - rect.w, h: c.vh };
      }
      shape = { kind: 'rect', rect: vp };
      break;
    }
    case 'black':
    default:
      shape = null;
  }

  if (s.overlay) {
    const o = s.overlay;
    const from = o.from ?? [0, 0];
    const to = o.to ?? [0, 0];
    const k = c.reduced ? 0.5 : c.t;
    const rect: Rect = {
      x: -0.15 * c.vw + lerp(from[0], to[0], k) * c.vw,
      y: -0.15 * c.vh + lerp(from[1], to[1], k) * c.vh,
      w: c.vw * 1.3,
      h: c.vh * 1.3,
    };
    const pl = place(o.img, rect);
    layers.push({
      key: `${c.key}:ovl`, kind: 'image', asset: o.img, rect, uv: pl.uv, opacity: o.opacity ?? 1,
      blend: 'screen', grade: gradeFor(o.img), feather: art(o.img).feather,
    });
  }
  if (s.vignette) layers.push({ key: `${c.key}:vig`, kind: 'vignette', rect: vp, opacity: s.vignette });
  if (s.scrim) {
    const sc = s.scrim;
    layers.push(scrimLayer(`${c.key}:scrim`, c.vw, c.vh, sc.side, sc.extent, sc.op, sc.color));
  }
  return { layers, shape, faces, avoid, area };
}

/** Scale a clip about its own centre until it covers the viewport (s = 0..1). */
export function openClip(shape: Clip, vw: number, vh: number, s: number): Clip | null {
  if (s >= 1) return null;
  switch (shape.kind) {
    case 'circle': {
      const far = Math.max(
        Math.hypot(shape.cx, shape.cy),
        Math.hypot(vw - shape.cx, shape.cy),
        Math.hypot(shape.cx, vh - shape.cy),
        Math.hypot(vw - shape.cx, vh - shape.cy),
      );
      return { ...shape, r: lerp(shape.r, far + 2, s) };
    }
    case 'rect': {
      const r = shape.rect;
      return { kind: 'rect', rect: { x: lerp(r.x, 0, s), y: lerp(r.y, 0, s), w: lerp(r.w, vw, s), h: lerp(r.h, vh, s) } };
    }
    case 'tri': {
      // grow about the base centre until the triangle contains the viewport
      const g = lerp(1, 3.2, s);
      const bx = (shape.pts[1][0] + shape.pts[2][0]) / 2;
      const by = (shape.pts[1][1] + shape.pts[2][1]) / 2;
      return { kind: 'tri', pts: shape.pts.map(([x, y]) => [bx + (x - bx) * g, by + (y - by) * g]) as [Vec2, Vec2, Vec2] };
    }
  }
}
