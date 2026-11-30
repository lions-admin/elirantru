/**
 * The sound toggle «סאונד» — the only sound code in the main bundle. Off by default, never
 * autoplays. The first press creates the AudioContext inside the gesture (Safari/iOS) and
 * only then fetches the Tone.js chunk (./engine). A failed fetch resets the button silently.
 * SOUND.md: the choice is written to localStorage, but a later visit still starts silent
 * (a visitor who had it on only gets a breathing point as a hint).
 */
import type { Bus } from '../engine/bus';
import type { SceneRange } from '../engine/module';
import type { SoundEngine } from './engine';

const KEY = 'eliran.sound';
const CSS = `
.snd{position:fixed;top:calc(13px + var(--sat));right:146px;z-index:22;display:inline-flex;align-items:center;gap:9px;min-height:44px;margin:0;padding:0 10px;border:0;border-radius:8px;background:none;color:var(--ink);font:400 13px/1 var(--ui);cursor:pointer;opacity:.9;-webkit-tap-highlight-color:transparent;text-shadow:0 0 8px rgba(18,17,16,.75),0 0 2px rgba(18,17,16,.6);transition:opacity .4s ease,color .5s ease,text-shadow .5s ease,visibility 0s}
html[data-ink='dark'] .snd{text-shadow:0 0 6px rgba(246,242,234,.65),0 0 2px rgba(246,242,234,.55)}
.snd:hover,.snd:focus-visible{opacity:1}
.snd:focus-visible{outline:2px solid currentColor;outline-offset:0}
.snd i{flex:none;width:9px;height:9px;border-radius:50%;box-shadow:inset 0 0 0 1.5px currentColor;transition:background-color .5s ease,box-shadow .5s ease}
.snd[aria-pressed='true'] i{background:var(--ember);box-shadow:0 0 10px 1px rgba(200,100,46,.5)}
.snd[aria-busy='true'] i,.snd.was-on[aria-pressed='false'] i{animation:snd-b 1.6s ease-in-out infinite alternate}
@keyframes snd-b{to{opacity:.35}}
.snd.yield{opacity:0;visibility:hidden;transition:opacity .25s ease,visibility 0s linear .25s}
html.bp-m .snd{top:auto;bottom:calc(7px + var(--sab));right:calc(6px + env(safe-area-inset-right,0px));left:auto;opacity:.78;transition:opacity .4s ease,color .35s ease,text-shadow .35s ease,visibility 0s}
html.bp-m.cta-on:not(.cta-inframe) .snd{color:var(--char);text-shadow:none}
html.bp-m .snd::before{content:'';position:absolute;inset:-4px -6px}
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

  const render = () => {
    btn.setAttribute('aria-pressed', String(status === 'on'));
    if (status === 'loading') btn.setAttribute('aria-busy', 'true');
    else btn.removeAttribute('aria-busy');
    stateWord.textContent = status === 'on' ? 'פועל' : 'כבוי';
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
      store('1');
      try {
        if (blocked()) await engine.suspend();
        else await engine.on();
      } catch {
        fail();
      }
    });
  };

  btn.addEventListener('click', () => {
    if (status === 'loading') return;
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
      if (!blocked()) void engine.on();
      return;
    }
    turnOn();
  });

  document.addEventListener('visibilitychange', apply);
  new MutationObserver(() => {
    apply();
    home();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

  /* Desktop: the toggle shares the logotype's row, right of the CTA pill. Mobile: the bottom
     right corner, in the band of the «לתאם ערב» bar (on the bar once it is shown, in char ink):
     the top row stays the logotype's alone and scene text keeps clear of the bar's band anyway
     (scenes/m-safe.ts). */
  /* step aside while another piece of chrome (the logotype in flight, the CTAs) overlaps */
  let raf = 0;
  const check = () => {
    raf = 0;
    const me = btn.getBoundingClientRect();
    const mobile = document.documentElement.classList.contains('bp-m');
    // mobile: the footer's content scrolls up through the bottom corner on its way in
    const extra = mobile ? Array.from(document.querySelectorAll<HTMLElement>('.ft-id, .ft-contact li, .ft-social li, .ft-legal')) : [];
    const hit = [...host.avoid(), ...extra].some((el) => {
      // mobile: the toggle sits on the bar's right end on purpose
      if (!el || (mobile && el.classList.contains('cta-bar'))) return false;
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
  // past the film (the footer) the director emits no progress
  addEventListener('scroll', schedule, { passive: true });
  host.bus.on('cta', () => setTimeout(schedule, 50));
  btn.addEventListener('focus', () => btn.classList.remove('yield'));
  schedule();

  return {
    el: btn,
    state: () => ({ status, engine: engine?.snapshot() ?? null }),
  };
}
