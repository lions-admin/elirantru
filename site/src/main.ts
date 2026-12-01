/**
 * index.html: the film, then the paper page (src/print/page.html, injected at build time) on the same page.
 * The paper page's design system loads first; the film's stylesheet follows and borrows its tokens, fonts and
 * buttons for the film's chrome.
 */
import './print/styles/index.css';
import './print/styles/page.css';
import './styles/main.css';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { bus } from './engine/bus';
import { initLoader } from './engine/assets';
import { Director } from './engine/director';
import { StepNav } from './engine/step-nav';
import { mountAutoplay, type Autoplay } from './engine/autoplay';
import { mountAnchors } from './engine/anchors';
import { env, webglAvailable } from './engine/env';
import { DOMRenderer } from './render/dom';
import { GLRenderer } from './render/gl';
import type { Renderer } from './render/types';
import { Chrome } from './ui/chrome';
import { Ember } from './ui/ember';
import { mountGrain } from './ui/grain';
import { mountSeam } from './ui/seam';
import { mountHint } from './ui/hint';
import { CONFIG } from './data/config';
import { SCENES } from './data/scenes';
import { initChatLauncher } from './chat/launcher';
import { mountSoundToggle } from './sound/toggle';
import { initConsent } from './consent/consent';
import { initHeader } from './print/ui/header';
import { initPrints } from './print/ui/print';
import { initNumerals } from './print/ui/numerals';

gsap.registerPlugin(ScrollTrigger);

