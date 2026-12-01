import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type Lenis from 'lenis';
import { bus } from './bus';
import { loader } from './assets';
import { breakpoint, env } from './env';
import { clamp, easeOut, lerp } from './geom';
import { cutEase, cutMs, mixShots } from './mix';
import type { ComposeCtx, EngineApi, SceneModule, SceneRange } from './module';
import { lumaUnder } from './luma';
import { bandRect, composeShot } from './shots';
import { blockBox, boxScrimLayer, SCRIM_CHAR, SCRIM_PAPER } from './scrim';
import { buildText, enter, exit, hideNow, placeText, showNow, type TextBlock } from './text';
import type { Bp, CutKind, FrameDef, Layer, SceneDef, ShotDef, ShotOut } from './types';
import type { Renderer } from '../render/types';
import type { Chrome } from '../ui/chrome';
import type { Ember } from '../ui/ember';

/** Reduced motion: share of the film's normal scroll length (px per vh unit). */
const REDUCED_TRACK = 0.5;

/** How long the text of the shot just left may stay while it plays its exit (ms). */
const LEAVE_MS = 520;

const isOn = (el: HTMLElement) => el.style.visibility !== 'hidden';

const ownCache = new WeakMap<HTMLElement, { src: string; ids: string[] }>();
/** Shot ids a text element belongs to (data-frames / data-frame), or null for non-text elements. */
function owners(el: HTMLElement): string[] | null {
  const src = el.dataset.frames ?? el.dataset.frame;
  if (!src) return null;
  const c = ownCache.get(el);
  if (c && c.src === src) return c.ids;
  const ids = src.split(/\s+/).filter(Boolean);
  ownCache.set(el, { src, ids });
  return ids;
}

/** Remove a text element now: no tween may bring it back. */
function forceHide(el: HTMLElement) {
  const parts = el.querySelectorAll<HTMLElement>('.w, .tx-sub');
  gsap.killTweensOf([el, ...parts]);
  if (parts.length) gsap.set(parts, { opacity: 0 });
  el.style.visibility = 'hidden';
}

interface Flat {
  def: FrameDef;
  scene: number;
  idx: number;
  start: number;
  end: number;
}

interface Transition {
  kind: CutKind;
  a: number;
  b: number;
  dir: 1 | -1;
  st: { s: number };
  tween: gsap.core.Tween | null;
}

export interface DirectorOpts {
  scenes: SceneDef[];
  stage: HTMLElement;
  track: HTMLElement;
  textLayer: HTMLElement;
  renderer: Renderer;
  chrome: Chrome;
  ember: Ember;
  lenis: Lenis | null;
}

export class Director {
  readonly scenes: SceneDef[];
  readonly frames: Flat[] = [];
  readonly ranges: SceneRange[] = [];
  readonly modules: (SceneModule | null)[] = [];
  readonly total: number;
  readonly tl: gsap.core.Timeline;
  p = 0;
  private lastP = -1;
  private cur = -1;
  private curScene = -1;
  private trans: Transition | null = null;
  private lb = { v: 0, aspect: 2.39 };
  private lbTween: gsap.core.Tween | null = null;
  private flash = { v: 0, color: '#8e2433' };
  private texts = new Map<string, TextBlock>();
  /** the running exit → enter chain of the engine's own text */
  private textTl: gsap.core.Timeline | null = null;
  /** the shot just left: its text may finish its exit until `until` */
  private leaving: { id: string; until: number } | null = null;
  private dirtyUntil = 0;
  private U = 1;
  private vw = 1;
  private vh = 1;
  bp: Bp = 'd';
  private st!: ScrollTrigger;
  readonly api: EngineApi;
  renderer: Renderer;

  constructor(private o: DirectorOpts) {
    this.scenes = o.scenes;
    this.renderer = o.renderer;
    let at = 0;
    o.scenes.forEach((s, si) => {
      const start = at;
      const fr: { start: number; end: number }[] = [];
      s.frames.forEach((f, fi) => {
        this.frames.push({ def: f, scene: si, idx: fi, start: at, end: at + f.len });
        fr.push({ start: at - start, end: at + f.len - start });
        at += f.len;
      });
      this.ranges.push({ def: s, index: si, start, end: at, frames: fr });
    });
    this.total = at;
    this.tl = gsap.timeline({ paused: true });
    this.tl.set({}, {}, this.total);

    const self = this;
    this.api = {
      bus,
      stage: o.stage,
      textLayer: o.textLayer,
      chrome: o.chrome,
      ember: o.ember,
      tl: this.tl,
      scene: (id: string) => {
        const r = self.ranges.find((x) => x.def.id === id);
        if (!r) throw new Error(`scene ${id}`);
        return r;
      },
      vp: () => ({ w: self.vw, h: self.vh, bp: self.bp }),
      reduced: env.reduced,
      seek: (p: number, immediate = true) => self.seek(p, immediate),
      invalidate: (ms = 600) => self.invalidate(ms),
    };
    this.modules = o.scenes.map((s) => (s.module ? s.module() : null));
  }

