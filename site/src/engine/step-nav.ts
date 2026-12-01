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
 *  - The film's last shot is the hand-over (12·3: the ember opens onto the paper page, src/ui/seam.ts)
 *    and its station is the paper page's top: one move plays the hand-over and rests with the paper
 *    page's first screen (its header and hero) in place. The whole paper page then scrolls natively: the lock is
 *    released there. At its top a swipe down (or ArrowUp / PageUp) steps back into the film's
 *    last station; native scrolling (momentum, a drag) that carries the page above the paper
 *    page's top is stopped and settles on that top, so nothing pulls the visitor into the film
 *    unasked and nothing holds them in the page.
 *
 * Desktop (fine pointer) keeps free wheel/trackpad scrolling; only the timed opening runs there
 * and any wheel, key or pointer input cancels it.
 */

export interface StepNavOpts {
  director: Director;
  lenis: Lenis | null;
  /** Beat-by-beat touch navigation (else only the timed opening). */
  touch: boolean;
}

interface Station {
  /** first and last (resting) frame index */
  first: number;
  last: number;
  /** rest position, vh (the film's end for the paper page: its first screen is then in place) */
  p: number;
  kind: 'shot' | 'opening' | 'lens' | 'timed' | 'paper';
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
/** px of slack at the paper page's top */
const TOP_SLACK = 2;
/** s: the hand-over (the ember opens onto the paper page) */
const HANDOVER = 1.3;

export class StepNav {
  readonly stations: Station[] = [];
  private d: Director;
  private target = -1;
  private tl: gsap.core.Timeline | null = null;
  private queued: 0 | 1 | -1 = 0;
  private paused = false;
  private lastSeekByUs = 0;
  private extUntil = 0;
  private zone: 'film' | 'paper' = 'film';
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
      // an outside jump (logo, tests): stop, stay where it lands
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
    const st = this.stations;
    // every shot but the last; the last is the hand-over to the paper page (below)
    for (let i = 0; i < fs.length - 1; i++) {
      const f = fs[i];
      const cut = f.def.cut ?? 'hard';
      const prev = st[st.length - 1];
      if (f.scene === 0) {
        if (prev?.kind === 'opening') {
          prev.last = i;
          prev.p = this.restOf(i, 0.6);
        } else st.push({ first: i, last: i, p: this.restOf(i), kind: 'opening', id: f.def.id });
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
    st.push({ first: fs.length - 1, last: fs.length - 1, p: d.total, kind: 'paper', id: 'paper' });
  }

  /** The station whose range holds position p (a range runs to the next station's first shot). */
  stationAt(p: number): number {
    const fs = this.d.frames;
    for (let k = this.stations.length - 1; k >= 0; k--) if (p >= fs[this.stations[k].first].start - 1e-6) return k;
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
    return Math.min(this.d.scrollY(p), this.maxY());
  }
  /** Scroll position (px) of the paper page's top: its header at the top of the screen (the film's end). */
  paperTop() {
    return this.yOf(this.d.total);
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

  /** At rest on a station (no move of ours running, the page at that station's rest point). */
  atRest() {
    if (this.tl) return false;
    const p = this.curP();
    const st = this.stations[this.stationAt(p)];
    return Math.abs(p - st.p) <= 1;
  }

  /**
   * Hold a running move where it is (autoplay paused mid-move, e.g. inside the self-playing montage, or the chat
   * opened over it); `thaw` lets it play on. Any input of the visitor's thaws it first (step()).
   */
  freeze() {
    this.tl?.pause();
  }
  thaw() {
    if (this.tl?.paused()) this.tl.resume();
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
    const total = this.d.total;
    const segs: Seg[] = [];
    const target = st.p;
    let p = p0;
    let f0 = this.frameAt(p0);
    if (st.kind === 'paper') {
      // the hand-over plays (the ember opens onto the paper page) and rests with its first screen in place
      const f = fs[st.first];
      if (p < f.start && this.between(f0, st.first) > 2) {
        segs.push({ p: f.start + EPS, dur: 0, ease: 'none', jump: true });
        p = f.start + EPS;
      }
      const share = Math.min(1, Math.max(0, (target - p) / (target - f.start)));
      if (share > 0) segs.push({ p: target, dur: Math.max(0.25, HANDOVER * share), ease: share > 0.9 ? 'sine.inOut' : 'power2.out', frame: st.first });
      return segs;
    }
    if (target < p0 && p0 > total + EPS) {
      // back from inside the paper page (not from its top): to its top first, then the hand-over in reverse
      segs.push({ p: total, dur: 0.5, ease: 'power2.inOut' });
      f0 = fs.length - 1;
    }
    if (target < p0) {
      // backwards: one tween (a lens group plays in reverse); jump when it would flash shots
      if (this.between(f0, st.last) > 2) {
        segs.push({ p: fs[st.last].end - EPS, dur: 0, ease: 'none', jump: true });
        f0 = st.last;
      }
      const n = this.between(f0, st.last) + (f0 !== st.last ? 1 : 0);
      segs.push({ p: target, dur: Math.min(1.4, 0.7 + 0.22 * n), ease: 'power2.inOut', frame: st.last });
      return segs;
    }
    // forwards: accelerate into the station's first cut, then play its shots on their time
    p = p0;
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
      if (i === st.first + 1) segs.push({ p: 0, dur: 0.18, ease: 'none' });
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
        const hold = s.frame !== undefined && s.p !== this.stations[k].p ? (fs[s.frame].start + fs[s.frame].end) / 2 : s.p;
        tl.call(() => put(hold));
        if (s.frame !== undefined && this.stations[k].kind === 'timed') tl.to({}, { duration: s.dur });
        continue;
      }
      if (s.jump || s.dur <= 0) {
        tl.call(() => put(s.p));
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
    this.thaw();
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
    if (st.kind === 'paper' || Math.abs(p - st.p) <= 1) to = k + dir;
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
      const cancel = (e: Event) => {
        if (this.ignored(e.target)) return; // the consent banner: choosing there does not cut the opening short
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
    return !!el?.closest('.ec-root, [data-lenis-prevent], [data-nav-ignore], input, textarea, select, [contenteditable]');
  }
  private interactive(t: EventTarget | null) {
    const el = t instanceof Element ? t : null;
    return !!el?.closest('a, button, input, textarea, select, label, summary, [role="button"], [tabindex]:not([tabindex="-1"]), .ec-root');
  }
  private zoomed() {
    return (window.visualViewport?.scale ?? 1) > 1.02;
  }

  /** The paper page (from its top on) scrolls natively; everything above it is the film. */
  private zoneOf(p: number): 'film' | 'paper' {
    return p >= this.d.total - TOP_SLACK / this.U() ? 'paper' : 'film';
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

  /** In the paper page: a swipe back (finger down) at its very top steps into the film instead. */
  private edgeTakeover(dy: number) {
    return dy > 0 && window.scrollY <= this.paperTop() + TOP_SLACK;
  }

  private onEnd = (e: TouchEvent) => {
    const g = this.gesture;
    if (!e.touches.length) this.releaseHalt();
    if (!g || e.touches.length) return;
    this.gesture = null;
    if (g.multi || g.mode === 'off' || g.mode === 'free' || this.paused || this.zoomed() || this.ignored(g.target)) return;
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
    if (this.zone === 'paper' && !this.edgeTakeover(dir > 0 ? -1 : 1)) return; // native scrolling
    e.preventDefault();
    this.step(dir);
  };

  /** Lock in the film, native scrolling in the paper page; native scrolling that leaves it upwards is caught. */
  private watch = () => {
    if (this.paused) return;
    const p = this.curP();
    const z = this.zoneOf(p);
    if (z === this.zone) return;
    const was = this.zone;
    this.applyZone(z);
    if (was === 'paper' && z === 'film' && !this.tl && performance.now() > this.extUntil && performance.now() - this.lastSeekByUs > 100) {
      // native scrolling (momentum or a drag) carried the page above the paper page's top: stop it and settle
      // on the station it reached (the paper page's top; a further swipe down enters the film)
      this.haltMomentum();
      this.go(this.stationAt(p));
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

  /** The skip link: straight to the paper page's top (no film plays on the way). */
  toPaper() {
    this.jumpTo(this.paperTop());
  }

  /** Stop any move of ours (a beat, the opening, a queued step) and stay where the page is. */
  halt() {
    this.stop();
    this.extUntil = performance.now() + 600;
  }

  /**
   * An in-page link (src/engine/anchors.ts), the skip link: to scroll position y at once. Whatever is moving the
   * page stops first (a beat tween, the opening; Lenis's own easing is cut by its immediate scrollTo), so nothing
   * writes over the jump on the next frame, and the zone follows the landing (native scrolling in the paper page).
   */
  jumpTo(y: number) {
    this.halt();
    this.setY(Math.max(0, Math.min(y, this.maxY())));
    if (this.o.touch) this.applyZone(window.scrollY >= this.paperTop() - TOP_SLACK ? 'paper' : 'film');
  }

  private applyZone(z: 'film' | 'paper', force = false) {
    if (z === this.zone && !force) return;
    this.zone = z;
    document.documentElement.classList.toggle('nav-lock', z === 'film');
  }
}
