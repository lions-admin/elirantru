import type { SceneModule } from '../engine/module';
import { ShotScrims } from './shot-scrim';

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
  };
};