  /* ---------- setup ---------- */

  mount() {
    this.measure();
    for (const m of this.modules) m?.mount?.(this.api);
    this.buildTexts();
    this.st = ScrollTrigger.create({
      trigger: this.o.track,
      start: 'top top',
      end: () => `+=${this.total * this.U}`,
      invalidateOnRefresh: true,
    });
    loader.onLoad((id) => {
      this.invalidate(200);
      if (this.frames.some((_, i) => this.shot(i).img === id && this.shot(i).text)) this.placeAllTexts();
      if (this.cur >= 0 && this.shot(this.cur).img === id) this.o.chrome.setInk(this.inkFor(this.cur));
    });
    ScrollTrigger.addEventListener('refreshInit', () => this.measure());
    ScrollTrigger.addEventListener('refresh', () => this.onResized());
  }

  private measure() {
    const r = this.o.stage.getBoundingClientRect();
    this.vw = Math.max(1, Math.round(r.width));
    this.vh = Math.max(1, Math.round(r.height));
    // reduced motion: the film's pinned track is half as long (no long scroll-jacked stretch; every shot is still
    // there, cut by a short fade instead of moved through)
    this.U = (this.vh / 100) * (env.reduced ? REDUCED_TRACK : 1);
    this.o.track.style.height = `${this.total * this.U + this.vh}px`;
    // measured: the CSS placeholder length (main.css, before the first measure) no longer applies
    this.o.track.style.minHeight = '0px';
    loader.need = { w: this.vw, h: this.vh };
  }

  private onResized() {
    const bp = breakpoint(this.vw, this.vh);
    this.renderer.resize(this.vw, this.vh);
    if (bp !== this.bp) {
      this.bp = bp;
      this.buildTexts();
      const keep = this.cur;
      this.cur = -1;
      this.trans = null;
      if (keep >= 0) this.go(keep, true);
    } else {
      this.placeAllTexts();
    }
    for (const m of this.modules) m?.resize?.(this.api);
    this.preload();
    bus.emit('resize', { w: this.vw, h: this.vh, bp: this.bp });
    this.invalidate(300);
  }

  /**
   * Place the texts again for the same viewport: the room at the bottom of the screen changed (the consent
   * strip came or went, src/consent/banner.ts), so the bottom lines move with it.
   */
  relayout() {
    this.placeAllTexts();
    for (const m of this.modules) m?.resize?.(this.api);
    this.invalidate(300);
  }

  init() {
    const bp = breakpoint(this.vw, this.vh);
    // texts were built in mount() before the breakpoint was known: rebuild them for mobile
    if (bp !== this.bp) {
      this.bp = bp;
      this.buildTexts();
    }
    this.renderer.resize(this.vw, this.vh);
    this.readP();
    this.go(this.frameAt(this.p), true);
    bus.emit('ready', { renderer: this.renderer.kind, reduced: env.reduced, bp: this.bp });
  }

  /* ---------- helpers ---------- */

  shot(i: number): ShotDef {
    const f = this.frames[i].def;
    return (this.bp === 'm' && f.m) || f.d;
  }

  private frameAt(p: number) {
    const fs = this.frames;
    for (let i = 0; i < fs.length; i++) if (p < fs[i].end) return i;
    return fs.length - 1;
  }

  private frameT(i: number) {
    const f = this.frames[i];
    return clamp((this.p - f.start) / (f.end - f.start), 0, 1);
  }

