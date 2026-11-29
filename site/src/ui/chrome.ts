import { bus } from '../engine/bus';

/**
 * Persistent chrome: logotype (the name after scene 03), the CTA "לתאם ערב"
 * (desktop: top bar; mobile: fixed bottom bar ≥ 56px), the skip link and the
 * scroll hint, and the slot of the sound toggle (src/sound/toggle.ts, mounted from main.ts).
 */
export class Chrome {
  root: HTMLElement;
  logo: HTMLAnchorElement;
  cta: HTMLAnchorElement;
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
    this.ctaBar = document.getElementById('cta-bar') as HTMLAnchorElement;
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
   * A scene's own «לתאם ערב» (06·4, 11, 12·3) is on screen: the fixed CTAs (desktop pill,
   * mobile bottom bar) step aside so there is one call to action at a time.
   */
  inFrameCta(key: string, on: boolean) {
    if (on === this.inFrame.has(key)) return;
    if (on) this.inFrame.add(key);
    else this.inFrame.delete(key);
    document.documentElement.classList.toggle('cta-inframe', this.inFrame.size > 0);
  }

  get ctaVisible() {
    return this.ctaOn;
  }
}
