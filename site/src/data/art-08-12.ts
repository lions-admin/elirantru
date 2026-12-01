import type { Art } from './art';

/**
 * Per-photo art data for scenes 08–12 (focal, subject, faces, avoid, grade).
 * Merged into ART by art.ts. Boxes are fractions of the original image.
 * 528569 (08·3 desktop) already has its data in art.ts (shared with the montage list).
 */
export const ART_08_12: Record<string, Art> = {
  /* ---- 08 · אירוע אישי ---- */
  // through the leaves: guests around the table, the chef from behind on the right
  '528390': {
    focal: [0.58, 0.56],
    subject: [0.24, 0.34, 0.95, 0.98],
    faces: [
      [0.72, 0.33, 0.8, 0.46], [0.28, 0.41, 0.34, 0.5], [0.38, 0.41, 0.43, 0.5],
      [0.47, 0.42, 0.53, 0.5], [0.59, 0.42, 0.65, 0.52], [0.66, 0.43, 0.71, 0.52],
    ],
  },
  // the chef at the head of the long table, guests listening
  '528105': {
    focal: [0.5, 0.5],
    subject: [0.06, 0.33, 0.95, 0.9],
    faces: [[0.45, 0.34, 0.56, 0.41], [0.0, 0.45, 0.25, 0.56]],
  },
  // the plate arrives: two guests lean in, the chef serving
  '528104': {
    focal: [0.4, 0.52],
    subject: [0.0, 0.15, 0.8, 0.98],
    faces: [[0.44, 0.15, 0.57, 0.42], [0.13, 0.39, 0.25, 0.63], [0.19, 0.36, 0.28, 0.56]],
    avoid: [[0.22, 0.7, 0.5, 0.93], [0.7, 0.6, 0.98, 0.98]],
  },
  // guest laughing with corn (cleared): the face fills the top two thirds
  '0898': {
    focal: [0.5, 0.42],
    subject: [0.15, 0.05, 0.85, 0.75],
    faces: [[0.25, 0.06, 0.8, 0.6]],
    avoid: [[0.38, 0.56, 0.7, 0.74]],
  },
  // the chef hands a leaf across the table
  '0755': {
    focal: [0.52, 0.4],
    subject: [0.08, 0.15, 0.85, 0.72],
    faces: [[0.35, 0.19, 0.56, 0.38]],
  },

  /* ---- 09 · סדנה בטבע ---- */
  // Burst pair, top-down: the grill fills up. Focal points sit on the same spot of the scene
  // (between the grill and the pan) so the two frames register when cross-faded.
  '528499': { focal: [0.5, 0.49], subject: [0.25, 0.12, 0.88, 0.88] },
  '528502': { focal: [0.49, 0.52], subject: [0.24, 0.155, 0.87, 0.915] },
  // plating station, the tripod smoking behind on the left
  '528286': {
    focal: [0.55, 0.55],
    subject: [0.08, 0.25, 0.9, 0.98],
    faces: [[0.67, 0.29, 0.77, 0.46]],
    avoid: [[0.08, 0.22, 0.22, 0.98], [0.17, 0.25, 0.3, 0.55], [0.26, 0.55, 0.42, 0.9], [0.42, 0.62, 0.9, 0.98]],
  },
  // direct gaze over the fire, the fish hanging on the chain
  '528188': {
    focal: [0.48, 0.45],
    subject: [0.05, 0.12, 0.88, 0.95],
    faces: [[0.41, 0.19, 0.55, 0.31]],
    avoid: [[0.18, 0.38, 0.3, 0.6], [0.05, 0.78, 0.65, 0.96]],
  },

  /* ---- 10 · השולחן ---- */
  // dessert: charred pineapple, yoghurt and crumble
  '528565': { focal: [0.52, 0.5], subject: [0.2, 0.2, 0.83, 0.92], avoid: [[0.33, 0.3, 0.74, 0.78]] },
  // the same dessert from above, flowered plates
  '528553': { focal: [0.55, 0.45], subject: [0.04, 0.02, 1, 0.98], avoid: [[0.2, 0.38, 0.5, 0.6], [0.58, 0.06, 0.88, 0.36]] },
  // six guests around the table under the branches
  '0654': {
    focal: [0.5, 0.56],
    subject: [0.17, 0.42, 0.8, 0.88],
    faces: [[0.27, 0.42, 0.35, 0.53], [0.33, 0.44, 0.38, 0.52], [0.42, 0.45, 0.47, 0.54], [0.53, 0.44, 0.58, 0.52], [0.62, 0.44, 0.68, 0.53], [0.7, 0.46, 0.76, 0.56]],
  },
  // the chef at the head of the table, guests turning to him
  '528267': {
    focal: [0.48, 0.56],
    subject: [0.0, 0.4, 0.95, 0.92],
    // the chef, the three guests on the left, the guest filming on the right (profile)
    faces: [[0.53, 0.4, 0.61, 0.47], [0.06, 0.48, 0.33, 0.57], [0.72, 0.47, 0.82, 0.56]],
  },
  // guests around the table, plates nearly empty
  '528330': {
    focal: [0.5, 0.55],
    subject: [0.05, 0.28, 0.95, 0.95],
    faces: [
      [0.18, 0.33, 0.25, 0.47], [0.21, 0.29, 0.28, 0.4], [0.36, 0.29, 0.44, 0.42],
      [0.54, 0.29, 0.62, 0.42], [0.76, 0.3, 0.84, 0.39], [0.73, 0.37, 0.83, 0.51], [0.81, 0.52, 0.92, 0.68],
    ],
  },
  // a glass of wine raised to the light
  '528482': {
    focal: [0.45, 0.4],
    subject: [0.18, 0.18, 0.9, 0.98],
    faces: [[0.38, 0.2, 0.56, 0.36]],
    avoid: [[0.2, 0.27, 0.37, 0.45]],
  },
  // the head of the table under the oak arch
  '527882': {
    focal: [0.5, 0.46],
    subject: [0.14, 0.26, 0.82, 0.95],
    faces: [[0.51, 0.31, 0.58, 0.4], [0.22, 0.44, 0.37, 0.56], [0.45, 0.48, 0.51, 0.55], [0.59, 0.44, 0.73, 0.56]],
  },
  // hands on hips behind the table
  '528462': {
    focal: [0.5, 0.42],
    subject: [0.15, 0.2, 0.82, 0.98],
    faces: [[0.4, 0.23, 0.57, 0.37]],
  },

  /* ---- 12 · סגירה ---- */
  // dusk: he laughs at the camera behind the laid table
  '528579': {
    focal: [0.5, 0.42],
    subject: [0.18, 0.28, 0.8, 0.9],
    faces: [[0.43, 0.3, 0.6, 0.43]],
    avoid: [[0.2, 0.4, 0.78, 0.66]],
  },
};
