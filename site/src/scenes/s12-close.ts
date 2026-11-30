import { art } from '../data/art';
import { bus } from '../engine/bus';
import { clamp, easeInOut, lerp, place, refLen, smooth } from '../engine/geom';
import type { ComposeCtx, EngineApi, FrameEvent, SceneModule } from '../engine/module';
import { composeShot, gradeFor } from '../engine/shots';
import { buildText, enter, exit, hideNow, placeText, showNow, type TextBlock } from '../engine/text';
import type { Bp, Rect, ShotDef, Vec2 } from '../engine/types';
import { breakLines } from './s10-table';
import { mTop } from './m-safe';
import { blockBox, boxScrimLayer } from '../engine/scrim';

/**
 * 12 · סגירה — a mirror of the opening, and the hand-over to the paper page.
 *
 *   00  point → sentence          01  point → lens (G01) → photo in the lens → open to full
 *   12·2  full photo → contracts into the lens → G01 in the lens → lens closes, glow dims → point
 *   12·3  the point opens onto the paper page: its first screen (header and hero), held in place over the stage,
 *         is revealed by a circle that grows from the point (src/ui/seam.ts). The point stays lit until the
 *         circle covers it.
 *
 * 12·1 is drawn from the data (ext on charcoal / full); this module adds the sentence and composes 12·2
 * (scrubbed by the scroll, starting exactly from 12·1's last picture).
 */

/** The lens closes on his laughing face. */
const ON: Vec2 = [0.515, 0.37];
const g01 = (bp: Bp) => (bp === 'm' ? 'G01-2x3' : 'G01-3x2');
/** Lens radius when it holds the ember (same as the end of 01·1). */
const LENS = { d: 0.14, m: 0.24 };

