/**
 * The consent banner and the settings dialog (lazy chunk: fetched only when there is no valid record, or when
 * «הגדרות עוגיות» is pressed). README.md in this folder. Markup in the print design system's language;
 * styles in consent.css (self-contained: works on the film page, print.html and privacy.html).
 *
 * While the banner is shown: html.consent-open, and --consent-h on <html> = the distance from the bottom of the
 * viewport to the banner's top edge (the film's skip link and hint sit above it). The banner carries
 * data-nav-ignore: touch gestures that start on it never move the film (engine/step-nav.ts).
 *
 * On the film, once the visitor has gone past the opening without choosing (html.film-past-open, set by main.ts),
 * the banner folds into a strip: one short line and the same three equal buttons, still waiting for a choice
 * (html.consent-compact). The strip's height is published as --consent-strip on <html> and announced with a
 * `consent:layout` event on window, so the film lifts its bottom text above it (scenes/m-safe.ts); it goes back
 * to 0 (and the event fires again) once the visitor has chosen. Pages without the film (privacy.html, print.html)
 * fold the same way once the visitor scrolls (COMPACT_AFTER px), and unfold back at the top of the page.
 */
import './consent.css';
import { consent, registerOpener, type Category } from './consent';

const PRIVACY = '/privacy.html';
const root = document.documentElement;

let banner: HTMLElement | null = null;
let dialog: HTMLDialogElement | null = null;
let returnTo: HTMLElement | null = null;
let ro: ResizeObserver | null = null;
let mo: MutationObserver | null = null;
let syncAll = () => {};
let strip = 0;
/** No film on this page: the banner folds on scroll instead of on html.film-past-open. */
let filmless = false;
const COMPACT_AFTER = 80;

const h = (html: string) => {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild as HTMLElement;
};

/* ---------------------------------------------------------------- banner */

function measure() {
  if (!banner || banner.hidden) return;
  const r = banner.getBoundingClientRect();
  const vh = root.clientHeight || innerHeight;
  root.style.setProperty('--consent-h', `${Math.max(0, Math.round(vh - r.top))}px`);
  setStrip(banner.classList.contains('consent--compact') ? Math.round(r.height) : 0);
}

/** The strip's height (0: no strip) on <html>, and a `consent:layout` event when it changes. */
function setStrip(px: number) {
  if (px === strip) return;
  strip = px;
  if (px) root.style.setProperty('--consent-strip', `${px}px`);
  else root.style.removeProperty('--consent-strip');
  window.dispatchEvent(new CustomEvent('consent:layout', { detail: { strip: px } }));
}

/** Past the film's opening (main.ts: html.film-past-open), the banner is the strip. */
function syncCompact() {
  if (!banner) return;
  const on = filmless ? scrollY > COMPACT_AFTER : root.classList.contains('film-past-open');
  if (on === banner.classList.contains('consent--compact')) return;
  banner.classList.toggle('consent--compact', on);
  root.classList.toggle('consent-compact', on);
}
let raf = 0;
const onScroll = () => {
  syncCompact();
  schedule();
};
const schedule = () => {
  raf ||= requestAnimationFrame(() => {
    raf = 0;
    measure();
  });
};

function setOpen(on: boolean) {
  root.classList.toggle('consent-open', on);
  if (on) measure();
  else root.style.removeProperty('--consent-h');
}

