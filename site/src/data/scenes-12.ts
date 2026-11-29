import type { SceneDef } from '../engine/types';
import s12 from '../scenes/s12-close';

/**
 * Scene 12 · סגירה (110vh) — the opening played backwards (00 + 01 reversed):
 * the picture contracts into the round lens, the lens closes onto the ember (G01) and
 * dims to the single ember point of scene 00, and the point becomes the button.
 * The module draws the lens (12·2), the text and the button (12·3).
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
      // black; the point becomes the button «לתאם ערב»
      id: '12.3',
      len: 30,
      cut: 'hard',
      d: { layout: 'black' },
      cue: { accent: 'click' },
    },
  ],
};

export const SCENES_12: SceneDef[] = [scene12];
