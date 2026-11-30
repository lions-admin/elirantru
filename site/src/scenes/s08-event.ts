import './s08-event.css';
import type { SceneModule } from '../engine/module';
import { ShotScrims } from './shot-scrim';
import { mBottom } from './m-safe';

/**
 * 08 · אירוע אישי — the scene is drawn from its data; the module only adds soft local scrims:
 *  - 08·3 desktop (528569): white blossom and a dark trunk meet under the logotype, so neither
 *    ink holds; a short charcoal top scrim (as in scene 04) carries the light logotype.
 *  - 08·2 mobile (0898): the title and sub-line sit low, under the corn, over her neck and
 *    hair; a bottom scrim gives them an even ground and stops short of her face.
 */
export default (): SceneModule => {
  const scrims = new ShotScrims('08', {
    1: { m: { side: 'b', extent: 0.32, op: 0.5 } },
    2: { d: { side: 't', extent: 0.24, op: 0.7 } },
  });
  return {
    margin: 10,
    mount(a) {
      scrims.mount(a);
    },
    frame(e) {
      scrims.frame(e);
    },
    compose(ctx, layers) {
      scrims.compose(ctx, layers);
    },
    update(ctx, api) {
      // mobile 08·2: the engine sets the title block at the bottom of the frame; lift it so it ends
      // above the «לתאם ערב» bar (it stays right of the skip link: see m-safe.ts)
      if (ctx.bp !== 'm') return;
      const el = api.textLayer.querySelector<HTMLElement>('[data-frame="08.2"]');
      if (!el) return;
      const top = parseFloat(el.style.top);
      const max = Math.round(mBottom(ctx.vh, 'right') - el.offsetHeight);
      if (Number.isFinite(top) && top > max) el.style.top = `${max}px`;
    },
  };
};
