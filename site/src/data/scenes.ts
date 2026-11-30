import type { FrameDef, SceneDef, ShotDef, TextDef } from '../engine/types';
import s00 from '../scenes/s00-silence';
import s01 from '../scenes/s01-lens';
import s03 from '../scenes/s03-name';
import { SCENES_04_07 } from './scenes-04-07';
import { SCENES_08_10 } from './scenes-08-10';
import { SCENES_11 } from './scenes-11';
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
    { id: '00.1', len: 40, cut: 'none', d: { layout: 'black' }, cue: { accent: 'click' } },
    { id: '00.2', len: 30, cut: 'hard', d: { layout: 'black', text: { text: 'קודם,', kind: 'line' } } },
    { id: '00.3', len: 50, cut: 'hard', d: { layout: 'black', text: { text: 'קודם, האש.', kind: 'line' } } },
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
      len: 40,
      cut: 'hard',
      d: { layout: 'porthole', img: 'G01-3x2', lens: { r: [0, 0.14], zoom: 0.8 }, vignette: 0.4 },
      m: { layout: 'porthole', img: 'G01-2x3', lens: { r: [0, 0.24], zoom: 1.1 }, vignette: 0.4 },
    },
    {
      id: '01.2',
      len: 40,
      cut: 'radial',
      cutMs: 360,
      d: { layout: 'porthole', img: '527836', lens: { r: [0.14, 0.3] }, vignette: 0.4 },
      m: { layout: 'porthole', img: '527879', lens: { r: [0.24, 0.3] }, vignette: 0.4 },
    },
    {
      id: '01.3',
      len: 70,
      cut: 'open',
      cutMs: 1200,
      d: { layout: 'full', img: '527836', push: [1, 1.08], vignette: 0.3 },
      m: { layout: 'full', img: '527879', push: [1, 1.08], vignette: 0.3 },
    },
  ],
};

/* ---------- 02 · מונטאז׳: תשעה פעלים ---------- */
const word = (text: string, at: TextDef['at']): TextDef => ({ text, kind: 'word', blend: true, at, role: 'item' });
const D_AT: TextDef['at'] = ['r', 'l', 'c', 'br', 'bl', 'tr', 'tl'];
// mobile: every word in the same place, low on the start side (one rhythm across the nine cuts;
// the top would sit on the heads in 02·2 and 02·9). The crops keep that band clear of faces.
const M_AT: TextDef['at'] = ['b'];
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
  d: { layout: 'full', letterbox: 2.39, push: [1, 1.03], text: word(text, D_AT), ...d },
  m: { layout: 'full', push: [1, 1.05], text: word(text, M_AT), ...m },
  cue: { accent: ['chain', 'drum', 'knife'][(n - 1) % 3] },
  ...extra,
});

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
    mont(1, 17, 'להדליק.', { img: '527834', text: { ...word('להדליק.', ['r']), blend: false, size: 0.85 } }, { img: '0934' }),
    mont(2, 16, 'לחכות.', { img: '527841' }, { img: '527760' }),
    mont(3, 16, 'לתלות.', { img: '528388' }, { img: '528358' }),
    // mobile: tight on hands, knife and food (bottom of 528383), face out of frame
    mont(4, 15, 'לפרוס.', { img: '527960' }, { img: '528383', focal: [0.48, 0.74], zoom: 1.45, subject: [0.28, 0.55, 0.72, 0.95] }),
    // the peak: radial zoom + the site's single pomegranate flash
    // mobile: the spoon, the pomegranate stream and the plates, face out of frame
    mont(5, 14, 'לזלף.', { img: '528047' }, { img: '528042', focal: [0.55, 0.76], zoom: 1.7, subject: [0.36, 0.62, 0.74, 0.96] }, { cut: 'radial', cutMs: 340, flash: POM, cue: { accent: 'peak' } }),
    // mobile: white plates under the word; difference blend washes out, so dark ink
    mont(6, 14, 'להגיש.', { img: '527999' }, { img: '528002', text: { ...word('להגיש.', M_AT), blend: false, ink: 'char' } }),
    mont(7, 13, 'לטעום.', { img: '528327' }, { img: '528257' }),
    mont(8, 13, 'להרים כוס.', { img: '528023' }, { img: '0660' }),
    // mobile: 528572 cropped to 9:16 around the dancing chef
    mont(9, 12, 'לרקוד.', { img: '528572' }, { img: '528572', focal: [0.665, 0.45] }),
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
      len: 90,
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
  ...SCENES_04_07, ...SCENES_08_10, ...SCENES_11, ...SCENES_12,
];
