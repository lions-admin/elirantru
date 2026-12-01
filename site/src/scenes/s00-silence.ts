import { gsap } from 'gsap';
import { bus } from '../engine/bus';
import type { EngineApi, FrameEvent, SceneModule } from '../engine/module';
import { buildText, type TextBlock } from '../engine/text';

/**
 * 00 · שקט — black; one breathing ember point; the first sentence builds word by
 * word. On "האש" the point travels into the sentence and becomes its full stop.
 * «קודם,» comes in with the ember at once (FIRST_S), at the very top of the film too: the first screen is never
 * a black page that looks as if it were still loading.
 */
/** seconds from mount to «קודם,» (the ember fades in from 0.05s) */
const FIRST_S = 0.3;
export default (): SceneModule => {
  let api: EngineApi;
  let b: TextBlock;
  let per: HTMLElement;
  let words: HTMLElement[] = [];
  /** the frame of this scene on screen (null: elsewhere) */
  let cur: number | null = null;
  /** «קודם,» has had its moment (FIRST_S after mount): from now on it is part of 00·1 too */
  let first = false;

  const dotD = () => {
    const { w, h } = api.vp();
    return Math.max(12, Math.min(w, h) * 0.02);
  };
  const center = () => {
    const { w, h } = api.vp();
    return { x: w / 2, y: h / 2, d: dotD() };
  };
  const period = () => {
    const r = per.getBoundingClientRect();
    const s = api.stage.getBoundingClientRect();
    return { x: r.left - s.left + r.width / 2, y: r.top - s.top + r.height / 2, d: r.width };
  };

  const layout = () => {
    const { w, h, bp } = api.vp();
    // as large as one line allows (ART: clamp(4rem, 18vw, 22rem))
    let fs = bp === 'm' ? w * 0.2 : Math.min(w * 0.16, h * 0.3, 352);
    b.el.style.fontSize = `${fs}px`;
    const maxW = w * (bp === 'm' ? 0.9 : 0.84);
    if (b.el.offsetWidth > maxW) {
      fs *= maxW / b.el.offsetWidth;
      b.el.style.fontSize = `${fs}px`;
    }
    b.el.style.left = `${Math.round((w - b.el.offsetWidth) / 2)}px`;
    b.el.style.top = `${Math.round((h - b.el.offsetHeight) / 2)}px`;
  };

  const em = () => parseFloat(b.el.style.fontSize) || 100;

  const show = (els: HTMLElement[], delay = 0) => {
    gsap.killTweensOf(els);
    els.forEach((e) => (e.dataset.dir = 'in'));
    if (els.length) b.el.style.visibility = 'visible';
    if (api.reduced) {
      gsap.to(els, { opacity: 1, x: 0, duration: 0.5, delay });
      els.forEach((e) => e.style.setProperty('--wg', '380'));
      return;
    }
    gsap.fromTo(els, { opacity: 0, x: em() * 0.32 }, { opacity: 1, x: 0, duration: 0.7, ease: 'expo.out', stagger: 0.08, delay });
    els.forEach((e) => {
      const wv = { v: 300 };
      e.style.setProperty('--wg', '300');
      gsap.to(wv, { v: 420, duration: 0.4, ease: 'sine.inOut', delay: delay + 0.35, onUpdate: () => e.style.setProperty('--wg', wv.v.toFixed(0)) });
    });
  };
  const hide = (els: HTMLElement[], dur = 0.16) => {
    gsap.killTweensOf(els);
    els.forEach((e) => (e.dataset.dir = 'out'));
    gsap.to(els, { opacity: 0, x: api.reduced ? 0 : -em() * 0.18, duration: api.reduced ? 0.3 : dur, ease: 'power2.in' });
  };
  const set = (vis: boolean[]) => {
    b.el.style.visibility = vis.some(Boolean) ? 'visible' : 'hidden';
    words.forEach((w, i) => {
      gsap.killTweensOf(w);
      gsap.set(w, { opacity: vis[i] ? 1 : 0, x: 0 });
      w.style.setProperty('--wg', api.reduced ? '380' : '420');
    });
  };

  return {
    ownsText: true,
    margin: 30,

    mount(a) {
      api = a;
      const def = a.scene('00').def.frames[2].d.text!;
      b = buildText({ ...def, role: 'heading' }, 's00');
      words = b.words;
      // the block shows in 00·1 (once «קודם,» is in), 00·2 («קודם,») and 00·3; the engine hides it anywhere else
      b.el.dataset.frames = a.scene('00').def.frames.map((f) => f.id).join(' ');
      // the full stop is the ember: replace the glyph with a placeholder the ember lands on
      const last = words[words.length - 1];
      last.textContent = last.textContent!.replace(/\.$/, '');
      per = document.createElement('span');
      per.className = 'per';
      last.appendChild(per);
      a.textLayer.appendChild(b.el);
      set([false, false]);
      layout();
      // the face arrives after mount (the opening can be on screen before it): size and centre again with it
      document.fonts?.addEventListener('loadingdone', layout);
      void document.fonts?.ready.then(layout);
      a.ember.go(center);
      // the point is there from the first frames: the first screen never looks empty
      gsap.to(a.ember.op, { v: 1, duration: a.reduced ? 0.4 : 1.1, ease: 'sine.out', delay: 0.05 });
      // …and the first word follows it in at once, whether or not the opening has started to play
      gsap.delayedCall(a.reduced ? 0 : FIRST_S, () => {
        first = true;
        if (cur !== null && gsap.getProperty(words[0], 'opacity') !== 1) show([words[0]]);
      });
    },

    resize() {
      layout();
    },

    frame(e: FrameEvent) {
      const ember = api.ember;
      cur = e.to;
      // not on screen and not on its way in (a word still entering is not started again)
      const off = (w: HTMLElement) => gsap.getProperty(w, 'opacity') !== 1 && !(gsap.isTweening(w) && w.dataset.dir === 'in');
      if (e.instant) {
        set([e.to !== null && (e.to >= 1 || first), e.to === 2]);
        if (e.to === 2) ember.go(period);
        else if (e.to !== null) ember.go(center);
        return;
      }
      switch (e.to) {
        case 0:
          // back to the very top: «קודם,» stays (it is part of the first screen)
          if (first && off(words[0])) show([words[0]]);
          if (gsap.getProperty(words[1], 'opacity') !== 0 || words[1].dataset.dir === 'in') hide([words[1]]);
          ember.go(center, 0.6);
          break;
        case 1:
          if (e.from !== 0) {
            hide([words[1]]);
            ember.go(center, 0.8, 'power3.inOut', 0.05);
          }
          if (off(words[0])) show([words[0]]);
          break;
        case 2:
          if (e.from === null) {
            // back from the lens
            show(words.filter((w) => gsap.getProperty(w, 'opacity') !== 1));
            ember.go(period, 0.8, 'power3.inOut', 0.1);
          } else {
            const lead = e.from === 0 && off(words[0]);
            if (lead) show([words[0]]);
            show([words[1]], lead ? 0.12 : 0);
            ember.go(period, api.reduced ? 0 : 0.95, 'power3.inOut', 0.3);
          }
          bus.emit('text', { scene: '00', frame: '00.3', text: b.def.text, dir: e.dir });
          break;
        case null:
          if (e.dir === 1) hide(words, 0.45);
          break;
      }
    },
  };
};
