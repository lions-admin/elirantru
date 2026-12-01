import { bus } from '../engine/bus';

/**
 * The film's fixed chrome, in the paper page's visual language (src/print tokens and buttons):
 * the logotype (the name after scene 03; in the corner it takes the paper header's logo form),
 * «לתאם ערב» (desktop: a print button in the top row; mobile: a paper bar at the bottom holding
 * the button), the skip link, the scroll hint, the progress line and the sound toggle's slot
 * (src/sound/toggle.ts, mounted from main.ts). It all leaves when the paper page arrives
 * (html.film-out), where the paper page's own header takes over.
 */
export class Chrome {
  root: HTMLElement;
  logo: HTMLAnchorElement;
  cta: HTMLAnchorElement;
  /** the mobile bar (the element that slides in) and the button inside it */
  bar: HTMLElement;
  ctaBar: HTMLAnchorElement;
  skip: HTMLAnchorElement;
  hint: HTMLElement;
  /** `data-slot="sound"`: the sound toggle goes here (created in JS if the markup lacks it) */
  soundSlot: HTMLElement;
  private ink: 'light' | 'dark' = 'light';
  private inkOverride: 'light' | 'dark' | null = null;
  private ctaOn = false;
  private inFrame = new Set<string>();

  constructor() {
    this.root = document.getElementById('chrome')!;
    this.logo = document.getElementById('logo') as HTMLAnchorElement;
    this.cta = document.getElementById('cta') as HTMLAnchorElement;
    this.bar = document.getElementById('cta-bar')!;
    this.ctaBar = document.getElementById('cta-bar-btn') as HTMLAnchorElement;
    this.skip = document.getElementById('skip') as HTMLAnchorElement;
    this.hint = document.getElementById('hint')!;
    let slot = this.root.querySelector<HTMLElement>('[data-slot="sound"]');
    if (!slot) {
      slot = document.createElement('div');
      slot.className = 'chrome-slot';
      slot.dataset.slot = 'sound';
      this.logo.after(slot);
    }
    this.soundSlot = slot;
  }

  setInk(ink: 'light' | 'dark') {
    this.ink = ink;
    this.applyInk();
  }

  overrideInk(ink: 'light' | 'dark' | null) {
    if (ink === this.inkOverride) return;
    this.inkOverride = ink;
    this.applyInk();
  }

  private applyInk() {
    document.documentElement.dataset.ink = this.inkOverride ?? this.ink;
  }

  showCta(on: boolean) {
    if (on === this.ctaOn) return;
    this.ctaOn = on;
    document.documentElement.classList.toggle('cta-on', on);
    bus.emit('cta', { visible: on });
  }

  /**
   * A scene's own «לתאם ערב» (06·4) is on screen: the fixed CTAs (desktop button, mobile bar) step aside so
   * there is one filled button at a time.
   */
  inFrameCta(key: string, on: boolean) {
    if (on === this.inFrame.has(key)) return;
    if (on) this.inFrame.add(key);
    else this.inFrame.delete(key);
    document.documentElement.classList.toggle('cta-inframe', this.inFrame.size > 0);
  }

  /**
   * The hand-over to the paper page (html.film-out): every control of the film leaves (opacity 0, visibility
   * hidden, no pointer events; main.css), the sound toggle with them (its button sits in this chrome's slot or the
   * mobile bar; the class is all it needs). Over a gradual scroll they cross-fade; `cut` (a jump: the skip link, an
   * in-page link, a #hash on arrival) removes them in the same frame, so none lingers over the paper header.
   */
  out(on: boolean, cut = false) {
    const root = document.documentElement;
    if (on === this.isOut) return;
    this.isOut = on;
    if (cut && on) {
      root.classList.add('film-cut');
      clearTimeout(this.cutTimer);
      this.cutTimer = window.setTimeout(() => root.classList.remove('film-cut'), 120);
    }
    root.classList.toggle('film-out', on);
    if (on && this.root.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
  }
  private isOut = false;
  private cutTimer = 0;

  get ctaVisible() {
    return this.ctaOn;
  }
}
