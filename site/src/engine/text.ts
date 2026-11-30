import { gsap } from 'gsap';
import { overlapArea } from './geom';
import { lumaCells, lumaStats, solidAlphaAt } from './luma';
import type { Anchor, Rect, ShotOut, TextDef } from './types';
import { consentLift } from '../scenes/m-safe';

/**
 * Kinetic type. Words are split by spaces only (punctuation stays inside its word's
 * span); the block carries the full sentence in aria-label and the word spans are
 * aria-hidden. Words enter right-to-left; the weight breathes 300 → 420 on landing.
 */

export interface TextBlock {
  el: HTMLElement;
  words: HTMLElement[];
  sub: HTMLElement | null;
  def: TextDef;
  /** swap pattern: index of the first word of the changing tail */
  tail: number;
  prefix: string;
}

const ROLE: Record<string, string> = { heading: 'h2', item: 'p' };

/** Build a split-text block. `text` may contain "|" (swap pattern: prefix|tail). */
export function buildText(def: TextDef, className = ''): TextBlock {
  const kind = def.kind ?? 'line';
  const tag = def.role === 'item' ? 'p' : ROLE[def.role ?? 'heading'] ?? 'h2';
  const el = document.createElement(tag === 'p' ? 'div' : tag);
  const [prefix, tailText] = def.text.includes('|') ? def.text.split('|') : ['', def.text];
  const full = (prefix ? `${prefix.trim()} ${tailText.trim()}` : tailText.trim()) + (def.sub ? ` ${def.sub}` : '');
  el.className = `tx tx-${kind} ${def.blend ? 'blend' : ''} ink-${def.ink ?? 'paper'} ${className}`.trim();
  if (tag === 'p') el.setAttribute('role', 'group');
  el.setAttribute('aria-label', full);
  el.setAttribute('dir', 'rtl');
  el.setAttribute('lang', 'he');
  const line = document.createElement('span');
  line.className = 'tx-line';
  line.setAttribute('aria-hidden', 'true');
  const words: HTMLElement[] = [];
  const addWords = (s: string) => {
    for (const w of s.trim().split(/\s+/).filter(Boolean)) {
      if (words.length) line.appendChild(document.createTextNode(' '));
      const span = document.createElement('span');
      span.className = 'w';
      span.textContent = w;
      line.appendChild(span);
      words.push(span);
    }
  };
  addWords(prefix);
  const tail = words.length;
  addWords(tailText);
  el.appendChild(line);
  let sub: HTMLElement | null = null;
  if (def.sub) {
    sub = document.createElement('span');
    sub.className = 'tx-sub';
    sub.setAttribute('aria-hidden', 'true');
    sub.textContent = def.sub;
    el.appendChild(sub);
  }
  return { el, words, sub, def, tail, prefix: prefix.trim() };
}

/**
 * Base font size in px for a text kind (ART-DIRECTION: single words clamp(4rem, 18vw, 22rem)).
 * A word dominates the frame; longer text is only scaled down as far as it needs to fit one line.
 */
export function baseSize(def: TextDef, area: Rect, vw: number, vh: number): number {
  const portrait = vw < vh;
  const k = def.size ?? 1;
  const rem = 16;
  switch (def.kind ?? 'line') {
    case 'word':
    case 'scale':
      return k * (portrait ? Math.max(4 * rem, vw * 0.22) : Math.min(Math.max(4 * rem, vw * 0.17), 22 * rem, area.h * 0.55));
    case 'display':
      return k * (portrait ? vw * 0.2 : Math.min(vw * 0.14, vh * 0.24));
    case 'swap':
    case 'line':
    default:
      return k * (portrait ? vw * 0.18 : Math.min(vw * 0.11, vh * 0.2));
  }
}

const inflate = (r: Rect, d: number): Rect => ({ x: r.x - d, y: r.y - d, w: r.w + 2 * d, h: r.h + 2 * d });

export type Ink = 'diff' | 'cream' | 'char';

/**
 * Pick the ink that reads best on a backdrop of mean luminance L and spread `std`.
 * Difference only where it inverts cleanly (calm, clearly light or dark backdrop).
 */
