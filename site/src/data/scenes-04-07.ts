import type { SceneDef, TextDef } from '../engine/types';
import s04 from '../scenes/s04-meal';
import s05 from '../scenes/s05-tripod';
import s06 from '../scenes/s06-private';
import s07 from '../scenes/s07-fish';

/**
 * Scenes 04–07 (REVIEW-2 §3 shot list, WAVE3 brief). Each scene's module places its
 * text by hand (see s04-07-kit.ts); the `text` here is the copy and the pattern.
 * Mobile is designed first (390×844), desktop second (1440×900).
 */

/* ---------- 04 · ארוחה ש… (135vh) ---------- */
// One sentence; "ארוחה" stays, the rest swaps on each cut (the swap pattern).
const meal = (tail: string): TextDef => ({ text: `ארוחה|${tail}`, kind: 'swap', role: 'heading' });

const scene04: SceneDef = {
  id: '04',
  title: 'ארוחה ש…',
  cue: { bed: 'Dmaj9', level: -20 },
  module: s04,
  frames: [
    {
      id: '04.1',
      len: 45,
      cut: 'hard',
      // cropped to the chef and the guests (≈x 0.31–1, y 0.33–0.98 of the photo): the shovel, crates, bags and
      // firewood on its left third stay out of frame at every desktop aspect
      d: {
        layout: 'full', img: '527747', focal: [0.645, 0.655], zoom: 1.45, subject: [0.31, 0.4, 0.97, 0.97], push: [1, 1.02], ink: 'light',
        text: meal('שנבנית על האש.'),
      },
      m: { layout: 'full', img: '0920', push: [1, 1.05], ink: 'light', text: meal('שנבנית על האש.') },
      cue: { accent: 'swap' },
    },
    {
      id: '04.2',
      len: 45,
      cut: 'hard',
      d: { layout: 'full', img: '527712', push: [1, 1.04], ink: 'light', text: meal('שנפרסת מול העיניים.') },
      // mobile: framed a little tighter and to the right, so his head sits left of the sentence's
      // column (full-bleed it rose into «מול העיניים.»)
      m: {
        layout: 'full', img: '527926', focal: [0.62, 0.52], zoom: 1.12, subject: [0.26, 0.2, 0.98, 0.9], push: [1, 1.05], ink: 'light',
        text: meal('שנפרסת מול העיניים.'),
      },
      cue: { accent: 'swap' },
    },
    {
      id: '04.3',
      len: 45,
      cut: 'hard',
      d: { layout: 'full', img: '528102', push: [1, 1.04], ink: 'light', text: meal('שעוברת מיד ליד.') },
      m: { layout: 'full', img: '0747', push: [1, 1.02], ink: 'light', text: meal('שעוברת מיד ליד.') },
      cue: { accent: 'swap' },
    },
  ],
};

/* ---------- 05 · החצובה (129vh) ---------- */
// 05·2 and 05·3 are composed by the module (triangle gate, centred column on X02);
// their data layouts only carry the cut semantics.
const scene05: SceneDef = {
  id: '05',
  title: 'החצובה',
  cue: { bed: 'pad-embers', level: -22 },
  module: s05,
  frames: [
    {
      id: '05.1',
      len: 45,
      cut: 'black',
      cutMs: 800,
      d: {
        layout: 'full', img: '527839', push: [1, 1.03],
        text: { text: 'עצים. שרשראות.', sub: 'ושעות של סבלנות.', kind: 'line', role: 'heading' },
      },
      // dark type on the bright sky: the chrome goes dark too
      m: { layout: 'full', img: '528219', push: [1, 1.03], ink: 'dark', text: { text: 'עצים. שרשראות.', kind: 'line', role: 'heading' } },
    },
    // match cut of shape: the triangle sits on the tripod legs of 05·1
    { id: '05.2', len: 38, cut: 'hard', d: { layout: 'tri' }, cue: { accent: 'none' } },
    // the triangle opens; silence, no text
    // mobile: 0941 (drawn by the module) is bright under the logotype
    { id: '05.3', len: 46, cut: 'open', cutMs: 1600, d: { layout: 'black' }, m: { layout: 'black', ink: 'dark' }, cue: { accent: 'none' } },
  ],
};

