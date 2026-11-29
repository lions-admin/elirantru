import { bus } from '../engine/bus';

/**
 * Persistent chrome: logotype (the name after scene 03), the CTA "לתאם ערב"
 * (desktop: top bar; mobile: fixed bottom bar ≥ 56px), the skip link and the
 * scroll hint. A `data-slot="sound"` placeholder is reserved for the sound toggle.
 */
export class Chrome {
  root: HTMLElement;
  logo: HTMLAnchorElement;
  cta: HTMLAnchorElement;
  ctaBar: HTMLAnchorElement;
  skip: HTMLAnchorElement;
  hint: HTMLElement;
  private ink: 'light' | 'dark' = 'light';
  private inkOverride: 'light' | 'dark' | null = null;
  private ctaOn = false;

  constructor() {
    this.root = document.getElementById('chrome')!;
    this.logo = document.getElementById('logo') as HTMLAnchorElement;
    this.cta = document.getElementById('cta') as HTMLAnchorElement;
    this.ctaBar = document.getElementById('cta-bar') as HTMLAnchorElement;
    this.skip = document.getElementById('skip') as HTMLAnchorElement;
    this.hint = document.getElementById('hint')!;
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

  get ctaVisible() {
    return this.ctaOn;
  }
}
