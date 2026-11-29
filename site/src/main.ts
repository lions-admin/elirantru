import './styles/main.css';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { bus } from './engine/bus';
import { initLoader } from './engine/assets';
import { Director } from './engine/director';
import { env, webglAvailable } from './engine/env';
import { DOMRenderer } from './render/dom';
import { GLRenderer } from './render/gl';
import type { Renderer } from './render/types';
import { Chrome } from './ui/chrome';
import { Ember } from './ui/ember';
import { mountGrain } from './ui/grain';
import { CONFIG } from './data/config';
import { SCENES } from './data/scenes';
import { initChatLauncher } from './chat/launcher';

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

  /* ---- skip link: jumps to the configured end of the intro ---- */
  const skipP = () => {
    const r = director.api.scene(CONFIG.skip.scene);
    return CONFIG.skip.at === 'end' ? r.end - 0.01 : r.start;
  };
  chrome.skip.addEventListener('click', (e) => {
    e.preventDefault();
    director.seek(skipP(), true);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const target = director.bp === 'm' ? chrome.ctaBar : chrome.cta;
        target.focus({ preventScroll: true });
      }),
    );
  });
  const goTo = (sel: string) => (e: Event) => {
    const el = document.querySelector<HTMLElement>(sel);
    if (!el) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(el, { duration: 1.6 });
    else el.scrollIntoView({ behavior: env.reduced ? 'auto' : 'smooth' });
    el.focus({ preventScroll: true });
  };
  chrome.cta.href = chrome.ctaBar.href = CONFIG.cta.href;
  chrome.cta.textContent = chrome.ctaBar.textContent = CONFIG.cta.label;
  chrome.cta.addEventListener('click', goTo(CONFIG.cta.href));
  chrome.ctaBar.addEventListener('click', goTo(CONFIG.cta.href));
  chrome.logo.addEventListener('click', (e) => {
    e.preventDefault();
    if (lenis) lenis.scrollTo(0, { duration: 2.2 });
    else window.scrollTo({ top: 0 });
  });

  /* ---- scroll hint (the vertical line), skip visibility, chrome ink over the page ---- */
  const after = document.getElementById('content')!;
  const hintTimer = window.setTimeout(() => root.classList.add('hint-on'), 3400);
  bus.on('progress', (e) => {
    if (e.p > 2) {
      clearTimeout(hintTimer);
      root.classList.remove('hint-on');
    }
    root.classList.toggle('skip-off', e.p >= skipP() - 1);
  });

  mountGrain(document.getElementById('grain')!, env.reduced);

  gsap.ticker.lagSmoothing(0);
  gsap.ticker.add((time) => {
    lenis?.raf(time * 1000);
    director.tick(performance.now());
    ember.apply();
    chrome.overrideInk(after.getBoundingClientRect().top < 64 ? 'light' : null);
  });

  document.fonts?.ready.then(() => ScrollTrigger.refresh());

  window.eliran = {
    bus,
    director,
    seek: (p: number) => director.seek(p, true),
    state: () => director.state(),
    config: CONFIG,
    scroll: { pause: () => lenis?.stop(), resume: () => lenis?.start() },
  };
}

boot();
