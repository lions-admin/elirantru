import { gsap } from 'gsap';
import type Lenis from 'lenis';
import { env } from './env';
import type { Director } from './director';

/**
 * Beat-by-beat navigation for touch devices (and the timed opening on every device).
 *
 * The film was paced for a mouse wheel (montage shots of 12–17vh). On a phone one slow swipe
 * moves ~55vh and iOS momentum crosses 2–4 screens, so shots were skipped and the visitor had
 * no idea what to do. On touch the film is therefore played like stories:
 *
 *  - Stations: one rest position per shot, derived from the scene data (below), with a few
 *    groups that play by themselves after one swipe: the opening (00), the lens openings
 *    (a porthole followed by its radial/open cuts: 01, 07·1–07·2) and the montage (a module-less
 *    scene of short shots: 02, nine words on a timed beat). Black spacer shots are passed through.
 *  - Swipe up / tap = next, swipe down = previous, keyboard arrows / space / Page keys likewise.
 *    A move is a scroll tween through the director (so every cut, zoom and transition plays):
 *    accelerate into the cut, settle into the rest. A forward input during a move is queued
 *    (one at most); during a timed group it skips the rest of the group; a backward input
 *    reverses. A move that would flash more than two shots jumps instead (a single cut).
 *  - The reading section (scene 11, CONFIG.skip.scene) and the footer scroll natively: the
 *    lock is released inside them and engaged again when the visitor leaves them (by a swipe
 *    at their edge, or when momentum carries the page out: it is stopped and settles on the
 *    nearest station).
 *
 * Desktop (fine pointer) keeps free wheel/trackpad scrolling; only the timed opening runs there
 * and any wheel, key or pointer input cancels it.
 */

export interface StepNavOpts {
  director: Director;
  lenis: Lenis | null;
  /** Scene ids that scroll natively (the reading section), with the vh at their end where the content rests. */
  free: { scene: string; tail: number }[];
  /** Beat-by-beat touch navigation (else only the timed opening). */
  touch: boolean;
  footer: HTMLElement;
}

interface Station {
  /** first and last (resting) frame index */
  first: number;
  last: number;
  /** rest position, vh (Infinity = the end of the page: the footer) */
  p: number;
  kind: 'shot' | 'opening' | 'lens' | 'timed' | 'free' | 'footer';
  id: string;
}

interface Seg {
  p: number;
  dur: number;
  ease: string;
  /** frame played by this segment (reduced motion holds it instead of moving through it) */
  frame?: number;
  jump?: boolean;
  approach?: boolean;
}

/** Per-shot exceptions: rest point (fraction of the shot) and slow playing time (s). */
const SHOT: Record<string, { rest?: number; time?: number }> = {
  '03.1': { rest: 0.5 },
  '06.3': { rest: 0.9, time: 1.7 }, // a burst sequence plays across the shot
  '12.2': { rest: 0.97, time: 1.9 }, // the lens closes into the ember
};
const REST = 0.62;
const MONTAGE_SHOT = 1.15; // s per montage word (ART-DIRECTION: 1.0–1.4s)
const MONTAGE_MAX_LEN = 20; // vh: shots this short were cut for the montage beat
const EPS = 0.2;

export class StepNav {
  readonly stations: Station[] = [];
  private d: Director;
  private target = -1;
  private tl: gsap.core.Timeline | null = null;
  private queued: 0 | 1 | -1 = 0;
  private paused = false;
  private lastSeekByUs = 0;
  private extUntil = 0;
  private zone: 'film' | 'free' = 'film';
  private gesture: { x: number; y: number; t: number; mode: 'nav' | 'free' | 'off' | null; multi: boolean; target: EventTarget | null } | null = null;
  /** station a running move started from, and its direction */
  private from = 0;
  private moveDir: 1 | -1 = 1;
  /** native scrolling is held off until the finger lifts */
  private holdHalt = false;
  /** first user-driven beat (hint) */
  onBeat: (() => void) | null = null;
  /** the opening finished playing */
  onOpened: (() => void) | null = null;

