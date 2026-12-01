/**
 * Entry for site/privacy.html: the design system's CSS, the page's own layout, and the consent store (the
 * «הגדרות עוגיות» buttons open the settings; the banner shows on a first visit as on every page, and folds into
 * the strip once the visitor scrolls: banner.ts). The page is complete without this script; the cookie-settings
 * links then point at the section that explains them.
 *
 * TODO(legal): the privacy wording is still pending legal review. The draft notice and the owner's open points
 * are in ./privacy-draft.ts and are shown in `vite` dev only: the `import.meta.env.DEV` guard below is
 * statically false in a production build, so that module is not even bundled.
 */
import './styles/index.css';
import './styles/privacy.css';
import { initConsent } from '../consent/consent';

initConsent();

if (import.meta.env.DEV) {
  void import('./privacy-draft').then((m) => m.showDraftNotes());
}
