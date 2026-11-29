import './footer.css';
import { CONFIG } from '../data/config';

/**
 * Site footer, after scene 12, on charcoal: the charcoal emblem (alpha mask tinted cream),
 * the name, the social links, WhatsApp and phone, and the legal line.
 *
 * index.html carries a minimal <footer id="site-footer"> holding #contact (a WhatsApp link):
 * the no-JS / chat-failure target of every «לתאם ערב» link. main.ts calls this once to fill
 * it; #contact stays on the contact block (WhatsApp, phone). Idempotent.
 */

const NEW_TAB = 'נפתח בכרטיסייה חדשה';

/* Simple marks drawn for this site (outline glyphs, currentColor), not the brands' logos. */
const ICON = {
  instagram:
    '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3.5" y="3.5" width="17" height="17" rx="5" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="17.2" cy="6.8" r="1.1" fill="currentColor"/></svg>',
  facebook:
    '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M13.4 20.5v-7.3h2.5l.4-2.9h-2.9V8.5c0-.8.3-1.4 1.4-1.4h1.6V4.6c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 3.9v2H7.8v2.9h2.5v7.3" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>',
  tiktok:
    '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M13.5 4v10.6a3.1 3.1 0 1 1-3.1-3.1M13.5 4c.4 2.4 2 3.9 4.5 4.1" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};

export function mountFooter(): HTMLElement {
  const have = document.getElementById('site-footer');
  if (have?.dataset.mounted) return have;
  const c = CONFIG.contact;
  const el = have ?? document.createElement('footer');
  el.className = 'site-footer';
  el.id = 'site-footer';
  el.dataset.mounted = '1';
  el.setAttribute('aria-label', 'פרטי קשר');
  const tel = `+${c.whatsapp}`;
  // PLACEHOLDER: '#accessibility' and '#privacy' are stand-ins. Point them at the accessibility
  // statement and the privacy notice once the client supplies them (the privacy notice must
  // also cover what the contact chat collects).
  const social: [keyof typeof ICON, string, string][] = [
    ['instagram', 'אינסטגרם', c.instagram],
    ['facebook', 'פייסבוק', c.facebook],
    ['tiktok', 'טיקטוק', c.tiktok],
  ];
  el.innerHTML = `
    <div class="ft-in">
      <div class="ft-id">
        <span class="ft-emblem" aria-hidden="true"></span>
        <p class="ft-name">אלירן סמראי</p>
        <p class="ft-role">שף פרטי</p>
      </div>
      <div class="ft-contact" id="contact" tabindex="-1">
        <h2 class="vh">לתאם ערב</h2>
        <ul role="list">
          <li><a class="ft-wa" href="https://wa.me/${c.whatsapp}" target="_blank" rel="noopener" aria-label="וואטסאפ (${NEW_TAB})">וואטסאפ</a></li>
          <li><a href="tel:${tel}" aria-label="טלפון ${c.phoneDisplay}"><span dir="ltr">${c.phoneDisplay}</span></a></li>
        </ul>
      </div>
      <ul class="ft-social" role="list">
        ${social
          .map(([k, label, href]) => `<li><a href="${href}" target="_blank" rel="noopener" aria-label="${label} (${NEW_TAB})">${ICON[k]}<span>${label}</span></a></li>`)
          .join('')}
      </ul>
      <p class="ft-legal">
        <a href="#accessibility">הצהרת נגישות</a>
        <span aria-hidden="true">·</span>
        <a href="#privacy">מדיניות פרטיות</a>
        <span aria-hidden="true">·</span>
        <span>© ${new Date().getFullYear()} אלירן סמראי</span>
      </p>
    </div>`;
  if (!have) {
    const main = document.querySelector('main');
    if (main) main.after(el);
    else document.body.appendChild(el);
  }
  // The emblem mask is fetched late: the director adds html.emblem-ready near the end of the
  // film; this observer covers jumps straight to the footer (CTA links, anchors).
  const root = document.documentElement;
  if (!root.classList.contains('emblem-ready') && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (es) => {
        if (!es.some((e) => e.isIntersecting)) return;
        io.disconnect();
        const im = new Image();
        im.onload = im.onerror = () => root.classList.add('emblem-ready');
        im.src = `${import.meta.env.BASE_URL}gfx/emblem.webp`;
      },
      { rootMargin: '100% 0px' },
    );
    io.observe(el);
  } else root.classList.add('emblem-ready');
  return el;
}
