/**
 * The sound toggle «סאונד» — the only sound code in the main bundle. Off by default, never
 * autoplays. The first press creates the AudioContext inside the gesture (Safari/iOS) and
 * only then fetches the Tone.js chunk (./engine). A failed fetch resets the button silently.
 * SOUND.md: the choice is written to localStorage, but a later visit still starts silent
 * (a visitor who had it on only gets a breathing point as a hint). Written only with consent for
 * «העדפות» (src/consent): without it the sound works for the visit and is not remembered; a later
 * grant stores the current state, a withdrawal removes the key (consent.ts STORAGE).
 *
 * The label is the visitor's choice, not the engine's state: a press flips «כבוי» / «פועל» (and aria-pressed) at
 * once, while the AudioContext and the Tone.js chunk load behind it ('loading' renders as on, with aria-busy and
 * the breathing dot); if the audio then fails to start, it falls back to «כבוי». A second press while loading
 * cancels.
 */
import type { Bus } from '../engine/bus';
import type { SceneRange } from '../engine/module';
import type { SoundEngine } from './engine';
import { consent } from '../consent/consent';

const KEY = 'eliran.sound';
const CSS = `
.snd{position:fixed;top:calc(20px + var(--sat));right:calc(30px + var(--logo-w,116px) + 18px);z-index:22;display:inline-flex;align-items:center;gap:9px;min-height:36px;margin:0;padding:0 12px;border:0;border-radius:var(--radius);background-color:var(--ink-inv);background-color:color-mix(in srgb,var(--ink-inv) 98.5%,transparent);color:var(--ink);font:500 .875rem/1 var(--font-sans);cursor:pointer;-webkit-tap-highlight-color:transparent;text-shadow:none;transition:opacity .4s ease,color .5s ease,background-color .5s ease,visibility 0s}
.snd::before{content:'';position:absolute;inset:-4px 0}
.snd:focus-visible{outline:var(--focus-w) solid currentColor;outline-offset:0}
.snd i{flex:none;width:9px;height:9px;border-radius:50%;box-shadow:inset 0 0 0 1.5px currentColor;transition:background-color .5s ease,box-shadow .5s ease}
.snd[aria-pressed='true'] i{background:var(--ember);box-shadow:none}
.snd[aria-busy='true'] i,.snd.was-on[aria-pressed='false'] i{animation:snd-b 1.6s ease-in-out infinite alternate}
@keyframes snd-b{to{opacity:.35}}
.snd.yield{opacity:0;visibility:hidden;transition:opacity .25s ease,visibility 0s linear .25s}
html.bp-m .snd{top:auto;bottom:calc(12px + var(--sab));right:calc(12px + env(safe-area-inset-right,0px));left:auto;min-height:36px;padding:0 12px;border:var(--hair) solid var(--charcoal);background-color:var(--paper);background-color:color-mix(in srgb,var(--paper) 98.5%,transparent);color:var(--charcoal);font-weight:var(--fw-label);text-shadow:none;opacity:1;transition:bottom .5s var(--ease-out),right .5s var(--ease-out),opacity .4s ease,background-color .35s ease,border-color .35s ease,visibility 0s}
html.bp-m .snd:hover{background-color:var(--paper-raised)}
html.bp-m .snd:focus-visible{outline:var(--focus-w) solid var(--charcoal);outline-offset:2px;box-shadow:0 0 0 2px var(--paper),0 0 0 calc(5px + var(--focus-w)) var(--paper)}
html.bp-m.consent-open:not(.film-out) .snd{bottom:calc(var(--consent-h,0px) + 10px)}
html.bp-m.cta-on:not(.cta-inframe) .snd{bottom:calc(7px + var(--sab));right:calc(6px + env(safe-area-inset-right,0px));min-height:44px;padding:0 10px;border-color:transparent;background:none;box-shadow:none}
html.bp-m .snd::before{content:'';position:absolute;inset:-5px -6px}
html.reduced .snd{transition:none}
@media (prefers-reduced-motion:reduce){.snd i{animation:none!important}}
`;

export interface SoundHostLite {
  bus: Bus;
  scene: (id: string) => SceneRange;
  state: () => { p: number; scene: string; frame: string };
  reduced: boolean;
  /** elements the toggle must never cover; it steps aside while one overlaps it */
  avoid: () => (HTMLElement | null)[];
}

type Status = 'off' | 'loading' | 'on';