  constructor(private o: StepNavOpts) {
    this.d = o.director;
    this.build();
    o.director.onSeek = () => {
      // an outside jump (skip link, scene 11 focus, tests): stop, stay where it lands
      this.stop();
      this.extUntil = performance.now() + 600;
    };
  }

  /* ---------- stations ---------- */

  private shotLen(i: number) {
    const f = this.d.frames[i];
    return f.end - f.start;
  }
  private hasModule(i: number) {
    return !!this.d.scenes[this.d.frames[i].scene].module;
  }
  private isPorthole(i: number) {
    return this.d.shot(i).layout === 'porthole';
  }
  /** a black spacer: no picture, no text, nothing drawn by a module */
  private isSpacer(i: number) {
    const s = this.d.shot(i);
    return s.layout === 'black' && !s.text && !this.hasModule(i);
  }
  private restOf(i: number, frac = SHOT[this.d.frames[i].def.id]?.rest ?? (this.isPorthole(i) ? 0.97 : REST)) {
    const f = this.d.frames[i];
    return f.start + (f.end - f.start) * frac;
  }

  private build() {
    const d = this.d;
    const fs = d.frames;
    const free = new Set(this.o.free.map((f) => f.scene));
    const st = this.stations;
    for (let i = 0; i < fs.length; i++) {
      const f = fs[i];
      const sid = d.scenes[f.scene].id;
      const cut = f.def.cut ?? 'hard';
      const prev = st[st.length - 1];
      if (f.scene === 0) {
        if (prev?.kind === 'opening') {
          prev.last = i;
          prev.p = this.restOf(i, 0.6);
        } else st.push({ first: i, last: i, p: this.restOf(i), kind: 'opening', id: f.def.id });
        continue;
      }
      if (free.has(sid)) {
        if (prev?.kind === 'free' && d.frames[prev.first].scene === f.scene) prev.last = i;
        else st.push({ first: i, last: i, p: f.start + 0.6, kind: 'free', id: sid });
        continue;
      }
      if (this.isSpacer(i)) continue; // passed through on the way to the next station
      if (prev && (cut === 'radial' || cut === 'open') && this.isPorthole(i - 1) && prev.last === i - 1) {
        prev.kind = 'lens';
        prev.last = i;
        prev.p = this.restOf(i, this.isPorthole(i) ? 0.97 : 0.55);
        continue;
      }
      const timed = !this.hasModule(i) && this.shotLen(i) <= MONTAGE_MAX_LEN;
      if (timed && prev?.kind === 'timed' && fs[prev.last].scene === f.scene && prev.last === i - 1) {
        prev.last = i;
        prev.p = this.restOf(i);
        continue;
      }
      st.push({ first: i, last: i, p: this.restOf(i), kind: timed ? 'timed' : 'shot', id: f.def.id });
    }
    st.push({ first: fs.length - 1, last: fs.length - 1, p: Infinity, kind: 'footer', id: 'footer' });
  }

  /** The station whose range holds position p (a range runs to the next station's first shot). */
  stationAt(p: number): number {
    const fs = this.d.frames;
    if (p >= this.d.total) return this.stations.length - 1;
    for (let k = this.stations.length - 2; k >= 0; k--) if (p >= fs[this.stations[k].first].start - 1e-6) return k;
    return 0;
  }

  /* ---------- scroll ---------- */

  private U() {
    return this.d.state().U;
  }
  private maxY() {
    return Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  }
  private yOf(p: number) {
    return p === Infinity ? this.maxY() : Math.min(this.d.scrollY(p), this.maxY());
  }
  private curP() {
    const y = window.scrollY;
    const end = this.d.scrollY(this.d.total);
    return y > end + 1 ? this.d.total + (y - end) / this.U() : this.d.state().p;
  }
  private setY(y: number) {
    this.lastSeekByUs = performance.now();
    if (this.o.lenis) this.o.lenis.scrollTo(y, { immediate: true, force: true });
    else window.scrollTo(0, y);
  }

  /* ---------- moves ---------- */

