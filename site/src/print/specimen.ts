/** Entry for the specimen page only (site/specimen.html): the design system, its behaviour and the specimen's own layout. */
import './styles/index.css';
import './styles/specimen.css';
import { initHeader } from './ui/header';
import { initPrints } from './ui/print';
import { initForms } from './ui/forms';

initHeader();
initPrints();
initForms();
