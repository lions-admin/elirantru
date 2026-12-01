import { gsap } from 'gsap';
import { art } from '../data/art';
import { clamp, easeInOut, lerp, place } from '../engine/geom';
import { info } from '../engine/assets';
import type { ComposeCtx, EngineApi, FrameEvent, SceneModule } from '../engine/module';
import { composeShot, gradeFor, openClip } from '../engine/shots';
import type { Bp, Clip, Layer, Rect, ShotDef, Vec2 } from '../engine/types';
import { charcoal, TextRunner } from './s04-07-kit';
import { mTop } from './m-safe';

/**
 * 05 · החצובה — the motif becomes a gate.
 *  05·1  the tripod alone (527839 / 528219), «עצים. שרשראות.»
 *  05·2  hard cut: a triangle sitting exactly on the tripod legs of 05·1 reveals the chef
 *        looking at the camera (0941). Outside the triangle the tripod shot stays, dimmed.
 *        The triangle's edge is the charcoal frame-triangle, mapped onto the legs.
 *  05·3  the triangle opens (1.6s, power2.inOut). Desktop: 0941 whole in a centred column on
 *        X02 / mirrored X02 with soft seams — the same composition the triangle revealed,
 *        so nothing jumps. Mobile: 0941 full. No text; G02 smoke crosses the opening.
 */

/** Leg centre lines of the 05·1 photos, x = a + b·y in fractions of the original image (measured). */
const LEGS: Record<string, { l: [number, number]; r: [number, number] }> = {
  '527839': { l: [0.362, -0.357], r: [0.491, 0.337] },
  '528219': { l: [0.4, -0.583], r: [0.463, 0.767] },
};
/** frame-triangle.png (462×608): apex and base corners of the drawn triangle, px. */
const DRAWN = { w: 462, h: 608, a: [239, 58] as Vec2, bl: [52.5, 554] as Vec2, br: [402.8, 554] as Vec2 };

const PHOTO = '0941';
const PLATE = 'X02';
const smokeId = (bp: Bp) => (bp === 'm' ? 'G02-2x3' : 'G02-3x2');
const OPEN_MS = 1600;
const SMOKE_SPAN = 20;

