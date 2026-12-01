import type { Box, Vec2 } from '../engine/types';
import { ART_04_07 } from './art-04-07';
import { ART_08_12 } from './art-08-12';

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

const ART_BASE: Record<string, Art> = {
  /* ---- generated (GEN-QA-1 fixes) ---- */
  // Regenerated ember pair (G01c): body centre at (769, 552) of 1536×1024; 16:9 crop from y0=120.
  'G01-3x2': { crop: [0, 120, 1536, 864], focal: [769 / 1536, 552 / 1024], black: 12 },
  // Portrait of the same ember: body centre at (512, 740) of 1024×1536; 9:16 crop from x0=80.
  'G01-2x3': { crop: [80, 0, 864, 1536], focal: [512 / 1024, 740 / 1536], black: 12 },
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
      [0.74, 0.5, 0.85, 0.75], [0.82, 0.75, 0.95, 0.98],
    ],
    faces: [[0.19, 0.09, 0.29, 0.26], [0.46, 0.4, 0.5, 0.48], [0.588, 0.278, 0.61, 0.332]],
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

  /* ---- 02 mobile (none of these is on the paper page) ---- */
  // the -2x3 files are 1779×2668 portrait crops of the 4000×2668 originals: boxes are fractions of the crop
  '528331': { focal: [0.55, 0.58], subject: [0.05, 0.38, 0.95, 0.95], faces: [[0.6, 0.4, 0.72, 0.52]] },
  '527841-2x3': { focal: [0.5, 0.45], subject: [0.05, 0.2, 0.95, 0.78] },
  '527836-2x3': { focal: [0.5, 0.5], subject: [0.1, 0.05, 0.9, 0.9], faces: [[0.05, 0.14, 0.23, 0.28]] },
  '527960-2x3': { focal: [0.45, 0.6], subject: [0.1, 0.05, 0.9, 0.92], faces: [[0.25, 0.07, 0.64, 0.34]] },
  '528044': { focal: [0.5, 0.55], subject: [0.25, 0.05, 0.98, 0.95], faces: [[0.52, 0.05, 0.8, 0.35]] },
  '528311-2x3': { focal: [0.5, 0.45], subject: [0.12, 0.15, 0.95, 0.98], faces: [[0.39, 0.15, 0.6, 0.34]] },
  '528475': { focal: [0.45, 0.5], subject: [0.05, 0.25, 0.95, 0.95], faces: [[0.28, 0.25, 0.55, 0.58]] },
  '528023-2x3': {
    focal: [0.45, 0.5],
    subject: [0.05, 0.15, 0.95, 0.75],
    faces: [[0.05, 0.24, 0.25, 0.39], [0.41, 0.15, 0.61, 0.32], [0.75, 0.21, 0.97, 0.39]],
  },
  '528569-2x3': { focal: [0.5, 0.45], subject: [0.1, 0.15, 0.9, 0.95], faces: [[0.25, 0.16, 0.5, 0.38]] },

  /* ---- 03 ---- */
  '527930': { focal: [0.52, 0.3], subject: [0.12, 0.1, 0.95, 0.95], faces: [[0.4, 0.11, 0.67, 0.42]] },
};

export const ART: Record<string, Art> = { ...ART_BASE, ...ART_04_07, ...ART_08_12 };

export function art(id: string | undefined): Art {
  return (id && ART[id]) || {};
}
