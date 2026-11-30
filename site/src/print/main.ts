/**
 * Entry for site/print.html. The page is complete without this script: it only adds the header's
 * transparent-at-top state and collapsible menu, removes prints with a missing layer, and enhances
 * form errors. `html.js` is set by an inline script in the page head (so CSS can tell before paint).
 */
import './styles/index.css';
import { initHeader } from './ui/header';
import { initPrints } from './ui/print';
import { initForms } from './ui/forms';

initHeader();
initPrints();
initForms();