declare global {
  interface Window {
    eliran: {
      bus: typeof bus;
      director: Director;
      seek: (p: number) => void;
      state: () => ReturnType<Director['state']>;
      config: typeof CONFIG;
      /** Pause/resume the smooth scroll (used by the chat window); jump to a scroll position (tests). */
      scroll: { pause: () => void; resume: () => void; to: (y: number) => void };
      /** Beat-by-beat navigation (touch) and the timed opening. */
      nav: { busy: () => boolean; step: (dir: 1 | -1) => void; where: () => number; stations: StepNav['stations']; touch: boolean; paperTop: () => number };
      /** The film playing by itself (src/engine/autoplay.ts). */
      autoplay: Autoplay;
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
  // Every a[href="#contact"] opens the AI chat (lazy chunk); see src/chat/launcher.ts. Once, for the whole page.
  initChatLauncher();
  // the paper page's behaviour: its header (transparent at its own top, the menu) and prints with a missing layer
  initHeader();
  initPrints();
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

  // reduced motion: no scroll-jacking at all. No smooth scrolling (the browser's own scroll), no beat-by-beat
  // takeover on touch (native scrolling through the film), and the film's pinned track is shorter (director.ts).
  const lenis = env.reduced
    ? null
    : new Lenis({ lerp: 0.085, wheelMultiplier: 0.85, touchMultiplier: 1.1, smoothWheel: true });
  const stepTouch = env.touch && !env.reduced;
  if (lenis) lenis.on('scroll', ScrollTrigger.update);

  const director = new Director({ scenes: SCENES, stage, track, textLayer, renderer, chrome, ember, lenis });
  director.mount();
  director.init();

  /* ---- touch: one swipe = one beat through the film, native scrolling in the paper page; everywhere: the
     opening plays on time ---- */
  const nav = new StepNav({ director, lenis, touch: stepTouch });
  nav.mount();

  /* ---- the paper page, prepared while the film nears its end (not before: nothing of it may weigh on the
     film's first screen). Its hero picture is lazy in this page; it is fetched from scene 10 on, as are the
     hand-cut numerals. A jump straight to the paper page (skip link, a #hash) prepares it at once. ---- */
  const paper = document.getElementById('paper')!;
  // the seam: the paper page overlaps the film's last screen and the ember opens onto it (src/ui/seam.ts)
  const seam = mountSeam({ director, paper, reduced: env.reduced });
  const stageH = () => seam.resize(stage.getBoundingClientRect().height);
  stageH();
  bus.on('resize', stageH);
  let paperReady = false;
  const preparePaper = () => {
    if (paperReady) return;
    paperReady = true;
    root.classList.add('paper-near');
    const hero = paper.querySelector<HTMLImageElement>('img[data-hero-img]');
    if (hero) {
      hero.loading = 'eager';
      hero.fetchPriority = 'high';
      // decoded ahead, so it is painted the first time the ember opens onto it
      requestAnimationFrame(() => void hero.decode().catch(() => {}));
    }
    initNumerals(paper);
  };
  const near = director.scenes.length - 3; // scene 10: the table
  bus.on('scene:enter', (e) => e.index >= near && preparePaper());

  /* ---- the hand-over: the film's chrome (logotype, «לתאם ערב», sound, hint, progress) leaves once the paper
     page's header has taken its place: the circle of the seam has uncovered the header's logo (where the film's
     corner logo stands), or the page is in place (also after any jump: at once, no cross-fade, so nothing of the
     film lingers over the paper header) ---- */
  const lastShot = director.frames[director.frames.length - 1];
  const paperLogo = paper.querySelector<HTMLElement>('[data-header] .logo');
  const CIRCLE = /circle\(([\d.]+)px at 50% ([\d.]+)px\)/;
  const handedOver = () => {
    if (window.scrollY >= nav.paperTop() - 1) return true;
    const seam = paper.dataset.seam;
    if (seam === 'page' || seam === 'cut-in') return true;
    if (seam !== 'open' || !paperLogo) return false;
    const m = CIRCLE.exec(paper.style.clipPath);
    if (!m) return false;
    // during the hold the page's box starts at the top of the screen: the circle's frame is the viewport's
    const r = +m[1];
    const cx = paper.clientWidth / 2;
    const cy = +m[2];
    const b = paperLogo.getBoundingClientRect();
    const far = Math.hypot(Math.max(Math.abs(b.left - cx), Math.abs(b.right - cx)), Math.max(Math.abs(b.top - cy), Math.abs(b.bottom - cy)));
    return far <= r;
  };

  /* ---- in-page links: every #hash scrolls there, from anywhere, in any order (src/engine/anchors.ts) ---- */
  const anchors = mountAnchors({
    lenis,
    nav,
    paper,
    reduced: env.reduced,
    touch: env.touch,
    prepare: preparePaper,
    onJump: () => chrome.out(handedOver(), true),
  });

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

  /* ---- skip link «דלג לתוכן»: to the top of the paper page, focus on its main (the film's controls are gone the
     same frame: chrome.out, via the anchors' onJump) ---- */
  const main = document.getElementById(CONFIG.skip.target);
  const filmSkip = document.getElementById('film-skip') as HTMLAnchorElement | null;
  let autoplay: Autoplay | null = null;
  const skipToPaper = (e: MouseEvent) => {
    if (!main) return;
    e.preventDefault();
    autoplay?.stop();
    anchors.go(`#${CONFIG.skip.target}`, { smooth: false, focus: false });
    requestAnimationFrame(() => requestAnimationFrame(() => main.focus({ preventScroll: true })));
  };
  // the keyboard skip link and the visible chip «דלג על הסרט» (pointer, touch) go to the same place
  chrome.skip.addEventListener('click', skipToPaper);
  filmSkip?.addEventListener('click', skipToPaper);
  // the CTAs open the chat (launcher.ts, capture phase); without it they jump to #contact in the colophon
  chrome.cta.href = chrome.ctaBar.href = CONFIG.cta.href;
  chrome.cta.textContent = chrome.ctaBar.textContent = CONFIG.cta.label;
  // the film's logotype: back to the start of the film (the paper header's logo leads to the paper page's top)
  chrome.logo.addEventListener('click', (e) => {
    e.preventDefault();
    if (stepTouch) nav.home();
    else if (lenis) lenis.scrollTo(0, { duration: 2.2 });
    else window.scrollTo({ top: 0 });
  });

  /* ---- the hint (after the opening, then whenever the visitor rests on a shot: src/ui/hint.ts), progress ---- */
  root.classList.toggle('touch', env.touch);
  const bar = document.getElementById('progress');
  const barFill = bar?.querySelector('i') as HTMLElement | null;
  const setBar = (ratio: number) => barFill?.style.setProperty('transform', `scaleY(${Math.min(1, Math.max(0, ratio)).toFixed(4)})`);
  setBar(director.p / director.total);
  bus.on('progress', (e) => setBar(e.ratio));
  mountHint({ director, nav, hint: chrome.hint, touch: env.touch, reduced: env.reduced, lastShotStart: lastShot.start });

  /* ---- autoplay: the film plays by itself, station after station, until the paper page; any input hands it to
     the visitor; the pause button (src/engine/autoplay.ts). Off under reduced motion (the button starts it) and
     with ?noauto (the scripted walks). ---- */
  autoplay = mountAutoplay({
    director,
    nav,
    lenis,
    touch: stepTouch,
    reduced: env.reduced,
    start: !env.reduced && !env.noAuto,
    button: document.getElementById('auto') as HTMLButtonElement,
  });
  const hintOpened = nav.onOpened;
  nav.onOpened = () => {
    hintOpened?.();
    autoplay?.opened();
  };
  // desktop: the playback controls follow «לתאם ערב» in the top row
  const ctaW = () => root.style.setProperty('--cta-w', `${Math.round(chrome.cta.offsetWidth) || 132}px`);
  ctaW();
  bus.on('resize', ctaW);
  document.fonts?.ready.then(ctaW);

  mountGrain(document.getElementById('grain')!, env.reduced);

  /* ---- sound: off by default; the toggle lazy-loads src/sound/engine.ts (Tone.js) ---- */
  const sound = mountSoundToggle(chrome.soundSlot, {
    bus,
    scene: (id) => director.api.scene(id),
    state: () => director.state(),
    reduced: env.reduced,
    avoid: () => [chrome.logo, chrome.cta, chrome.ctaBar, chrome.skip, document.getElementById('film-ctl'), document.querySelector<HTMLElement>('.ec-launcher, [data-chat-launcher]')],
  });

  gsap.ticker.lagSmoothing(0);
  gsap.ticker.add((time) => {
    lenis?.raf(time * 1000);
    director.tick(performance.now());
    ember.apply();
    seam.tick();
    chrome.out(handedOver());
  });
  /* past the opening (scene 00) once: the consent banner, if it is still waiting, folds into its strip; the bottom
     text of every shot is placed above that strip, and again without it once the visitor has chosen */
  const pastOpening = () => {
    if (!root.classList.contains('film-past-open') && director.state().scene !== '00') root.classList.add('film-past-open');
  };
  pastOpening();
  bus.on('progress', pastOpening);
  addEventListener('consent:layout', () => director.relayout());

  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  /* a #hash in the address on arrival (a shared link to a section): straight there, no film on the way (the
     browser's own jump was undone by the scroll to the top above); else the first screen is never a still: the
     ember, then «קודם, האש.» by itself */
  const arrival = location.hash.length > 1 && location.hash !== '#top' ? location.hash : '';
  if (arrival && anchors.go(arrival, { smooth: false })) {
    // once fonts and pictures above the target have settled, land on it again unless the visitor has moved
    const landed = window.scrollY;
    const again = () => {
      if (Math.abs(window.scrollY - landed) < 2) anchors.go(arrival, { smooth: false, focus: false });
    };
    document.fonts?.ready.then(() => requestAnimationFrame(again));
    window.addEventListener('load', () => requestAnimationFrame(again), { once: true });
  }
  window.setTimeout(() => nav.playOpening(), env.reduced ? 0 : 100);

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
      to: (y: number) => (lenis ? lenis.scrollTo(y, { immediate: true, force: true }) : window.scrollTo(0, y)),
    },
    nav: { busy: () => nav.busy(), step: (d) => nav.step(d), where: () => nav.where(), stations: nav.stations, touch: env.touch, paperTop: () => nav.paperTop() },
    sound,
    autoplay: autoplay!,
  };
  // cookie consent: window.eliran.consent (merged, after the object above) and the banner on a first visit
  initConsent();
}

boot();