/* ---------- 06 · ארוחה פרטית (140vh) ---------- */
const scene06: SceneDef = {
  id: '06',
  title: 'ארוחה פרטית',
  cue: { bed: 'warm', level: -20 },
  module: s06,
  frames: [
    {
      // a round bowl sits exactly where the lens is
      id: '06.1',
      len: 32,
      cut: 'black',
      cutMs: 800,
      d: { layout: 'porthole', img: '528064', lens: { r: [0.05, 0.27] }, push: [1, 1.02], vignette: 0.3 },
      m: { layout: 'porthole', img: '528064', lens: { r: [0.07, 0.29] }, push: [1, 1.02], vignette: 0.3 },
    },
    {
      id: '06.2',
      len: 36,
      cut: 'hard',
      d: { layout: 'full', img: '528446', push: [1, 1.04], ink: 'dark', text: { text: 'ארוחה פרטית', sub: 'לאורחים שלכם.', kind: 'line', role: 'heading' } },
      m: { layout: 'full', img: '528098', push: [1, 1.05], text: { text: 'ארוחה פרטית', sub: 'לאורחים שלכם.', kind: 'line', role: 'heading' } },
    },
    {
      // frame sequence: the burst is scrubbed by the scroll (s06-frameseq.ts)
      id: '06.3',
      len: 40,
      cut: 'hard',
      d: { layout: 'full', img: '528177', push: [1, 1.03], text: { text: 'כל מנה נבנית מול האורחים.', kind: 'line', role: 'heading' } },
      m: { layout: 'full', img: '0669', push: [1, 1.03], text: { text: 'כל מנה נבנית מול האורחים.', kind: 'line', role: 'heading' } },
    },
    {
      // the first in-flow call to action (the button is the module's)
      id: '06.4',
      len: 32,
      cut: 'hard',
      d: { layout: 'full', img: '528311', push: [1, 1.04] },
      m: { layout: 'full', img: '0713', push: [1, 1.04] },
      cue: { accent: 'cta' },
    },
  ],
};

/* ---------- 07 · דגים (88vh), an interlude ---------- */
const scene07: SceneDef = {
  id: '07',
  title: 'דגים ופירות ים',
  cue: { bed: 'warm-low', level: -22 },
  module: s07,
  frames: [
    {
      // the lens sits on the real eye where it is in the full photo, so 07·2 opens without a jump. A short beat
      // that starts on a lens already wide enough to read as the eye: a pin-point on a black screen for most
      // of the shot read as a dead frame between 06 and «ופירות ים.»
      id: '07.1',
      len: 18,
      cut: 'black',
      cutMs: 600,
      d: { layout: 'porthole', img: '527903', lens: { r: [0.075, 0.16], at: [0.235, 0.49], zoom: 1.5 }, push: [1, 1.03], vignette: 0.3 },
      m: { layout: 'porthole', img: '0957', lens: { r: [0.11, 0.21], at: [0.5, 0.366], zoom: 1.4 }, push: [1, 1.03], vignette: 0.3 },
    },
    {
      id: '07.2',
      len: 30,
      cut: 'open',
      cutMs: 1300,
      d: { layout: 'full', img: '527903', push: [1, 1.03], text: { text: 'דגים.', kind: 'word', role: 'heading' } },
      // mobile: light logotype on the module's short top scrim
      m: { layout: 'full', img: '0957', push: [1, 1.03], ink: 'light', text: { text: 'דגים.', kind: 'word', role: 'heading' } },
    },
    {
      // ends on a still, full photo: scene 08 starts with a hard cut
      id: '07.3',
      len: 40,
      cut: 'hard',
      d: { layout: 'full', img: '527932', push: [1, 1.04], text: { text: 'ופירות ים.', kind: 'word', role: 'heading' } },
      m: { layout: 'full', img: '0945', push: [1, 1.04], text: { text: 'ופירות ים.', kind: 'word', role: 'heading' } },
    },
  ],
};

export const SCENES_04_07: SceneDef[] = [scene04, scene05, scene06, scene07];