  busy() {
    return !!this.tl;
  }

  /** Index of the station the page is in (tests, debugging). */
  where() {
    return this.stationAt(this.curP());
  }

  private stop() {
    this.tl?.kill();
    this.tl = null;
    this.target = -1;
    this.queued = 0;
  }

  /** Content shots strictly between frame indices a and b. */
  private between(a: number, b: number) {
    let n = 0;
    for (let i = Math.min(a, b) + 1; i < Math.max(a, b); i++) if (!this.isSpacer(i)) n++;
    return n;
  }

  private frameAt(p: number) {
    const fs = this.d.frames;
    for (let i = 0; i < fs.length; i++) if (p < fs[i].end) return i;
    return fs.length - 1;
  }

  /** Time to play shot i (forward, inside a station). */
  private shotTime(i: number, st: Station) {
    const id = this.d.frames[i].def.id;
    if (SHOT[id]?.time) return SHOT[id].time!;
    if (st.kind === 'timed') return MONTAGE_SHOT;
    if (this.isPorthole(i)) return st.kind === 'lens' && i !== st.first ? 1.1 : 1.5;
    if (st.kind === 'lens') return 1.2;
    return 0.62;
  }

  private path(p0: number, k: number): Seg[] {
    const st = this.stations[k];
    const fs = this.d.frames;
    const segs: Seg[] = [];
    if (st.kind === 'footer') {
      const f0 = this.frameAt(p0);
      if (this.between(f0, fs.length) > 2) segs.push({ p: this.d.total - EPS, dur: 0, ease: 'none', jump: true });
      segs.push({ p: Infinity, dur: 0.9, ease: 'power2.inOut' });
      return segs;
    }
    // back into a native-scrolling section: arrive at its end, where its content rests
    const target = st.kind === 'free' && st.p < p0 ? fs[st.last].end - 1 : st.p;
    let p = p0;
    let f0 = this.frameAt(p0);
    if (target < p0) {
      // backwards: one tween (a lens group plays in reverse); jump when it would flash shots
      if (this.between(f0, st.last) > 2) {
        p = fs[st.last].end - EPS;
        segs.push({ p, dur: 0, ease: 'none', jump: true });
        f0 = st.last;
      }
      const n = this.between(f0, st.last) + (f0 !== st.last ? 1 : 0);
      segs.push({ p: target, dur: Math.min(1.4, 0.7 + 0.22 * n), ease: 'power2.inOut', frame: st.last });
      return segs;
    }
    // forwards: accelerate into the station's first cut, then play its shots on their time
    const start = fs[st.first].start;
    if (p < start) {
      if (this.between(f0, st.first) > 2) {
        segs.push({ p: start + EPS, dur: 0, ease: 'none', jump: true });
      } else {
        const n = this.between(f0, st.first);
        segs.push({ p: start + EPS, dur: 0.3 + 0.12 * n, ease: 'power2.in', approach: true });
      }
      p = start + EPS;
    }
    for (let i = Math.max(st.first, this.frameAt(p)); i <= st.last; i++) {
      const last = i === st.last;
      const end = last ? target : fs[i + 1].start + EPS;
      if (end <= p) continue;
      const full = (last ? target : fs[i].end) - fs[i].start;
      const T = this.shotTime(i, st) * Math.min(1, (end - p) / Math.max(full, 1e-3));
      const ease = st.kind === 'timed' ? (last ? 'power1.out' : 'none') : last ? (this.isPorthole(i) ? 'sine.inOut' : 'power2.out') : 'sine.inOut';
      segs.push({ p: end, dur: T, ease, frame: i });
      p = end;
    }
    return segs;
  }