export function showBanner() {
  registerOpener(openSettings);
  if (banner) return;
  banner = h(`
    <section class="consent" id="consent" aria-labelledby="consent-t" data-nav-ignore>
      <div class="consent__inner">
        <h2 class="vh" id="consent-t">עוגיות ואחסון בדפדפן</h2>
        <p class="consent__label" aria-hidden="true">עוגיות:</p>
        <p class="consent__text">האתר שומר בדפדפן רק את הנחוץ לו. באישורך הוא יזכור גם את בחירת הסאונד. אין כרגע כלי מדידה או פרסום. <a href="${PRIVACY}">מדיניות הפרטיות</a></p>
        <div class="consent__actions">
          <button class="btn btn--secondary consent__btn" type="button" data-act="all">אישור הכול</button>
          <button class="btn btn--secondary consent__btn" type="button" data-act="none">דחייה</button>
          <button class="btn btn--secondary consent__btn" type="button" data-act="custom" aria-haspopup="dialog">התאמה</button>
        </div>
      </div>
    </section>`);
  banner.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>('button[data-act]');
    if (!b) return;
    const act = b.dataset.act;
    if (act === 'all') decide({ preferences: true, analytics: true, marketing: true });
    else if (act === 'none') decide({});
    else openSettings(b);
  });
  // the site's skip link stays the first stop; the banner comes right after it
  const first = document.body.firstElementChild;
  if (first?.matches('.skip-link')) first.after(banner);
  else document.body.prepend(banner);

  ro = new ResizeObserver(schedule);
  ro.observe(banner);
  addEventListener('resize', schedule);
  visualViewport?.addEventListener('resize', schedule);
  // the film raises the banner above its mobile «לתאם ערב» bar (classes on <html>): measure again
  // and folds into the strip once the visitor has gone past the opening
  mo = new MutationObserver(() => {
    syncCompact();
    schedule();
  });
  mo.observe(root, { attributes: true, attributeFilter: ['class'] });
  filmless = !document.querySelector('.film');
  if (filmless) addEventListener('scroll', onScroll, { passive: true });
  syncCompact();
  setOpen(true);
}

function hideBanner(on: boolean) {
  if (!banner) return;
  banner.hidden = !on;
  setOpen(on);
}

function removeBanner() {
  if (!banner) return;
  const hadFocus = banner.contains(document.activeElement);
  const keyboard = !!banner.querySelector(':focus-visible');
  ro?.disconnect();
  mo?.disconnect();
  removeEventListener('resize', schedule);
  removeEventListener('scroll', onScroll);
  visualViewport?.removeEventListener('resize', schedule);
  banner.remove();
  banner = null;
  root.classList.remove('consent-compact');
  setOpen(false);
  setStrip(0);
  if (hadFocus) focusAfterBanner(keyboard);
}

/**
 * The banner is gone with the focus in it. Keyboard: to the skip link, the stop just before where the banner
 * stood, so the next Tab continues into the page. Pointer: nowhere in particular (no stray ring or skip link).
 */
function focusAfterBanner(keyboard: boolean) {
  const skip = document.querySelector<HTMLElement>('.skip-link');
  if (keyboard && skip) skip.focus({ preventScroll: true });
  else (document.activeElement as HTMLElement | null)?.blur?.();
}

function decide(choices: Partial<Record<Category, boolean>>) {
  consent.set(choices);
  removeBanner();
}

/* ---------------------------------------------------------------- settings dialog */

interface Row {
  cat: Category;
  name: string;
  desc: string;
  none?: boolean;
}
const ROWS: Row[] = [
  { cat: 'necessary', name: 'הכרחי', desc: 'הבחירה שלך כאן, והשיחה בצ׳אט כל עוד הלשונית פתוחה.' },
  { cat: 'preferences', name: 'העדפות', desc: 'זכירת בחירת הסאונד (פועל או כבוי) לביקור הבא.' },
  { cat: 'analytics', name: 'מדידה', desc: 'סטטיסטיקה על השימוש באתר.', none: true },
  { cat: 'marketing', name: 'שיווק', desc: 'פרסום ומדידת פרסום.', none: true },
];

