/**
 * Entry for site/privacy.html: the design system's CSS, the page's own layout, and the consent store (the
 * «הגדרות עוגיות» buttons open the settings; the banner shows on a first visit as on every page). The page is
 * complete without this script; the cookie-settings links then point at the section that explains them.
 */
import './styles/index.css';
import './styles/privacy.css';
import { initConsent } from '../consent/consent';

initConsent();
