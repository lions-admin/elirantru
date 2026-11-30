import { gsap } from 'gsap';
import { bus } from '../engine/bus';
import type { EngineApi, FrameEvent, SceneModule } from '../engine/module';
import { composeShot } from '../engine/shots';
import { smooth } from '../engine/geom';
import { buildText, placeText, type TextBlock } from '../engine/text';
import { ShotScrims, type ScrimSpec } from './shot-scrim';
import { mBottom } from './m-safe';
import { blockBox, boxScrimLayer } from '../engine/scrim';
import type { Anchor, ShotDef } from '../engine/types';

/**
 * 10 · השולחן — the pace slows; one sentence builds a word per cut:
 * «ובסוף,» · «כולם» · «סביב» · «שולחן אחד.»
 *
 * The module owns the scene's text: a single block holding the whole sentence (so the
 * words already on screen never move when the next one arrives), broken into fixed lines
 * per breakpoint, low on the screen over a soft scrim (a subtitle band). Each frame shows the
 * words up to its own; the block is placed per frame clear of faces (engine placeText). With
 * the same anchor in every frame it stays put; if a frame's anchor differs, the old words
 * dissolve and come back in the new place before the new word enters.
 */

/** Break a text block's line before the given word indices (removes the joining spaces). */
export function breakLines(b: TextBlock, before: number[]) {
  for (const i of before) {
    const w = b.words[i];
    if (!w) continue;
    const prev = w.previousSibling;
    if (prev && prev.nodeType === Node.TEXT_NODE) prev.remove();
    w.before(document.createElement('br'));
  }
}

/** Words visible per frame (ובסוף, | כולם | סביב | שולחן אחד.). */
const COUNT = [1, 2, 3, 5];
const BREAKS = { d: [3], m: [1, 3] };
// mobile: the sentence's three lines end above the skip link and the bar (m-safe), so a smaller
// size keeps the block low, under the faces (10·2: the chef standing at the head of the table)
const SIZE = { d: 0.74, m: 1.0 };

interface Spot {
  left: number;
  top: number;
  fs: number;
  at: Anchor;
}

/** Height of the scrim band (fraction of the stage, from the bottom) and its strength. */
const SCRIM = { h: 0.56, op: 0.62 };
/** Mobile: the sentence crosses the chef's white shirt in 10·3 / 10·4, so the band is a little firmer. */
const SCRIM_M = { h: 0.56, op: 0.74 };

/**
 * The logotype on busy foliage (desktop 10·2–10·4: leaves and branches; mobile 10·2: a dark
 * branch across bright sky): a short charcoal top scrim, shared by the desktop frames so it stays
 * put across their fades (as scene 04's text scrim). Mobile 10·3 / 10·4 have plain bright sky
 * under the logotype instead: dark ink there (scenes-08-10.ts), no scrim.
 */
const TOP_D: ScrimSpec = { side: 't', extent: 0.2, op: 0.5 };
const TOP_M: ScrimSpec = { side: 't', extent: 0.15, op: 0.55 };