function build() {
  const rows = ROWS.map((r) => {
    const always = r.cat === 'necessary';
    const id = `consent-${r.cat}`;
    return `
      <li class="consent-opt">
        <label class="consent-opt__row" for="${id}">
          <span class="consent-opt__text">
            <span class="consent-opt__name">${r.name}</span>
            <span class="consent-opt__desc" id="${id}-d">${r.desc}${r.none ? '<span class="consent-opt__none">אין כרגע כלים בקטגוריה הזו.</span>' : ''}</span>
          </span>
          <span class="consent-opt__ctl">
            <input class="consent-switch" type="checkbox" role="switch" id="${id}" name="${r.cat}" aria-describedby="${id}-d"${always ? ' checked disabled' : ''}>
            <span class="consent-opt__state" aria-hidden="true">${always ? 'תמיד פעיל' : 'כבוי'}</span>
          </span>
        </label>
      </li>`;
  }).join('');
  const d = h(`
    <dialog class="consent-dialog" aria-modal="true" aria-labelledby="consent-d-t" aria-describedby="consent-d-d" data-nav-ignore data-lenis-prevent>
      <form class="consent-dialog__form" method="dialog">
        <div class="consent-dialog__head">
          <h2 class="consent-dialog__title" id="consent-d-t">הגדרות עוגיות</h2>
          <button class="btn btn--ghost consent-dialog__close" type="button" data-close>סגירה</button>
        </div>
        <p class="consent-dialog__intro" id="consent-d-d">מה האתר שומר בדפדפן שלך, לפי קטגוריה. אפשר לשנות את הבחירה בכל עת מהקישור «הגדרות עוגיות» בתחתית הדף. <a href="${PRIVACY}">מדיניות הפרטיות</a></p>
        <ul class="consent-list">${rows}</ul>
        <div class="consent-dialog__foot">
          <button class="btn btn--secondary consent-dialog__save" type="submit">שמירה</button>
        </div>
      </form>
    </dialog>`) as HTMLDialogElement;

  const sync = (input: HTMLInputElement) => {
    const state = input.parentElement?.querySelector('.consent-opt__state');
    if (state && !input.disabled) state.textContent = input.checked ? 'פועל' : 'כבוי';
  };
  d.addEventListener('change', (e) => {
    const t = e.target;
    if (t instanceof HTMLInputElement) sync(t);
  });
  d.querySelector('[data-close]')!.addEventListener('click', () => closeSettings());
  // Esc: back to where the dialog was opened from (the banner, if it is still waiting)
  d.addEventListener('cancel', (e) => {
    e.preventDefault();
    closeSettings();
  });
  d.querySelector('form')!.addEventListener('submit', (e) => {
    e.preventDefault();
    const form = e.currentTarget as HTMLFormElement;
    const val = (n: string) => (form.elements.namedItem(n) as HTMLInputElement).checked;
    consent.set({ preferences: val('preferences'), analytics: val('analytics'), marketing: val('marketing') });
    closeSettings(true);
  });
  // focus stays inside (showModal makes the page inert; this also keeps Tab from leaving for the browser's UI)
  d.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const f = [...d.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled])')].filter((el) => el.offsetParent !== null || el === document.activeElement);
    if (!f.length) return;
    const first = f[0];
    const last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });
  // a click on the backdrop (outside the panel) does nothing: a choice is made with the buttons
  syncAll = () => d.querySelectorAll<HTMLInputElement>('.consent-switch').forEach(sync);
  return d;
}

export function openSettings(from?: HTMLElement | null) {
  registerOpener(openSettings);
  dialog ??= build();
  if (!dialog.isConnected) document.body.append(dialog);
  if (dialog.open) return;
  returnTo = from ?? null;
  const rec = consent.get();
  dialog.querySelectorAll<HTMLInputElement>('.consent-switch').forEach((i) => {
    if (!i.disabled) i.checked = !!rec?.choices[i.name as Category];
  });
  syncAll();
  hideBanner(false);
  window.eliran?.scroll?.pause?.();
  root.classList.add('consent-dialog-open');
  dialog.showModal();
  dialog.querySelector<HTMLInputElement>('.consent-switch:not([disabled])')?.focus();
}

function closeSettings(saved = false) {
  if (!dialog?.open) return;
  const keyboard = !!dialog.querySelector(':focus-visible');
  dialog.close();
  root.classList.remove('consent-dialog-open');
  window.eliran?.scroll?.resume?.();
  if (saved) removeBanner();
  else if (banner) hideBanner(true);
  const back = returnTo;
  returnTo = null;
  if (back?.isConnected) back.focus({ preventScroll: true });
  else if (saved) focusAfterBanner(keyboard);
}
