import './s03-name.css';
import { gsap } from 'gsap';
import { info } from '../engine/assets';
import { clamp, easeInOut, lerp, place } from '../engine/geom';
import type { EngineApi, FrameEvent, SceneModule } from '../engine/module';
import { composeShot, gradeFor } from '../engine/shots';
import { buildText, enter, exit, hideNow, placeText, showNow, type TextBlock } from '../engine/text';
import type { Bp, Layer, Rect, ShotDef, Vec2 } from '../engine/types';
import { mTop, safeInsets } from './m-safe';
import { blockBox, boxScrimLayer, scrimLayer, SCRIM_PAPER } from '../engine/scrim';

/**
 * 03 · השם — the first slow moment. The name (Bellefair) lands on the calm side,
 * then shrinks into the corner where it stays as the logotype; the CTA appears
 * and stays for the rest of the site.
 *
 * The logotype is the chrome's #logo element (fixed, outside the stage), so the
 * morph hero → corner is a single transform scrubbed by the scroll.
 */
const MORPH = 22; // vh of frame 03.2 over which the name travels to the corner

/**
 * Mobile composition of 527930. Full-bleed, the photo has no room above the head (its top is at
 * 11% of the frame), so the title would sit on his head. The photo is lowered instead: the head
 * starts ~26% down the screen, the photo's top edge dissolves into X01 (the oak bokeh generated as
 * this photo's extension, the desktop plate), and the name and «שף פרטי.» own that band. Only the
 * tablecloth under the board is lost at the bottom; the hands stay above the «לתאם ערב» bar.
 */
const PHOTO = '527930';
const PLATE = 'X01';
/** top of the head, and the point the push-in moves toward (fractions of the photo) */
const HEAD_TOP = 0.112;
const PUSH_AT: Vec2 = [0.55, 0.3];
/** the photo's top edge fades into the plate over this fraction of its height */
const FEATHER = 0.075;
/** centre of the plate window: the canopy right of the trunk */
const PLATE_X = 0.42;

function mGeo(vw: number, vh: number) {
  const a = info(PHOTO);
  const aspect = a.crop[2] / a.crop[3];
  const yh = Math.round(vh * 0.26);
  // covers the width, and reaches the bottom of the screen
  const h = Math.max((vw / aspect) * 1.02, (vh - yh) / (1 - HEAD_TOP));
  const w = h * aspect;
  const x = clamp(vw / 2 - PUSH_AT[0] * w, vw - w, 0);
  return { rect: { x, y: yh - HEAD_TOP * h, w, h } as Rect, yh };
}
const pushed = (r: Rect, p: number, at: Vec2 = PUSH_AT): Rect => {
  const px = r.x + at[0] * r.w;
  const py = r.y + at[1] * r.h;
  return { x: px + (r.x - px) * p, y: py + (r.y - py) * p, w: r.w * p, h: r.h * p };
};