  private out(i: number, t = this.frameT(i)): ShotOut {
    const s = this.shot(i);
    const o = composeShot(s, { vw: this.vw, vh: this.vh, t, lb: this.lb.v, reduced: env.reduced, key: this.frames[i].def.id });
    // a soft patch under the shot's text, where its data asks for one (engine/scrim.ts)
    const sc = s.text?.scrim;
    const b = sc ? this.texts.get(this.frames[i].def.id) : undefined;
    if (sc && b && b.el.dataset.scrim === '1') {
      const g = blockBox(b, sc.part);
      const char = b.el.dataset.ink ? b.el.dataset.ink === 'char' : s.text?.ink === 'char';
      if (g) o.layers.push(boxScrimLayer(`${this.frames[i].def.id}:tscrim`, g.box, (sc.pad ?? 0.6) * g.fs, sc.op, sc.color ?? (char ? SCRIM_PAPER : SCRIM_CHAR)));
    }
    return o;
  }

  invalidate(ms = 600) {
    this.dirtyUntil = Math.max(this.dirtyUntil, performance.now() + ms);
  }

  private readP() {
    const prog = this.st ? this.st.progress : 0;
    this.p = clamp(prog * this.total, 0, this.total);
  }

  /** Called on every seek (step navigation stops its own move when something else jumps). */
  onSeek: ((p: number) => void) | null = null;

  seek(p: number, immediate = true) {
    this.onSeek?.(p);
    const y = this.o.track.offsetTop + clamp(p, 0, this.total) * this.U;
    if (this.o.lenis) this.o.lenis.scrollTo(y, { immediate, force: true });
    else window.scrollTo({ top: y, behavior: immediate ? 'auto' : 'smooth' });
  }

  /** Jump to p and show it at once, without a cut (the opening under reduced motion). */
  snapTo(p: number) {
    this.seek(p, true);
    ScrollTrigger.update();
    this.readP();
    this.go(this.frameAt(this.p), true);
    this.invalidate(300);
  }

  /** Scroll position (px) of a vh position — for links. */
  scrollY(p: number) {
    return this.o.track.offsetTop + p * this.U;
  }

  /* ---------- assets ---------- */

  sceneAssets(si: number): string[] {
    const s = this.scenes[si];
    if (!s) return [];
    const ids = new Set<string>();
    for (const f of s.frames) {
      const sh = (this.bp === 'm' && f.m) || f.d;
      if (sh.img) ids.add(sh.img);
      if (sh.plate) ids.add(sh.plate);
      if (sh.overlay) ids.add(sh.overlay.img);
    }
    const m = this.modules[si] as (SceneModule & { assets?: (bp: Bp) => string[] }) | null;
    for (const id of m?.assets?.(this.bp) ?? []) ids.add(id);
    return [...ids];
  }

  /** The active scene loads itself and preloads only the next one. */
  private preload() {
    const si = Math.max(0, this.curScene);
    loader.preload(this.sceneAssets(si), true);
    loader.preload(this.sceneAssets(si + 1));
    // Charcoal masks are not first-screen weight: fetched from scene 02 on (04–06 masks); CSS keeps them
    // hidden until ready.
    const root = document.documentElement;
    if (si >= 2 && !root.classList.contains('gfx-ready'))
      void loader.preloadGfx(['stroke-line', 'frame-triangle', 'frame-circle']).then(() => root.classList.add('gfx-ready'));
  }

  /* ---------- text ---------- */

  private ownsText(si: number) {
    return !!this.modules[si]?.ownsText;
  }

  private buildTexts() {
    for (const b of this.texts.values()) b.el.remove();
    this.texts.clear();
    this.textTl?.kill();
    this.textTl = null;
    this.frames.forEach((f, i) => {
      if (this.ownsText(f.scene)) return;
      const def = this.shot(i).text;
      if (!def) return;
      const b = buildText(def);
      b.el.style.visibility = 'hidden';
      b.el.dataset.frame = f.def.id;
      this.o.textLayer.appendChild(b.el);
      this.texts.set(f.def.id, b);
    });
    this.placeAllTexts();
  }

  private placeAllTexts() {
    this.frames.forEach((f, i) => {
      const b = this.texts.get(f.def.id);
      if (!b) return;
      const lbFull = { ...this.shot(i) };
      const save = this.lb.v;
      if (lbFull.letterbox) this.lb.v = 1; // place inside the opened band
      const outs = [this.out(i, 0), this.out(i, 1)];
      this.lb.v = save;
      placeText(b, outs, this.vw, this.vh);
    });
  }

