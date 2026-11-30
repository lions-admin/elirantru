import './styles/main.css';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { bus } from './engine/bus';
import { initLoader } from './engine/assets';
import { Director } from './engine/director';
import { StepNav } from './engine/step-nav';
import { env, webglAvailable } from './engine/env';
import { DOMRenderer } from './render/dom';
import { GLRenderer } from './render/gl';
import type { Renderer } from './render/types';
import { Chrome } from './ui/chrome';
import { Ember } from './ui/ember';
import { mountFooter } from './ui/footer';
import { mountGrain } from './ui/grain';
import { CONFIG } from './data/config';
import { SCENES } from './data/scenes';
import { initChatLauncher } from './chat/launcher';
import { mountSoundToggle } from './sound/toggle';

gsap.registerPlugin(ScrollTrigger);

declare global {
  interface Window {
    eliran: {
      bus: typeof bus;
      director: Director;
      seek: (p: number) => void;
      state: () => ReturnType<Director['state']>;
      config: typeof CONFIG;
      /** Pause/resume the smooth scroll (used by the chat window). */
      scroll: { pause: () => void; resume: () => void };
      /** Beat-by-beat navigation (touch) and the timed opening. */
      nav: { busy: () => boolean; step: (dir: 1 | -1) => void; where: () => number; stations: StepNav['stations']; touch: boolean };
      /** The sound toggle (Tone.js loads only after the first press). */
      sound: ReturnType<typeof mountSoundToggle>;
    };
  }
}

