import { gsap } from 'gsap';
import { clamp, easeInOut, lerp } from '../engine/geom';
import type { EngineApi, FrameEvent, SceneModule } from '../engine/module';
import { composeShot } from '../engine/shots';
import { buildText, enter, exit, hideNow, placeText, showNow, type TextBlock } from '../engine/text';
import type { ShotDef } from '../engine/types';

/**
 * 03 · השם — the first slow moment. The name (Bellefair) lands on the calm side,
 * then shrinks into the corner where it stays as the logotype; the CTA appears
 * and stays for the rest of the site.
 *
 * The logotype is the chrome's #logo element (fixed, outside the stage), so the
 * morph hero → corner is a single transform scrubbed by the scroll.
 */
const MORPH = 22; // vh of frame 03.2 over which the name travels to the corner

export default (): SceneModule => {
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

  const measure = () => {
    const { w, h, bp } = api.vp();
    const safeTop = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sat')) || 0;
    if (bp === 'm') {
      // full width above the head
      geo.cornerFs = 21;
      logo.style.fontSize = '100px';
      geo.heroFs = (100 * (w * 0.92)) / logo.offsetWidth;
      logo.style.fontSize = `${geo.heroFs}px`;
      geo.W = logo.offsetWidth;
      geo.heroR = (w + geo.W) / 2;
      geo.heroT = Math.max(safeTop + 6, h * 0.012);
      geo.cornerR = w - 18;
      geo.cornerT = safeTop + 16;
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

  const applyLogo = () => {
    const s = lerp(1, geo.cornerFs / geo.heroFs, m);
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
      sub.el.style.top = `${Math.round(geo.heroT + 30)}px`;
      sub.el.style.left = `${Math.round((w - sub.el.offsetWidth) / 2)}px`;
      sub.el.style.textAlign = 'center';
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
      const want = ctx.local >= f2 + MORPH * 0.8 && ctx.local < ctx.len + 40;
      if (sub && want !== subOn) {
        subOn = want;
        if (want) enter(sub, { reduced: api.reduced });
        else exit(sub, { reduced: api.reduced });
      }
      ctx.local >= f2 + MORPH * (ctx.reduced ? 0.5 : 0.92) ? api.chrome.showCta(true) : api.chrome.showCta(false);
    },
  };
};
