import { gsap } from 'gsap';
import { bus } from '../engine/bus';
import { cutMs } from '../engine/mix';
import type { ComposeCtx, EngineApi, FrameEvent } from '../engine/module';
import { buildText, enter, exit, hideNow, showNow, type TextBlock } from '../engine/text';
import type { Bp, Layer, ShotDef } from '../engine/types';
import { blockBox, boxScrimLayer, scrimLayer, SCRIM_CHAR, type BoxScrim, type SideScrim } from '../engine/scrim';
import './s04-07.css';

/**
 * Shared kit for scenes 04–07: hand-placed kinetic text (the generic placer can't keep
 * a swap prefix fixed or set two lines), soft charcoal scrims that follow the text,
 * and charcoal-drawn masks (public/gfx) as DOM elements.
 */

export const GFX = (name: string) => `${import.meta.env.BASE_URL}gfx/${name}.webp`;

/* ---------- text ---------- */

export interface TextSpec {
  /** Anchor point in viewport fractions: x of the aligned edge, y of the block top (or centre with valign 'c'). */
  x: number;
  y: number;
  /** y in px (overrides `y`): mobile specs anchor to the text-safe frame (m-safe.ts), not to a fraction. */
  yPx?: (vw: number, vh: number) => number;
  align?: 'r' | 'l' | 'c';
  valign?: 't' | 'c' | 'b';
  /** Font size in px for the viewport. */
  fs: (vw: number, vh: number) => number;
  /** Max block width (fraction of vw): the size shrinks to fit. */
  maxW?: number;
  ink?: 'cream' | 'char';
  /** Break the line before this word index (or these). */
  br?: number | number[];
  /** Soft gradient behind the text: side of the screen, extent (fraction), opacity. */
  scrim?: SideScrim;
  /** Soft patch right under the text (engine/scrim.ts), on top of the side scrim if both are set. */
  box?: BoxScrim;
}

export type TextSpecs = Record<number, { d?: TextSpec; m?: TextSpec }>;

/**
 * Owns the text of one scene: builds a block per frame from the frame data
 * (`text` of the d/m shot), places it by spec and runs the cuts:
 *  - swap blocks with the same prefix change only their tail;
 *  - otherwise the old block leaves, then the new one enters (after slow cuts).
 */
export class TextRunner {
  blocks = new Map<number, TextBlock>();
  shown: number | null = null;
  private api!: EngineApi;
  private pending: gsap.core.Timeline | null = null;
  private scrimOp = new Map<number, { v: number }>();
  onEnter: ((i: number, b: TextBlock, instant: boolean, delay?: number) => void) | null = null;
  onLeave: ((i: number, b: TextBlock, instant: boolean) => void) | null = null;
  onLayout: ((i: number, b: TextBlock) => void) | null = null;

  constructor(private sceneId: string, private specs: TextSpecs, private cls = '') {}

  shot(i: number, bp: Bp = this.api.vp().bp): ShotDef {
    const f = this.api.scene(this.sceneId).def.frames[i];
    return (bp === 'm' && f.m) || f.d;
  }

  spec(i: number): TextSpec | undefined {
    const s = this.specs[i];
    if (!s) return undefined;
    return this.api.vp().bp === 'm' ? s.m ?? s.d : s.d;
  }

  mount(api: EngineApi) {
    this.api = api;
    this.build();
    document.fonts?.addEventListener('loadingdone', () => this.layoutAll());
  }

  build() {
    for (const b of this.blocks.values()) b.el.remove();
    this.blocks.clear();
    const n = this.api.scene(this.sceneId).def.frames.length;
    for (let i = 0; i < n; i++) {
      const def = this.shot(i).text;
      const sp = this.spec(i);
      if (!def || !sp) continue;
      const b = buildText(def, `k47 ${this.cls}`.trim());
      b.el.dataset.frame = this.api.scene(this.sceneId).def.frames[i].id;
      for (const k of sp.br === undefined ? [] : Array.isArray(sp.br) ? sp.br : [sp.br]) {
        if (!b.words[k]) continue;
        const prev = b.words[k].previousSibling;
        if (prev && prev.nodeType === 3) prev.remove();
        b.words[k].before(document.createElement('br'));
      }
      this.api.textLayer.appendChild(b.el);
      hideNow(b);
      this.blocks.set(i, b);
      if (!this.scrimOp.has(i)) this.scrimOp.set(i, { v: 0 });
    }
    this.layoutAll();
  }