  private openingPath(): Seg[] {
    const st = this.stations[0];
    const fs = this.d.frames;
    const segs: Seg[] = [];
    // the dot alone for a breath, then «קודם,», then «האש.» (≈2s in all)
    for (let i = st.first + 1; i <= st.last; i++) {
      const p = i === st.last ? st.p : fs[i].start + EPS;
      const pre = fs[i].start + EPS;
      if (i === st.first + 1) segs.push({ p: 0, dur: 0.3, ease: 'none' });
      segs.push({ p: pre, dur: 0.34, ease: 'power2.in', frame: i - 1 });
      if (p !== pre) segs.push({ p, dur: 0.35, ease: 'power2.out', frame: i });
      if (i < st.last) segs.push({ p: pre, dur: 0.26, ease: 'none' });
    }
    return segs;
  }

  /** Play segments; reduced motion cuts between held positions instead of moving. */
  private run(segs: Seg[], k: number, onDone?: () => void) {
    this.tl?.kill();
    const fs = this.d.frames;
    const o = { p: this.curP() };
    const tl = gsap.timeline({
      onComplete: () => {
        if (this.tl !== tl) return;
        this.tl = null;
        this.target = -1;
        onDone?.();
        const q = this.queued;
        this.queued = 0;
        if (q && !this.paused) this.step(q);
      },
    });
    const put = (p: number) => {
      o.p = p;
      this.setY(this.yOf(p));
    };
    for (const s of segs) {
      if (env.reduced) {
        if (s.approach) continue;
        const hold = s.frame !== undefined && s.p !== this.stations[k].p && s.p !== Infinity ? (fs[s.frame].start + fs[s.frame].end) / 2 : s.p;
        tl.call(() => put(hold));
        if (s.frame !== undefined && this.stations[k].kind === 'timed') tl.to({}, { duration: s.dur });
        continue;
      }
      if (s.jump || s.dur <= 0) {
        tl.call(() => put(s.p));
        continue;
      }
      if (s.p === Infinity) {
        // the footer: from the end of the film to the bottom of the page, in px
        const y = { v: 0, a: 0 };
        tl.to(y, {
          v: 1,
          duration: s.dur,
          ease: s.ease,
          onStart: () => void (y.a = window.scrollY),
          onUpdate: () => this.setY(y.a + (this.maxY() - y.a) * y.v),
        });
        continue;
      }
      tl.to(o, { p: s.p, duration: s.dur, ease: s.ease, onUpdate: () => this.setY(this.yOf(o.p)) });
    }
    this.tl = tl;
    this.target = k;
  }

  /** Move one station forward (+1) or back (-1). */
  step(dir: 1 | -1) {
    if (this.paused) return;
    const n = this.stations.length;
    if (this.tl && this.target >= 0) {
      const cur = this.stations[this.target];
      if (dir === this.moveDir) {
        if (dir > 0 && (cur.kind === 'timed' || cur.kind === 'opening' || cur.kind === 'lens') && this.curP() < cur.p - 1) {
          // skip the rest of a group that plays by itself: straight on to the next station
          this.go(Math.min(n - 1, this.target + 1));
        } else this.queued = dir; // one more beat once this one has landed
        return;
      }
      // reversed mid-move: back where it came from
      this.go(this.from);
      return;
    }
    this.go(this.targetFor(dir));
  }

  /** Next / previous station from the position at rest (a jump may have left it between rests). */
  private targetFor(dir: 1 | -1) {
    const n = this.stations.length;
    const p = this.curP();
    const k = this.stationAt(p);
    const st = this.stations[k];
    let to: number;
    if (st.kind === 'free' || st.kind === 'footer' || Math.abs(p - st.p) <= 1) to = k + dir;
    else if (p < st.p) to = dir > 0 ? k : k - 1;
    else to = dir > 0 ? k + 1 : k;
    return Math.max(0, Math.min(n - 1, to));
  }

  go(k: number) {
    if (k === this.target) return;
    const p0 = this.curP();
    if (!this.tl) this.from = this.stationAt(p0);
    this.moveDir = this.stations[k].p > p0 ? 1 : -1;
    const segs = k === 0 && p0 < this.stations[0].p - 1 ? this.openingPath() : this.path(p0, k);
    this.run(segs, k, k === 0 ? () => this.onOpened?.() : undefined);
    this.onBeat?.();
  }

