import type { FrameDef, SceneDef, ShotDef, TextDef } from '../engine/types';
import s00 from '../scenes/s00-silence';
import s01 from '../scenes/s01-lens';
import s03 from '../scenes/s03-name';
import { SCENES_04_07 } from './scenes-04-07';
import { SCENES_08_10 } from './scenes-08-10';
import { SCENES_12 } from './scenes-12';

/**
 * The film as data (storyboard/index.html `S`, scenes 00–03, with the brief's
 * overrides). To add a scene: append a SceneDef here (frames × {d, m}); add a
 * module in src/scenes/ only for behaviour the generic runner doesn't cover.
 */

const POM = '#8e2433';

/* ---------- 00 · שקט ---------- */
const scene00: SceneDef = {
  id: '00',
  title: 'שקט',
  cue: { bed: 'silence', level: -30 },
  module: s00,
  frames: [
    { id: '00.1', len: 30, cut: 'none', d: { layout: 'black' }, cue: { accent: 'click' } },
    { id: '00.2', len: 30, cut: 'hard', d: { layout: 'black', text: { text: 'קודם,', kind: 'line' } } },
    { id: '00.3', len: 42, cut: 'hard', d: { layout: 'black', text: { text: 'קודם, האש.', kind: 'line' } } },
  ],
};

/* ---------- 01 · העדשה ---------- */
const scene01: SceneDef = {
  id: '01',
  title: 'העדשה',
  cue: { bed: 'drone-D', level: -24 },
  module: s01,
  frames: [
    {
      id: '01.1',
      len: 34,
      cut: 'hard',
      d: { layout: 'porthole', img: 'G01-3x2', lens: { r: [0, 0.14], zoom: 0.8 }, vignette: 0.4 },
      m: { layout: 'porthole', img: 'G01-2x3', lens: { r: [0, 0.24], zoom: 1.1 }, vignette: 0.4 },
    },
    {
      id: '01.2',
      len: 34,
      cut: 'radial',
      cutMs: 360,
      d: { layout: 'porthole', img: '527836', lens: { r: [0.14, 0.3] }, vignette: 0.4 },
      m: { layout: 'porthole', img: '527879', lens: { r: [0.24, 0.3] }, vignette: 0.4 },
    },
    {
      id: '01.3',
      len: 56,
      cut: 'open',
      cutMs: 1200,
      d: { layout: 'full', img: '527836', push: [1, 1.08], vignette: 0.3 },
      m: { layout: 'full', img: '527879', push: [1, 1.08], vignette: 0.3 },
    },
  ],
};

/* ---------- 02 · מונטאז׳: תשעה פעלים ---------- */
const word = (text: string, at: TextDef['at']): TextDef => ({ text, kind: 'word', blend: true, at, role: 'item' });
// desktop: a soft patch under every word (smoke, flames, a white cloth, bright foliage, a dark dress): with it each
// word holds 4.5:1 at its weakest tenth, not only 3:1 (scripts/legibility.cjs). Over the patch the adaptive placer
// drops difference blending for the plain ink that reads best (engine/text.ts placeText).
const D_SCRIM: TextDef['scrim'] = { op: 0.55, pad: 0.7 };
const D_AT: TextDef['at'] = ['r', 'l', 'c', 'br', 'bl', 'tr', 'tl'];
// mobile: every word in the same place, low on the start side (one rhythm across the nine cuts;
// the top would sit on the heads in 02·2 and 02·9). The crops keep that band clear of faces.
const M_AT: TextDef['at'] = ['b'];
// mobile: one soft charcoal gradient from the bottom under the nine words (the same in every shot, so it reads as
// one band across the hard cuts); the words read on it in every picture (scripts/legibility.cjs)
const M_SCRIM: ShotDef['scrim'] = { side: 'b', extent: 0.42, op: 0.82 };
// …and a soft patch right under the word, for the bright tops of the band (a white shirt, a sunlit apron)
const M_BOX: TextDef['scrim'] = { op: 0.42, pad: 0.6 };
const mont = (
  n: number,
  len: number,
  text: string,
  d: Partial<ShotDef> & { img: string },
  m: Partial<ShotDef> & { img: string },
  extra: Partial<FrameDef> = {},
): FrameDef => ({
  id: `02.${n}`,
  len,
  cut: 'hard',
  d: { layout: 'full', letterbox: 2.39, push: [1, 1.03], text: { ...word(text, D_AT), scrim: D_SCRIM }, ...d },
  m: { layout: 'full', push: [1, 1.05], text: { ...word(text, M_AT), scrim: M_BOX }, scrim: M_SCRIM, ...m },
  cue: { accent: ['chain', 'drum', 'knife'][(n - 1) % 3] },
  ...extra,
});