  /**
   * Text of a cut: the old block plays out, then the new one enters. Root cause of the stuck
   * words on mobile: this chain used to be fire-and-forget (`exit().call(enter)`), so when a fling
   * crossed several shots inside one exit (≈0.2s) every pending callback still fired later and
   * entered its word — the shot it belonged to was long gone and nothing hid it again. Now the
   * chain is one owned timeline that every new cut kills first, only a block actually on screen
   * may play an exit, and every other engine block is hidden at once.
   */
  private textGo(from: number, to: number, dir: 1 | -1, instant: boolean) {
    this.textTl?.kill();
    this.textTl = null;
    const toB = this.texts.get(this.frames[to].def.id) ?? null;
    let fromB = from >= 0 ? this.texts.get(this.frames[from].def.id) ?? null : null;
    if (fromB && !isOn(fromB.el)) fromB = null;
    for (const b of this.texts.values()) if (b !== toB && b !== fromB && isOn(b.el)) hideNow(b);
    const reduced = env.reduced;
    const land = () => bus.emit('text', { scene: this.scenes[this.frames[to].scene].id, frame: this.frames[to].def.id, text: toB!.def.text, dir });
    if (instant) {
      if (fromB && fromB !== toB) hideNow(fromB);
      if (toB) showNow(toB, reduced);
      return;
    }
    if (fromB === toB) return;
    // swap pattern: same prefix → only the tail changes
    if (fromB && toB && fromB.def.kind === 'swap' && toB.def.kind === 'swap' && fromB.prefix && fromB.prefix === toB.prefix) {
      const tl = exit(fromB, { reduced, only: fromB.tail });
      tl.call(() => {
        hideNow(fromB!);
        if (this.textTl === tl) this.textTl = enter(toB, { reduced, only: toB.tail, onLand: land });
      });
      this.textTl = tl;
      return;
    }
    if (fromB) {
      const tl = exit(fromB, { reduced });
      if (toB)
        tl.call(() => {
          if (this.textTl === tl) this.textTl = enter(toB, { reduced, onLand: land });
        });
      this.textTl = tl;
    } else if (toB) {
      this.textTl = enter(toB, { reduced, delay: this.cutDelay(to), onLand: land });
    }
  }

  /**
   * The text invariant, checked on every tick for every text element in the text layer (the
   * engine's blocks and the ones scene modules draw): an element that does not belong to the
   * current shot is removed at once — tweens killed, words cleared, hidden — whatever its owner
   * is doing. The only exception is the shot just left, for LEAVE_MS after the cut, so its
   * exit can play, and only until the current shot's own text shows. Ownership is declared on
   * the element: `data-frame="02.4"` or `data-frames="10.1 10.2 10.3 10.4"`.
   */
  private enforceText(now: number) {
    const kids = this.o.textLayer.children;
    const cur = this.frames[this.cur].def.id;
    const leave = this.leaving && now < this.leaving.until ? this.leaving.id : null;
    let curOn = false;
    for (let i = 0; i < kids.length; i++) {
      const el = kids[i] as HTMLElement;
      const own = owners(el);
      if (own && own.includes(cur) && !(leave && own.includes(leave)) && isOn(el)) curOn = true;
    }
    for (let i = 0; i < kids.length; i++) {
      const el = kids[i] as HTMLElement;
      const own = owners(el);
      if (!own || own.includes(cur) || !isOn(el)) continue;
      if (leave && !curOn && own.includes(leave)) continue;
      forceHide(el);
    }
  }

  /** Text waits for the picture on slow cuts. */
  private cutDelay(i: number) {
    const k = this.frames[i].def.cut ?? 'hard';
    if (k === 'black' || k === 'open' || k === 'fade') return (cutMs(k, this.frames[i].def.cutMs) / 1000) * 0.6;
    return 0;
  }

  /* ---------- cuts ---------- */