  /** The timed opening (load): ember, then «קודם, האש.» with no input. */
  playOpening() {
    if (this.curP() > this.stations[0].p - 1) {
      this.onOpened?.();
      return;
    }
    if (env.reduced) {
      // reduced motion: the sentence is there at once
      this.d.snapTo(this.stations[0].p);
      this.onOpened?.();
      return;
    }
    this.run(this.openingPath(), 0, () => this.onOpened?.());
    if (!this.o.touch) {
      // desktop: the visitor's own scrolling takes over at once
      const cancel = () => {
        if (this.target === 0) this.stop();
        off();
      };
      const evs = ['wheel', 'keydown', 'pointerdown', 'touchstart'] as const;
      const off = () => evs.forEach((e) => window.removeEventListener(e, cancel, true));
      evs.forEach((e) => window.addEventListener(e, cancel, { capture: true, passive: true }));
    }
  }

  /** Back to the start (logo): straight to the top, then the opening plays again. */
  home() {
    this.stop();
    this.setY(0);
    requestAnimationFrame(() => requestAnimationFrame(() => (env.reduced ? this.go(0) : this.run(this.openingPath(), 0, () => this.onOpened?.()))));
  }

  /** The chat is open: no input, and the page's own touch behaviour back for its dialog. */
  pause() {
    this.paused = true;
    this.queued = 0;
    this.gesture = null;
    document.documentElement.classList.remove('nav-lock');
  }
  resume() {
    this.paused = false;
    if (this.o.touch) this.applyZone(this.zoneOf(this.curP()), true);
  }

  /* ---------- input (touch devices) ---------- */

  mount() {
    if (!this.o.touch) return;
    const root = document.documentElement;
    root.classList.add('step-nav');
    const opt = { passive: false, capture: false } as AddEventListenerOptions;
    window.addEventListener('touchstart', this.onStart, { passive: true });
    window.addEventListener('touchmove', this.onMove, opt);
    window.addEventListener('touchend', this.onEnd, { passive: true });
    window.addEventListener(
      'touchcancel',
      () => {
        this.gesture = null;
        this.releaseHalt();
      },
      { passive: true },
    );
    window.addEventListener('keydown', this.onKey);
    gsap.ticker.add(this.watch);
    this.applyZone(this.zoneOf(this.curP()), true);
  }

  private ignored(t: EventTarget | null) {
    const el = t instanceof Element ? t : null;
    return !!el?.closest('.ec-root, [data-lenis-prevent], input, textarea, select, [contenteditable]');
  }
  private interactive(t: EventTarget | null) {
    const el = t instanceof Element ? t : null;
    return !!el?.closest('a, button, input, textarea, select, label, summary, [role="button"], [tabindex]:not([tabindex="-1"]), .ec-root');
  }
  private zoomed() {
    return (window.visualViewport?.scale ?? 1) > 1.02;
  }

  private freeInfo(p: number) {
    for (const f of this.o.free) {
      const r = this.d.api.scene(f.scene);
      if (p >= r.start && p < r.end) return { r, tail: f.tail };
    }
    return null;
  }
  private zoneOf(p: number): 'film' | 'free' {
    return p >= this.d.total || this.freeInfo(p) ? 'free' : 'film';
  }

  private onStart = (e: TouchEvent) => {
    const t = e.touches[0];
    if (!t) return;
    if (e.touches.length > 1) {
      if (this.gesture) this.gesture.multi = true;
      return;
    }
    this.gesture = { x: t.clientX, y: t.clientY, t: performance.now(), mode: null, multi: false, target: e.target };
  };

  private onMove = (e: TouchEvent) => {
    const g = this.gesture;
    if (!g || g.multi || e.touches.length > 1 || this.paused || this.zoomed() || this.ignored(g.target)) {
      if (g) g.mode = 'off';
      return;
    }
    const t = e.touches[0];
    const dy = t.clientY - g.y;
    if (g.mode === null) {
      if (Math.abs(dy) < 4 && Math.abs(t.clientX - g.x) < 4) {
        if (this.zone === 'film' && e.cancelable) e.preventDefault();
        return;
      }
      g.mode = this.zone === 'film' ? 'nav' : this.edgeTakeover(dy) ? 'nav' : 'free';
    }
    if (g.mode === 'nav' && e.cancelable) e.preventDefault();
  };

