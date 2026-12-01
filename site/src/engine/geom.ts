import { art } from '../data/art';
import { info } from './assets';
import type { Box, Rect, Vec2 } from './types';

export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export interface Placement {
  /** Source window in file uv (0..1, y down). */
  uv: Rect;
  /** Maps a point given in original-image fractions to stage px. */
  map: (p: Vec2) => Vec2;
  /** Maps a box given in original-image fractions to a stage px rect. */
  mapBox: (b: Box) => Rect;
}

export interface PlaceOpts {
  focal?: Vec2;
  /** Where (fraction of rect) the focal point should land. Default: centre. */
  anchor?: Vec2;
  /** Land the focal point exactly on the anchor (zooming in if needed) instead of clamping. */
  exact?: boolean;
  /** Extra base zoom (≥1). */
  zoom?: number;
  /** Push-in scale (≥1) applied about the focal point (keeps it fixed on screen). */
  push?: number;
  /** 'contain' shows the whole (cropped) image; rect should already have its aspect. */
  fit?: 'cover' | 'contain';
  /** Override the art subject box. */
  subject?: Box;
}

/**
 * Cover-fit an image into a rect around its focal point, keeping the subject box
 * in frame when it fits, then push in toward the focal point.
 */
export function place(id: string, rect: Rect, o: PlaceOpts = {}): Placement {
  const a = info(id);
  const ar = art(id);
  const [cx, cy, cw, ch] = a.crop;
  // focal & subject in crop space (0..1)
  const fo = o.focal ?? ar.focal ?? [0.5, 0.5];
  const f: Vec2 = [(fo[0] * a.w - cx) / cw, (fo[1] * a.h - cy) / ch];
  const anchor = o.anchor ?? [0.5, 0.5];
  const cropAspect = cw / ch;
  const rectAspect = rect.w / Math.max(rect.h, 1);
  let ww = 1;
  let wh = 1;
  if (o.fit !== 'contain') {
    if (rectAspect > cropAspect) wh = cropAspect / rectAspect;
    else ww = rectAspect / cropAspect;
  }
  const z = Math.max(1, o.zoom ?? 1);
  ww /= z;
  wh /= z;
  if (o.exact) {
    const k = Math.min(
      1,
      f[0] / Math.max(anchor[0] * ww, 1e-6),
      (1 - f[0]) / Math.max((1 - anchor[0]) * ww, 1e-6),
      f[1] / Math.max(anchor[1] * wh, 1e-6),
      (1 - f[1]) / Math.max((1 - anchor[1]) * wh, 1e-6),
    );
    ww *= Math.max(k, 0.05);
    wh *= Math.max(k, 0.05);
  }
  let x0 = clamp(f[0] - anchor[0] * ww, 0, 1 - ww);
  let y0 = clamp(f[1] - anchor[1] * wh, 0, 1 - wh);
  const subj = o.subject ?? ar.subject;
  if (!o.exact && subj) {
    const s = subj;
    const s0: Vec2 = [(s[0] * a.w - cx) / cw, (s[1] * a.h - cy) / ch];
    const s1: Vec2 = [(s[2] * a.w - cx) / cw, (s[3] * a.h - cy) / ch];
    if (s1[0] - s0[0] <= ww) {
      if (s0[0] < x0) x0 = s0[0];
      if (s1[0] > x0 + ww) x0 = s1[0] - ww;
    }
    if (s1[1] - s0[1] <= wh) {
      if (s0[1] < y0) y0 = s0[1];
      if (s1[1] > y0 + wh) y0 = s1[1] - wh;
    }
    x0 = clamp(x0, 0, 1 - ww);
    y0 = clamp(y0, 0, 1 - wh);
  }
  const p = Math.max(1, o.push ?? 1);
  if (p > 1) {
    const fx = clamp(f[0], x0, x0 + ww);
    const fy = clamp(f[1], y0, y0 + wh);
    x0 = fx - (fx - x0) / p;
    y0 = fy - (fy - y0) / p;
    ww /= p;
    wh /= p;
  }
  const uv: Rect = {
    x: (cx + x0 * cw) / a.w,
    y: (cy + y0 * ch) / a.h,
    w: (ww * cw) / a.w,
    h: (wh * ch) / a.h,
  };
  const map = (pt: Vec2): Vec2 => [
    rect.x + ((pt[0] - uv.x) / uv.w) * rect.w,
    rect.y + ((pt[1] - uv.y) / uv.h) * rect.h,
  ];
  const mapBox = (b: Box): Rect => {
    const p0 = map([b[0], b[1]]);
    const p1 = map([b[2], b[3]]);
    return { x: p0[0], y: p0[1], w: p1[0] - p0[0], h: p1[1] - p0[1] };
  };
  return { uv, map, mapBox };
}

/** Rect of an image shown whole (contain) inside a box. */
export function containRect(id: string, box: Rect, align: Vec2 = [0.5, 0.5]): Rect {
  const a = info(id);
  const aspect = a.crop[2] / a.crop[3];
  let w = box.w;
  let h = w / aspect;
  if (h > box.h) {
    h = box.h;
    w = h * aspect;
  }
  return { x: box.x + (box.w - w) * align[0], y: box.y + (box.h - h) * align[1], w, h };
}

export function intersects(a: Rect, b: Rect) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function overlapArea(a: Rect, b: Rect) {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return w > 0 && h > 0 ? w * h : 0;
}

/** Same unit as CSS clip-path circle(%): sqrt((w² + h²) / 2). */
export const refLen = (w: number, h: number) => Math.sqrt((w * w + h * h) / 2);