export default (): SceneModule => {
  let api: EngineApi;
  let b: TextBlock | null = null;
  let spots: Spot[] = [];
  let cur: Spot | null = null;
  let shown = 0;
  /** delayed steps of the last cut: a newer cut cancels them (they would re-show old words) */
  let pend: gsap.core.Tween[] = [];
  const scrims = new ShotScrims('10', { 1: { d: TOP_D, m: TOP_M }, 2: { d: TOP_D }, 3: { d: TOP_D } });

  const shot = (i: number): ShotDef => {
    const f = api.scene('10').def.frames[i];
    return (api.vp().bp === 'm' && f.m) || f.d;
  };
  const em = () => (cur ? cur.fs : 80);

  const build = () => {
    b?.el.remove();
    const { bp } = api.vp();
    const text = api.scene('10').def.frames.map((f) => f.d.text?.text ?? '').join(' ');
    b = buildText({ text, kind: 'line', role: 'heading', size: SIZE[bp] }, 's10');
    breakLines(b, BREAKS[bp]);
    b.el.style.visibility = 'hidden';
    b.el.dataset.frames = api.scene('10').def.frames.map((f) => f.id).join(' ');
    api.textLayer.appendChild(b.el);
    gsap.set(b.words, { opacity: 0 });
    measure();
  };

  /** Where the block sits in each frame (sizes are the same in all four). */
  const measure = () => {
    if (!b) return;
    const { w, h } = api.vp();
    spots = api.scene('10').def.frames.map((_, i) => {
      const s = shot(i);
      const outs = [0, 1].map((t) => composeShot(s, { vw: w, vh: h, t, lb: 0, reduced: api.reduced, key: `s10-${i}` }));
      b!.def.at = s.text?.at;
      const at = placeText(b!, outs, w, h);
      const left = parseFloat(b!.el.style.left);
      let top = parseFloat(b!.el.style.top);
      // mobile: the whole sentence (all lines) ends above the skip link and the bar (m-safe)
      if (api.vp().bp === 'm') top = Math.min(top, mBottom(h, 'full') - b!.el.offsetHeight);
      const fs = parseFloat(b!.el.style.fontSize);
      return { left, top, fs, at };
    });
    if (cur) {
      const i = spots.findIndex((s) => s.at === cur!.at);
      apply(spots[Math.max(0, i)]);
    }
  };

  const apply = (s: Spot) => {
    if (!b) return;
    cur = s;
    b.el.style.left = `${Math.round(s.left)}px`;
    b.el.style.top = `${Math.round(s.top)}px`;
    b.el.style.fontSize = `${s.fs}px`;
    b.el.style.textAlign = s.at === 'l' || s.at === 'tl' || s.at === 'bl' ? 'left' : 'right';
  };
  const same = (a: Spot | null, s: Spot) => !!a && Math.abs(a.left - s.left) < 1 && Math.abs(a.top - s.top) < 1;

  const show = (els: HTMLElement[], delay = 0) => {
    if (!els.length) return;
    gsap.killTweensOf(els);
    if (api.reduced) {
      gsap.fromTo(els, { opacity: 0, x: 0 }, { opacity: 1, duration: 0.5, delay });
      els.forEach((e) => e.style.setProperty('--wg', '380'));
      return;
    }
    gsap.fromTo(els, { opacity: 0, x: em() * 0.32 }, { opacity: 1, x: 0, duration: 0.8, ease: 'expo.out', stagger: 0.1, delay });
    els.forEach((e) => {
      const wv = { v: 300 };
      e.style.setProperty('--wg', '300');
      gsap.to(wv, { v: 420, duration: 0.45, ease: 'sine.inOut', delay: delay + 0.4, onUpdate: () => e.style.setProperty('--wg', wv.v.toFixed(0)) });
    });
  };
  /** Words that were already on screen come back in place (no travel). */
  const restore = (els: HTMLElement[], delay = 0) => {
    if (!els.length) return;
    gsap.killTweensOf(els);
    els.forEach((e) => e.style.setProperty('--wg', api.reduced ? '380' : '420'));
    gsap.fromTo(els, { opacity: 0, x: 0 }, { opacity: 1, duration: api.reduced ? 0.4 : 0.6, ease: 'power1.out', delay });
  };
  const hide = (els: HTMLElement[], dur = 0.2) => {
    if (!els.length) return;
    gsap.killTweensOf(els);
    gsap.to(els, { opacity: 0, x: api.reduced ? 0 : -em() * 0.12, duration: api.reduced ? 0.3 : dur, ease: 'power2.in' });
  };
  const setNow = (n: number) => {
    if (!b) return;
    b.words.forEach((w, i) => {
      gsap.killTweensOf(w);
      gsap.set(w, { opacity: i < n ? 1 : 0, x: 0 });
      w.style.setProperty('--wg', api.reduced ? '380' : '420');
    });
    shown = n;
  };

  return {
    ownsText: true,
    margin: 20,

    mount(a) {
      api = a;
      scrims.mount(a);
      build();
    },

    compose(ctx, layers) {
      // the subtitle band: fades in with the scene, out as it ends
      const k = smooth(-2, 6, ctx.local) * (1 - smooth(ctx.len - 3, ctx.len + 3, ctx.local));
      if (k <= 0.001) return;
      const sc = ctx.bp === 'm' ? SCRIM_M : SCRIM;
      const h = ctx.vh * sc.h;
      layers.push({
        key: 's10:scrim', kind: 'solid', color: '#0b0a09',
        rect: { x: 0, y: ctx.vh - h, w: ctx.vw, h }, opacity: sc.op * k, feather: [0, 0, 1, 0],
      });
      // mobile: the first line («ובסוף,») sits where the band thins out; a soft patch under the sentence
      if (ctx.bp === 'm' && b && shown > 0) {
        const g = blockBox(b);
        if (g) layers.push(boxScrimLayer('s10:box', g.box, 0.45 * g.fs, 0.4 * k, '#0b0a09'));
      }
      scrims.compose(ctx, layers);
    },

    resize() {
      const n = shown;
      const at = cur;
      build();
      if (at && n && b) {
        b.el.style.visibility = 'visible';
        setNow(n);
      }
    },

    frame(e: FrameEvent) {
      scrims.frame(e);
      for (const t of pend) t.kill();
      pend = [];
      if (!b) return;
      if (e.to === null) {
        hide(b.words, 0.3);
        shown = 0;
        return;
      }
      // the luma grids may have arrived since the last measure
      measure();
      const s = spots[e.to];
      const n = COUNT[e.to];
      b.el.style.visibility = 'visible';
      if (e.instant) {
        apply(s);
        setNow(n);
        return;
      }
      const fromN = e.from === null ? 0 : shown;
      const wait = e.kind === 'fade' || e.kind === 'black' ? 0.55 : e.kind === 'radial' ? 0.2 : 0;
      const land = () => bus.emit('text', { scene: '10', frame: `10.${e.to! + 1}`, text: b!.words.slice(0, n).map((w) => w.textContent).join(' '), dir: e.dir });
      if (same(cur, s) || fromN === 0) {
        apply(s);
        if (n > fromN) {
          show(b.words.slice(fromN, n), wait);
          pend.push(gsap.delayedCall(wait + 0.4, land));
        } else hide(b.words.slice(n));
      } else {
        // the block moves: old words out, back in at the new spot, then the new word
        const keep = Math.min(fromN, n);
        hide(b.words.slice(0, fromN), 0.22);
        pend.push(gsap.delayedCall(0.24, () => {
          apply(s);
          gsap.set(b!.words.slice(keep), { opacity: 0 });
          restore(b!.words.slice(0, keep), Math.max(0, wait - 0.24));
          if (n > keep) show(b!.words.slice(keep, n), Math.max(0, wait - 0.24) + 0.35);
          pend.push(gsap.delayedCall(wait + 0.6, land));
        }));
      }
      shown = n;
      api.invalidate(1500);
    },
  };
};