export function chooseInk(L: number, std: number, allowDiff: boolean): { ink: Ink; score: number } {
  const opts: { ink: Ink; score: number }[] = [
    { ink: 'cream', score: 0.91 - L - std * 1.1 },
    { ink: 'char', score: L - 0.08 - std * 1.1 },
  ];
  if (allowDiff) opts.push({ ink: 'diff', score: Math.abs(0.95 - 2 * L) - std * 2.6 });
  return opts.reduce((a, b) => (b.score > a.score ? b : a));
}

const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
const ratio = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
/** sRGB luma of the inks: cream #eee8dc, charcoal #121110; the film's paper (difference) #f6f2ea */
const CREAM_V = 0.91;
const CHAR_V = 0.068;
const PAPER_V = 0.95;

/**
 * Choose the ink from the luminance cells under the glyph band (scrims applied): the 10th percentile of the
 * WCAG contrast per ink; difference only where it clears 3:1 with room (it is the montage's own look, kept
 * where it reads). Score: p10 contrast, capped (beyond ~7:1 more contrast buys nothing), mapped near chooseInk's range.
 */
export function inkContrast(cells: { v: number; x: number; y: number }[], scrims: import('./types').Layer[]): { ink: Ink; score: number; p10: number; plain: Ink } {
  const bg = cells.map((c) => {
    let v = c.v;
    for (const s of scrims) {
      const a = solidAlphaAt(s, c.x, c.y);
      if (a > 0) v = v * (1 - a) + (s.color && s.color.toLowerCase() !== '#121110' ? CREAM_V : CHAR_V) * a;
    }
    return v;
  });
  const p10 = (f: (v: number) => number) => {
    const cs = bg.map(f).sort((a, b) => a - b);
    return cs[Math.floor(cs.length * 0.1)];
  };
  const cand: { ink: Ink; p10: number }[] = [
    { ink: 'cream', p10: p10((v) => ratio(lin(CREAM_V), lin(v))) },
    { ink: 'char', p10: p10((v) => ratio(lin(CHAR_V), lin(v))) },
    { ink: 'diff', p10: p10((v) => ratio(lin(Math.abs(PAPER_V - v)), lin(v)) - 0.5) },
  ];
  const best = cand.reduce((a, b) => (b.p10 > a.p10 ? b : a));
  const plain = cand[0].p10 >= cand[1].p10 ? cand[0] : cand[1];
  return { ink: best.ink, p10: best.p10, plain: plain.ink, score: Math.min(best.p10, 7) / 7 - (best.p10 < 3 ? (3 - best.p10) * 0.4 : 0) };
}

export function applyInk(b: TextBlock, ink: Ink) {
  b.el.classList.toggle('blend', ink === 'diff');
  b.el.classList.toggle('ink-cream', ink === 'cream');
  b.el.classList.toggle('ink-char', ink === 'char');
  b.el.classList.toggle('ink-paper', false);
  b.el.dataset.ink = ink;
}

/**
 * Size and place a block inside `area`: never over a face or an `avoid` area; among
 * the remaining anchors and sizes pick the one that reads best (for montage words also
 * choosing the ink from the sampled backdrop), preferring larger type and the order of `at`.
 * `outs` are the shot at the start and end of the frame (push-in moves faces).
 */
