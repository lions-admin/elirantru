import type { SceneDef } from '../engine/types';
import s12 from '../scenes/s12-close';

/**
 * Scene 12 · סגירה (130vh) — the opening played backwards (00 + 01 reversed), then the hand-over:
 * the picture contracts into the round lens, the lens closes onto the ember (G01) and dims to the
 * single ember point of scene 00; then the point opens the paper (12·3): a circle of the paper page's
 * paper grows out of it until the screen is paper, and the paper page rises under it as the first
 * paper screen (its header, the hero). The module draws the lens (12·2) and the paper (12·3).
 */
const scene12: SceneDef = {
  id: '12',
  title: 'סגירה',
  cue: { bed: 'drone-D', level: -24 },
  module: s12,
  frames: [
    {
      // dusk: he laughs at the camera behind the table. Desktop: full height at the screen
      // edge on charcoal, the sentence on the dark side. Mobile: full, the sentence above him.
      id: '12.1',
      len: 45,
      cut: 'black',
      cutMs: 800,
      d: { layout: 'ext', img: '528579', push: [1, 1.012], ink: 'light', text: { text: 'בואו נקבע ערב.', kind: 'line', at: ['r', 'c'] } },
      m: { layout: 'full', img: '528579', push: [1, 1.025], text: { text: 'בואו נקבע ערב.', kind: 'line', at: ['t'] } },
    },
    {
      // the lens closes: photo → lens → ember G01 → the dimmed point (drawn by the module)
      id: '12.2',
      len: 35,
      cut: 'hard',
      d: { layout: 'black' },
      cue: { accent: 'lens-close' },
    },
    {
      // the point opens the paper: the film's chrome leaves (main.ts), the sound closes with a click
      // (sound/engine.ts), and the paper page follows
      id: '12.3',
      len: 50,
      cut: 'hard',
      d: { layout: 'black' },
      cue: { accent: 'click' },
    },
  ],
};

export const SCENES_12: SceneDef[] = [scene12];
