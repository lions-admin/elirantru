/**
 * Entry for site/print.html, the real page. The page is complete without this script: it adds the
 * header's transparent-at-top state and collapsible menu, removes prints with a missing layer, and turns
 * every «לתאם ערב» (a[href="#contact"]) into a launcher for the AI chat (lazy chunk). Without JS those
 * links land on the #contact block in the footer (WhatsApp, phone, email).
 * `html.js` is set by an inline script in the page head (so CSS can tell before paint).
 */
import './styles/index.css';
import './styles/page.css';
import { initHeader } from './ui/header';
import { initPrints } from './ui/print';
import { initNumerals } from './ui/numerals';
import { initChatLauncher } from '../chat/launcher';
import { initConsent } from '../consent/consent';

// The chat calls window.eliran.scroll.pause()/resume() around its dialog (the film paused its smooth
// scroll there). This page scrolls natively, so there is nothing to pause: a harmless stub.
const noop = () => {};
window.eliran = { scroll: { pause: noop, resume: noop } } as unknown as Window['eliran'];

initHeader();
initPrints();
initNumerals();
initChatLauncher();
initConsent();