  private go(to: number, instant = false) {
    const from = this.cur;
    if (to === from) return;
    const dir: 1 | -1 = from < 0 || to > from ? 1 : -1;
    const skipped = from < 0 ? 0 : Math.abs(to - from) - 1;
    let kind: CutKind = instant ? 'none' : dir > 0 ? this.frames[to].def.cut ?? 'hard' : this.frames[from].def.cut ?? 'hard';
    let ms = instant ? 0 : cutMs(kind, (dir > 0 ? this.frames[to] : this.frames[from]).def.cutMs);
    if (skipped > 0 && kind === 'open') kind = 'fade';
    if (env.reduced && !instant) {
      kind = 'fade';
      ms = 450;
    }
    // finish any running cut
    if (this.trans?.tween) this.trans.tween.kill();
    this.trans = null;
    const fFrom = from >= 0 ? this.frames[from] : null;
    const fTo = this.frames[to];
    this.cur = to;
    this.leaving = fFrom && !instant ? { id: fFrom.def.id, until: performance.now() + LEAVE_MS } : null;

    // scenes
    if (fTo.scene !== this.curScene) {
      if (this.curScene >= 0) bus.emit('scene:leave', { scene: this.scenes[this.curScene].id, index: this.curScene, dir });
      this.curScene = fTo.scene;
      const sd = this.scenes[fTo.scene];
      bus.emit('scene:enter', { scene: sd.id, index: fTo.scene, dir, cue: sd.cue });
      this.preload();
    }

    if (ms > 0 && kind !== 'hard' && kind !== 'none') {
      const t: Transition = { kind, a: Math.min(from, to), b: Math.max(from, to), dir, st: { s: 0 }, tween: null };
      if (from < 0) t.a = -1;
      let peaked = false;
      const sceneId = this.scenes[fTo.scene].id;
      if (kind === 'radial') bus.emit('radial', { scene: sceneId, frame: fTo.def.id, phase: 'start', dir });
      t.tween = gsap.to(t.st, {
        s: 1,
        duration: ms / 1000,
        ease: cutEase[kind],
        onUpdate: () => {
          if (!peaked && t.st.s >= 0.5) {
            peaked = true;
            if (kind === 'radial') bus.emit('radial', { scene: sceneId, frame: fTo.def.id, phase: 'peak', dir });
            if (fTo.def.flash) this.doFlash(fTo, dir);
          }
        },
        onComplete: () => {
          if (kind === 'radial') bus.emit('radial', { scene: sceneId, frame: fTo.def.id, phase: 'end', dir });
          if (this.trans === t) this.trans = null;
          this.invalidate(100);
        },
      });
      this.trans = t;
    } else if (fTo.def.flash && !instant) {
      this.doFlash(fTo, dir);
    }

    // letterbox
    const target = this.shot(to).letterbox ? 1 : 0;
    if (this.shot(to).letterbox) this.lb.aspect = this.shot(to).letterbox!;
    if (instant || env.reduced) {
      this.lbTween?.kill();
      this.lb.v = target;
    } else if ((this.lbTween ? (this.lbTween.vars as { v: number }).v : this.lb.v) !== target) {
      this.lbTween?.kill();
      this.lbTween = gsap.to(this.lb, { v: target, duration: 0.9, ease: 'expo.inOut' });
    }

    // modules
    const fe = (si: number) => ({
      from: fFrom && fFrom.scene === si ? fFrom.idx : null,
      to: fTo.scene === si ? fTo.idx : null,
      dir,
      kind,
      instant,
    });
    const touched = new Set([fTo.scene, fFrom?.scene ?? fTo.scene]);
    for (const si of touched) this.modules[si]?.frame?.(fe(si), this.api);

    this.textGo(from, to, dir, instant);
    this.o.chrome.setInk(this.inkFor(to));

    bus.emit('cut', {
      scene: this.scenes[fTo.scene].id,
      frame: fTo.def.id,
      from: fFrom?.def.id ?? null,
      kind,
      ms,
      dir,
      skipped,
      reduced: env.reduced,
      cue: fTo.def.cue,
    });
    this.invalidate(ms + 200);
  }

  /**
   * Chrome (logotype) ink for a frame: the shot's own `ink` when set; otherwise dark over a
   * bright photo under the logotype's corner (sampled), light elsewhere (ext/split: dark).
   */
  private inkFor(i: number): 'light' | 'dark' {
    const sh = this.shot(i);
    if (sh.ink) return sh.ink;
    const fallback = ['ext', 'split'].includes(sh.layout) ? 'dark' : 'light';
    if (sh.layout !== 'full' || !sh.img) return fallback;
    const main = this.out(i, 0.5).layers.find((l) => l.kind === 'image' && l.key.endsWith(':main'));
    const m = this.bp === 'm';
    const r = m ? { x: this.vw - 130, y: 8, w: 116, h: 34 } : { x: this.vw - 210, y: 12, w: 182, h: 44 };
    const L = lumaUnder(main, r);
    return L === null ? fallback : L > 0.58 ? 'dark' : 'light';
  }