export default (): SceneModule & { assets: (bp: Bp) => string[] } => {
  let api: EngineApi;
  const text = new TextRunner('05', {
    0: {
      // right of the right leg, over the dark trees
      // the sub-line crosses the lit ground between the legs: a soft patch under it
      d: { x: 0.955, y: 0.33, fs: (vw, vh) => Math.min(vw * 0.068, vh * 0.12), br: 2, box: { op: 0.5, pad: 0.7, part: 'sub' } },
      // dark ink over the bright sky at the top (under the logotype row), on a light veil
      m: {
        x: 0.94, y: 0, yPx: () => mTop(), fs: (vw) => vw * 0.135, maxW: 0.86, ink: 'char', br: 2,
        scrim: { side: 't', extent: 0.3, op: 0.5, color: '#eee8dc' },
      },
    },
  });
  const open = { s: 0 };
  /** Envelope for the cut to/from 06·1 (black, or a fade under reduced motion): the gate
   *  composition is the module's, so it fades itself; `fadeIn` marks a return from 06. */
  const env = { v: 0 };
  let fadeIn = false;
  let tri: HTMLDivElement;

  const range = () => api.scene('05');
  const shot = (i: number, bp: Bp): ShotDef => {
    const f = range().def.frames[i];
    return (bp === 'm' && f.m) || f.d;
  };
  const dom = () => document.documentElement.dataset.renderer === 'dom';

  /** The 05·1 photo as it is at the end of its frame (same uv), and the triangle on its legs. */
  const gate = (vw: number, vh: number, bp: Bp) => {
    const s1 = shot(0, bp);
    const out = composeShot(s1, { vw, vh, t: 1, lb: 0, reduced: api.reduced, key: '05:bd' });
    const main = out.layers.find((l) => l.key.endsWith(':main'))!;
    const uv = main.uv!;
    const toScreen = (p: Vec2): Vec2 => [((p[0] - uv.x) / uv.w) * vw, ((p[1] - uv.y) / uv.h) * vh];
    const g = LEGS[s1.img!];
    const line = (c: [number, number]) => {
      const p0 = toScreen([c[0], 0]);
      const p1 = toScreen([c[0] + c[1], 1]);
      return { p0, p1 };
    };
    const L = line(g.l);
    const R = line(g.r);
    // apex = intersection of the two legs (screen space)
    const inter = (a: Vec2, b: Vec2, c: Vec2, d: Vec2): Vec2 => {
      const den = (a[0] - b[0]) * (c[1] - d[1]) - (a[1] - b[1]) * (c[0] - d[0]);
      const t = ((a[0] - c[0]) * (c[1] - d[1]) - (a[1] - c[1]) * (c[0] - d[0])) / den;
      return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
    };
    const apex = inter(L.p0, L.p1, R.p0, R.p1);
    // below the bottom edge: the drawn base stroke (ragged, ~2% of the height) stays off screen
    const yb = vh * 1.05;
    const at = (q: { p0: Vec2; p1: Vec2 }): Vec2 => {
      const t = (yb - q.p0[1]) / (q.p1[1] - q.p0[1]);
      return [lerp(q.p0[0], q.p1[0], t), yb];
    };
    const pts: [Vec2, Vec2, Vec2] = [apex, at(L), at(R)];
    return { main, pts };
  };

  /** What the triangle reveals: desktop column + plates, mobile 0941 full. Rects already pushed. */
  const inner = (vw: number, vh: number, bp: Bp, push: number, key: string): Layer[] => {
    if (bp === 'm') {
      const rect: Rect = { x: 0, y: 0, w: vw, h: vh };
      const pl = place(PHOTO, rect, { push });
      return [{ key: `${key}:photo`, kind: 'image', asset: PHOTO, rect, uv: pl.uv, opacity: 1, grade: gradeFor(PHOTO) }];
    }
    const a = info(PHOTO);
    const colW = vh * (a.w / a.h);
    const cx = vw / 2;
    const xl = cx - colW / 2;
    const xr = cx + colW / 2;
    const ov = colW * 0.14;
    const P = info(PLATE);
    const Wx = vh * (P.w / P.h);
    const u0 = 0.375 - ov / Wx;
    // the mirrored side uses another stretch of the plate, a little closer, so it isn't a visible mirror image
    const uL = 0.47 - ov / Wx;
    const zL = 1.12;
    const Rr: Rect = { x: xr - ov, y: 0, w: vw - xr + ov, h: vh };
    const Lr: Rect = { x: 0, y: 0, w: xl + ov, h: vh };
    const C: Rect = { x: xl, y: 0, w: colW, h: vh };
    // push about the face
    const fy = (art(PHOTO).faces?.[0]?.[1] ?? 0.25) * vh;
    const pr = (r: Rect): Rect => ({ x: cx + (r.x - cx) * push, y: fy + (r.y - fy) * push, w: r.w * push, h: r.h * push });
    const mirror = !dom();
    const g = gradeFor(PLATE);
    return [
      { key: `${key}:plateR`, kind: 'image', asset: PLATE, rect: pr(Rr), uv: { x: u0, y: 0, w: Rr.w / Wx, h: 1 }, opacity: 1, grade: g },
      {
        key: `${key}:plateL`, kind: 'image', asset: PLATE, rect: pr(Lr),
        uv: mirror
          ? { x: uL + Lr.w / (Wx * zL), y: 0.04, w: -Lr.w / (Wx * zL), h: 1 / zL }
          : { x: uL, y: 0.04, w: Lr.w / (Wx * zL), h: 1 / zL },
        opacity: 1, grade: g,
      },
      { key: `${key}:photo`, kind: 'image', asset: PHOTO, rect: pr(C), uv: { x: 0, y: 0, w: 1, h: 1 }, opacity: 1, grade: gradeFor(PHOTO), feather: [0.13, 0.13, 0, 0] },
    ];
  };

  /** Affine map of the drawn triangle onto the gate triangle (CSS matrix). */
  const placeTri = (pts: [Vec2, Vec2, Vec2]) => {
    const [A, B, C] = pts;
    const u1 = [DRAWN.bl[0] - DRAWN.a[0], DRAWN.bl[1] - DRAWN.a[1]];
    const u2 = [DRAWN.br[0] - DRAWN.a[0], DRAWN.br[1] - DRAWN.a[1]];
    const v1 = [B[0] - A[0], B[1] - A[1]];
    const v2 = [C[0] - A[0], C[1] - A[1]];
    const det = u1[0] * u2[1] - u2[0] * u1[1];
    // inverse of [u1 u2]
    const i00 = u2[1] / det, i01 = -u2[0] / det, i10 = -u1[1] / det, i11 = u1[0] / det;
    const a = v1[0] * i00 + v2[0] * i10;
    const c = v1[0] * i01 + v2[0] * i11;
    const b = v1[1] * i00 + v2[1] * i10;
    const d = v1[1] * i01 + v2[1] * i11;
    const e = A[0] - (a * DRAWN.a[0] + c * DRAWN.a[1]);
    const f = A[1] - (b * DRAWN.a[0] + d * DRAWN.a[1]);
    tri.style.transform = `matrix(${a}, ${b}, ${c}, ${d}, ${e}, ${f})`;
  };

  const grownPts = (pts: [Vec2, Vec2, Vec2], vw: number, vh: number, s: number): [Vec2, Vec2, Vec2] => {
    const c = openClip({ kind: 'tri', pts }, vw, vh, Math.min(s, 0.999)) as Extract<Clip, { kind: 'tri' }>;
    return c.pts;
  };

  const sceneLocal = (ctx: ComposeCtx) => ctx.local;

  return {
    ownsText: true,
    margin: 30,
    assets: (bp) => [PHOTO, smokeId(bp), ...(bp === 'd' ? [PLATE] : [])],

    mount(a) {
      api = a;
      text.mount(a);
      tri = charcoal('frame-triangle', 'k47-tri');
      tri.style.width = `${DRAWN.w}px`;
      tri.style.height = `${DRAWN.h}px`;
      tri.style.color = 'var(--char)';
      a.textLayer.prepend(tri);
    },

    resize() {
      text.resize();
    },

    frame(e: FrameEvent) {
      text.frame(e);
      gsap.killTweensOf(open);
      gsap.killTweensOf(env);
      const reduced = api.reduced;
      if (e.instant) {
        open.s = e.to === 2 ? 1 : 0;
        env.v = 0;
        fadeIn = false;
        return;
      }
      if (e.to === 2 && e.from === 1) {
        open.s = 0;
        gsap.to(open, reduced ? { s: 1, duration: 0.45, ease: 'none' } : { s: 1, duration: OPEN_MS / 1000, ease: 'power2.inOut' });
      } else if (e.to === 1 && e.from === 2) {
        gsap.to(open, reduced ? { s: 0, duration: 0.45, ease: 'none' } : { s: 0, duration: OPEN_MS / 1000, ease: 'power2.inOut' });
      } else if (e.to === 2) {
        open.s = 1;
      } else if (e.to === 1 || e.to === 0) {
        open.s = 0;
      }
      // leaving / re-entering through the next scene's cut (black, or a reduced fade)
      const ms = (e.kind === 'black' ? 800 : 450) / 1000;
      fadeIn = false;
      env.v = 0;
      if (e.to === null && e.from === 2 && e.dir === 1) {
        env.v = 1;
        gsap.to(env, { v: 0, duration: ms * 0.5, ease: 'none' });
      } else if (e.to === 2 && e.from === null && e.dir === -1) {
        fadeIn = true;
        gsap.to(env, { v: 1, duration: ms * 0.5, delay: ms * 0.5, ease: 'none', onComplete: () => void (fadeIn = false) });
      }
      api.invalidate(OPEN_MS + 300);
    },

    compose(ctx, layers) {
      text.compose(ctx, layers);
      const local = sceneLocal(ctx);
      const f2 = range().frames[1].start;
      const f3 = range().frames[2].start;
      const inGate = ctx.frame === 1 || ctx.frame === 2;
      const vis = inGate ? (fadeIn ? env.v : 1) : ctx.frame === -1 && local >= ctx.len ? env.v : 0;
      if (vis > 0.001) {
        const { vw, vh, bp } = ctx;
        const { main, pts } = gate(vw, vh, bp);
        const push = ctx.reduced ? 1 : lerp(1, 1.035, clamp((local - f2) / (ctx.len - f2), 0, 1));
        const s = open.s;
        const out: Layer[] = [];
        if (ctx.reduced) {
          // stills with a fade: the gate (triangle + dimmed tripod) cross-fades to the open frame
          if (s < 0.999) {
            out.push({ ...main, key: '05:bd', opacity: 1 - s }, { key: '05:dim', kind: 'solid', color: '#121110', rect: { x: 0, y: 0, w: vw, h: vh }, opacity: 0.62 * (1 - s) });
            const clip: Clip = { kind: 'tri', pts };
            for (const l of inner(vw, vh, bp, push, '05:in')) out.push({ ...l, clip, opacity: l.opacity * (1 - s) });
          }
          if (s > 0.001) for (const l of inner(vw, vh, bp, push, '05:full')) out.push({ ...l, opacity: l.opacity * s });
        } else {
          const clip = s > 0 ? openClip({ kind: 'tri', pts }, vw, vh, s) : ({ kind: 'tri', pts } as Clip);
          if (clip) {
            out.push({ ...main, key: '05:bd' }, { key: '05:dim', kind: 'solid', color: '#121110', rect: { x: 0, y: 0, w: vw, h: vh }, opacity: 0.62 });
          }
          for (const l of inner(vw, vh, bp, push, '05:in')) out.push({ ...l, clip });
        }
        for (const l of out) layers.push(vis < 1 ? { ...l, opacity: l.opacity * vis } : l);

        // the charcoal triangle on the legs, fading as the gate opens
        const k = (1 - easeInOut(clamp(s * 1.6, 0, 1))) * vis;
        if (k > 0.01) {
          placeTri(ctx.reduced ? pts : grownPts(pts, vw, vh, s));
          tri.style.visibility = 'visible';
          tri.style.opacity = (0.9 * k).toFixed(3);
        } else tri.style.visibility = 'hidden';
      } else if (tri) tri.style.visibility = 'hidden';

      // G02 smoke crosses the opening of the gate (05·2 → 05·3)
      if (ctx.reduced) return;
      const kk = (local - (f3 - SMOKE_SPAN)) / (SMOKE_SPAN * 2);
      if (kk <= 0 || kk >= 1) return;
      const id = smokeId(ctx.bp);
      const op = Math.pow(Math.sin(Math.PI * kk), 0.6) * 0.8;
      const S = 1.35;
      const w = ctx.vw * S;
      const h = ctx.vh * S;
      const rect =
        ctx.bp === 'm'
          ? { x: (ctx.vw - w) / 2, y: lerp(0.3 * ctx.vh, -1.73 * ctx.vh, kk), w, h }
          : { x: lerp(0.35 * ctx.vw, -1.65 * ctx.vw, kk), y: (ctx.vh - h) / 2, w, h };
      const pl = place(id, rect);
      layers.push({ key: '05:smoke', kind: 'image', asset: id, rect, uv: pl.uv, opacity: op, blend: 'screen', grade: gradeFor(id), feather: art(id).feather });
    },
  };
};
