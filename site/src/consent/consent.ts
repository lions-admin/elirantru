/**
 * Consent store (src/consent/README.md). The one place that decides what the site may keep in the browser
 * and which third-party scripts it may load. Nothing is written before the visitor chooses: reading is free,
 * writing the record happens in set() only.
 *
 *   necessary    always on: this record itself, the chat conversation kept in the tab (sessionStorage)
 *   preferences  remembering the sound choice (localStorage 'eliran.sound')
 *   analytics    no tool yet
 *   marketing    no tool yet
 *
 * The record lives in localStorage under KEY: { v, date (ISO), choices }. It is valid for 12 months and for
 * one VERSION; after that the banner asks again. Raise VERSION whenever a tool or a category's text changes.
 *
 * In the bundle: import { consent, loadWhenConsented } from './consent/consent'.
 * From outside: window.eliran.consent (merged into the existing window.eliran by exposeConsent()).
 */

export type Category = 'necessary' | 'preferences' | 'analytics' | 'marketing';
export type Choices = Record<Category, boolean>;
export interface ConsentRecord {
  v: number;
  date: string;
  choices: Choices;
}

/** Raise when a tool is added or a category's meaning changes: every visitor is asked again. */
export const VERSION = 1;
export const KEY = 'eliran.consent';
const MAX_AGE_MS = 365 * 24 * 3600_000;

export const CATEGORIES: readonly Category[] = ['necessary', 'preferences', 'analytics', 'marketing'];

/** Browser storage that belongs to a category: removed when that category is withdrawn. */
export const STORAGE: Partial<Record<Category, { local?: string[]; session?: string[] }>> = {
  preferences: { local: ['eliran.sound'] },
};

const read = (): ConsentRecord | null => {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const r = JSON.parse(raw) as ConsentRecord;
    if (!r || r.v !== VERSION || typeof r.date !== 'string' || !r.choices) return null;
    const t = Date.parse(r.date);
    if (!Number.isFinite(t) || Date.now() - t > MAX_AGE_MS || t > Date.now() + 86_400_000) return null;
    return r;
  } catch {
    return null;
  }
};

let current: ConsentRecord | null = read();

type ChangeDetail = { record: ConsentRecord; granted: Category[]; withdrawn: Category[] };
type Opener = (from?: HTMLElement | null) => void;
let opener: Opener | null = null;

function emit(detail: ChangeDetail) {
  window.dispatchEvent(new CustomEvent('consent:change', { detail }));
  const bus = (window as { eliran?: { bus?: { emit?: (t: string, e: unknown) => void } } }).eliran?.bus;
  try {
    // the engine bus is typed to the film's events; consent:change rides along for modules that only see the bus
    bus?.emit?.('consent:change', detail);
  } catch {
    /* a listener's error is not ours */
  }
}

function purge(cat: Category) {
  const s = STORAGE[cat];
  if (!s) return;
  try {
    s.local?.forEach((k) => localStorage.removeItem(k));
    s.session?.forEach((k) => sessionStorage.removeItem(k));
  } catch {
    /* storage unavailable: nothing was kept either */
  }
}

export const consent = {
  /** The valid record, or null when the visitor has not chosen (or the record expired / is from an older version). */
  get(): ConsentRecord | null {
    return current ? { ...current, choices: { ...current.choices } } : null;
  },
  /** necessary is always true; anything else only with a valid record that grants it. */
  has(cat: Category): boolean {
    if (cat === 'necessary') return true;
    return !!current?.choices[cat];
  },
  /** Save a decision (missing categories = false; necessary is always true). Fires consent:change. */
  set(choices: Partial<Choices>): ConsentRecord {
    const before = current;
    const next: ConsentRecord = {
      v: VERSION,
      date: new Date().toISOString(),
      choices: {
        necessary: true,
        preferences: !!choices.preferences,
        analytics: !!choices.analytics,
        marketing: !!choices.marketing,
      },
    };
    const granted: Category[] = [];
    const withdrawn: Category[] = [];
    for (const c of CATEGORIES) {
      const was = !!before?.choices[c];
      if (next.choices[c] && !was) granted.push(c);
      if (!next.choices[c]) {
        if (was) withdrawn.push(c);
        purge(c); // also clears anything left from an expired or older record
      }
    }
    current = next;
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* private mode: the choice holds for this page view */
    }
    emit({ record: consent.get()!, granted, withdrawn });
    return next;
  },
  /** Open the settings dialog (the banner module is fetched on demand). `from` gets the focus back on close. */
  openSettings(from?: HTMLElement | null) {
    const el = from ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    if (opener) opener(el);
    else void import('./banner').then((m) => m.openSettings(el));
  },
  /** Re-read storage (another tab changed it). */
  refresh() {
    current = read();
  },
};

/** banner.ts registers its opener once loaded, so openSettings() does not re-import. */
export function registerOpener(fn: Opener) {
  opener = fn;
}

const pending = new Map<string, Promise<HTMLScriptElement>>();

/**
 * Inject a script once consent for `category` exists, now or later, and never before. Resolves with the
 * script element when it has loaded. One injection per src. Example (README):
 *   loadWhenConsented('analytics', 'https://www.googletagmanager.com/gtag/js?id=G-XXXX');
 */
export function loadWhenConsented(category: Category, src: string, attrs: Record<string, string> = {}): Promise<HTMLScriptElement> {
  const known = pending.get(src);
  if (known) return known;
  const p = new Promise<HTMLScriptElement>((resolve, reject) => {
    const inject = () => {
      const s = document.createElement('script');
      s.async = true;
      for (const [k, v] of Object.entries(attrs)) s.setAttribute(k, v);
      s.src = src;
      s.addEventListener('load', () => resolve(s), { once: true });
      s.addEventListener('error', () => reject(new Error(`consent: ${src} failed to load`)), { once: true });
      document.head.append(s);
    };
    if (consent.has(category)) return inject();
    const on = () => {
      if (!consent.has(category)) return;
      window.removeEventListener('consent:change', on);
      inject();
    };
    window.addEventListener('consent:change', on);
  });
  pending.set(src, p);
  return p;
}

declare global {
  interface WindowEventMap {
    'consent:change': CustomEvent<ChangeDetail>;
  }
}

type ConsentApi = typeof consent & { loadWhenConsented: typeof loadWhenConsented; VERSION: number };

/**
 * Put the API on window.eliran.consent without replacing window.eliran (the film sets that object at the end of
 * its boot, the paper page entry a stub): call it after those assignments.
 */
export function exposeConsent() {
  const w = window as unknown as { eliran?: Record<string, unknown> };
  const api: ConsentApi = Object.assign(consent, { loadWhenConsented, VERSION });
  w.eliran = Object.assign(w.eliran ?? {}, { consent: api });
}

/**
 * Wire the page: expose the API, show the banner when there is no valid record, and make every
 * [data-consent-open] link open the settings (without JS those links lead to the privacy page).
 */
export function initConsent() {
  exposeConsent();
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element | null)?.closest?.('[data-consent-open]') as HTMLElement | null;
    if (!a) return;
    e.preventDefault();
    consent.openSettings(a);
  });
  addEventListener('storage', (e) => {
    if (e.key === KEY) consent.refresh();
  });
  if (!current) void import('./banner').then((m) => m.showBanner());
}