  private doFlash(f: Flat, dir: 1 | -1) {
    this.flash.color = f.def.flash!;
    gsap.killTweensOf(this.flash);
    if (env.reduced) {
      gsap.fromTo(this.flash, { v: 0 }, { v: 0.3, duration: 0.3, yoyo: true, repeat: 1, ease: 'sine.inOut' });
    } else {
      gsap.fromTo(this.flash, { v: 0.92 }, { v: 0, duration: 0.16, ease: 'power2.in', delay: 0.042 });
      this.flash.v = 0.92;
    }
    bus.emit('flash', { scene: this.scenes[f.scene].id, frame: f.def.id, color: f.def.flash!, dir });
    this.invalidate(500);
  }

  /* ---------- tick ---------- */

  tick(now: number) {
    this.readP();
    const moved = Math.abs(this.p - this.lastP) > 1e-4;
    const dir: 1 | -1 = this.p >= this.lastP ? 1 : -1;
    const v = this.p - this.lastP;
    const i = this.frameAt(this.p);
    if (i !== this.cur) this.go(i);
    this.tl.time(this.p);

    const active = moved || this.trans !== null || now < this.dirtyUntil || this.lbTween?.isActive() || this.flash.v > 0;
    // modules: compose + update in the live window
    const layers: Layer[] = this.composeBase();
    const fi = this.cur;
    for (let si = 0; si < this.scenes.length; si++) {
      const m = this.modules[si];
      if (!m) continue;
      const r = this.ranges[si];
      const margin = m.margin ?? 40;
      if (this.p < r.start - margin || this.p > r.end + margin) continue;
      const ctx: ComposeCtx = {
        p: this.p,
        local: this.p - r.start,
        len: r.end - r.start,
        sceneStart: r.start,
        frame: this.frames[fi].scene === si ? this.frames[fi].idx : -1,
        frameT: this.frameT(fi),
        vw: this.vw,
        vh: this.vh,
        bp: this.bp,
        reduced: env.reduced,
        active: this.frames[fi].scene === si,
      };
      m.compose?.(ctx, layers, this.api);
      m.update?.(ctx, this.api);
    }
    this.textScrub();
    this.enforceText(now);
    this.overlays(layers);
    if (active) this.renderer.render(layers);

    if (moved) {
      const f = this.frames[this.cur];
      bus.emit('progress', {
        p: this.p,
        total: this.total,
        ratio: this.p / this.total,
        v,
        dir,
        scene: this.scenes[f.scene].id,
        frame: f.def.id,
        frameT: this.frameT(this.cur),
      });
      this.lastP = this.p;
    }
  }

  private composeBase(): Layer[] {
    const t = this.trans;
    if (!t) return this.out(this.cur).layers;
    const s = t.dir > 0 ? t.st.s : 1 - t.st.s;
    const a = t.a >= 0 ? this.out(t.a) : null;
    const b = this.out(t.b);
    return mixShots(t.kind, a, b, s, this.vw, this.vh);
  }

  /** 'scale' text pattern: scrubbed scale-down across the frame. */
  private textScrub() {
    const id = this.frames[this.cur].def.id;
    const b = this.texts.get(id);
    if (!b || b.def.kind !== 'scale') return;
    const k = env.reduced ? 1 : lerp(2.6, 1, easeOut(this.frameT(this.cur)));
    b.el.style.transform = `scale(${k})`;
    b.el.style.transformOrigin = '50% 50%';
  }

  private overlays(layers: Layer[]) {
    const vp = { x: 0, y: 0, w: this.vw, h: this.vh };
    if (this.lb.v > 0.001) {
      const band = bandRect({ layout: 'full', letterbox: this.lb.aspect }, { vw: this.vw, vh: this.vh, lb: this.lb.v });
      const bh = Math.ceil(band.y);
      if (bh > 0) {
        layers.push({ key: 'lb:t', kind: 'solid', color: '#000000', rect: { x: 0, y: 0, w: this.vw, h: bh }, opacity: 1 });
        layers.push({ key: 'lb:b', kind: 'solid', color: '#000000', rect: { x: 0, y: this.vh - bh, w: this.vw, h: bh }, opacity: 1 });
      }
    }
    if (this.flash.v > 0.001) layers.push({ key: 'flash', kind: 'solid', color: this.flash.color, rect: vp, opacity: this.flash.v });
  }

  /** A cut is playing (the picture's transition or the engine text's exit / entry): the hint waits for it. */
  get cutting() {
    return this.trans !== null || !!this.textTl?.isActive();
  }

  /** Current frame id + scene id (debug, tests). */
  state() {
    const f = this.frames[this.cur];
    return { p: this.p, frame: f.def.id, scene: this.scenes[f.scene].id, t: this.frameT(this.cur), bp: this.bp, U: this.U };
  }
}