// Mobile: the nine verbs in photographs that are NOT the paper page's (its sequence shows the same nine verbs
// on 0934, 527760, 528358, 528383, 528042, 528002, 528257, 0660, 528572: a photograph appears once per
// breakpoint). The -2x3 files are portrait crops of landscape originals (scripts/convert-images.py on crops).
// Desktop keeps its own set; its last word, 528572, is the paper page's plate 09 as well: the only other dancing
// photograph (528569) is scene 08·3, so this is a stated callback (PRINT-BRIEF.md).
const scene02: SceneDef = {
  id: '02',
  title: 'מונטאז׳: תשעה פעלים',
  cue: { bed: 'pulse-92', level: -18 },
  frames: [
    // desktop: above the standing guest's face the band is too low for the word, and right of it
    // too narrow (the adaptive placer fell to ~155px). It sits inside the tripod instead, over the
    // roast: right-aligned, under her face and right of the filming guest's face, in paper ink
    // (no difference: the backdrop is mixed, paper reads on all of it). Size fixed at the largest
    // that clears both faces with the push-in (≈208px at 1440; the other words are 245).
    // mobile: crouched at the fire inside the tripod
    mont(1, 17, 'להדליק.', { img: '527834', text: { ...word('להדליק.', ['r']), blend: false, size: 0.85, scrim: D_SCRIM } }, { img: '528331' }),
    // mobile: ash-crusted vegetables on the stones, flames under the hanging roast
    mont(2, 16, 'לחכות.', { img: '527841' }, { img: '527841-2x3' }),
    // mobile: sausage, meats and onions on the chains
    mont(3, 16, 'לתלות.', { img: '528388' }, { img: '527836-2x3' }),
    // mobile: the knife along the fillet, the board and the copper pan
    mont(4, 15, 'לפרוס.', { img: '527960' }, { img: '527960-2x3' }),
    // the peak: radial zoom + the site's single pomegranate flash
    // mobile: the spoon and the pomegranate dressing over the plates, face high in the frame
    mont(5, 14, 'לזלף.', { img: '528047' }, { img: '528044' }, { cut: 'radial', cutMs: 340, flash: POM, cue: { accent: 'peak' } }),
    // mobile: he carries the plates toward the camera
    mont(6, 14, 'להגיש.', { img: '527999' }, { img: '528311-2x3' }),
    // mobile: a guest laughs over his plate
    mont(7, 13, 'לטעום.', { img: '528327' }, { img: '528475' }),
    // mobile: the glasses meet over the table
    mont(8, 13, 'להרים כוס.', { img: '528023' }, { img: '528023-2x3' }),
    // mobile: he dances (the guest he dances with is out of this crop)
    mont(9, 12, 'לרקוד.', { img: '528572' }, { img: '528569-2x3' }),
    { id: '02.10', len: 10, cut: 'hard', d: { layout: 'black' }, cue: { accent: 'none' } },
  ],
};

/* ---------- 03 · השם ---------- */
const scene03: SceneDef = {
  id: '03',
  title: 'השם',
  cue: { bed: 'silence-then-piano', silenceMs: 1200, level: -22 },
  module: s03,
  frames: [
    {
      id: '03.1',
      len: 74,
      cut: 'fade',
      cutMs: 1600,
      d: { layout: 'ext', img: '527930', plate: 'X01', push: [1, 1.012], ink: 'dark', text: { text: 'אלירן סמראי', kind: 'display' } },
      m: { layout: 'full', img: '527930', focal: [0.5, 0.3], push: [1, 1.025], ink: 'dark', text: { text: 'אלירן סמראי', kind: 'display' } },
    },
    {
      id: '03.2',
      len: 40,
      cut: 'hard',
      d: {
        layout: 'ext', img: '527930', plate: 'X01', push: [1.012, 1.016], ink: 'dark',
        text: { text: 'שף פרטי.', sub: 'אש, דגים ושולחן ארוך בטבע.', kind: 'line', ink: 'char' },
      },
      // mobile: the photo is lowered under a band of X01 and the title and sub-line sit there (s03-name.ts)
      m: {
        layout: 'full', img: '527930', focal: [0.5, 0.3], push: [1.025, 1.032], ink: 'dark',
        text: { text: 'שף פרטי.', sub: 'אש, דגים ושולחן ארוך בטבע.', kind: 'line', ink: 'char' },
      },
    },
  ],
};

export const SCENES: SceneDef[] = [
  scene00, scene01, scene02, scene03,
  ...SCENES_04_07, ...SCENES_08_10, ...SCENES_12,
];
