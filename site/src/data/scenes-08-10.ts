import type { SceneDef, TextDef } from '../engine/types';
import s08 from '../scenes/s08-event';
import s09 from '../scenes/s09-workshop';
import s10 from '../scenes/s10-table';

/**
 * Scenes 08–10. Owned by one wave-3 agent; scenes.ts concatenates the files in order.
 * Shot list: research/REVIEW-2.md section 3, as amended by WAVE3-BRIEF.md (no chapter labels).
 */

// no-break spaces keep the last two words of a sub-line together when it wraps
const SUB08 = 'יום הולדת. ערב\u00a0משפחתי. חגיגה\u00a0קטנה.';
const SUB09 = 'ללמוד לבשל על חצובה וגחלים. בלי\u00a0מטבח.';

/* ---------- 08 · אירוע אישי (110vh) ---------- */
const scene08: SceneDef = {
  id: '08',
  title: 'אירוע אישי',
  cue: { bed: 'melodic-motif', level: -20 },
  module: s08,
  frames: [
    {
      // through the leaves: he hosts a table of six
      id: '08.1',
      len: 35,
      cut: 'black',
      cutMs: 700,
      d: { layout: 'full', img: '528390', push: [1, 1.06] },
      m: { layout: 'full', img: '528105', push: [1, 1.06] },
    },
    {
      // the plate arrives
      id: '08.2',
      len: 40,
      cut: 'hard',
      d: {
        layout: 'full', img: '528104', push: [1, 1.04], ink: 'dark',
        text: { text: 'אירוע אישי', sub: SUB08, kind: 'line', at: ['tr', 'r'], ink: 'char', size: 0.9 },
      },
      m: {
        // her face fills the top two thirds: the text sits low on the dark side, clear of face and corn
        layout: 'full', img: '0898', focal: [0.58, 0.42], push: [1, 1.03],
        text: { text: 'אירוע אישי', sub: SUB08, kind: 'line', at: ['b'], size: 0.8, scrim: { op: 0.5, pad: 0.8, part: 'sub' } },
      },
    },
    {
      // dancing with a guest: the one deliberate callback to the montage's last shot (528572)
      // desktop: light logotype on the module's top scrim (white blossom under the corner)
      id: '08.3',
      len: 35,
      cut: 'hard',
      d: { layout: 'full', img: '528569', push: [1, 1.05], ink: 'light' },
      // mobile: pale blossom under the logotype: dark ink
      m: { layout: 'full', img: '0755', push: [1, 1.05], ink: 'dark' },
    },
  ],
};

/* ---------- 09 · סדנה בטבע (80vh) ---------- */
const scene09: SceneDef = {
  id: '09',
  title: 'סדנה בטבע',
  cue: { bed: 'leaves-metal', level: -21 },
  module: s09,
  frames: [
    {
      // scroll = time: the grill fills up (528499 → 528502, cross-faded by the module)
      id: '09.1',
      len: 45,
      cut: 'black',
      cutMs: 600,
      // desktop shows a 16:10 band of the portrait burst: hold it on the grill
      // dark logotype: the cauliflower / plate under the corner is white
      d: { layout: 'full', img: '528499', focal: [0.5, 0.33], push: [1, 1.04], ink: 'dark' },
      m: { layout: 'full', img: '528499', push: [1, 1.04], ink: 'dark' },
      cue: { sequence: ['528499', '528502'] },
    },
    {
      id: '09.2',
      len: 35,
      cut: 'fade',
      cutMs: 600,
      d: {
        // the image sits at the bottom of its cover slack (the head moves ~60px down, only the
        // crates' edge is lost); the module places the block (s09-workshop.ts)
        layout: 'full', img: '528286', focal: [0.55, 0.4], subject: [0.08, 0.2, 0.9, 0.9], push: [1, 1.04], ink: 'light',
        text: { text: 'סדנה בטבע', sub: SUB09, kind: 'line', role: 'heading' },
      },
      m: {
        layout: 'full', img: '528188', push: [1, 1.04],
        text: { text: 'סדנה בטבע', kind: 'line', role: 'heading' },
      },
    },
  ],
};

/* ---------- 10 · השולחן (150vh) ---------- */
// One sentence that builds a word per cut. The module draws it (ownsText); `text` here is the
// part each frame adds, `at` the placement preference for the whole sentence-so-far.
const w = (text: string, at: TextDef['at']): TextDef => ({ text, kind: 'line', at });
const D10: TextDef['at'] = ['br'];
const M10: TextDef['at'] = ['b'];

const scene10: SceneDef = {
  id: '10',
  title: 'השולחן',
  cue: { bed: 'warm-pad', motif: 4, level: -19 },
  module: s10,
  frames: [
    {
      // the site's third and last radial-zoom cut
      id: '10.1',
      len: 40,
      cut: 'radial',
      cutMs: 360,
      d: { layout: 'full', img: '528565', push: [1, 1.05], vignette: 0.3, text: w('ובסוף,', D10) },
      m: { layout: 'full', img: '528553', push: [1, 1.05], vignette: 0.3, text: w('ובסוף,', M10) },
    },
    {
      id: '10.2',
      len: 35,
      cut: 'fade',
      cutMs: 1100,
      d: { layout: 'full', img: '0654', push: [1, 1.04], vignette: 0.25, ink: 'light', text: w('כולם', D10) },
      // mobile: closer on the table, so the guests' heads and the chef sit above the sentence's band
      m: { layout: 'full', img: '528267', focal: [0.5, 0.75], zoom: 1.3, push: [1, 1.04], vignette: 0.25, ink: 'light', text: w('כולם', M10) },
    },
    {
      id: '10.3',
      len: 35,
      cut: 'fade',
      cutMs: 1100,
      d: { layout: 'full', img: '528330', push: [1, 1.04], vignette: 0.25, ink: 'light', text: w('סביב', D10) },
      m: { layout: 'full', img: '528482', push: [1, 1.04], vignette: 0.25, ink: 'dark', text: w('סביב', M10) },
    },
    {
      id: '10.4',
      len: 40,
      cut: 'fade',
      cutMs: 1300,
      d: { layout: 'full', img: '527882', push: [1, 1.05], vignette: 0.25, ink: 'light', text: w('שולחן אחד.', D10) },
      m: { layout: 'full', img: '528462', push: [1, 1.05], vignette: 0.25, ink: 'dark', text: w('שולחן אחד.', M10) },
    },
  ],
};

export const SCENES_08_10: SceneDef[] = [scene08, scene09, scene10];
