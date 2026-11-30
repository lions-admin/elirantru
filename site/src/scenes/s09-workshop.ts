import './s09-workshop.css';
import type { SceneModule } from '../engine/module';
import type { Bp } from '../engine/types';
import { TextRunner } from './s04-07-kit';
import { mTop } from './m-safe';
import { frameSeq } from './s06-frameseq';

/**
 * 09 · סדנה בטבע — "scroll = time": in 09·1 the top-down burst 528499 → 528502 (a grill
 * filling up) is played by the scroll with the shared frame-sequence helper (s06-frameseq.ts).
 * Only these two frames exist and the hand and tongs move between them, so the scroll picks
 * the photo and the step plays as a short timed dissolve: a resting scroll never shows two
 * half-photos (a scrubbed cross-fade left a double arm on screen mid-frame). The photos are
 * registered on their art focal points (the grill sits on the same spot of both).
 * Reduced motion: no sequence, 528499 stays (ART-DIRECTION).
 *
 * 09·2's title block is placed by hand (the shared 04–07 text kit): the generic placer can only
 * anchor it in a corner, and the top-right corner both crowds the logotype / sound toggle and
 * ends just above the chef's head.
 */
const SEQ = ['528499', '528502'];
const seq = frameSeq({ frame: 0, d: { ids: SEQ, ms: 420 }, m: { ids: SEQ, ms: 420 } });

export default (): SceneModule & { assets: (bp: Bp) => string[] } => {
  const text = new TextRunner('09', {
    1: {
      // 528286: in the canopy left of the chef, right edge ~45px short of his head's left side
      // and its foot far above it; paper type on a soft charcoal top scrim (dark ink did not
      // hold on the mid-tone foliage)
      d: {
        x: 0.648, y: 0.115, fs: (vw, vh) => Math.min(vw * 0.068, vh * 0.11), scrim: { side: 't', extent: 0.46, op: 0.58 },
        // the sub-line sits lower, where the top scrim thins out over the bright canopy
        box: { op: 0.5, pad: 0.7, part: 'sub' },
      },
      // 528188: dark ink on the pale sky under the logotype row, two lines in the right column
      // (sky and branches), right of the head
      m: { x: 0.94, y: 0, yPx: () => mTop(), fs: (vw, vh) => Math.min(vw * 0.14, vh * 0.08), maxW: 0.4, br: 1, ink: 'char' },
    },
  });
  return {
    ownsText: true,
    margin: 10,
    assets: (bp) => seq.assets(bp),
    mount(a) {
      text.mount(a);
    },
    resize() {
      text.resize();
    },
    frame(e) {
      text.frame(e);
    },
    compose(ctx, layers, api) {
      seq.compose(ctx, layers, api);
      text.compose(ctx, layers);
    },
  };
};