  /** In a native-scrolling zone: a swipe that would leave it at its edge is a step instead. */
  private edgeTakeover(dy: number) {
    const p = this.curP();
    const y = window.scrollY;
    const fi = this.freeInfo(p);
    if (dy > 0) {
      // finger down = back: at the top of the reading section, or the top of the footer
      if (fi) return p <= fi.r.start + 1.5;
      return y <= this.d.scrollY(this.d.total) + 2;
    }
    // finger up = forward: at the end of the reading section (its content rests there)
    if (fi) return p >= fi.r.end - fi.tail - 1;
    return false;
  }

  private onEnd = (e: TouchEvent) => {
    const g = this.gesture;
    if (!e.touches.length) this.releaseHalt();
    if (!g || e.touches.length) return;
    this.gesture = null;
    if (g.multi || g.mode === 'off' || g.mode === 'free' || this.paused || this.zoomed()) return;
    const t = e.changedTouches[0];
    if (!t) return;
    const dx = t.clientX - g.x;
    const dy = t.clientY - g.y;
    const dt = performance.now() - g.t;
    if (g.mode === 'nav' && Math.abs(dy) > Math.max(24, Math.abs(dx) * 0.8)) {
      this.step(dy < 0 ? 1 : -1);
      return;
    }
    // a tap on the film (not on a control): next beat
    if (this.zone === 'film' && Math.abs(dx) < 10 && Math.abs(dy) < 10 && dt < 400 && !this.interactive(g.target)) this.step(1);
  };

  private onKey = (e: KeyboardEvent) => {
    if (this.paused || e.altKey || e.ctrlKey || e.metaKey || this.ignored(e.target)) return;
    const el = e.target instanceof HTMLElement ? e.target : null;
    if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
    let dir: 0 | 1 | -1 = 0;
    switch (e.key) {
      case 'ArrowDown':
      case 'PageDown':
        dir = 1;
        break;
      case ' ':
        if (el && el.closest('a, button, summary, [role="button"]')) return;
        dir = e.shiftKey ? -1 : 1;
        break;
      case 'ArrowUp':
      case 'PageUp':
        dir = -1;
        break;
      default:
        return;
    }
    if (this.zone === 'free' && !this.edgeTakeover(dir > 0 ? -1 : 1)) return; // native scrolling
    e.preventDefault();
    this.step(dir);
  };

  /** Lock in the film, native scrolling in the free zones; momentum leaving a free zone is caught. */
  private watch = () => {
    if (this.paused) return;
    const p = this.curP();
    const z = this.zoneOf(p);
    if (z === this.zone) return;
    const was = this.zone;
    this.applyZone(z);
    if (was === 'free' && z === 'film' && !this.tl && performance.now() > this.extUntil && performance.now() - this.lastSeekByUs > 100) {
      // native scrolling (momentum) carried the page out of the reading section or the footer:
      // stop it and settle on the station it reached
      this.haltMomentum();
      const k = this.stationAt(p);
      this.go(k);
    }
  };

  /** Stop native scrolling now: until the finger lifts if a gesture is still on, else for two frames (momentum). */
  private haltMomentum() {
    const root = document.documentElement;
    root.classList.add('nav-halt');
    if (this.gesture) {
      this.gesture.mode = 'off';
      this.holdHalt = true;
      return;
    }
    requestAnimationFrame(() => requestAnimationFrame(() => !this.holdHalt && root.classList.remove('nav-halt')));
  }
  private releaseHalt() {
    if (!this.holdHalt) return;
    this.holdHalt = false;
    requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.remove('nav-halt')));
  }

  private applyZone(z: 'film' | 'free', force = false) {
    if (z === this.zone && !force) return;
    this.zone = z;
    document.documentElement.classList.toggle('nav-lock', z === 'film');
  }
}