function boot() {
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);
  const root = document.documentElement;
  root.classList.add('js');
  // Every a[href="#contact"] opens the AI chat (lazy chunk); see src/chat/launcher.ts.
  initChatLauncher();
  root.classList.toggle('reduced', env.reduced);

  initLoader();
  const stage = document.getElementById('stage')!;
  const track = document.getElementById('track')!;
  const textLayer = document.getElementById('text-layer')!;

  let renderer: Renderer;
  let gl: GLRenderer | null = null;
  if (webglAvailable()) {
    try {
      gl = new GLRenderer();
      renderer = gl;
    } catch {
      renderer = new DOMRenderer();
    }
  } else renderer = new DOMRenderer();
  stage.prepend(renderer.el);
  root.dataset.renderer = renderer.kind;

  const chrome = new Chrome();
  const ember = new Ember(stage);
  stage.insertBefore(ember.el, textLayer);

  const lenis = env.reduced
    ? null
    : new Lenis({ lerp: 0.085, wheelMultiplier: 0.85, touchMultiplier: 1.1, smoothWheel: true });
  if (lenis) lenis.on('scroll', ScrollTrigger.update);

  const director = new Director({ scenes: SCENES, stage, track, textLayer, renderer, chrome, ember, lenis });
  director.mount();
  director.init();

  /* ---- touch: one swipe = one beat; everywhere: the opening plays on time ---- */
  const footer = mountFooter();
  const nav = new StepNav({ director, lenis, touch: env.touch, footer, free: [{ scene: CONFIG.skip.scene, tail: 24 }] });
  nav.mount();

  if (gl) {
    gl.onLost = () => {
      const dom = new DOMRenderer();
      gl!.el.replaceWith(dom.el);
      director.renderer = dom;
      dom.resize();
      root.dataset.renderer = 'dom';
      director.invalidate(1000);
    };
  }

  const setBp = () => {
    root.classList.toggle('bp-m', director.bp === 'm');
    root.classList.toggle('bp-d', director.bp === 'd');
  };
  setBp();
  bus.on('resize', setBp);

  /* ---- skip link «דלג לתוכן»: jumps to CONFIG.skip (scene 11, the readable section) ---- */
  const skipP = () => {
    const r = director.api.scene(CONFIG.skip.scene);
    return CONFIG.skip.at === 'end' ? r.end - 0.01 : r.start + 0.5;
  };
  chrome.skip.addEventListener('click', (e) => {
    e.preventDefault();
    director.seek(skipP(), true);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        // the scene's section (a focus target that is not itself a control); Tab continues inside it
        const target = document.querySelector<HTMLElement>(`[data-scene="${CONFIG.skip.scene}"]`) ?? (director.bp === 'm' ? chrome.ctaBar : chrome.cta);
        target.focus({ preventScroll: true });
      }),
    );
  });
  // the CTAs open the chat (launcher.ts, capture phase); without it they jump to #contact in the footer
  chrome.cta.href = chrome.ctaBar.href = CONFIG.cta.href;
  chrome.cta.textContent = chrome.ctaBar.textContent = CONFIG.cta.label;
  chrome.logo.addEventListener('click', (e) => {
    e.preventDefault();
    if (env.touch) nav.home();
    else if (lenis) lenis.scrollTo(0, { duration: 2.2 });
    else window.scrollTo({ top: 0 });
  });

  /* ---- the hint (after the opening, until the first beat), progress, skip visibility ---- */
  const hintLabel = chrome.hint.querySelector('span');
  if (hintLabel) hintLabel.textContent = env.touch ? 'החליקו למעלה' : 'גללו';
  root.classList.toggle('touch', env.touch);
  const opened = nav.stations[0].p;
  let beat = false;
  // fallback when the opening was cut short (desktop: a click or key before it finished)
  let hintTimer = window.setTimeout(() => !beat && root.classList.add('hint-on'), 4200);
  const endHint = () => {
    beat = true;
    clearTimeout(hintTimer);
    root.classList.remove('hint-on');
  };
  nav.onOpened = () => {
    clearTimeout(hintTimer);
    if (!beat) hintTimer = window.setTimeout(() => !beat && root.classList.add('hint-on'), env.reduced ? 300 : 700);
  };
  nav.onBeat = endHint;
  const bar = document.getElementById('progress');
  const barFill = bar?.querySelector('i') as HTMLElement | null;
  const setBar = (ratio: number) => barFill?.style.setProperty('transform', `scaleY(${Math.min(1, Math.max(0, ratio)).toFixed(4)})`);
  setBar(director.p / director.total);
  bus.on('progress', (e) => {
    if (e.p > opened + 3) endHint();
    setBar(e.ratio);
    root.classList.toggle('skip-off', e.p >= skipP() - 1);
  });

  mountGrain(document.getElementById('grain')!, env.reduced);

  /* ---- sound: off by default; the toggle lazy-loads src/sound/engine.ts (Tone.js) ---- */
  const sound = mountSoundToggle(chrome.soundSlot, {
    bus,
    scene: (id) => director.api.scene(id),
    state: () => director.state(),
    reduced: env.reduced,
    avoid: () => [chrome.logo, chrome.cta, chrome.ctaBar, chrome.skip, document.querySelector<HTMLElement>('.ec-launcher, [data-chat-launcher]')],
  });

  gsap.ticker.lagSmoothing(0);
  gsap.ticker.add((time) => {
    lenis?.raf(time * 1000);
    director.tick(performance.now());
    ember.apply();
    const ft = footer.getBoundingClientRect().top;
    chrome.overrideInk(ft < 64 ? 'light' : null);
    bar?.classList.toggle('off', ft < window.innerHeight * 0.92);
  });

  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  // the first screen is never a still: the ember, then «קודם, האש.» by itself
  window.setTimeout(() => nav.playOpening(), env.reduced ? 0 : 250);

  window.eliran = {
    bus,
    director,
    seek: (p: number) => director.seek(p, true),
    state: () => director.state(),
    config: CONFIG,
    scroll: {
      pause: () => {
        lenis?.stop();
        nav.pause();
      },
      resume: () => {
        lenis?.start();
        nav.resume();
      },
    },
    nav: { busy: () => nav.busy(), step: (d) => nav.step(d), where: () => nav.where(), stations: nav.stations, touch: env.touch },
    sound,
  };
}

boot();
