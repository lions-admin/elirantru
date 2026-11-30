/**
 * Header behaviour (styles/components/header.css).
 * - `.is-top` while the header sits at its own place in the page (the top of print.html; in index.html, the top
 *   of the paper page after the film): it is transparent over the first band. Without JS the class is never
 *   added, so the header stays opaque paper (the safe state).
 * - Below 75rem the menu button opens a full-screen list. While open: the rest of the page is inert,
 *   the page does not scroll, Escape closes and returns focus to the button, choosing a link closes.
 *
 * Markup contract: <header class="site-header" data-header> … <button class="menu-button"
 * aria-expanded="false" aria-controls="site-nav"> … <nav class="site-nav" id="site-nav"> …
 */
export function initHeader(root: ParentNode = document): void {
  const header = root.querySelector<HTMLElement>('[data-header]');
  if (!header) return;

  // transparent at its own place: a 1px sentinel just before the header (absolutely positioned at its static
  // position, so it takes no room)
  const sentinel = document.createElement('div');
  sentinel.setAttribute('aria-hidden', 'true');
  sentinel.style.cssText = 'position:absolute;inline-size:1px;block-size:1px;pointer-events:none';
  header.before(sentinel);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => header.classList.toggle('is-top', e.isIntersecting)).observe(sentinel);
  }

  const button = header.querySelector<HTMLButtonElement>('.menu-button');
  const nav = header.querySelector<HTMLElement>('.site-nav');
  if (!button || !nav) return;
  const wide = window.matchMedia('(min-width: 75rem)');

  // everything but the header: its siblings at every level up to the body
  const others = () => {
    const out: HTMLElement[] = [];
    for (let el: HTMLElement | null = header; el && el !== document.body; el = el.parentElement) {
      for (const sib of Array.from(el.parentElement?.children ?? [])) if (sib !== el && sib instanceof HTMLElement) out.push(sib);
    }
    return out;
  };

  const set = (open: boolean, restoreFocus = false) => {
    header.classList.toggle('is-open', open);
    button.setAttribute('aria-expanded', String(open));
    const label = button.querySelector('.menu-button__label');
    if (label) label.textContent = open ? 'סגירה' : 'תפריט';
    document.documentElement.style.overflow = open ? 'hidden' : '';
    for (const el of others()) el.inert = open;
    if (open) nav.querySelector<HTMLElement>('a')?.focus();
    else if (restoreFocus) button.focus();
  };

  button.addEventListener('click', () => set(button.getAttribute('aria-expanded') !== 'true'));
  header.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && header.classList.contains('is-open')) set(false, true);
  });
  nav.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).closest('a') && header.classList.contains('is-open')) set(false);
  });
  wide.addEventListener('change', () => {
    if (wide.matches && header.classList.contains('is-open')) set(false);
  });
}