export function mountSoundToggle(slot: HTMLElement, host: SoundHostLite) {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.append(style);

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'snd';
  btn.id = 'sound';
  btn.setAttribute('aria-pressed', 'false');
  btn.setAttribute('aria-label', 'סאונד');
  btn.innerHTML = '<i aria-hidden="true"></i><span aria-hidden="true">סאונד</span><span aria-hidden="true" class="snd-s">כבוי</span>';
  const stateWord = btn.querySelector('.snd-s')!;
  /* Desktop: in the chrome's slot (the header row). Mobile: a sibling right after the bar, so it
     stacks above it (the chrome header is its own stacking context, under the bar) and comes
     after it in the tab order. Re-homed when the breakpoint changes. */
  const home = () => {
    const bar = document.getElementById('cta-bar');
    const mobile = document.documentElement.classList.contains('bp-m');
    if (mobile && bar) {
      if (btn.previousElementSibling !== bar) bar.after(btn);
    } else if (btn.parentElement !== slot) slot.append(btn);
  };
  slot.append(btn);
  home();

  let status: Status = 'off';
  let engine: SoundEngine | null = null;
  let ctx: AudioContext | null = null;
  let loading: Promise<void> | null = null;

  const store = (v: '1' | '0') => {
    if (!consent.has('preferences')) return;
    try {
      localStorage.setItem(KEY, v);
    } catch {
      /* private mode */
    }
  };
  try {
    if (localStorage.getItem(KEY) === '1') btn.classList.add('was-on');
  } catch {
    /* ignore */
  }

  /** the label follows the choice (optimistic): 'loading' already reads «פועל» */
  const render = () => {
    const wanted = status !== 'off';
    btn.setAttribute('aria-pressed', String(wanted));
    if (status === 'loading') btn.setAttribute('aria-busy', 'true');
    else btn.removeAttribute('aria-busy');
    stateWord.textContent = wanted ? 'פועל' : 'כבוי';
  };

  /** hidden tab or open chat: silence (the film is paused too) */
  const blocked = () => document.hidden || document.documentElement.classList.contains('ec-open');
  const apply = () => {
    if (!engine) return;
    if (status === 'on' && !blocked()) void engine.resume();
    else void engine.suspend();
  };

  const fail = () => {
    status = 'off';
    engine = null;
    loading = null;
    void ctx?.close().catch(() => {});
    ctx = null;
    render();
  };

  const turnOn = () => {
    status = 'loading';
    render();
    if (!ctx) {
      try {
        const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        ctx = new AC({ latencyHint: 'interactive' });
      } catch {
        return fail();
      }
    }
    // resume inside the click: iOS only unlocks audio during the gesture
    void ctx.resume().catch(() => {});
    loading ??= import('./engine')
      .then((m) => {
        engine ??= m.createSound({ ctx: ctx!, bus: host.bus, scene: host.scene, state: host.state, reduced: host.reduced });
      })
      .catch(() => fail());
    void loading.then(async () => {
      if (!engine || status !== 'loading') return;
      status = 'on';
      render();
      try {
        if (blocked()) await engine.suspend();
        else await engine.on();
      } catch {
        return fail();
      }
      store('1');
    });
  };

  let touched = false; // pressed during this visit: only then is there a choice to remember
  btn.addEventListener('click', () => {
    touched = true;
    if (status === 'loading') {
      // pressed again before the audio was ready: back to off (the pending load sees the change and stops)
      status = 'off';
      render();
      store('0');
      return;
    }
    if (status === 'on') {
      status = 'off';
      render();
      store('0');
      btn.classList.remove('was-on');
      void engine?.suspend();
      return;
    }
    btn.classList.remove('was-on');
    if (engine) {
      status = 'on';
      render();
      store('1');
      // the audio failed to start again: the label goes back to «כבוי»
      if (!blocked()) engine.on().catch(() => fail());
      return;
    }
    turnOn();
  });

  // consent for preferences given now: remember the state the visitor already chose in this visit
  addEventListener('consent:change', (e) => {
    if (touched && e.detail.granted.includes('preferences') && status !== 'loading') store(status === 'on' ? '1' : '0');
  });

  document.addEventListener('visibilitychange', apply);
  new MutationObserver(() => {
    apply();
    home();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

  /* Desktop: the toggle shares the logotype's row, left of the logotype, on a small opaque plate in the
     shot's ink (as the hint: charcoal over dark pictures, paper over light ones). Mobile: the bottom
     right corner, in the band of the «לתאם ערב» bar (on the bar once it is shown, in charcoal ink);
     before the bar (and while a scene's own call sends it away) an opaque paper chip like the skip
     link at the other corner, in the same row, above the consent banner / strip while it waits:
     the top row stays the logotype's alone and scene text keeps clear of that band anyway
     (scenes/m-safe.ts). */
  /* step aside while another piece of chrome (the logotype in flight, the CTAs) overlaps */
  let raf = 0;
  const check = () => {
    raf = 0;
    const me = btn.getBoundingClientRect();
    const mobile = document.documentElement.classList.contains('bp-m');
    const hit = host.avoid().some((el) => {
      // mobile: the toggle sits on the bar's start end on purpose (the bar's button keeps clear of it)
      if (!el || (mobile && el.closest('.cta-bar'))) return false;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none' || parseFloat(cs.opacity) < 0.05) return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.left < me.right && r.right > me.left && r.top < me.bottom && r.bottom > me.top;
    });
    // never hide the control that has focus
    btn.classList.toggle('yield', hit && document.activeElement !== btn);
  };
  const schedule = () => {
    raf ||= requestAnimationFrame(check);
  };
  host.bus.on('progress', schedule);
  host.bus.on('resize', schedule);
  addEventListener('scroll', schedule, { passive: true });
  host.bus.on('cta', () => setTimeout(schedule, 50));
  btn.addEventListener('focus', () => btn.classList.remove('yield'));
  schedule();

  return {
    el: btn,
    state: () => ({ status, engine: engine?.snapshot() ?? null }),
  };
}