export function placeText(b: TextBlock, outs: ShotOut[], vw: number, vh: number): Anchor {
  const def = b.def;
  const area = outs[0].area;
  const portrait = vw < vh;
  const el = b.el;
  el.style.left = '0px';
  el.style.top = '0px';
  const cands: Anchor[] = def.at?.length ? def.at : portrait ? ['b', 't', 'c'] : ['r', 'l', 'b', 'c'];
  const mx = portrait ? vw * 0.06 : Math.max(vw * 0.05, 28);
  // desktop: below the chrome's top row (logotype, sound, «לתאם ערב»: 16–60px) wherever the area starts at the top
  const myT = portrait ? vh * 0.08 : Math.max(area.h * 0.06, 20, 76 - area.y);
  // phones: the consent strip, while it waits, raises the bottom band by its height (scenes/m-safe.ts)
  const myB = portrait ? Math.max(vh * 0.1, 84) + consentLift() : Math.max(area.h * 0.06, 20);
  const maxW = area.w - 2 * mx;
  // fit the base size to one line
  let fs0 = baseSize(def, area, vw, vh);
  el.style.fontSize = `${fs0}px`;
  if (el.offsetWidth > maxW) fs0 *= maxW / el.offsetWidth;
  const w0 = el.offsetWidth * (fs0 / parseFloat(el.style.fontSize));
  const h0 = el.offsetHeight * (fs0 / parseFloat(el.style.fontSize));
  const pos = (a: Anchor, k: number): Rect => {
    const w = w0 * k;
    const h = h0 * k;
    const right = area.x + area.w - mx - w;
    const left = area.x + mx;
    const cx = area.x + (area.w - w) / 2;
    const cy = area.y + (area.h - h) / 2;
    const top = area.y + myT;
    const bottom = area.y + area.h - myB - h;
    switch (a) {
      case 'r': return { x: right, y: cy, w, h };
      case 'l': return { x: left, y: cy, w, h };
      case 'c': return { x: cx, y: cy, w, h };
      case 't': case 'tr': return { x: right, y: top, w, h };
      case 'tl': return { x: left, y: top, w, h };
      case 'b': case 'br': return { x: right, y: bottom, w, h };
      case 'bl': return { x: left, y: bottom, w, h };
    }
  };
  const pad = Math.min(vw, vh) * 0.02;
  const blocked = outs.flatMap((o) => [...o.faces, ...o.avoid].map((f) => inflate(f, pad)));
  const main = outs[0].layers.find((l) => l.kind === 'image' && l.blend !== 'screen' && l.key.endsWith(':main'));
  // scrims of the shot (side or box): they darken what is under the text, the estimate takes them in
  const scrims = outs[0].layers.filter((l) => l.kind === 'solid' && !!l.feather && /scrim/.test(l.key));
  const adaptive = !!def.blend;
  const sizes = adaptive ? [1, 0.88, 0.76, 0.64, 0.54, 0.46] : [1];
  let best = { a: cands[0], k: 1, ink: 'cream' as Ink, cost: Infinity, p10: Infinity, plain: 'cream' as Ink };
  sizes.forEach((k, si) => {
    cands.forEach((a, i) => {
      const r = pos(a, k);
      const hit = blocked.reduce((s, f) => s + overlapArea(r, f), 0) / Math.max(r.w * r.h, 1);
      // glyphs sit in the middle of the line box
      const gr = { x: r.x, y: r.y + r.h * 0.12, w: r.w, h: r.h * 0.76 };
      let ink: Ink = (def.ink ?? 'paper') === 'char' ? 'char' : 'cream';
      let read = 0;
      let p10 = Infinity;
      let plain: Ink = ink;
      if (adaptive) {
        // the ink whose weakest part (10th percentile of the contrast under the glyph band) reads best
        const cells = lumaCells(main, gr);
        if (cells?.length) {
          // a box scrim of its own (TextDef.scrim) will sit under the glyphs wherever the block goes
          const own = def.scrim ? [{ key: 'own:scrim', kind: 'solid' as const, rect: inflate(r, 4), opacity: def.scrim.op, color: def.scrim.color ?? '#121110' }] : [];
          const c = inkContrast(cells, [...scrims, ...own]);
          ink = c.ink;
          read = c.score;
          p10 = c.p10;
          plain = c.plain;
        } else {
          const st = lumaStats(main, gr);
          if (st) {
            const c = chooseInk(st.mean, st.std, true);
            ink = c.ink;
            read = c.score;
          }
        }
      }
      const cost = hit * 40 - read * 2 + i * 0.07 + si * 0.22;
      if (cost < best.cost) best = { a, k, ink, cost, p10, plain };
    });
  });
  const fs = fs0 * best.k;
  el.style.fontSize = `${fs}px`;
  const r = pos(best.a, best.k);
  // difference blending never sits on a box scrim (over a darkened ground it turns mid-grey): a plain ink does
  el.dataset.scrim = def.scrim ? '1' : '0';
  if (adaptive) applyInk(b, def.scrim && best.ink === 'diff' ? best.plain : best.ink);
  el.style.left = `${Math.round(r.x)}px`;
  el.style.top = `${Math.round(r.y)}px`;
  el.style.textAlign = best.a === 'l' || best.a === 'tl' || best.a === 'bl' ? 'left' : best.a === 'c' ? 'center' : 'right';
  el.dataset.at = best.a;
  return best.a;
}

