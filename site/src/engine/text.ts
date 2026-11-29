import { gsap } from 'gsap';
import { overlapArea } from './geom';
import { lumaUnder } from './luma';
import type { Anchor, Rect, ShotOut, TextDef } from './types';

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
  /** difference text: push the backdrop darker (true) or lighter (false) under the words */
  scrimDark?: boolean;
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

/** Base font size in px for a text kind. */
export function baseSize(def: TextDef, area: Rect, vw: number, vh: number): number {
  const portrait = vw < vh;
  const k = def.size ?? 1;
  switch (def.kind ?? 'line') {
    case 'word':
    case 'scale':
      return k * (portrait ? Math.min(vw * 0.17, vh * 0.085) : Math.min(vw * 0.105, area.h * 0.3, vh * 0.2));
    case 'display':
      return k * (portrait ? Math.min(vw * 0.15, vh * 0.075) : Math.min(vw * 0.095, vh * 0.17));
    case 'swap':
    case 'line':
    default:
      return k * (portrait ? Math.min(vw * 0.12, vh * 0.06) : Math.min(vw * 0.075, vh * 0.13));
  }
}

const inflate = (r: Rect, d: number): Rect => ({ x: r.x - d, y: r.y - d, w: r.w + 2 * d, h: r.h + 2 * d });

/**
 * Size and place a block inside `area`, avoiding faces. Returns the chosen anchor.
 * `outs` are the shot at the start and end of the frame (push-in moves faces).
 */
export function placeText(b: TextBlock, outs: ShotOut[], vw: number, vh: number): Anchor {
  const def = b.def;
  const area = outs[0].area;
  const portrait = vw < vh;
  let fs = baseSize(def, area, vw, vh);
  const el = b.el;
  el.style.fontSize = `${fs}px`;
  el.style.left = '0px';
  el.style.top = '0px';
  const cands: Anchor[] = def.at?.length ? def.at : portrait ? ['b', 't', 'c'] : ['r', 'l', 'b', 'c'];
  const maxW = portrait ? area.w * 0.86 : cands[0] === 'c' ? area.w * 0.8 : area.w * 0.46;
  let w = el.offsetWidth;
  if (w > maxW) {
    fs *= maxW / w;
    el.style.fontSize = `${fs}px`;
  }
  w = el.offsetWidth;
  const h = el.offsetHeight;
  const mx = portrait ? vw * 0.08 : Math.max(vw * 0.07, 32);
  const myT = portrait ? vh * 0.1 : Math.max(area.h * 0.12, 24);
  const myB = portrait ? vh * 0.12 : Math.max(area.h * 0.12, 24);
  const pos = (a: Anchor): Rect => {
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
  const pad = Math.min(vw, vh) * 0.04;
  const faces = outs.flatMap((o) => o.faces.map((f) => inflate(f, pad)));
  // cost: faces (never), then backdrop contrast for the ink, then the order of preference
  const main = outs[0].layers.find((l) => l.kind === 'image' && l.blend !== 'screen' && l.key.endsWith(':main'));
  let best: Anchor = cands[0];
  let bestCost = Infinity;
  cands.forEach((a, i) => {
    const r = pos(a);
    const face = faces.reduce((s, f) => s + overlapArea(r, f), 0) / Math.max(r.w * r.h, 1);
    const L = lumaUnder(main, r);
    let read = 0;
    if (L !== null) {
      if (def.blend) read = 1 - Math.min(1, Math.abs(L - 0.5) * 2.4); // difference: mid-grey is illegible
      else if ((def.ink ?? 'paper') === 'paper') read = L;
      else read = 1 - L;
    }
    const cost = face * 20 + read * 1.6 + i * 0.1;
    if (cost < bestCost) {
      bestCost = cost;
      best = a;
    }
  });
  const r = pos(best);
  const Lb = lumaUnder(main, r);
  b.scrimDark = Lb === null ? true : Lb < 0.5;
  el.style.left = `${Math.round(r.x)}px`;
  el.style.top = `${Math.round(r.y)}px`;
  el.style.textAlign = best === 'l' || best === 'tl' || best === 'bl' ? 'left' : best === 'c' ? 'center' : 'right';
  el.dataset.at = best;
  return best;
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
