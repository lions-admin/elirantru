import type { Art } from './art';

/**
 * Per-photo art data for scene 11. Fractions of the original image (2136×3203, portrait).
 * Scene 11 draws its own DOM (src/ui/s11.ts); the exact crop windows it uses are listed in CROPS
 * there, so a photo can be re-cropped in one place. The boxes below describe what must survive any crop.
 */
export const ART_11: Record<string, Art> = {
  // P: he beams at the camera, hands on hips. Bottles on the table start at y≈0.72: never inside a crop.
  '528322': {
    focal: [0.43, 0.3],
    subject: [0.08, 0.2, 0.74, 0.7],
    faces: [[0.35, 0.22, 0.52, 0.4]],
    avoid: [[0, 0.72, 1, 1]],
  },
  // "שיחה": smiling mid-sentence, hands working a stalk. Circle crop centred between face and hands.
  '0795': {
    focal: [0.5, 0.33],
    subject: [0.18, 0.1, 0.82, 0.62],
    faces: [[0.33, 0.1, 0.54, 0.3]],
  },
  // "תפריט": seasoning falling over the plates. Face is at the right edge.
  '528070': {
    focal: [0.58, 0.34],
    subject: [0.1, 0.04, 1, 0.66],
    faces: [[0.7, 0.05, 0.99, 0.35]],
  },
  // "אש": the burning tripod with fish, corn and carrots. The lens takes the fire pit, not the chef.
  '527817': {
    focal: [0.3, 0.8],
    subject: [0.0, 0.55, 0.62, 1],
    faces: [[0.46, 0.22, 0.57, 0.32]],
  },
};
