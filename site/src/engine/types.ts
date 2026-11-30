/**
 * Scene data schema. A scene is data (frames × breakpoints) plus an optional
 * small module for behaviour the generic runner does not cover.
 *
 * Units: every length on the scroll axis is in "vh" of the stage (1 = 1% of
 * the stage height). Positions on screen are fractions of the viewport (0..1)
 * unless noted. Points/boxes on images are fractions of the ORIGINAL image
 * (manifest w×h), so they survive re-encoding at any width.
 */

export type Bp = 'd' | 'm';
export type Vec2 = [number, number];
/** x0, y0, x1, y1 */
export type Box = [number, number, number, number];
export interface Rect { x: number; y: number; w: number; h: number }

export type LayoutKind = 'full' | 'porthole' | 'tri' | 'split' | 'ext' | 'black' | 'gen';

/**
 * How a frame is entered (scrolling back plays the same cut in reverse).
 * - hard   0ms cut
 * - fade   crossfade (cutMs, default 600)
 * - black  through black (cutMs, default 700)
 * - radial radial-zoom cut, texture swap at the peak (cutMs 280–380, default 340)
 * - open   the previous frame's shape (lens circle / triangle / split frame) opens to full screen
 *          (cutMs 900–1400, default 1200, expo.inOut)
 */
export type CutKind = 'none' | 'hard' | 'fade' | 'black' | 'radial' | 'open';

/** Text anchors. RTL: 'r' is the start side. */
export type Anchor = 'r' | 'l' | 'c' | 't' | 'b' | 'tr' | 'tl' | 'br' | 'bl';

export interface TextDef {
  /** Visible Hebrew text. Split by words only; punctuation stays with its word. */
  text: string;
  /** Second, smaller line (UI serif). */
  sub?: string;
  /**
   * word    "one word" pattern: the old word leaves, then the new one enters (no crossfade)
   * line    a sentence/line, enters word by word right-to-left
   * display Bellefair (name, chapter numerals)
   * swap    "sentence that changes by one word": `text` is "prefix|last"; only `last` changes
   *         between consecutive frames that share the same prefix
   * scale   "scale" pattern: starts at ~40vw behind-the-photo (difference) and recedes
   */
  kind?: 'word' | 'line' | 'display' | 'swap' | 'scale';
  /** Placement candidates in order of preference; faces from the art data are avoided. */
  at?: Anchor[];
  /** mix-blend-mode: difference. Montage only (art direction rule). */
  blend?: boolean;
  /** Text colour: paper (light, default) or char (dark ink on light plates). */
  ink?: 'paper' | 'char';
  /** Size multiplier on the kind's base size. */
  size?: number;
  /** Accessible role for the text block. */
  role?: 'heading' | 'item';
  /** A soft patch under the placed block (engine/scrim.ts): opacity, feather in em, part, colour. */
  scrim?: import('./scrim').BoxScrim;
}

export interface LensDef {
  /** Radius as a fraction of sqrt((w²+h²)/2) — the same unit as CSS clip-path circle(%).
   *  [from, to] is scrubbed across the frame. */
  r: number | [number, number];
  /** Lens centre in viewport fractions. Default [.5, .5]. */
  at?: Vec2;
  /** Extra zoom of the content inside the lens (≥1). */
  zoom?: number;
}

export interface TriDef {
  /** Triangle in viewport fractions (apex, base-left, base-right). Defaults follow the tripod. */
  pts?: [Vec2, Vec2, Vec2];
  /** Scale of the triangle about its base centre, scrubbed across the frame. */
  grow?: [number, number];
}

export interface OverlayDef {
  /** Asset id (e.g. 'G02-3x2'). Grade fixes (black point, feathering) come from the art data. */
  img: string;
  blend: 'screen';
  opacity?: number;
  /** Translation of the overlay across the frame, in viewport fractions. */
  from?: Vec2;
  to?: Vec2;
}

export interface ShotDef {
  layout: LayoutKind;
  /** Main asset id (photo or generated). */
  img?: string;
  /** 'ext' layout: background plate filling the screen behind the uncropped photo. */
  plate?: string;
  /** Override the art focal point for this shot (fractions of the original image). */
  focal?: Vec2;
  /** Extra zoom into the focal point (≥1) — a tighter crop of the same photo. */
  zoom?: number;
  /** Override the art subject box for this shot (fractions of the original image). */
  subject?: Box;
  /** Camera push-in across the frame, scale [from, to], always toward the focal point. */
  push?: [number, number];
  lens?: LensDef;
  tri?: TriDef;
  /** Letterbox target aspect (e.g. 2.39). Bars open/close over 900ms between frames. */
  letterbox?: number;
  text?: TextDef;
  overlay?: OverlayDef;
  /** 0..1 vignette amount (dark chapters only). */
  vignette?: number;
  /** Colour of the persistent chrome (logotype, CTA) over this shot. */
  ink?: 'light' | 'dark';
  /** A side scrim under this shot's text (engine/scrim.ts). Consecutive shots with the same spec read as one. */
  scrim?: import('./scrim').SideScrim;
}

export interface FrameDef {
  id: string;
  /** Scroll length in vh. */
  len: number;
  /** How this frame is entered. Default 'hard'. */
  cut?: CutKind;
  cutMs?: number;
  /** Single-frame colour flash on the cut (the pomegranate moment). */
  flash?: string;
  d: ShotDef;
  /** Mobile spec; defaults to d. */
  m?: ShotDef;
  /** Free-form hints forwarded on every event of this frame (for sound). */
  cue?: Record<string, unknown>;
}

export interface SceneDef {
  id: string;
  title: string;
  frames: FrameDef[];
  /** Optional behaviour module (see engine/module.ts). */
  module?: () => import('./module').SceneModule;
  /** Free-form hints forwarded on scene events (for sound). */
  cue?: Record<string, unknown>;
}

/* ---------- render model ---------- */

export type Clip =
  | { kind: 'circle'; cx: number; cy: number; r: number }
  | { kind: 'tri'; pts: [Vec2, Vec2, Vec2] }
  | { kind: 'rect'; rect: Rect };

export interface Grade {
  /** Input black / white point, 0..255. */
  black: number;
  white: number;
  /** Midtone blue lift, /255. */
  blue: number;
  /** Saturation multiplier (per asset, before the global grade). */
  sat: number;
  /** Apply the shared look (lifted blacks, split tone, saturation cut with fire kept). */
  global: boolean;
}

export interface Layer {
  key: string;
  kind: 'image' | 'solid' | 'vignette';
  asset?: string;
  color?: string;
  /** Destination rect in stage CSS px. */
  rect: Rect;
  /** Source window in normalised texture coordinates of the file (y down). */
  uv?: Rect;
  clip?: Clip | null;
  opacity: number;
  blend?: 'normal' | 'screen';
  /** Edge feather (fractions of rect): left, right, top, bottom. */
  feather?: [number, number, number, number];
  /** Right-edge feather towards the bottom of the rect (seam widening). */
  featherBottomR?: number;
  grade?: Grade;
  /** Radial zoom blur 0..1, centred at radialC (stage px). */
  radial?: number;
  radialC?: Vec2;
  /** Lens distortion + chromatic aberration inside a circle clip, 0..1. */
  lens?: number;
}

export interface ShotOut {
  layers: Layer[];
  /** Outline used when the next frame "opens" from this one. */
  shape: Clip | null;
  /** Face boxes in stage px (for text placement). */
  faces: Rect[];
  /** Other areas text must stay clear of (art `avoid`), stage px. */
  avoid: Rect[];
  /** Area where text may be placed (band for letterbox). */
  area: Rect;
}