  layoutAll() {
    for (const [i, b] of this.blocks) this.layout(i, b);
  }

  layout(i: number, b: TextBlock) {
    const sp = this.spec(i);
    if (!sp) return;
    const { w, h } = this.api.vp();
    const el = b.el;
    let fs = sp.fs(w, h);
    el.style.fontSize = `${fs}px`;
    if (sp.maxW && el.offsetWidth > sp.maxW * w) {
      fs *= (sp.maxW * w) / el.offsetWidth;
      el.style.fontSize = `${fs}px`;
    }
    const bw = el.offsetWidth;
    const bh = el.offsetHeight;
    const align = sp.align ?? 'r';
    const x = align === 'r' ? sp.x * w - bw : align === 'l' ? sp.x * w : sp.x * w - bw / 2;
    const va = sp.valign ?? 't';
    const y0 = sp.yPx ? sp.yPx(w, h) : sp.y * h;
    const y = va === 't' ? y0 : va === 'b' ? y0 - bh : y0 - bh / 2;
    el.style.left = `${Math.round(x)}px`;
    el.style.top = `${Math.round(y)}px`;
    el.style.textAlign = align === 'r' ? 'right' : align === 'l' ? 'left' : 'center';
    if (b.sub) b.sub.style.marginInline = align === 'c' ? 'auto' : align === 'l' ? 'auto 0' : '';
    el.classList.toggle('ink-char', sp.ink === 'char');
    el.classList.toggle('ink-cream', sp.ink !== 'char');
    el.classList.toggle('ink-paper', false);
    this.onLayout?.(i, b);
  }

  resize() {
    const keep = this.shown;
    this.pending?.kill();
    this.pending = null;
    this.build();
    this.shown = null;
    if (keep !== null) {
      const b = this.blocks.get(keep);
      if (b) {
        showNow(b, this.api.reduced);
        this.shown = keep;
        this.scrim(keep, true, true);
        this.onEnter?.(keep, b, true);
      }
    }
  }

  private scrim(i: number, on: boolean, instant: boolean) {
    const o = this.scrimOp.get(i);
    if (!o) return;
    gsap.killTweensOf(o);
    if (instant) o.v = on ? 1 : 0;
    else gsap.to(o, { v: on ? 1 : 0, duration: on ? 0.7 : 0.35, ease: 'power1.inOut' });
    this.api.invalidate(900);
  }

  private delay(e: FrameEvent) {
    return pictureDelay(this.api, this.sceneId, e);
  }

