import { loader } from './assets';
import type { Layer, Rect } from './types';

/** Small luminance grid per loaded image, used to put text where it reads. */
const grids = new Map<string, { w: number; h: number; d: Float32Array }>();

function grid(id: string) {
  let g = grids.get(id);
  if (g) return g;
  const img = loader.get(id);
  if (!img || !img.naturalWidth) return null;
  const w = 64;
  const h = Math.max(1, Math.round((w * img.naturalHeight) / img.naturalWidth));
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(img, 0, 0, w, h);
  const px = ctx.getImageData(0, 0, w, h).data;
  const d = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) d[i] = (0.2126 * px[i * 4] + 0.7152 * px[i * 4 + 1] + 0.0722 * px[i * 4 + 2]) / 255;
  g = { w, h, d };
  grids.set(id, g);
  return g;
}

/** Mean luminance of the image under a stage rect (null when unknown). */
export function lumaUnder(layer: Layer | undefined, r: Rect): number | null {
  const s = lumaStats(layer, r);
  return s ? s.mean : null;
}

/** Mean and standard deviation of luminance under a stage rect. */
export function lumaStats(layer: Layer | undefined, r: Rect): { mean: number; std: number } | null {
  if (!layer?.asset || !layer.uv) return null;
  const g = grid(layer.asset);
  if (!g) return null;
  const { rect, uv } = layer;
  const u0 = uv.x + ((r.x - rect.x) / rect.w) * uv.w;
  const v0 = uv.y + ((r.y - rect.y) / rect.h) * uv.h;
  const u1 = uv.x + ((r.x + r.w - rect.x) / rect.w) * uv.w;
  const v1 = uv.y + ((r.y + r.h - rect.y) / rect.h) * uv.h;
  const x0 = Math.max(0, Math.floor(u0 * g.w)), x1 = Math.min(g.w - 1, Math.ceil(u1 * g.w));
  const y0 = Math.max(0, Math.floor(v0 * g.h)), y1 = Math.min(g.h - 1, Math.ceil(v1 * g.h));
  let s = 0, s2 = 0, n = 0;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const v = g.d[y * g.w + x]; s += v; s2 += v * v; n++; }
  if (!n) return null;
  const mean = s / n;
  return { mean, std: Math.sqrt(Math.max(0, s2 / n - mean * mean)) };
}

/** Luminance samples (grid cells, 0..1 sRGB luma) of the image under a stage rect, with their stage positions. */
export function lumaCells(layer: Layer | undefined, r: Rect): { v: number; x: number; y: number }[] | null {
  if (!layer?.asset || !layer.uv) return null;
  const g = grid(layer.asset);
  if (!g) return null;
  const { rect, uv } = layer;
  const out: { v: number; x: number; y: number }[] = [];
  const toU = (x: number) => uv.x + ((x - rect.x) / rect.w) * uv.w;
  const toV = (y: number) => uv.y + ((y - rect.y) / rect.h) * uv.h;
  const x0 = Math.max(0, Math.floor(toU(r.x) * g.w)), x1 = Math.min(g.w - 1, Math.ceil(toU(r.x + r.w) * g.w));
  const y0 = Math.max(0, Math.floor(toV(r.y) * g.h)), y1 = Math.min(g.h - 1, Math.ceil(toV(r.y + r.h) * g.h));
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      // back to stage px (cell centre)
      const sx = rect.x + (((x + 0.5) / g.w - uv.x) / uv.w) * rect.w;
      const sy = rect.y + (((y + 0.5) / g.h - uv.y) / uv.h) * rect.h;
      out.push({ v: g.d[y * g.w + x], x: sx, y: sy });
    }
  return out;
}

/** Opacity of a feathered solid layer (a scrim) at a stage point, as the WebGL renderer draws it. */
export function solidAlphaAt(l: Layer, x: number, y: number): number {
  const r = l.rect;
  const lx = (x - r.x) / r.w;
  const ly = (y - r.y) / r.h;
  if (lx < 0 || lx > 1 || ly < 0 || ly > 1) return 0;
  const ss = (e: number, v: number) => {
    if (e <= 0) return 1;
    const t = Math.min(1, Math.max(0, v / e));
    return t * t * (3 - 2 * t);
  };
  const f = l.feather ?? [0, 0, 0, 0];
  return l.opacity * ss(f[0], lx) * ss(f[1], 1 - lx) * ss(f[2], ly) * ss(f[3], 1 - ly);
}
