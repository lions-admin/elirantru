import type { TextBlock } from './text';
import type { Layer, Rect } from './types';
import { consentLift } from '../scenes/m-safe';

/**
 * Local scrims: soft charcoal (or paper) under text, so a line keeps its contrast on any part of a photograph
 * without darkening the picture as a whole. Two forms:
 *  - a side scrim: a gradient from one edge of the screen (opaque at the edge, clear at `extent`);
 *  - a box scrim: a patch under a text block, at full strength under the glyphs and fading out over `pad`
 *    around them (the WebGL renderer smoothsteps the feather, the DOM renderer ramps it linearly).
 */
export const SCRIM_CHAR = '#121110';
export const SCRIM_PAPER = '#eee8dc';

export interface SideScrim {
  side: 't' | 'b' | 'l' | 'r';
  /** Fraction of the screen covered (opaque at the edge, clear at `extent`). */
  extent: number;
  op: number;
  color?: string;
}

export interface BoxScrim {
  /** Strength under the glyphs. */
  op: number;
  /** Feather around the block, in em of its font size (default 0.6). */
  pad?: number;
  /** Which part of the block it sits under (default: all of it). */
  part?: 'all' | 'sub' | 'line';
  color?: string;
}

/**
 * A gradient from one side of the screen (opaque at the edge, clear at `extent`). Phones, while the consent strip
 * waits (scenes/m-safe.ts consentLift): a bottom scrim rises with the text it carries, its gradient starting at
 * the strip's top and solid below it.
 */
export function scrimLayer(key: string, vw: number, vh: number, side: 't' | 'b' | 'l' | 'r', extent: number, op: number, color = SCRIM_CHAR): Layer {
  const e = extent;
  const lift = side === 'b' ? consentLift() : 0;
  const rect =
    side === 't' ? { x: 0, y: 0, w: vw, h: vh * e }
    : side === 'b' ? { x: 0, y: vh * (1 - e) - lift, w: vw, h: vh * e + lift }
    : side === 'l' ? { x: 0, y: 0, w: vw * e, h: vh }
    : { x: vw * (1 - e), y: 0, w: vw * e, h: vh };
  const feather: [number, number, number, number] =
    side === 't' ? [0, 0, 0, 1] : side === 'b' ? [0, 0, (vh * e) / (vh * e + lift), 0] : side === 'l' ? [0, 1, 0, 0] : [1, 0, 0, 0];
  return { key, kind: 'solid', color, rect, opacity: op, feather };
}

/** A soft patch: solid over `box`, fading out over `pad` px on every side. */
export function boxScrimLayer(key: string, box: Rect, pad: number, op: number, color = SCRIM_CHAR): Layer {
  const rect = { x: box.x - pad, y: box.y - pad, w: box.w + 2 * pad, h: box.h + 2 * pad };
  const fx = Math.min(0.5, pad / Math.max(rect.w, 1));
  const fy = Math.min(0.5, pad / Math.max(rect.h, 1));
  return { key, kind: 'solid', color, rect, opacity: op, feather: [fx, fx, fy, fy] };
}

/**
 * The glyph box of a text block in stage px, from its layout (word and sub-line boxes; the entry / exit
 * transforms of the words are ignored, so the box is where the text rests). Null while it is not laid out.
 */
export function blockBox(b: TextBlock, part: 'all' | 'sub' | 'line' = 'all'): { box: Rect; fs: number } | null {
  const el = b.el;
  const parts: HTMLElement[] = part === 'sub' ? (b.sub ? [b.sub] : []) : part === 'line' ? b.words : [...b.words, ...(b.sub ? [b.sub] : [])];
  if (!parts.length) return null;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of parts) {
    if (!p.offsetWidth) continue;
    x0 = Math.min(x0, p.offsetLeft);
    y0 = Math.min(y0, p.offsetTop);
    x1 = Math.max(x1, p.offsetLeft + p.offsetWidth);
    y1 = Math.max(y1, p.offsetTop + p.offsetHeight);
  }
  if (!isFinite(x0)) return null;
  const fs = parseFloat(getComputedStyle(parts[0]).fontSize) || 16;
  return { box: { x: el.offsetLeft + x0, y: el.offsetTop + y0, w: x1 - x0, h: y1 - y0 }, fs };
}
