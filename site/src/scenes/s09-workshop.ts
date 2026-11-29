import './s09-workshop.css';
import type { SceneModule } from '../engine/module';
import type { Bp } from '../engine/types';
import { frameSeq } from './s06-frameseq';

/**
 * 09 · סדנה בטבע — "scroll = time": in 09·1 the top-down burst 528499 → 528502 (a grill
 * filling up) is played by the scroll with the shared frame-sequence helper (s06-frameseq.ts).
 * Only these two frames exist and the hand and tongs move between them, so the scroll picks
 * the photo and the step plays as a short timed dissolve: a resting scroll never shows two
 * half-photos (a scrubbed cross-fade left a double arm on screen mid-frame). The photos are
 * registered on their art focal points (the grill sits on the same spot of both).
 * Reduced motion: no sequence, 528499 stays (ART-DIRECTION).
 */
const SEQ = ['528499', '528502'];
const seq = frameSeq({ frame: 0, d: { ids: SEQ, ms: 420 }, m: { ids: SEQ, ms: 420 } });

export default (): SceneModule & { assets: (bp: Bp) => string[] } => ({
  margin: 10,
  assets: (bp) => seq.assets(bp),
  compose(ctx, layers, api) {
    seq.compose(ctx, layers, api);
  },
});
