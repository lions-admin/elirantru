import type { SceneDef } from '../engine/types';
import s11 from '../scenes/s11-how';

/**
 * 11 · איך זה עובד (160vh). One frame: the engine only lends it the scroll length and a cut
 * through black; the module draws everything (the photo, the ash and the content) as ordinary DOM.
 */
export const SCENES_11: SceneDef[] = [
  {
    id: '11',
    title: 'איך זה עובד',
    cue: { bed: 'silence', level: -30 },
    module: s11,
    frames: [
      {
        id: '11.1',
        len: 160,
        cut: 'black',
        cutMs: 700,
        d: { layout: 'black', ink: 'light' },
        m: { layout: 'black', ink: 'light' },
      },
    ],
  },
];