export default (): SceneModule & { assets: (bp: Bp) => string[] } => {
  let api: EngineApi;
  let logo: HTMLAnchorElement;
  let lw: HTMLElement[] = [];
  let sub: TextBlock | null = null;
  const vis = { v: 0 };
  let shown = false;
  let geo = { heroFs: 100, cornerFs: 24, heroR: 0, heroT: 0, cornerR: 0, cornerT: 0, W: 0 };
  let m = 0;
  let mTarget = 0;
  let reducedFade: gsap.core.Timeline | null = null;
  let subOn = false;
  /** the logotype (Bellefair) is kept out of layout until the montage, so the font isn't part of the initial load */
  let nameReady = false;

  const range = () => api.scene('03');
  const shot = (i: number): ShotDef => {
    const f = range().def.frames[i];
    return (api.vp().bp === 'm' && f.m) || f.d;
  };

  /** The paper header's logo size (src/print/styles/components/header.css: 1.375rem, 1.125rem below 26rem). */
  const cornerPx = () => (matchMedia('(max-width: 25.99rem)').matches ? 18 : 22);
  const measure = () => {
    const { w, h, bp } = api.vp();
    measureCore(w, h, bp);
    // the corner form, in em of the (unscaled) name, so that it lands at the header logo's size
    logo.style.setProperty('--corner-em', (cornerPx() / geo.cornerFs).toFixed(4));
    const corner = logo.querySelector<HTMLElement>('.film-logo__corner');
    // its width on screen once in the corner: the sound toggle keeps clear of it (src/sound/toggle.ts)
    if (corner) document.documentElement.style.setProperty('--logo-w', `${Math.round(corner.offsetWidth * (geo.cornerFs / geo.heroFs))}px`);
  };
  const measureCore = (w: number, h: number, bp: Bp) => {
    if (bp === 'm') {
      // full width, centred in the plate band above the lowered photo (mGeo); the glyphs end
      // well above the head (the glyph box runs ~0.1em past the element box at either end)
      const sat = safeInsets().top;
      const { yh } = mGeo(w, h);
      geo.cornerFs = 21;
      logo.style.fontSize = '100px';
      geo.heroFs = Math.min((100 * (w * 0.92)) / logo.offsetWidth, (yh - 40 - sat) / 1.05);
      logo.style.fontSize = `${geo.heroFs}px`;
      geo.W = logo.offsetWidth;
      geo.heroR = (w + geo.W) / 2;
      geo.heroT = Math.max(sat + 0.1 * geo.heroFs + 6, sat + (yh - sat - logo.offsetHeight) / 2 - 4);
      geo.cornerR = w - 18;
      geo.cornerT = sat + 16;
    } else {
      // calm side of the ext layout: right of the photo column
      const col = Math.min(h * (2 / 3), w * 0.5);
      // fills most of the calm side
      geo.cornerFs = 26;
      logo.style.fontSize = '100px';
      geo.heroFs = Math.min((100 * (w - col) * 0.84) / logo.offsetWidth, h * 0.3);
      logo.style.fontSize = `${geo.heroFs}px`;
      geo.W = logo.offsetWidth;
      geo.heroR = w - (w - col - geo.W) / 2;
      geo.heroT = h * 0.42 - logo.offsetHeight / 2;
      geo.cornerR = w - 30;
      geo.cornerT = 22;
    }
  };

  /** the corner form (the paper header's logo: emblem + Frank Ruhl Libre 700) fades in over the last of the morph */
  const CORNER_FADE: [number, number] = [0.82, 1];
  const applyLogo = () => {
    const s = lerp(1, geo.cornerFs / geo.heroFs, m);
    logo.style.setProperty('--k', clamp((m - CORNER_FADE[0]) / (CORNER_FADE[1] - CORNER_FADE[0]), 0, 1).toFixed(3));
    const right = lerp(geo.heroR, geo.cornerR, m);
    const top = lerp(geo.heroT, geo.cornerT, m);
    logo.style.transform = `translate3d(${(right - geo.W).toFixed(2)}px, ${top.toFixed(2)}px, 0) scale(${s.toFixed(4)})`;
    logo.style.opacity = vis.v.toFixed(3);
    logo.style.visibility = vis.v < 0.01 ? 'hidden' : 'visible';
    logo.classList.toggle('is-corner', m > 0.98);
  };

  const buildSub = () => {
    sub?.el.remove();
    const def = shot(1).text;
    if (!def) return;
    sub = buildText(def, 's03-sub');
    sub.el.dataset.frame = range().def.frames[1].id;
    api.textLayer.appendChild(sub.el);
    hideNow(sub);
    placeSub();
  };
  const placeSub = () => {
    if (!sub) return;
    const { w, h, bp } = api.vp();
    const outs = [0, 1].map((t) => composeShot(shot(1), { vw: w, vh: h, t, lb: 0, reduced: api.reduced, key: 's03' }));
    sub.def.at = bp === 'm' ? ['t'] : ['r'];
    if (bp === 'm') sub.def.size = 0.8;
    placeText(sub, outs, w, h);
    if (bp !== 'm') {
      // sit in the calm area under where the name was
      sub.el.style.top = `${Math.round(h * 0.42 - sub.el.offsetHeight * 0.4)}px`;
    } else {
      // centred in the band between the logotype row and the head
      const { yh } = mGeo(w, h);
      const top = mTop();
      const room = yh - 28 - top;
      if (sub.el.offsetHeight > room) {
        // the sub-line keeps its size; the title gives
        const fs = parseFloat(sub.el.style.fontSize);
        const sh = sub.sub ? sub.sub.offsetHeight + parseFloat(getComputedStyle(sub.sub).marginTop) : 0;
        sub.el.style.fontSize = `${Math.max(fs * 0.6, (fs * (room - sh)) / Math.max(sub.el.offsetHeight - sh, 1))}px`;
      }
      sub.el.style.top = `${Math.round(top + Math.max(0, (room - sub.el.offsetHeight) / 2))}px`;
      sub.el.style.left = `${Math.round((w - sub.el.offsetWidth) / 2)}px`;
      sub.el.style.textAlign = 'center';
      if (sub.sub) sub.sub.style.marginInline = 'auto';
    }
  };

  const showName = (instant: boolean) => {
    shown = true;
    gsap.killTweensOf([vis, ...lw]);
    if (instant) {
      vis.v = 1;
      gsap.set(lw, { opacity: 1, x: 0 });
      return;
    }
    vis.v = 1;
    const delay = api.reduced ? 0.6 : 1.05;
    if (api.reduced) {
      gsap.fromTo(lw, { opacity: 0 }, { opacity: 1, duration: 0.8, delay });
    } else {
      gsap.fromTo(
        lw,
        { opacity: 0, x: (_: number, t: HTMLElement) => parseFloat(getComputedStyle(t).fontSize) * 0.25 },
        { opacity: 1, x: 0, duration: 1.1, ease: 'expo.out', stagger: 0.14, delay },
      );
    }
    api.invalidate(2500);
  };
  const hideName = (instant: boolean) => {
    shown = false;
    gsap.killTweensOf([vis, ...lw]);
    if (instant) {
      vis.v = 0;
      return;
    }
    gsap.to(vis, { v: 0, duration: 0.45, ease: 'power1.in' });
  };

  return {
    ownsText: true,
    margin: 1e9, // the logotype and the CTA persist for the rest of the site
    assets: (bp) => (bp === 'm' ? [PLATE] : []),

    compose(ctx, layers) {
      // «אש, דגים ושולחן ארוך בטבע.» (small, dark) crosses the bokeh's dark branches: a soft paper patch under it,
      // in and out with the sub-line itself
      if (sub?.sub && ctx.frame === 1) {
        const k = Math.min(1, (Number(gsap.getProperty(sub.sub, 'opacity')) || 0) / 0.86);
        const g = k > 0.01 ? blockBox(sub, 'sub') : null;
        if (g) layers.push(boxScrimLayer('03.2:subscrim', g.box, 0.9 * g.fs, (ctx.bp === 'm' ? 0.62 : 0.5) * k, SCRIM_PAPER));
      }
      if (ctx.bp !== 'm' || ctx.frame === -1 && (ctx.local < -40 || ctx.local > ctx.len + 40)) return;
      const r = range();
      const { rect } = mGeo(ctx.vw, ctx.vh);
      for (let k = layers.length - 1; k >= 0; k--) {
        const L = layers[k];
        const fi = L.key === '03.1:main' ? 0 : L.key === '03.2:main' ? 1 : -1;
        if (fi < 0) continue;
        const pr = shot(fi).push ?? [1, 1];
        const t = ctx.frame === fi ? ctx.frameT : ctx.frame > fi || ctx.local >= r.frames[fi].end ? 1 : 0;
        const p = ctx.reduced ? pr[0] : lerp(pr[0], pr[1], t);
        const pRect = pushed(rect, p);
        const photo: Layer = { ...L, rect: pRect, uv: place(PHOTO, pRect, { fit: 'contain' }).uv, feather: [0, 0, FEATHER, 0] };
        // the band above the photo shows the plate's canopy at about the photo's scale
        const band: Rect = { x: 0, y: 0, w: ctx.vw, h: Math.ceil(pRect.y + FEATHER * pRect.h + 6) };
        const pi = info(PLATE);
        const sc = (pRect.w * 1.25) / pi.crop[2]; // screen px per plate px
        const uw = ctx.vw / sc / pi.crop[2];
        const uh = band.h / sc / pi.crop[3];
        const plate: Layer = {
          key: `${L.key}:plate`, kind: 'image', asset: PLATE, rect: band,
          uv: { x: clamp(PLATE_X - uw / 2, 0, 1 - uw), y: 0.01, w: uw, h: Math.min(uh, 0.99) },
          opacity: L.opacity, clip: L.clip, grade: gradeFor(PLATE),
        };
        // a pale veil over the band: the dark title and the sub-line read on the bokeh's dark branches
        const veil = scrimLayer(`${L.key}:veil`, ctx.vw, ctx.vh, 't', (band.h + 30) / ctx.vh, 0.56 * L.opacity, '#eee8dc');
        layers.splice(k, 1, plate, photo, { ...veil, clip: L.clip });
      }
    },

    mount(a) {
      api = a;
      logo = a.chrome.logo;
      lw = Array.from(logo.querySelectorAll<HTMLElement>('.logo-w'));
      gsap.set(lw, { opacity: 0 });
      buildSub();
      document.fonts?.addEventListener('loadingdone', () => {
        if (!nameReady) return;
        measure();
        placeSub();
        applyLogo();
      });
    },

    resize() {
      if (nameReady) measure();
      buildSub();
      if (sub && subOn) showNow(sub, api.reduced);
      applyLogo();
    },

    frame(e: FrameEvent) {
      if (e.instant) {
        if (e.to !== null) showName(true);
        return;
      }
      if (e.to !== null && !shown) showName(false);
      if (e.to === null && e.dir === -1) hideName(false);
    },

    update(ctx) {
      if (!nameReady) {
        if (ctx.local < -150) return;
        nameReady = true;
        document.documentElement.classList.add('name-ready');
        measure();
        placeSub();
      }
      const r = range();
      const f2 = r.frames[1].start;
      // after a jump past the scene (skip link) the name is already in the corner
      if (ctx.local >= 0 && !shown && ctx.frame === -1) showName(true);
      if (ctx.reduced) {
        const t = ctx.local >= f2 + MORPH * 0.5 ? 1 : 0;
        if (t !== mTarget) {
          mTarget = t;
          reducedFade?.kill();
          reducedFade = gsap
            .timeline()
            .to(logo, { opacity: 0, duration: 0.3 })
            .call(() => {
              m = t;
              applyLogo();
            })
            .to(logo, { opacity: vis.v, duration: 0.4 });
        }
      } else {
        m = easeInOut(clamp((ctx.local - f2) / MORPH, 0, 1));
      }
      if (!reducedFade?.isActive()) applyLogo();
      // the subtitle takes the name's place once the name has left for the corner
      const want = ctx.local >= f2 + MORPH * 0.8 && ctx.local < ctx.len;
      if (sub && want !== subOn) {
        subOn = want;
        if (want) enter(sub, { reduced: api.reduced });
        else exit(sub, { reduced: api.reduced });
      }
      ctx.local >= f2 + MORPH * (ctx.reduced ? 0.5 : 0.92) ? api.chrome.showCta(true) : api.chrome.showCta(false);
    },
  };
};
