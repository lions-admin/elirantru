import manifest from '../data/assets.json';
import { art } from '../data/art';
import '../styles/defer.css';

/** Manifest entry written by site/scripts/convert-images.py (do not edit by hand). */
interface Entry {
  w: number;
  h: number;
  orient: 'L' | 'P';
  widths: number[];
  avg: string;
}

const M = manifest as unknown as Record<string, Entry>;
const BASE = import.meta.env.BASE_URL + 'img/';
const FALLBACK_AVG = '#1b1917';

export interface AssetInfo {
  id: string;
  exists: boolean;
  w: number;
  h: number;
  avg: string;
  /** Crop applied before layout, original px. */
  crop: [number, number, number, number];
}

const infoCache = new Map<string, AssetInfo>();

export function info(id: string): AssetInfo {
  let i = infoCache.get(id);
  if (i) return i;
  const e = M[id];
  const w = e?.w ?? (id.includes('2x3') ? 1024 : 1536);
  const h = e?.h ?? (id.includes('2x3') ? 1536 : 1024);
  i = { id, exists: !!e, w, h, avg: e?.avg ?? FALLBACK_AVG, crop: art(id).crop ?? [0, 0, w, h] };
  infoCache.set(id, i);
  return i;
}

/**
 * Photos that are first seen small (inside a lens) and later full-screen: the first request
 * is capped at this width; the full rendition is requested when their scene becomes current.
 */
const LO_FIRST: Record<string, number> = { '527836': 800 };

type Listener = (id: string, img: HTMLImageElement, upgraded: boolean) => void;

interface Slot {
  img: HTMLImageElement;
  state: 'loading' | 'ok' | 'error';
  promise: Promise<HTMLImageElement | null>;
  /** Still the capped rendition; the full one has not been requested. */
  lo?: boolean;
}

/**
 * Progressive image loader. Uses <picture> (AVIF first, WebP fallback) with a
 * width-based srcset so the browser picks format and size; the decoded <img> is
 * then shared by both renderers (WebGL texture or DOM clone).
 */
class Loader {
  private slots = new Map<string, Slot>();
  private listeners = new Set<Listener>();
  private holder: HTMLElement;
  /** CSS px width the largest use of an image needs (set on resize). */
  need = { w: 1440, h: 900 };

  constructor() {
    this.holder = document.createElement('div');
    this.holder.hidden = true;
    this.holder.setAttribute('aria-hidden', 'true');
    document.body.appendChild(this.holder);
  }

  onLoad(fn: Listener) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  get(id: string): HTMLImageElement | null {
    const s = this.slots.get(id);
    return s && s.state === 'ok' ? s.img : null;
  }

  isSettled(id: string) {
    const s = this.slots.get(id);
    return !!s && s.state !== 'loading';
  }

  /** Display width (CSS px) at which the image covers the viewport. */
  private sizes(id: string) {
    const a = info(id);
    const [, , cw, ch] = a.crop;
    const cover = Math.max(this.need.w, this.need.h * (cw / ch));
    return Math.round(cover * (a.w / cw));
  }

  load(id: string, full = false): Promise<HTMLImageElement | null> {
    const have = this.slots.get(id);
    if (have) {
      if (full && have.lo) this.upgrade(id, have);
      return have.promise;
    }
    const e = M[id];
    const pic = document.createElement('picture');
    const img = document.createElement('img');
    img.alt = '';
    img.decoding = 'async';
    let resolve!: (v: HTMLImageElement | null) => void;
    const promise = new Promise<HTMLImageElement | null>((r) => (resolve = r));
    const slot: Slot = { img, state: 'loading', promise };
    this.slots.set(id, slot);
    if (!e) {
      // Not in the manifest (yet): stay on the avg-colour placeholder.
      slot.state = 'error';
      resolve(null);
      return promise;
    }
    const cap = !full && LO_FIRST[id] ? LO_FIRST[id] : Infinity;
    if (cap !== Infinity) slot.lo = true;
    const set = (ext: string) =>
      e.widths
        .filter((w) => w <= cap)
        .map((w) => `${BASE}${id}-${w}.${ext} ${Math.min(w, e.w)}w`)
        .join(', ');
    const sizes = cap !== Infinity ? `${cap}px` : `${this.sizes(id)}px`;
    const src = document.createElement('source');
    src.type = 'image/avif';
    src.srcset = set('avif');
    src.sizes = sizes;
    pic.appendChild(src);
    img.sizes = sizes;
    img.srcset = set('webp');
    img.src = `${BASE}${id}-${e.widths.filter((w) => w <= cap).pop() ?? e.widths[e.widths.length - 1]}.webp`;
    pic.appendChild(img);
    const done = () => {
      slot.state = 'ok';
      resolve(img);
      for (const fn of this.listeners) fn(id, img, false);
    };
    img.addEventListener(
      'load',
      () => {
        (img.decode ? img.decode() : Promise.resolve()).then(done, done);
      },
      { once: true },
    );
    img.addEventListener(
      'error',
      () => {
        slot.state = 'error';
        resolve(null);
      },
      { once: true },
    );
    this.holder.appendChild(pic);
    return promise;
  }

  /** Request the full rendition of a capped photo; swaps in without a gap when decoded. */
  private upgrade(id: string, slot: Slot) {
    const e = M[id];
    slot.lo = false;
    if (!e) return;
    const pic = document.createElement('picture');
    const img = document.createElement('img');
    img.alt = '';
    img.decoding = 'async';
    const set = (ext: string) => e.widths.map((w) => `${BASE}${id}-${w}.${ext} ${Math.min(w, e.w)}w`).join(', ');
    const sizes = `${this.sizes(id)}px`;
    const src = document.createElement('source');
    src.type = 'image/avif';
    src.srcset = set('avif');
    src.sizes = sizes;
    pic.appendChild(src);
    img.sizes = sizes;
    img.srcset = set('webp');
    img.src = `${BASE}${id}-${e.widths[e.widths.length - 1]}.webp`;
    pic.appendChild(img);
    const swap = () => {
      slot.promise.then(() => {
        slot.img = img;
        for (const fn of this.listeners) fn(id, img, true);
      });
    };
    img.addEventListener('load', () => (img.decode ? img.decode() : Promise.resolve()).then(swap, swap), { once: true });
    this.holder.appendChild(pic);
  }

  /** `full`: the photos are for the current scene, so capped ones get their full rendition. */
  preload(ids: Iterable<string>, full = false) {
    for (const id of ids) this.load(id, full);
  }

  private gfxDone = new Set<string>();
  /** Warm the cache with charcoal masks (public/gfx) shortly before a scene needs them. */
  preloadGfx(names: string[]): Promise<void> {
    return Promise.all(
      names.map(
        (n) =>
          new Promise<void>((res) => {
            if (this.gfxDone.has(n)) return res();
            this.gfxDone.add(n);
            const im = new Image();
            im.onload = im.onerror = () => res();
            im.src = `${import.meta.env.BASE_URL}gfx/${n}.webp`;
          }),
      ),
    ).then(() => undefined);
  }
}

export let loader: Loader;
export function initLoader() {
  loader = new Loader();
  return loader;
}