export default (): SceneModule & { assets: (bp: Bp) => string[] } => {
  let api: EngineApi;
  let b: TextBlock | null = null;
  let textOn = false;

  const range = () => api.scene('12');
  const shot = (i: number): ShotDef => {
    const f = range().def.frames[i];
    return (api.vp().bp === 'm' && f.m) || f.d;
  };
  const dotD = () => {
    const { w, h } = api.vp();
    return Math.max(12, Math.min(w, h) * 0.02);
  };
  const centre = () => {
    const { w, h } = api.vp();
    return { x: w / 2, y: h / 2, d: dotD() };
  };
  /* ---------- 12·1 sentence ---------- */
  const buildSentence = () => {
    b?.el.remove();
    const def = shot(0).text!;
    const bp = api.vp().bp;
    b = buildText({ ...def, role: 'heading', size: bp === 'm' ? 1.22 : 1.06 }, 's12');
    breakLines(b, [2]);
    b.el.dataset.frame = range().def.frames[0].id;
    api.textLayer.appendChild(b.el);
    hideNow(b);
    placeSentence();
  };
  const placeSentence = () => {
    if (!b) return;
    const { w, h } = api.vp();
    const outs = [0, 1].map((t) => composeShot(shot(0), { vw: w, vh: h, t, lb: 0, reduced: api.reduced, key: 's12' }));
    placeText(b, outs, w, h);
    b.el.style.textAlign = 'right';
    if (api.vp().bp === 'm') fitAboveHead(outs.flatMap((o) => o.faces));
  };
  /**
   * Mobile: «בואו נקבע» / «ערב.» under the logotype row; the first line ends above his head,
   * the short second line sits right of it (the head is in the middle of the frame).
   */
  const fitAboveHead = (faces: Rect[]) => {
    if (!b || !faces.length) return;
    const el = b.el;
    const top = mTop();
    const headTop = Math.min(...faces.map((f) => f.y));
    el.style.top = `${Math.round(top)}px`;
    const headR = Math.max(...faces.map((f) => f.x + f.w));
    const right = api.vp().w * 0.94;
    const line1 = b.words[0];
    const last = b.words[b.words.length - 1];
    const fs = parseFloat(el.style.fontSize);
    // glyph-box bottoms of the two lines and the second line's width, per px of font size
    const k1 = (line1.offsetTop + line1.offsetHeight) / fs;
    const k2 = (last.offsetTop + last.offsetHeight) / fs;
    const kw = last.offsetWidth / fs;
    // line 1 always ends above the head; line 2 either ends above it too, or sits right of it
    const f1 = (headTop - 16 - top) / k1;
    const f2 = (headTop - 16 - top) / k2;
    const fBeside = (right - (headR + 18)) / kw;
    const fit = Math.min(fs, f1, Math.max(f2, fBeside));
    el.style.fontSize = `${fit}px`;
    // keep the right edge where the placer put it
    el.style.left = `${Math.round(right - el.offsetWidth)}px`;
  };

  /* ---------- 12·2 lens ---------- */
  /** Geometry of the closing lens at progress u (0..1 through 12·2). */
  const lensAt = (ctx: ComposeCtx, u: number) => {
    const { vw, vh, bp } = ctx;
    const end = composeShot(shot(0), { vw, vh, t: 1, lb: 0, reduced: ctx.reduced, key: '12.1' });
    const L0 = end.layers.find((l) => l.key === '12.1:main');
    const mid: Vec2 = [vw / 2, vh / 2];
    const r1 = LENS[bp] * refLen(vw, vh);
    if (!L0 || !L0.uv) return null;
    // where the face is on screen at the end of 12·1
    const C: Vec2 = [L0.rect.x + ((ON[0] - L0.uv.x) / L0.uv.w) * L0.rect.w, L0.rect.y + ((ON[1] - L0.uv.y) / L0.uv.h) * L0.rect.h];
    const R = L0.rect;
    const r0 = Math.max(
      Math.hypot(C[0] - R.x, C[1] - R.y), Math.hypot(C[0] - R.x - R.w, C[1] - R.y),
      Math.hypot(C[0] - R.x, C[1] - R.y - R.h), Math.hypot(C[0] - R.x - R.w, C[1] - R.y - R.h),
    ) + 2;
    if (ctx.reduced) {
      // no travel and no closing: the ember sits in a still lens and fades out under the point
      const c = smooth(0.4, 0.7, u);
      return { L0, C: mid, r: r1, a: 1, g: 1, c, op: 1 - c, mid, r1, point: smooth(0.5, 0.7, u) };
    }
    const a = easeInOut(clamp(u / 0.5, 0, 1));
    const g = smooth(0.36, 0.58, u);
    const c = easeInOut(clamp((u - 0.56) / 0.44, 0, 1));
    const cen: Vec2 = [lerp(C[0], mid[0], a), lerp(C[1], mid[1], a)];
    const r = u < 0.56 ? lerp(r0, r1, a) : lerp(r1, 0, c);
    return { L0, C, r, a, g, c, op: lerp(1, 0.62, c), mid: cen, r1, point: -1 };
  };

  const progress = (ctx: ComposeCtx, i: number) => {
    const f = range().frames[i];
    return clamp((ctx.local - f.start) / (f.end - f.start), 0, 1);
  };

  return {
    ownsText: true,
    margin: 10,
    assets: (bp) => [g01(bp)],

    mount(a) {
      api = a;
      buildSentence();
    },

    resize() {
      buildSentence();
      if (textOn && b) showNow(b, api.reduced);
    },

    frame(e: FrameEvent) {
      const ember = api.ember;
      // 12·1 sentence
      if (b) {
        const want = e.to === 0;
        if (want !== textOn) {
          textOn = want;
          if (e.instant) want ? showNow(b, api.reduced) : hideNow(b);
          else if (want) {
            placeSentence();
            enter(b, { reduced: api.reduced, delay: e.from === null ? 0.5 : 0.15, onLand: () => bus.emit('text', { scene: '12', frame: '12.1', text: b!.def.text, dir: e.dir }) });
          } else exit(b, { reduced: api.reduced });
        }
      }
      // the point: centred as the lens closes on it (12·2), where 12·3 opens the paper page
      if (e.to === 1 || (e.to === 2 && e.from !== 1)) ember.go(centre);
    },

    compose(ctx, layers) {
      // 12·1: a soft patch under the sentence (on a phone its short second line sits on his bright shirt and the sky)
      if (ctx.frame === 0 && b && ctx.bp === 'm') {
        const g = blockBox(b);
        if (g) layers.push(boxScrimLayer('12.1:tscrim', g.box, 0.5 * g.fs, 0.42));
      }
      if (ctx.frame !== 1) return;
      const u = progress(ctx, 1);
      const s = lensAt(ctx, u);
      if (!s) return;
      const { vw, vh } = ctx;
      const vp: Rect = { x: 0, y: 0, w: vw, h: vh };
      const dx = s.mid[0] - s.C[0];
      const dy = s.mid[1] - s.C[1];
      const clip = { kind: 'circle' as const, cx: s.mid[0], cy: s.mid[1], r: Math.max(s.r, 0) };
      if (s.r <= 0.3) return;
      if (s.g < 1) {
        layers.push({
          ...s.L0,
          key: '12.2:photo',
          rect: { ...s.L0.rect, x: s.L0.rect.x + (ctx.reduced ? 0 : dx), y: s.L0.rect.y + (ctx.reduced ? 0 : dy) },
          clip,
          lens: s.a,
          opacity: 1 - s.g,
        });
      }
      if (s.g > 0) {
        const id = g01(ctx.bp);
        const pl = place(id, vp, { focal: art(id).focal, anchor: [s.mid[0] / vw, s.mid[1] / vh], exact: true });
        const gr = gradeFor(id);
        // the glow dims in the shader: the white point rises and the layer fades with the lens
        layers.push({
          key: '12.2:ember',
          kind: 'image',
          asset: id,
          rect: vp,
          uv: pl.uv,
          clip,
          opacity: s.g * s.op,
          grade: { ...gr, white: gr.white * lerp(1, 1.9, s.c) },
          lens: 1,
        });
      }
      layers.push({ key: '12.2:vig', kind: 'vignette', rect: vp, opacity: 0.4 * s.a });
    },

    update(ctx) {
      const ember = api.ember;
      if (ctx.frame === 1) {
        const s = lensAt(ctx, progress(ctx, 1));
        if (!s) return;
        // the point comes back as the lens becomes smaller than it (01·1 in reverse)
        const d = ember.last.d || dotD();
        ember.fade = s.point >= 0 ? s.point : 1 - smooth(d * 0.45, d * 1.8, s.r);
      } else if (ctx.frame === 2) {
        // 12·3: the point stays lit; the paper page opening over the stage covers it
        ember.fade = 1;
      }
    },
  };
};
