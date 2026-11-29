import type { Box, Vec2 } from '../engine/types';

/**
 * Per-asset art data. Kept separate from the generated manifest (assets.json),
 * which belongs to the image pipeline.
 *
 * All points and boxes are fractions (0..1) of the ORIGINAL image (manifest w×h),
 * so they stay valid when a file is re-encoded or swapped for one with the same
 * name and aspect. `crop` is in original pixels.
 *
 *   focal    where the camera looks: crops centre on it, push-ins move toward it,
 *            lenses centre on it
 *   subject  must stay inside every crop when it fits
 *   faces    text is never placed over these
 *   avoid    other areas text must stay clear of (e.g. the chef and the tripod legs)
 *   crop     [x, y, w, h] applied before everything else (fixes framing of a file)
 *   black/white  input levels 0..255;  blue  midtone blue lift /255;  sat  multiplier
 *   feather  overlay edge feather [left, right, top, bottom] as fractions
 *   global   false = skip the shared look (default true)
 */
export interface Art {
  focal?: Vec2;
  subject?: Box;
  faces?: Box[];
  avoid?: Box[];
  crop?: [number, number, number, number];
  black?: number;
  white?: number;
  blue?: number;
  sat?: number;
  feather?: [number, number, number, number];
  global?: boolean;
}

export const ART: Record<string, Art> = {
  /* ---- generated (GEN-QA-1 fixes) ---- */
  // Ember is at (749, 556) of 1536×1024, not at the frame centre: 16:9 crop from y0=118
  // and the lens is centred on the ember itself. Black point 20/255.
  'G01-3x2': { crop: [0, 118, 1536, 864], focal: [749 / 1536, 556 / 1024], black: 20 },
  // Temporary fallback (v1) until the regenerated file with the same name lands:
  // 9:16 crop from x0=92, ember centre at y≈794 of 1024×1536.
  // white 215: its ember is smaller and dimmer than the 3x2 one; the mobile lens also zooms 2× (scenes.ts)
  'G01-2x3': { crop: [92, 0, 864, 1536], focal: [524 / 1024, 794 / 1536], black: 20, white: 215 },
  // Smoke for screen blend: subtract the lifted background, feather the cut-off dense edge.
  'G02-3x2': { black: 23, sat: 0.8, feather: [0.14, 0.16, 0.08, 0.08] },
  'G02-2x3': { black: 31, sat: 0.8, feather: [0.08, 0.08, 0.16, 0.16] },
  // Background plate for 527930: too yellow and saturated against the photo.
  'X01': { blue: 22, sat: 0.6, black: 4, focal: [0.55, 0.45] },

  /* ---- 00–01 ---- */
  '527836': { focal: [0.5, 0.56], subject: [0.27, 0.04, 0.78, 0.92], faces: [[0.3, 0.14, 0.38, 0.28]] },
  '527879': { focal: [0.45, 0.52], subject: [0.15, 0.3, 0.82, 0.9] },

  /* ---- 02 desktop ---- */
  // Letterboxed 2.39 at 16:9–16:10 shows ~60% of a 3:2 photo's height: subjects are ≤ 0.58 tall.
  '527834': {
    focal: [0.42, 0.46],
    subject: [0.05, 0.17, 0.62, 0.75],
    // the chef and the tripod legs: the word sits clear of them (inside the tripod, over the roast)
    avoid: [
      [0, 0.05, 0.31, 0.97], [0.15, 0.38, 0.42, 0.6],
      [0.41, 0, 0.5, 0.25], [0.33, 0.25, 0.43, 0.5], [0.26, 0.5, 0.36, 0.75], [0.19, 0.75, 0.29, 0.97],
      [0.58, 0, 0.69, 0.25], [0.66, 0.25, 0.77, 0.5], [0.74, 0.5, 0.85, 0.75], [0.82, 0.75, 0.95, 0.98],
    ],
    faces: [[0.19, 0.09, 0.29, 0.26], [0.46, 0.4, 0.5, 0.48], [0.57, 0.33, 0.62, 0.42]],
  },
  '527841': { focal: [0.5, 0.45], subject: [0.1, 0.2, 0.9, 0.78] },
  '528388': { focal: [0.3, 0.58], subject: [0.08, 0.33, 0.55, 0.91], faces: [[0.18, 0.34, 0.25, 0.47]] },
  '527960': { focal: [0.47, 0.66], subject: [0.3, 0.38, 0.7, 0.93], faces: [[0.43, 0.07, 0.6, 0.34]] },
  '528047': { focal: [0.45, 0.38], subject: [0.15, 0.06, 0.85, 0.64] },
  '527999': { focal: [0.38, 0.42], subject: [0.15, 0.08, 0.7, 0.66] },
  '528327': { focal: [0.5, 0.5], subject: [0.25, 0.21, 0.75, 0.79] },
  '528023': {
    focal: [0.45, 0.45],
    subject: [0.08, 0.16, 0.95, 0.74],
    faces: [
      [0.1, 0.39, 0.2, 0.54], [0.23, 0.24, 0.32, 0.39], [0.39, 0.15, 0.48, 0.32],
      [0.54, 0.21, 0.64, 0.39], [0.66, 0.41, 0.76, 0.59], [0.82, 0.51, 0.93, 0.69],
    ],
  },
  '528572': { focal: [0.55, 0.38], subject: [0.18, 0.1, 0.9, 0.68], faces: [[0.53, 0.12, 0.64, 0.31], [0.32, 0.11, 0.43, 0.3]] },
  '528569': { focal: [0.65, 0.45], subject: [0.15, 0.15, 0.82, 0.95], faces: [[0.26, 0.16, 0.35, 0.34], [0.6, 0.16, 0.71, 0.38]] },

  /* ---- 02 mobile ---- */
  '0934': { focal: [0.38, 0.55], subject: [0.1, 0.32, 0.66, 0.9], faces: [[0.34, 0.33, 0.51, 0.51]] },
  '527760': { focal: [0.5, 0.45], subject: [0.2, 0.15, 0.85, 0.75], faces: [[0.39, 0.19, 0.64, 0.49]] },
  '528358': { focal: [0.5, 0.45], subject: [0.38, 0.13, 0.7, 0.93] },
  '528383': { focal: [0.5, 0.45], subject: [0.15, 0.0, 0.9, 0.9], faces: [[0.29, 0.0, 0.64, 0.27]] },
  '528042': { focal: [0.52, 0.5], subject: [0.2, 0.1, 0.9, 0.85], faces: [[0.43, 0.11, 0.72, 0.37]] },
  '528002': { focal: [0.5, 0.5], subject: [0.1, 0.25, 0.8, 0.7] },
  '528257': { focal: [0.5, 0.48], subject: [0.25, 0.3, 0.85, 0.7] },
  '0660': {
    focal: [0.5, 0.64],
    subject: [0.1, 0.5, 0.92, 0.85],
    faces: [
      [0.12, 0.53, 0.25, 0.63], [0.25, 0.53, 0.34, 0.62], [0.36, 0.54, 0.45, 0.62],
      [0.55, 0.54, 0.65, 0.63], [0.69, 0.54, 0.79, 0.63], [0.79, 0.56, 0.9, 0.66],
    ],
  },

  /* ---- 03 ---- */
  '527930': { focal: [0.52, 0.3], subject: [0.12, 0.1, 0.95, 0.95], faces: [[0.4, 0.11, 0.67, 0.42]] },
};

export function art(id: string | undefined): Art {
  return (id && ART[id]) || {};
}
