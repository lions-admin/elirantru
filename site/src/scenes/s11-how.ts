import { gsap } from 'gsap';
import { clamp } from '../engine/geom';
import type { EngineApi, FrameEvent, SceneModule } from '../engine/module';
import { buildS11, type S11Dom } from '../ui/s11';

/**
 * 11 · איך זה עובד — plain, readable interface on charcoal ash, driven by the same scroll timeline.
 *
 * The stage stays pinned; the content column is translated by the scroll (one frame, 160vh), so it
 * reads like a normal page while the photo stays put (desktop) or rides above the heading (mobile).
 * Blocks enter with a fade and a few px of travel, scrubbed by their position in the viewport.
 * Keyboard: focusing a control that is off-screen seeks the scroll so the control comes into view.
 */

/** vh at the end of the scene where the content rests (the call to action stays on screen). */
const REST = 24;
/** px a block travels while it fades in */
const TRAVEL = 16;

export default (): SceneModule => {
  let api: EngineApi;
  let dom: S11Dom;
  let bp: 'd' | 'm' = 'd';
  let travel = 0; // px the track can move
  let span = 1; // vh over which it moves
  let y = 0;
  let offs: number[] = [];
  let shown = false;
  let near = false;
  let btn: HTMLElement | null = null;

  const range = () => api.scene('11');

  const layout = () => {
    const { h, bp: b } = api.vp();
    bp = b;
    dom.root.style.setProperty('--u', `${h / 100}px`);
    // the photo: a sticky column on desktop; the first thing in the flow on mobile
    if (bp === 'm') {
      if (dom.photo.parentElement !== dom.track) dom.track.prepend(dom.photo);
    } else if (dom.photo.parentElement !== dom.root) {
      dom.root.prepend(dom.photo);
    }
    dom.fit(bp);
    // measure with the track at rest
    dom.track.style.transform = 'none';
    for (const el of dom.blocks) el.style.transform = 'none';
    const base = dom.track.getBoundingClientRect().top;
    offs = dom.blocks.map((el) => el.getBoundingClientRect().top - base);
    travel = Math.max(0, dom.track.offsetHeight - h);
    span = Math.max(40, range().def.frames[0].len - REST);
    apply(true);
  };

  const apply = (force = false) => {
    const { h } = api.vp();
    dom.track.style.transform = y ? `translate3d(0, ${y.toFixed(2)}px, 0)` : 'none';
    const reduced = api.reduced;
    dom.blocks.forEach((el, i) => {
      if (reduced) {
        if (force || el.style.opacity) {
          el.style.opacity = '';
          el.style.transform = '';
        }
        return;
      }
      const top = offs[i] + y;
      // fully in by ~86% of the viewport height, starting just below the fold
      const t = clamp((h * 0.98 - top) / (h * 0.14), 0, 1);
      const e = 1 - Math.pow(1 - t, 3);
      el.style.opacity = e.toFixed(3);
      el.style.transform = e < 1 ? `translate3d(0, ${((1 - e) * TRAVEL).toFixed(1)}px, 0)` : 'none';
    });
  };

  const show = (instant: boolean) => {
    shown = true;
    const r = dom.root;
    gsap.killTweensOf(r);
    r.style.visibility = 'visible';
    if (instant) r.style.opacity = '1';
    else gsap.to(r, { opacity: 1, duration: api.reduced ? 0.3 : 0.7, delay: api.reduced ? 0.1 : 0.4, ease: 'power1.out' });
    api.invalidate(1500);
  };
  const hide = (instant: boolean) => {
    shown = false;
    const r = dom.root;
    gsap.killTweensOf(r);
    const done = () => {
      if (!shown) r.style.visibility = 'hidden';
    };
    if (instant) {
      r.style.opacity = '0';
      done();
    } else gsap.to(r, { opacity: 0, duration: 0.3, ease: 'power1.in', onComplete: done });
  };

  /** Keyboard / assistive focus on something the column has scrolled away: bring it into view. */
  const onFocus = (e: FocusEvent) => {
    const t = e.target as HTMLElement | null;
    if (!t || !dom.track.contains(t)) return;
    const { h } = api.vp();
    const r = t.getBoundingClientRect();
    const topSafe = h * 0.13;
    const botSafe = h - (bp === 'm' ? 80 : 40);
    let dy = 0;
    if (r.top < topSafe) dy = r.top - topSafe;
    else if (r.bottom > botSafe) dy = r.bottom - botSafe;
    if (!dy || !travel) return;
    const ny = clamp(y - dy, -travel, 0);
    const local = clamp((-ny / travel) * span, 0, span);
    api.seek(range().start + local, api.reduced);
  };

  return {
    ownsText: true,
    margin: 220,

    mount(a) {
      api = a;
      dom = buildS11();
      btn = dom.root.querySelector<HTMLElement>('.s11-btn');
      a.stage.appendChild(dom.root);
      dom.root.addEventListener('focusin', onFocus);
      layout();
      document.fonts?.addEventListener('loadingdone', () => layout());
    },

    resize() {
      layout();
    },

    frame(e: FrameEvent) {
      if (e.to !== null) show(e.instant);
      else if (shown) hide(e.instant);
      if (e.to === null) api.chrome.inFrameCta('11', false);
    },

    update(ctx) {
      if (!near) {
        near = true;
        dom.arm();
        // images load after arming: lay out again once they have sizes
        requestAnimationFrame(layout);
      }
      const p = clamp(ctx.local / span, 0, 1);
      const ny = -travel * p;
      if (Math.abs(ny - y) > 0.05 || ctx.reduced) {
        y = ny;
        apply();
      }
      // the section's own «לתאם ערב» is on screen: the fixed CTAs step aside
      let on = false;
      if (btn && ctx.frame === 0) {
        const r = btn.getBoundingClientRect();
        on = r.bottom > 0 && r.top < ctx.vh;
      }
      api.chrome.inFrameCta('11', on);
    },
  };
};
