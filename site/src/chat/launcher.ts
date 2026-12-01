/**
 * The only chat code in the main bundle. One delegated, capture-phase click handler turns
 * every `a[href="#contact"]` on the page — present and future — into a launcher for the
 * chat window. The chat module and its styles are fetched on the first open (dynamic
 * import). Without JS the links still jump to #contact, which leads to WhatsApp.
 */
type ChatModule = typeof import('./chat');

let mod: Promise<ChatModule> | null = null;
let busy = false;

export function initChatLauncher() {
  document.addEventListener(
    'click',
    (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.('a[href="#contact"]') as HTMLAnchorElement | null;
      if (!a) return;
      e.preventDefault();
      // Capture phase on document runs before the link's own listeners (the old scroll-to handler).
      e.stopPropagation();
      if (busy) return;
      busy = true;
      a.setAttribute('aria-busy', 'true');
      mod ??= import('./chat');
      mod
        .then((m) => m.openChat(a))
        .catch(() => {
          // Chunk failed to load (offline, deploy swap): fall back to the no-JS path.
          mod = null;
          location.hash = '#contact';
        })
        .finally(() => {
          busy = false;
          a.removeAttribute('aria-busy');
        });
    },
    true,
  );
}
