import type Lenis from 'lenis';
import type { StepNav } from './step-nav';

/**
 * In-page links (`a[href^="#"]`): every one scrolls to its target, from any position, in any order.
 *
 * Why this exists (the header's «הרצף» then «איך מזמינים» / «לתאם ערב» did nothing): a native fragment jump is a
 * plain window scroll, and two things in this page own the scroll position and overwrite it on their next frame:
 *  - Lenis (desktop): while it is easing (any wheel or trackpad input in the last second or so, i.e. almost every
 *    click made while reading) it ignores native scroll events and keeps writing its own animated position, so the
 *    jump is undone in the next frame; the URL changes, the page does not move (or moves by the wheel's delta).
 *  - the touch step navigation (src/engine/step-nav.ts): a running beat tween writes its own position every frame.
 * Native jumps also land by `scroll-padding` above the target, which for #main is above the paper page's top, i.e.
 * back inside the film's last shot (the seam holds the page there, or, under reduced motion, hides it).
 *
 * So links are not left to the browser: one delegated click handler (bubble phase, after the chat launcher's
 * capture-phase handler has taken `#contact`, after the film logo's and the skip link's own handlers) computes the
 * target's position (the paper page's top for #main and the header; else the section's top below the sticky header,
 * never above the paper page's top), stops whatever is moving the page (Lenis, a step-nav tween) and jumps there:
 * smoothly through Lenis inside the paper page on desktop, at once everywhere else (touch, reduced motion, across
 * the film). The history entry is pushed as a fragment navigation would; back / forward and a hash typed in the
 * address bar (hashchange) take the same path; a hash in the URL on load lands there instead of playing the film.
 * Focus moves to the target (tabindex -1, no ring), as the browser's own fragment navigation would.
 */
export interface AnchorOpts {
  lenis: Lenis | null;
  nav: StepNav;
  paper: HTMLElement;
  reduced: boolean;
  /** touch devices: always an instant jump (a finger on the screen fights a programmatic ease) */
  touch: boolean;
  /** render the paper page (it is content-visibility: auto until the film nears its end) before measuring */
  prepare: () => void;
  /** after every instant jump (the film's chrome leaves at once when the jump lands in the paper page) */
  onJump?: (y: number) => void;
}

export interface Anchors {
  /** Jump to the target of a hash (e.g. '#how'); false if there is none. */
  go: (hash: string, opts?: { smooth?: boolean; focus?: boolean }) => boolean;
}

export function mountAnchors(o: AnchorOpts): Anchors {
  const root = document.documentElement;
  const header = o.paper.querySelector<HTMLElement>('[data-header]');

  const targetOf = (hash: string): HTMLElement | null => {
    if (!hash || hash.length < 2 || hash[0] !== '#') return null;
    let id = hash.slice(1);
    try {
      id = decodeURIComponent(id);
    } catch {
      /* keep it as written */
    }
    return document.getElementById(id);
  };

  const maxY = () => Math.max(0, root.scrollHeight - window.innerHeight);
  /** the room the sticky header takes (html's scroll-padding: header height + a step) */
  const pad = () => {
    const v = parseFloat(getComputedStyle(root).scrollPaddingBlockStart);
    return Number.isFinite(v) && v > 0 ? v : (header?.offsetHeight ?? 0) + 16;
  };

  const yFor = (el: HTMLElement) => {
    if (!o.paper.contains(el)) return Math.min(maxY(), Math.max(0, Math.round(el.getBoundingClientRect().top + window.scrollY)));
    const top = o.nav.paperTop();
    if (el === o.paper || el.id === 'main' || header?.contains(el)) return top;
    // the page's own position, without the seam's hold (a transform during the film's last shot)
    const shift = o.paper.getBoundingClientRect().top + window.scrollY - o.paper.offsetTop;
    const abs = el.getBoundingClientRect().top + window.scrollY - shift;
    return Math.min(maxY(), Math.max(top, Math.round(abs - pad())));
  };

  const focus = (el: HTMLElement) => {
    if (!el.hasAttribute('tabindex') && !el.matches('a[href], button, input, select, textarea, summary')) {
      el.setAttribute('tabindex', '-1');
      el.dataset.anchorTarget = '';
    }
    el.focus({ preventScroll: true });
  };

  const go: Anchors['go'] = (hash, opts = {}) => {
    const el = targetOf(hash);
    if (!el) return false;
    o.prepare();
    const y = yFor(el);
    const from = window.scrollY;
    const paperTop = o.nav.paperTop();
    const smooth =
      !!opts.smooth && !!o.lenis && !o.reduced && !o.touch && o.paper.contains(el) && from >= paperTop - 2 && Math.abs(y - from) > 2;
    if (smooth) {
      o.nav.halt();
      const d = Math.abs(y - from);
      o.lenis!.scrollTo(y, { duration: Math.min(1.1, 0.55 + d / 9000), force: true });
    } else {
      o.nav.jumpTo(y);
      o.onJump?.(y);
    }
    if (opts.focus !== false) focus(el);
    return true;
  };

  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element | null)?.closest?.('a[href^="#"]') as HTMLAnchorElement | null;
    if (!a || a.closest('.ec-root, [data-nav-ignore]')) return;
    const hash = a.getAttribute('href')!;
    // #contact is the chat's (src/chat/launcher.ts, capture phase); it only reaches here if the launcher let it
    // pass, and then the browser's own jump (to the colophon's contact block) is what is wanted: done below too.
    if (!targetOf(hash)) return;
    e.preventDefault();
    if (location.hash !== hash) history.pushState(null, '', hash);
    go(hash, { smooth: true });
  });

  // back / forward between fragment entries, a hash typed in the address bar, the chat launcher's fallback
  const fromHistory = () => {
    if (location.hash.length > 1) go(location.hash, { smooth: false });
  };
  window.addEventListener('popstate', fromHistory);
  window.addEventListener('hashchange', fromHistory);

  return { go };
}