  frame(e: FrameEvent) {
    const reduced = this.api.reduced;
    const to = e.to;
    const toB = to !== null ? this.blocks.get(to) ?? null : null;
    const fromI = this.shown;
    const fromB = fromI !== null ? this.blocks.get(fromI) ?? null : null;
    this.pending?.kill();
    this.pending = null;
    // anything else that may still be visible (fast scrolling) goes now
    for (const [i, b] of this.blocks) if (b !== toB && b !== fromB) {
      hideNow(b);
      this.scrim(i, false, true);
    }
    const land = () => {
      if (to === null || !toB) return;
      bus.emit('text', { scene: this.sceneId, frame: this.api.scene(this.sceneId).def.frames[to].id, text: toB.def.text, dir: e.dir });
    };
    if (e.instant) {
      if (fromB && fromB !== toB) {
        hideNow(fromB);
        this.scrim(fromI!, false, true);
        this.onLeave?.(fromI!, fromB, true);
      }
      if (toB) {
        showNow(toB, reduced);
        this.scrim(to!, true, true);
        this.onEnter?.(to!, toB, true);
      }
      this.shown = toB ? to : null;
      return;
    }
    if (fromB === toB) return;
    this.shown = toB ? to : null;
    if (fromB) {
      // leaving the scene: the scrim must not linger over the next one
      this.scrim(fromI!, false, to === null);
      this.onLeave?.(fromI!, fromB, false);
    }
    if (toB) this.scrim(to!, true, false);
    // swap: same prefix → only the tail changes
    if (fromB && toB && fromB.def.kind === 'swap' && toB.def.kind === 'swap' && fromB.prefix && fromB.prefix === toB.prefix) {
      const tl = exit(fromB, { reduced, only: fromB.tail });
      tl.call(() => {
        hideNow(fromB);
        enter(toB, { reduced, only: toB.tail, onLand: land });
        this.onEnter?.(to!, toB, false);
      });
      this.pending = tl;
      return;
    }
    if (fromB) {
      const tl = exit(fromB, { reduced });
      if (toB)
        tl.call(() => {
          const wait = this.delay(e);
          enter(toB, { reduced, onLand: land, delay: wait });
          this.onEnter?.(to!, toB, false, wait);
        });
      this.pending = tl;
    } else if (toB) {
      const wait = this.delay(e);
      enter(toB, { reduced, delay: wait, onLand: land });
      this.onEnter?.(to!, toB, false, wait);
    }
  }

  /** Scrim layers for the blocks that are (fading) on. Call from compose. Frames sharing one scrim spec share one layer. */
  compose(ctx: ComposeCtx, layers: Layer[]) {
    if (ctx.frame === -1) return;
    const acc = new Map<NonNullable<TextSpec['scrim']>, { k: number; i: number }>();
    for (const [i, o] of this.scrimOp) {
      if (o.v <= 0.002) continue;
      const sc = this.spec(i)?.scrim;
      if (!sc) continue;
      const a = acc.get(sc);
      if (!a || a.k < o.v) acc.set(sc, { k: o.v, i });
    }
    for (const [sc, a] of acc) {
      layers.push(scrimLayer(`${this.sceneId}:scrim:${a.i}`, ctx.vw, ctx.vh, sc.side, sc.extent, sc.op * a.k, sc.color));
    }
    // box scrims follow their block's own scrim envelope (in with the text, out with it)
    for (const [i, o] of this.scrimOp) {
      if (o.v <= 0.002) continue;
      const bx = this.spec(i)?.box;
      const b = this.blocks.get(i);
      if (!bx || !b) continue;
      const g = blockBox(b, bx.part);
      if (!g) continue;
      layers.push(boxScrimLayer(`${this.sceneId}:box:${i}`, g.box, (bx.pad ?? 0.6) * g.fs, bx.op * o.v, bx.color ?? SCRIM_CHAR));
    }
  }
}

/**
 * Seconds until the entered frame's picture is up on a slow cut (black / open / fade), in
 * both directions: text and in-frame UI wait for it, so nothing shows over black. The cut that
 * plays belongs to the entered frame going forward and to the frame being left going back;
 * when that frame is in the next scene (scrolling back into this one) its default length is used.
 */
export function pictureDelay(api: EngineApi, sceneId: string, e: FrameEvent): number {
  const k = e.kind;
  if (e.instant || (k !== 'black' && k !== 'open' && k !== 'fade')) return 0;
  const frames = api.scene(sceneId).def.frames;
  const i = e.dir > 0 ? e.to : e.from;
  const f = i !== null ? frames[i] : null;
  return (cutMs(k, f?.cutMs) / 1000) * 0.6;
}

/** A charcoal gradient from one side of the screen (now in engine/scrim.ts, with the box scrim). */
export { scrimLayer } from '../engine/scrim';

/* ---------- charcoal masks ---------- */

/** A DOM element painted with a charcoal alpha mask from public/gfx, in the current text colour. */
export function charcoal(name: string, cls = ''): HTMLDivElement {
  const el = document.createElement('div');
  el.className = `k47-gfx ${cls}`.trim();
  el.setAttribute('aria-hidden', 'true');
  const url = `url("${GFX(name)}")`;
  el.style.maskImage = url;
  el.style.webkitMaskImage = url;
  return el;
}
