import { gsap } from 'gsap';
import { lerp } from '../engine/geom';

/** Where the ember sits: a live function, so targets follow layout changes. */
export type EmberTarget = () => { x: number; y: number; d: number };

/**
 * The single ember point (#C8642E): the quiet point of scene 00, the period of
 * "קודם, האש.", and the seed of the lens in scene 01.
 */
export class Ember {
  el: HTMLElement;
  private from = { x: 0, y: 0, d: 0 };
  private target: EmberTarget = () => ({ x: innerWidth / 2, y: innerHeight / 2, d: 14 });
  private k = { v: 1 };
  private tween: gsap.core.Tween | null = null;
  /** Own opacity (fade-in etc.) */
  readonly op = { v: 0 };
  /** Multiplier set by scene modules (e.g. dissolving into the lens). */
  fade = 1;
  last = { x: 0, y: 0, d: 0 };

  constructor(parent: HTMLElement) {
    this.el = document.createElement('div');
    this.el.className = 'ember';
    this.el.setAttribute('aria-hidden', 'true');
    this.el.innerHTML = '<i></i>';
    parent.appendChild(this.el);
  }

  go(target: EmberTarget, duration = 0, ease = 'power3.inOut', delay = 0) {
    this.from = { ...this.last };
    this.target = target;
    this.tween?.kill();
    if (duration <= 0) {
      this.k.v = 1;
      this.tween = null;
    } else {
      this.k.v = 0;
      this.tween = gsap.to(this.k, { v: 1, duration, ease, delay });
    }
  }

  /** Called every tick. */
  apply() {
    const t = this.target();
    const k = this.k.v;
    const x = lerp(this.from.x, t.x, k);
    const y = lerp(this.from.y, t.y, k);
    const d = lerp(this.from.d, t.d, k);
    this.last = { x, y, d };
    const o = this.op.v * this.fade;
    this.el.style.transform = `translate3d(${(x - d / 2).toFixed(2)}px, ${(y - d / 2).toFixed(2)}px, 0)`;
    this.el.style.width = this.el.style.height = `${d.toFixed(2)}px`;
    this.el.style.opacity = o.toFixed(3);
    this.el.style.visibility = o < 0.005 ? 'hidden' : 'visible';
  }

  get moving() {
    return !!this.tween?.isActive();
  }
}