/* ---------- motion ---------- */

const ENTER_X = 0.32; // em, from the right
const EXIT_X = -0.18;

export function setWeight(b: TextBlock, w: number) {
  b.el.style.setProperty('--wg', String(w));
}

/** Words enter right-to-left, then the weight breathes up. */
export function enter(b: TextBlock, o: { reduced: boolean; delay?: number; only?: number; onLand?: () => void }): gsap.core.Timeline {
  const tl = gsap.timeline({ delay: o.delay ?? 0 });
  const words = o.only !== undefined ? b.words.slice(o.only) : b.words;
  gsap.killTweensOf([b.el, ...b.words, b.sub].filter(Boolean));
  b.el.style.visibility = 'visible';
  gsap.set(b.el, { opacity: 1 });
  if (o.only !== undefined) gsap.set(b.words.slice(0, o.only), { opacity: 1, x: 0 });
  const breath = (b.def.kind ?? 'line') !== 'display';
  if (o.reduced) {
    tl.fromTo(words, { opacity: 0, x: 0 }, { opacity: 1, duration: 0.45, ease: 'power1.out' });
    if (b.sub) tl.fromTo(b.sub, { opacity: 0 }, { opacity: 0.86, duration: 0.45 }, 0.1);
    if (breath) setWeight(b, 380);
    if (o.onLand) tl.call(o.onLand);
    return tl;
  }
  const wv = { v: 300 };
  if (breath) setWeight(b, 300);
  tl.fromTo(
    words,
    { opacity: 0, x: (_i: number, t: HTMLElement) => ENTER_X * parseFloat(getComputedStyle(t).fontSize) },
    { opacity: 1, x: 0, duration: 0.5, ease: 'expo.out', stagger: 0.075 },
  );
  if (breath) {
    tl.to(wv, { v: 420, duration: 0.4, ease: 'sine.inOut', onUpdate: () => setWeight(b, wv.v) }, '>-0.22');
  }
  if (o.onLand) tl.call(o.onLand, undefined, '<');
  if (b.sub) tl.fromTo(b.sub, { opacity: 0, y: 8 }, { opacity: 0.86, y: 0, duration: 0.6, ease: 'power2.out' }, '<');
  return tl;
}

export function exit(b: TextBlock, o: { reduced: boolean; only?: number }): gsap.core.Timeline {
  const tl = gsap.timeline();
  const words = o.only !== undefined ? b.words.slice(o.only) : b.words;
  gsap.killTweensOf([b.el, ...b.words, b.sub].filter(Boolean));
  if (o.reduced) {
    tl.to([...words, b.sub].filter(Boolean), { opacity: 0, duration: 0.3 });
  } else {
    tl.to(words, {
      opacity: 0,
      x: (_i: number, t: HTMLElement) => EXIT_X * parseFloat(getComputedStyle(t).fontSize),
      duration: 0.14,
      ease: 'power2.in',
      stagger: 0.02,
    });
    if (b.sub) tl.to(b.sub, { opacity: 0, duration: 0.14 }, 0);
  }
  if (o.only === undefined) tl.set(b.el, { visibility: 'hidden' });
  return tl;
}

export function hideNow(b: TextBlock) {
  gsap.killTweensOf([b.el, ...b.words, b.sub].filter(Boolean));
  gsap.set(b.words, { opacity: 0 });
  if (b.sub) gsap.set(b.sub, { opacity: 0 });
  b.el.style.visibility = 'hidden';
}

export function showNow(b: TextBlock, reduced: boolean) {
  gsap.killTweensOf([b.el, ...b.words, b.sub].filter(Boolean));
  b.el.style.visibility = 'visible';
  gsap.set(b.el, { opacity: 1 });
  gsap.set(b.words, { opacity: 1, x: 0 });
  if (b.sub) gsap.set(b.sub, { opacity: 0.86, y: 0 });
  if ((b.def.kind ?? 'line') !== 'display') setWeight(b, reduced ? 380 : 420);
}
