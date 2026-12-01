import { info, loader } from '../engine/assets';
import { env } from '../engine/env';
import type { Clip, Grade, Layer, Rect } from '../engine/types';
import type { Renderer } from './types';

/**
 * CSS fallback (no WebGL): the same layer model drawn with positioned <img>s,
 * clip-path, mask-image and CSS filters approximating the grade.
 */
interface Node {
  wrap: HTMLDivElement;
  img: HTMLImageElement | null;
  asset?: string;
  used: boolean;
}

export class DOMRenderer implements Renderer {
  kind = 'dom' as const;
  el: HTMLDivElement;
  private nodes = new Map<string, Node>();

  constructor() {
    this.el = document.createElement('div');
    this.el.className = 'stage-dom';
    this.el.setAttribute('aria-hidden', 'true');
    loader.onLoad((id, _img, up) => {
      for (const n of this.nodes.values()) if (n.asset === id && n.img && (up || !n.img.src)) this.fill(n, id);
    });
  }

  resize() {}

  private fill(n: Node, id: string) {
    const src = loader.get(id);
    if (!src || !n.img) return;
    n.img.src = src.currentSrc || src.src;
    n.img.style.visibility = 'visible';
  }

  private node(l: Layer): Node {
    let n = this.nodes.get(l.key);
    if (n && n.asset !== l.asset) {
      n.wrap.remove();
      n = undefined;
    }
    if (!n) {
      const wrap = document.createElement('div');
      wrap.className = 'dl';
      let img: HTMLImageElement | null = null;
      if (l.kind === 'image' && l.asset) {
        img = document.createElement('img');
        img.alt = '';
        img.decoding = 'async';
        img.style.visibility = 'hidden';
        wrap.style.background = info(l.asset).avg;
        wrap.appendChild(img);
      }
      n = { wrap, img, asset: l.asset, used: true };
      if (l.asset) this.fill(n, l.asset);
      this.nodes.set(l.key, n);
    }
    return n;
  }

  render(layers: Layer[]) {
    for (const n of this.nodes.values()) n.used = false;
    layers.forEach((l, z) => {
      if (l.opacity <= 0.001) return;
      const n = this.node(l);
      n.used = true;
      const s = n.wrap.style;
      const r = l.rect;
      s.transform = `translate(${r.x}px, ${r.y}px)`;
      s.width = `${r.w}px`;
      s.height = `${r.h}px`;
      s.opacity = String(l.opacity);
      s.zIndex = String(z);
      s.clipPath = clipCss(l.clip ?? null, r);
      s.mixBlendMode = l.blend === 'screen' ? 'screen' : '';
      if (l.kind === 'solid') {
        // feathered like the WebGL renderer: the colour, masked by linear ramps over the feathered edges
        s.background = l.color ?? '#000';
        const f = l.feather;
        if (f && (f[0] || f[1] || f[2] || f[3])) {
          const m = `linear-gradient(to right, transparent, #000 ${f[0] * 100}%, #000 ${100 - f[1] * 100}%, transparent), linear-gradient(to bottom, transparent, #000 ${f[2] * 100}%, #000 ${100 - f[3] * 100}%, transparent)`;
          s.maskImage = m;
          s.webkitMaskImage = m;
          s.maskComposite = 'intersect';
          s.setProperty('-webkit-mask-composite', 'source-in');
        } else {
          s.maskImage = '';
          s.webkitMaskImage = '';
        }
      } else if (l.kind === 'vignette') {
        s.background = 'radial-gradient(ellipse at center, rgba(0,0,0,0) 45%, rgba(0,0,0,.55) 100%)';
      } else if (n.img) {
        const uv = l.uv ?? { x: 0, y: 0, w: 1, h: 1 };
        const iw = r.w / uv.w;
        const ih = r.h / uv.h;
        const radial = env.reduced ? 0 : l.radial ?? 0;
        const k = 1 + 0.15 * radial;
        const is = n.img.style;
        is.width = `${iw}px`;
        is.height = `${ih}px`;
        is.transform = `translate(${-uv.x * iw}px, ${-uv.y * ih}px)`;
        n.wrap.style.setProperty('--k', String(k));
        is.filter = gradeCss(l.grade, l.blend === 'screen') + (radial > 0.01 ? ` blur(${(radial * 10).toFixed(1)}px)` : '');
        is.scale = radial > 0.01 ? String(k) : '';
        const f = l.feather;
        const fr = Math.max(f?.[1] ?? 0, l.featherBottomR ? (f?.[1] ?? 0) * 1.3 : 0);
        if (f && (f[0] || fr || f[2] || f[3])) {
          const m = `linear-gradient(to right, transparent, #000 ${f[0] * 100}%, #000 ${100 - fr * 100}%, transparent), linear-gradient(to bottom, transparent, #000 ${f[2] * 100}%, #000 ${100 - f[3] * 100}%, transparent)`;
          s.maskImage = m;
          s.webkitMaskImage = m;
          s.maskComposite = 'intersect';
          s.setProperty('-webkit-mask-composite', 'source-in');
        } else {
          s.maskImage = '';
          s.webkitMaskImage = '';
        }
      }
      if (n.wrap.parentNode !== this.el) this.el.appendChild(n.wrap);
    });
    for (const [k, n] of this.nodes) {
      if (!n.used) {
        n.wrap.remove();
        this.nodes.delete(k);
      }
    }
  }

  destroy() {
    this.el.remove();
  }
}

function clipCss(c: Clip | null, r: Rect): string {
  if (!c) return '';
  switch (c.kind) {
    case 'circle':
      return `circle(${c.r}px at ${c.cx - r.x}px ${c.cy - r.y}px)`;
    case 'tri':
      return `polygon(${c.pts.map(([x, y]) => `${x - r.x}px ${y - r.y}px`).join(',')})`;
    case 'rect': {
      const q = c.rect;
      return `inset(${q.y - r.y}px ${r.x + r.w - q.x - q.w}px ${r.y + r.h - q.y - q.h}px ${q.x - r.x}px)`;
    }
  }
}

/** CSS approximation of the shader grade: levels → brightness+contrast; lift → contrast. */
function gradeCss(g: Grade | undefined, screen: boolean): string {
  if (!g) return '';
  const out: string[] = [];
  const b = g.black / 255;
  const w = g.white / 255;
  if (b > 0 || w < 1) {
    // (x - b) / (w - b)  ==  contrast(c) ∘ brightness(k)
    const slope = 1 / (w - b);
    const c = 1 + 2 * (b * slope);
    const k = slope / c;
    out.push(`brightness(${k.toFixed(3)})`, `contrast(${c.toFixed(3)})`);
  }
  let sat = g.sat;
  if (g.global) sat *= 0.92;
  if (sat !== 1) out.push(`saturate(${sat.toFixed(3)})`);
  if (g.blue > 0) out.push(`hue-rotate(${(-g.blue * 0.35).toFixed(1)}deg)`);
  if (g.global && !screen) out.push('contrast(0.92)', 'brightness(1.02)');
  return out.join(' ');
}
