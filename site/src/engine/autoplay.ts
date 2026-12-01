import { gsap } from 'gsap';
import type Lenis from 'lenis';
import type { Director } from './director';
import type { StepNav } from './step-nav';

/**
 * Autoplay: the film plays by itself, shot after shot like stories, from the timed opening to the paper page.
 *
 *  - The same stations and the same moves as a swipe (src/engine/step-nav.ts `step(1)`): every cut, zoom, lens and
 *    the self-playing montage plays exactly as it does by hand, on touch and on desktop (there the move drives
 *    Lenis to the same scroll positions). The last move is the hand-over (the ember opens onto the paper page,
 *    src/ui/seam.ts); autoplay ends there and the page is the visitor's.
 *  - Each station is held at rest for a dwell that gives time to read it (dwellFor): DWELL_BASE + DWELL_CHAR per
 *    character of the shot's text (its line and sub-line), clamped to DWELL_MIN–DWELL_MAX; a picture without text
 *    DWELL_PICTURE; a porthole before it opens DWELL_LENS; a black beat DWELL_BLACK; a few by id (DWELL_ID). The montage keeps its own beat (1.15s a word, step-nav.ts) and
 *    is then held on its last word like any shot. The clock runs only while the station is at rest and no cut or
 *    text entry is playing.
 *  - The visitor takes over at once: a touch on the film, a wheel, a scrolling key, a click on the page or a
 *    scrollbar drag. On touch the gesture itself is step-nav's (a swipe or tap moves one station as always, a move
 *    under way lands); with a wheel, a key or a pointer, the move of ours stops where it is and Lenis or the browser
 *    carries on from there (no jump). Choosing in the consent banner, the sound toggle, «לתאם ערב» (the chat) and
 *    the playback controls themselves are not a take-over.
 *  - After a take-over autoplay comes back by itself only when the visitor has rested on a film shot for IDLE_MS
 *    (the scroll hint has said «החליקו למעלה» / «גללו» from 2.5s on, src/ui/hint.ts): its line then runs for
 *    RESUME_LEAD and the film moves on. Never after the pause button was pressed, under reduced motion, or once the
 *    paper page has been reached.
 *  - The pause button (#auto) pauses and plays it; pausing mid-move holds the move (the montage stops on its
 *    word). Its line (.auto__timer) fills over the dwell: when it is full the next shot comes.
 *  - Held (no clock, a move frozen) while the chat is open (html.ec-open), while the consent settings dialog is open
 *    (html.consent-dialog-open) and while the tab is hidden; it plays on when they close. The consent banner and
 *    its strip do not hold it, and autoplay never chooses in it (the strip only folds past the opening, as it does
 *    when the visitor scrolls).
 *  - Reduced motion: off by default (the button reads «ניגון»); pressed, it advances with the same instant cuts as
 *    the reduced-motion step navigation. ?noauto: off (the scripted walks), the button still there.
 */

const DWELL_BASE = 1600;
const DWELL_CHAR = 60;
const DWELL_MIN = 2200;
const DWELL_MAX = 5000;
const DWELL_PICTURE = 2300;
const DWELL_BLACK = 1100;
const DWELL_LENS = 1700;
/** Per-station dwell (ms) where the text is drawn by a scene module, not the shot's data. */
const DWELL_ID: Record<string, number> = {
  '00.1': 2600, // «קודם, האש.» and the first screen (the consent banner under it on a first visit)
  '03.1': 2600, // the name lands (s03-name.ts)
  '05.2': 1500, // the tripod's frame half open: one step of a slow opening that 05·3 completes
  '06.4': 3200, // the scene's own «לתאם ערב» (s04-07-kit)
  '10.4': 3400, // «ובסוף, כולם סביב שולחן אחד.»: the sentence built word by word over 10·1–10·4 is whole
  '12.2': 900, // the lens closes into the ember: the hand-over follows
};
/** The visitor rested this long on a film shot after taking over (since the last input and the last movement of the page): the film moves on. */
const IDLE_MS = 6000;
/** …its line shows for the last part of that rest, before the move. */
const RESUME_LEAD = 1100;

export type AutoState = 'play' | 'paused' | 'handed' | 'off' | 'done';

export interface AutoplayOpts {
  director: Director;
  nav: StepNav;
  lenis: Lenis | null;
  touch: boolean;
  reduced: boolean;
  /** autoplay starts on (false: ?noauto, reduced motion) */
  start: boolean;
  button: HTMLButtonElement;
}

