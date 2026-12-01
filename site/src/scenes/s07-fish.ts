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
      // the bright board and cloth under the word: a soft patch with the bottom scrim (4.5:1, scripts/legibility.cjs)
      d: { x: 0.94, y: 0.9, valign: 'b', fs: (vw, vh) => Math.min(vw * 0.17, vh * 0.3), scrim: { side: 'b', extent: 0.5, op: 0.55 }, box: { op: 0.4, pad: 0.5 } },
      // lower left, beside the tail, on the dark bokeh; above the bar (m-safe)
      m: {
        x: 0.06, y: 0, yPx: (_vw, vh) => mBottom(vh, 'full'), align: 'l', valign: 'b', fs: (vw) => vw * 0.19,
        scrim: { side: 'b', extent: 0.35, op: 0.45 }, box: { op: 0.42, pad: 0.5 },
      },
    },
    2: {
      // one line, never wrapped (it used to break before «ים.» and ran against the left edge): low on the left,
      // under the chef's elbow and left of the tray, on the leaves, with a soft side scrim and a patch under it;
      // the right edge keeps its air from his sleeve and the tray also at the end of the push-in
      d: {
        x: 0.355, y: 0.905, valign: 'b', fs: (vw, vh) => Math.min(vw * 0.075, vh * 0.13), maxW: 0.3,
        scrim: { side: 'l', extent: 0.46, op: 0.5 }, box: { op: 0.45, pad: 0.6 },
      },
      // one line across the foot of the screen, fitted to its width
      m: {
        x: 0.94, y: 0, yPx: (_vw, vh) => mBottom(vh, 'right'), valign: 'b', fs: (vw) => vw * 0.17, maxW: 0.86,
        scrim: { side: 'b', extent: 0.45, op: 0.6 }, box: { op: 0.4, pad: 0.6 },
      },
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
