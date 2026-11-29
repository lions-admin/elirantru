import type { Art } from './art';

/**
 * Per-photo art data for scenes 04–07 (focal, subject, faces, avoid, grade).
 * Merged into ART by art.ts. Points and boxes are fractions of the original image;
 * every box was read off a 10% grid over the photo and checked in the browser at
 * 1440×900 and 390×844.
 */
export const ART_04_07: Record<string, Art> = {
  /* ---- 04 · ארוחה ש… ---- */
  // very wide: the chef at the hanging fire, guests with glasses under the oak
  '527747': {
    focal: [0.47, 0.62],
    subject: [0.28, 0.38, 0.95, 0.97],
    faces: [[0.41, 0.52, 0.48, 0.62], [0.58, 0.5, 0.62, 0.57], [0.65, 0.59, 0.69, 0.66], [0.73, 0.5, 0.76, 0.57], [0.9, 0.52, 0.94, 0.58]],
  },
  // the chef at the tripod; empty foliage above for the sentence
  '0920': { focal: [0.53, 0.55], subject: [0.22, 0.28, 0.9, 0.88], faces: [[0.63, 0.31, 0.74, 0.43]] },
  // the chef over the fish in the copper pan while a guest pours
  '527712': {
    focal: [0.47, 0.52],
    subject: [0.05, 0.14, 0.75, 0.97],
    faces: [[0.41, 0.15, 0.52, 0.36], [0.05, 0.24, 0.13, 0.38], [0.27, 0.22, 0.32, 0.3], [0.64, 0.28, 0.69, 0.36], [0.22, 0.37, 0.26, 0.45]],
  },
  // knife through the fillet, face bent over the board
  '527926': { focal: [0.5, 0.52], subject: [0.18, 0.23, 0.9, 0.86], faces: [[0.32, 0.24, 0.6, 0.5]] },
  // a plate set before two guests
  '528102': {
    focal: [0.5, 0.5],
    subject: [0.0, 0.05, 0.78, 0.95],
    faces: [[0.46, 0.04, 0.57, 0.3], [0.0, 0.12, 0.12, 0.45], [0.07, 0.42, 0.16, 0.68]],
  },
  // hand to hand: a leaf passed to a guest
  '0747': { focal: [0.47, 0.5], subject: [0.06, 0.16, 0.8, 0.95], faces: [[0.27, 0.16, 0.47, 0.4]] },

  /* ---- 05 · החצובה ---- */
  // the tripod alone. Leg centre lines (for the triangle mask of 05·2): see s05-tripod.ts
  '527839': { focal: [0.42, 0.55], subject: [0.02, 0.0, 0.82, 0.95] },
  '528219': { focal: [0.45, 0.5], subject: [0.05, 0.0, 0.95, 0.95] },
  // the chef looking straight at the camera through the tripod
  '0941': { focal: [0.48, 0.4], subject: [0.0, 0.0, 0.85, 1.0], faces: [[0.42, 0.2, 0.56, 0.31]] },
  // background plate for 0941 (GEN-QA-1: smoke too warm against the photo → lift blue ~20, a little less saturation)
  'X02': { blue: 20, sat: 0.85, focal: [0.6, 0.5] },

  /* ---- 06 · ארוחה פרטית ---- */
  // four crudo bowls from above; the focal point is the centre of the right bowl (the lens sits on it)
  '528064': { focal: [0.745, 0.353], subject: [0.49, 0.19, 1.0, 0.515] },
  // three finished plates in a row from above
  '528446': { focal: [0.52, 0.48], subject: [0.24, 0.02, 0.8, 0.97] },
  // seven crudo plates from above
  '528098': { focal: [0.45, 0.5], subject: [0.05, 0.0, 0.95, 1.0] },
  // burst pair: hands filling a lettuce leaf over the bowl (registration: bowl centre)
  '528177': { focal: [0.49, 0.48], subject: [0.1, 0.0, 0.9, 0.8] },
  '528180': { focal: [0.49, 0.45], subject: [0.1, 0.0, 0.9, 0.78] },
  // burst pair: plating crudo (the chef moves between the two frames)
  '0669': { focal: [0.5, 0.56], subject: [0.2, 0.1, 0.9, 0.9], faces: [[0.46, 0.1, 0.78, 0.43]] },
  '0671': { focal: [0.47, 0.56], subject: [0.05, 0.19, 0.9, 0.9], faces: [[0.25, 0.19, 0.52, 0.45]] },
  // the chef carrying plates toward the camera, tripod behind
  '528311': { focal: [0.5, 0.42], subject: [0.17, 0.15, 0.68, 1.0], faces: [[0.47, 0.16, 0.56, 0.35]] },
  '0713': { focal: [0.5, 0.45], subject: [0.1, 0.17, 0.86, 1.0], faces: [[0.38, 0.17, 0.6, 0.4]] },

  /* ---- 07 · דגים ---- */
  // the real fish eye (gold ring) at (0.235, 0.46); hand and knife on the right
  '527903': { focal: [0.235, 0.46], subject: [0.03, 0.15, 1.0, 0.82] },
  // butterflied fish hanging by the head; eye at (0.489, 0.366)
  '0957': { focal: [0.489, 0.366], subject: [0.1, 0.28, 0.75, 0.9] },
  '527932': { focal: [0.47, 0.4], subject: [0.28, 0.1, 0.85, 1.0], faces: [[0.36, 0.12, 0.47, 0.36]] },
  '0945': { focal: [0.4, 0.42], subject: [0.02, 0.15, 0.62, 0.95], faces: [[0.24, 0.22, 0.38, 0.35]] },
};