export function mountAutoplay(o: AutoplayOpts) {
  const { director: d, nav, button } = o;
  const root = document.documentElement;
  const label = button.querySelector<HTMLElement>('.auto__label')!;
  const timer = button.querySelector<HTMLElement>('.auto__timer i')!;

  let state: AutoState = o.start ? 'play' : 'off';
  /** the timed opening has played (autoplay waits for it) */
  let opened = false;
  /** the station whose dwell is counting, and how far (ms) */
  let station = -1;
  let dwell = 0;
  let elapsed = 0;
  let restY = -1;
  /** a move of ours is running (input during it is the visitor's take-over) */
  let moving = false;
  let lastInput = performance.now();
  let lastY = window.scrollY;
  let lastMoveAt = performance.now();
  let frozen = false;
  let last = performance.now();
  const listeners: ((s: AutoState) => void)[] = [];
  /** station index -> visits in this play (tests) */
  const visited: { k: number; id: string; t: number; dwell: number }[] = [];

  const held = () => document.hidden || root.classList.contains('ec-open') || root.classList.contains('consent-dialog-open');

  const render = () => {
    const playing = state === 'play';
    button.dataset.state = playing ? 'pause' : 'play';
    // the button's name is its word (shown on desktop, read everywhere): what pressing it does
    label.textContent = playing ? 'השהיה' : 'ניגון';
    root.classList.toggle('autoplaying', playing);
  };

  const setTimer = (t: number | null) => {
    root.classList.toggle('auto-timing', t !== null);
    timer.style.setProperty('--t', (t ?? 0).toFixed(3));
  };

  const set = (s: AutoState) => {
    if (s === state) return;
    state = s;
    if (s !== 'play') {
      station = -1;
      if (moving && s !== 'paused') moving = false;
    }
    render();
    listeners.forEach((f) => f(s));
  };

  /** Dwell (ms) for station k at rest. */
  const dwellFor = (k: number) => {
    const st = nav.stations[k];
    const id = d.frames[st.last].def.id;
    if (DWELL_ID[id] !== undefined) return DWELL_ID[id];
    if (st.kind === 'opening') return DWELL_ID['00.1'];
    const shot = d.shot(st.last);
    const t = shot.text;
    const chars = t ? (t.text.replace('|', '') + (t.sub ? ` ${t.sub}` : '')).replace(/\s+/g, ' ').trim().length : 0;
    if (!chars) {
      // a scene module draws on a 'black' shot (the tripod's frame, 05): a picture
      if (shot.layout === 'black' && !d.scenes[d.frames[st.last].scene].module) return DWELL_BLACK;
      // a porthole alone (the pomegranate in its lens): a short look before it opens
      if (shot.layout === 'porthole' && st.kind !== 'lens') return DWELL_LENS;
      return DWELL_PICTURE;
    }
    return Math.min(DWELL_MAX, Math.max(DWELL_MIN, DWELL_BASE + DWELL_CHAR * chars));
  };

  /** One move forward: the next station, as a swipe would. */
  const advance = () => {
    station = -1;
    moving = true;
    nav.step(1);
    lastMoveAt = performance.now();
  };

  /* ---------- the visitor takes over ---------- */

  const ours = (t: EventTarget | null) => {
    const el = t instanceof Element ? t : null;
    return !!el?.closest('#film-ctl, .snd, .consent, .consent-dialog, .ec-root, .ec-launcher, [data-chat-launcher], a[href="#contact"], .skip-link');
  };
  const handOver = (stopMove: boolean) => {
    lastInput = performance.now();
    if (state !== 'play') return;
    // on touch the gesture is step-nav's (a swipe moves one station, a move under way lands); else ours stops here
    if (stopMove && nav.busy()) nav.halt();
    nav.thaw();
    frozen = false;
    moving = false;
    set('handed');
    setTimer(null);
  };
  const SCROLL_KEYS = new Set(['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', ' ', 'Home', 'End']);
  const onInput = (e: Event) => {
    if (ours(e.target)) return;
    if (e.type === 'keydown') {
      const k = e as KeyboardEvent;
      if (!SCROLL_KEYS.has(k.key) || k.altKey || k.ctrlKey || k.metaKey) return;
      const el = k.target instanceof HTMLElement ? k.target : null;
      if (k.key === ' ' && el?.closest('a, button, summary, [role="button"], input, textarea, select')) return;
    }
    const touchLike = e.type === 'touchstart' || (e.type === 'pointerdown' && (e as PointerEvent).pointerType === 'touch');
    handOver(!(o.touch && touchLike));
  };
  for (const ev of ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const) window.addEventListener(ev, onInput, { passive: true, capture: true });
  // an outside jump (the logotype, an in-page link, tests): the visitor's
  const prevSeek = d.onSeek;
  d.onSeek = (p) => {
    prevSeek?.(p);
    handOver(false);
  };

  /* ---------- the button ---------- */

  button.addEventListener('click', () => {
    lastInput = performance.now();
    if (state === 'play') {
      // paused: a move under way holds where it is (the montage on its word)
      if (nav.busy()) {
        nav.freeze();
        frozen = true;
      }
      set('paused');
      // the line stays where it was: the shot it counted is still the one on screen
      return;
    }
    set('play');
    if (frozen) {
      nav.thaw();
      frozen = false;
      return;
    }
    station = -1;
    // not at a rest (a wheel left the page between shots): straight on to the next rest
    if (!nav.busy() && !nav.atRest() && opened) advance();
  });

  /* ---------- the clock ---------- */

  const tick = () => {
    const now = performance.now();
    const dt = Math.min(100, now - last);
    last = now;
    const y = window.scrollY;
    if (Math.abs(y - lastY) > 1) {
      lastY = y;
      lastMoveAt = now;
    }
    if (!opened && !nav.busy() && nav.atRest() && d.p >= nav.stations[0].p - 1) opened = true;
    if (root.classList.contains('film-out') && y >= nav.paperTop() - 2) {
      // the paper page: autoplay's work is done (by itself or by the visitor's hand)
      if (state === 'play' || state === 'handed') set('done');
      setTimer(null);
      return;
    }

    if (state === 'handed') {
      // the visitor has rested on a film shot long enough: play on, quietly (its line runs first)
      if (!o.reduced && !held() && !nav.busy() && !d.cutting && opened && now - lastInput > IDLE_MS - RESUME_LEAD && now - lastMoveAt > IDLE_MS - RESUME_LEAD) {
        set('play');
        station = nav.atRest() ? nav.where() : -2;
        dwell = RESUME_LEAD;
        elapsed = 0;
        restY = y;
      }
      if ((state as AutoState) !== 'play') return;
    }
    if (state === 'paused') return;
    if (state !== 'play') {
      setTimer(null);
      return;
    }

    if (held()) {
      // the chat or the consent settings are open, the tab is hidden: everything waits
      if (nav.busy() && !frozen) {
        nav.freeze();
        frozen = true;
      }
      return;
    }
    if (frozen) {
      nav.thaw();
      frozen = false;
    }
    if (!opened) {
      setTimer(null);
      return;
    }
    if (nav.busy()) {
      setTimer(null);
      station = station === -2 ? -2 : -1;
      return;
    }
    moving = false;
    // the film has not read the new scroll position yet (a cut of the reduced-motion path lands between two frames)
    if (Math.abs(d.scrollY(d.p) - y) > 2 && y < d.scrollY(d.total)) return;
    if (station === -2) {
      // resumed between rests: the line, then the move
      elapsed += dt;
      setTimer(Math.min(1, elapsed / dwell));
      if (elapsed >= dwell) advance();
      return;
    }
    if (!nav.atRest()) {
      setTimer(null);
      advance();
      return;
    }
    const k = nav.where();
    const st = nav.stations[k];
    if (st.kind === 'paper') return;
    if (k !== station) {
      // landed: count from the end of the cut (the words have entered)
      if (d.cutting) {
        setTimer(0);
        return;
      }
      station = k;
      dwell = dwellFor(k);
      elapsed = 0;
      restY = y;
      visited.push({ k, id: st.id, t: Math.round(now), dwell });
    }
    if (Math.abs(y - restY) > 3) {
      // the page moved under the clock without an input we saw (a scrollbar drag): the visitor's
      handOver(false);
      return;
    }
    elapsed += dt;
    setTimer(Math.min(1, elapsed / dwell));
    if (elapsed >= dwell) {
      setTimer(null);
      advance();
    }
  };
  gsap.ticker.add(tick);
  // the tab came back: no catch-up of the time away
  document.addEventListener('visibilitychange', () => (last = performance.now()));

  render();

  return {
    /** the opening has played (main.ts chains step-nav's onOpened) */
    opened: () => {
      opened = true;
    },
    /** stop for good (the skip chip / link: the paper page is reached) */
    stop: () => {
      nav.thaw();
      frozen = false;
      set('done');
      setTimer(null);
    },
    state: () => ({ state, station, dwell: Math.round(dwell), elapsed: Math.round(elapsed), moving }),
    visited: () => visited.slice(),
    dwellFor,
    play: () => state !== 'play' && button.click(),
    pause: () => state === 'play' && button.click(),
    onChange: (f: (s: AutoState) => void) => listeners.push(f),
  };
}

export type Autoplay = ReturnType<typeof mountAutoplay>;
