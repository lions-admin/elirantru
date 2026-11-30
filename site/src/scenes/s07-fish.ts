import type { SceneModule } from '../engine/module';
import { TextRunner } from './s04-07-kit';
import { mBottom } from './m-safe';
import { ShotScrims } from './shot-scrim';

/**
 * 07 · דגים — an interlude. The lens opens on the real eye of the fish (527903 / 0957),
 * placed where the eye sits in the full photo, so the 'open' cut of 07·2 widens to the
 * photo without a jump: «דגים.». Then «ופירות ים.» on a new photo. The scene ends on a
 * plain full frame (no overlay, no DOM left behind) so 08 can enter with a hard cut.
 */
export default (): SceneModule => {
  const text = new TextRunner('07', {
    1: {
      d: { x: 0.94, y: 0.9, valign: 'b', fs: (vw, vh) => Math.min(vw * 0.17, vh * 0.3), scrim: { side: 'b', extent: 0.5, op: 0.55 } },
      // lower left, beside the tail, on the dark bokeh; above the skip link (m-safe)
      m: { x: 0.06, y: 0, yPx: (_vw, vh) => mBottom(vh, 'full'), align: 'l', valign: 'b', fs: (vw) => vw * 0.19, scrim: { side: 'b', extent: 0.35, op: 0.4 } },
    },
    2: {
      // left of the chef, two lines, on the dark trees and a soft scrim; the right edge keeps
      // 60px+ of air from his sleeve, also at the end of the push-in (the photo has no horizontal slack to move him instead)
      d: { x: 0.236, y: 0.56, valign: 'c', fs: (vw, vh) => Math.min(vw * 0.082, vh * 0.145), br: 1, scrim: { side: 'l', extent: 0.42, op: 0.5 } },
      m: { x: 0.94, y: 0, yPx: (_vw, vh) => mBottom(vh, 'right'), valign: 'b', fs: (vw) => vw * 0.18, br: 1, scrim: { side: 'b', extent: 0.45, op: 0.5 } },
    },
  });
  // mobile 07·2 (0957): pale haze and a tripod leg under the logotype; a short top scrim
  const scrims = new ShotScrims('07', { 1: { m: { side: 't', extent: 0.15, op: 0.55 } } });
  return {
    ownsText: true,
    margin: 10,
    mount(a) {
      text.mount(a);
      scrims.mount(a);
    },
    resize() {
      text.resize();
    },
    frame(e) {
      text.frame(e);
      scrims.frame(e);
    },
    compose(ctx, layers) {
      text.compose(ctx, layers);
      scrims.compose(ctx, layers);
    },
  };
};
